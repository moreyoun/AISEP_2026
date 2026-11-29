import { processPlanSource } from './process-plan-source.js';
import { batchCandidateDslSource } from './batch-candidate-dsl-source.js';

const uniqueRefs = (values, owner) => {
  if (!Array.isArray(values) || !values.length || values.some(value => typeof value !== 'string' || !value.trim()) || new Set(values).size !== values.length) throw new TypeError(`Expected unique nonempty references for ${owner}.`);
  return values;
};

/** Validate authored rationale and stage boundaries, not process execution. */
export function validateProcessPlan(source = processPlanSource) {
  if (source.schema !== 'aisep-storyboard-process-plan/1' || source.snapshot !== 'S3') throw new TypeError('Invalid S3 process plan.');
  if (source.provenance?.origin !== 'directly-authored-target-artifact' || ['modelRun', 'selectionReceipt', 'lifecycleRun'].some(key => source.provenance[key] !== null)) throw new TypeError('An authored process plan cannot claim a selection run.');
  const refs = new Set(Object.values(batchCandidateDslSource).filter(value => value && typeof value === 'object' && !Array.isArray(value)).flatMap(value => Object.keys(value)));
  const profileIds = new Set();
  for (const fact of source.profile) {
    if (!fact.id || profileIds.has(fact.id) || !fact.label || !fact.value || !fact.consequence || !refs.has(fact.evidence)) throw new TypeError(`Invalid project profile evidence: ${fact.id}.`);
    profileIds.add(fact.id);
  }
  const selected = source.methods.filter(method => method.selected);
  if (selected.length !== 1 || selected[0].id !== source.selectedMethodId) throw new TypeError('Exactly one method must match the selected method identity.');
  for (const method of source.methods) for (const rationale of method.rationale) {
    if (!profileIds.has(rationale.profileRef) || !rationale.reason?.trim()) throw new TypeError('A method rationale needs a declared profile reference.');
  }
  const releaseTargets = new Map();
  for (const target of source.releaseTargets ?? []) {
    if (!target.id || releaseTargets.has(target.id) || !target.title?.trim()) throw new TypeError('Invalid or duplicate planned release target.');
    uniqueRefs(target.artifactRefs, `release ${target.id} evidence`);
    releaseTargets.set(target.id, target);
  }
  const taskStages = new Map();
  source.lifecycle.forEach((stage, index) => {
    for (const id of uniqueRefs(stage.taskIds, `lifecycle ${stage.id} tasks`)) {
      if (taskStages.has(id)) throw new TypeError(`Task ${id} belongs to more than one lifecycle stage.`);
      taskStages.set(id, index);
    }
  });
  const available = new Set(['input.s3', 'input.ecoatm', 'input.upstream', 'plan.project-profile', 'plan.method', 'plan.lifecycle']);
  const stageIds = new Set();
  for (const [stageIndex, stage] of source.lifecycle.entries()) {
    if (stageIds.has(stage.id)) throw new TypeError('Duplicate lifecycle stage.');
    stageIds.add(stage.id);
    if (!stage.inputs.length || stage.inputs.some(id => !available.has(id))) throw new TypeError(`Lifecycle input is not available before ${stage.id}.`);
    if (!stage.outputs.length || !stage.taskIds.length || !stage.gate?.criteria.length || stage.gate.status !== 'planned' || stage.gate.decision !== null || stage.gate.observedResult !== null) throw new TypeError(`Lifecycle gate ${stage.id} must remain planned with no decision or observed result.`);
    for (const id of stage.outputs) {
      if (available.has(id)) throw new TypeError(`Duplicate lifecycle output ${id}.`);
      available.add(id);
    }
    const gate = stage.gate;
    if (gate.id !== `gate.${stage.id}`) throw new TypeError(`Lifecycle ${stage.id} needs its stable named gate.`);
    const boundary = new Set([...stage.inputs, ...stage.outputs]);
    if (uniqueRefs(gate.evidenceRefs, `${gate.id} evidence`).some(id => !available.has(id) || !boundary.has(id)) || stage.outputs.some(id => !gate.evidenceRefs.includes(id))) throw new TypeError(`Gate ${gate.id} evidence must use available lifecycle inputs and cover all of its own planned outputs.`);
    const policy = gate.releasePolicy;
    if (policy?.conditionMode !== 'all' || policy.requiredOutcome !== 'satisfied' || policy.onMissingEvidence !== 'block' || policy.onUnsatisfiedCondition !== 'block') throw new TypeError(`Gate ${gate.id} must block missing evidence and unsatisfied conditions.`);
    if (!Array.isArray(gate.conditions) || !gate.conditions.length) throw new TypeError(`Gate ${gate.id} needs explicit release conditions.`);
    const conditionIds = new Set();
    for (const condition of gate.conditions) {
      if (!condition.id || conditionIds.has(condition.id) || !condition.description?.trim() || !['all-review-criteria-satisfied', 'all-required-checks-passed', 'release-package-matches-verified-application'].includes(condition.predicate)) throw new TypeError(`Invalid or duplicate condition in gate ${gate.id}.`);
      conditionIds.add(condition.id);
      if (uniqueRefs(condition.evidenceRefs, `${gate.id} condition evidence`).some(id => !gate.evidenceRefs.includes(id))) throw new TypeError(`Gate ${gate.id} condition references undeclared evidence.`);
      if (condition.predicate === 'all-required-checks-passed') uniqueRefs(condition.checkRefs, `${gate.id} required checks`);
    }
    if (!Array.isArray(gate.protectedSuccessors) || !gate.protectedSuccessors.length) throw new TypeError(`Gate ${gate.id} needs a protected successor.`);
    const successorIds = new Set();
    for (const successor of gate.protectedSuccessors) {
      const key = `${successor.kind}:${successor.id}`;
      if (successorIds.has(key)) throw new TypeError(`Duplicate gate successor ${key}.`);
      successorIds.add(key);
      if (successor.kind === 'task') {
        if (!taskStages.has(successor.id) || taskStages.get(successor.id) <= stageIndex) throw new TypeError(`Gate ${gate.id} needs an existing later task successor: ${successor.id}.`);
      } else if (successor.kind === 'release') {
        const release = releaseTargets.get(successor.id);
        if (!release || release.artifactRefs.some(id => !available.has(id) || !gate.evidenceRefs.includes(id))) throw new TypeError(`Gate ${gate.id} references an unknown or unsupported release successor.`);
      } else throw new TypeError(`Unknown gate successor kind ${successor.kind}.`);
    }
    if (stage.id === 'verification') {
      const success = gate.conditions.find(condition => condition.predicate === 'all-required-checks-passed');
      if (!success || ['verification.results', 'contract.acceptance', 'app.package'].some(id => !success.evidenceRefs.includes(id)) || !gate.protectedSuccessors.some(successor => successor.kind === 'task' && successor.id === 'T16')) throw new TypeError('The verification gate must require actual passing checks for the same application and S3 basis before T16.');
    }
  }
  for (const id of ['input.s3', 'plan.project-profile', 'plan.method', 'plan.lifecycle']) if (!source.decomposition.inputs.includes(id)) throw new TypeError(`Decomposition needs ${id} as a lifecycle input.`);
  for (const entry of source.decomposition.mapping) for (const ref of entry.requirementRefs) if (!refs.has(ref)) throw new TypeError(`Unknown decomposition requirement ${ref}.`);
  return { ...structuredClone(source), selectedMethod: structuredClone(selected[0]) };
}
