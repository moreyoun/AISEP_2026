import { buildPlanSource } from './build-plan-source.js';
import { batchCandidateDslSource } from './batch-candidate-dsl-source.js';
import { buildProposalDslGraph } from './proposal-dsl-model.js';
import { validateProcessPlan } from './process-plan-model.js';
import { processPlanSource } from './process-plan-source.js';

const list = (value, name) => { if (!Array.isArray(value)) throw new TypeError(`Expected an array: ${name}.`); return value; };
const text = (value, name) => { if (typeof value !== 'string' || !value.trim()) throw new TypeError(`Expected nonempty text: ${name}.`); return value; };
function indexUnique(values, name) {
  const result = new Map();
  for (const value of list(values, name)) {
    text(value?.id, `${name}.id`);
    if (result.has(value.id)) throw new TypeError(`Duplicate ${name} identity ${value.id}.`);
    result.set(value.id, value);
  }
  return result;
}

/** A validated presentation model, never a scheduler or execution receipt. */
export function buildTaskGraph(source = buildPlanSource, processSource = processPlanSource) {
  const process = validateProcessPlan(processSource);
  if (source?.schema !== 'aisep-storyboard-build-plan/1') throw new TypeError('Unknown build-plan schema.');
  if (source.snapshot !== batchCandidateDslSource.snapshot) throw new TypeError('The task plan must use the current authored S3 snapshot.');
  const provenance = source.provenance;
  if (!provenance || provenance.origin !== 'directly-authored-target-artifact') throw new TypeError('Expected an authored planned target artifact.');
  for (const key of ['nativeWorkingIdentity', 'modelRun', 'harnessRun', 'generationReceipt', 'deliveryReceipt']) {
    if (provenance[key] !== null) throw new TypeError(`A planned target cannot claim a run or receipt: ${key}.`);
  }
  const requirements = buildProposalDslGraph(batchCandidateDslSource).nodes.map(node => ({
    id: node.id, title: node.label, label: node.label, category: node.category, kind: node.kind, summary: node.subtitle,
  }));
  const requirementsById = Object.fromEntries(requirements.map(requirement => [requirement.id, requirement]));
  function refs(values, owner, allowedCategory) {
    for (const id of list(values, owner)) {
      if (!Object.hasOwn(requirementsById, id)) throw new ReferenceError(`Unknown S3 requirement ${id} in ${owner}.`);
      if (allowedCategory && requirementsById[id].category !== allowedCategory) throw new TypeError(`Expected ${allowedCategory} requirement ${id} in ${owner}.`);
    }
  }
  const taskIndex = indexUnique(source.tasks, 'task');
  const artifactIndex = indexUnique(source.artifacts, 'artifact');
  const phaseIndex = indexUnique(source.phases, 'phase');
  const produced = new Map();
  for (const task of taskIndex.values()) {
    text(task.title, `${task.id}.title`); text(task.summary, `${task.id}.summary`);
    text(task.ownerHint, `${task.id}.ownerHint capability`);
    const stage = process.lifecycle.find(entry => entry.id === task.processRef);
    if (!stage || task.phase !== stage.id || !stage.taskIds.includes(task.id)) throw new TypeError(`Task ${task.id} needs its declared lifecycle stage.`);
    if (!phaseIndex.has(task.phase)) throw new ReferenceError(`Unknown phase ${task.phase} in ${task.id}.`);
    if (task.status !== 'planned') throw new TypeError(`Task ${task.id} must remain planned.`);
    if (!task.requirements?.length || !task.acceptance?.length) throw new TypeError(`Task ${task.id} needs requirement and acceptance bindings.`);
    refs(task.requirements, `${task.id}.requirements`); refs(task.acceptance, `${task.id}.acceptance`, 'A');
    for (const key of ['inputs', 'outputs']) {
      const ids = list(task[key], `${task.id}.${key}`);
      if (new Set(ids).size !== ids.length) throw new TypeError(`Duplicate artifact in ${task.id}.${key}.`);
      for (const id of ids) if (!artifactIndex.has(id)) throw new ReferenceError(`Unknown artifact ${id} in ${task.id}.${key}.`);
    }
    for (const id of task.outputs) {
      const artifact = artifactIndex.get(id);
      if (produced.has(id) || artifact.producer !== task.id) throw new TypeError(`Artifact ${id} must have exactly one matching producer.`);
      produced.set(id, task.id);
    }
  }
  for (const artifact of artifactIndex.values()) {
    text(artifact.title, `${artifact.id}.title`);
    if (artifact.producer === null) {
      if (artifact.status !== 'source-reference') throw new TypeError(`External artifact ${artifact.id} must remain a source reference.`);
    } else if (!taskIndex.has(artifact.producer) || produced.get(artifact.id) !== artifact.producer || artifact.status !== 'planned-output') {
      throw new TypeError(`Planned artifact ${artifact.id} needs its matching task producer and planned-output status.`);
    }
  }
  for (const id of ['plan.project-profile', 'plan.method', 'plan.lifecycle']) {
    if (!artifactIndex.has(id) || !taskIndex.get('T01')?.inputs.includes(id)) throw new TypeError(`The contract task needs planning input ${id}.`);
  }
  for (const stage of process.lifecycle) {
    const members = stage.taskIds.map(id => {
      const task = taskIndex.get(id);
      if (!task || task.phase !== stage.id) throw new TypeError(`Lifecycle stage ${stage.id} references unknown or foreign task ${id}.`);
      return task;
    });
    for (const task of members) {
      for (const id of task.outputs) if (!stage.outputs.includes(id)) throw new TypeError(`Lifecycle ${stage.id} omits task output ${id}.`);
      for (const id of task.inputs) {
        const producer = artifactIndex.get(id).producer;
        if (!stage.taskIds.includes(producer) && !stage.inputs.includes(id)) throw new TypeError(`Lifecycle ${stage.id} omits external task input ${id}.`);
      }
    }
    for (const id of stage.outputs) if (!members.some(task => task.outputs.includes(id))) throw new TypeError(`Lifecycle output ${id} has no stage producer.`);
  }
  for (const entry of process.decomposition.mapping) for (const id of entry.tasks) if (!taskIndex.has(id)) throw new TypeError(`Decomposition references unknown task ${id}.`);
  const edgeGroups = new Map();
  const consumed = new Set();
  for (const dependency of list(source.dependencies, 'dependencies')) {
    const { from, to } = dependency;
    if (!taskIndex.has(from) || !taskIndex.has(to)) throw new ReferenceError(`Unknown dependency endpoint ${from} -> ${to}.`);
    if (from === to) throw new TypeError(`A task cannot consume a self dependency: ${from}.`);
    text(dependency.reason, `dependency ${from} -> ${to} reason`);
    if (!dependency.artifactIds?.length) throw new TypeError(`Dependency ${from} -> ${to} needs an artifact.`);
    const key = JSON.stringify([from, to]);
    if (!edgeGroups.has(key)) edgeGroups.set(key, { id: `${from}--${to}`, from, to, source: from, target: to, artifactIds: [], reasons: [] });
    const group = edgeGroups.get(key);
    if (!group.reasons.includes(dependency.reason)) group.reasons.push(dependency.reason);
    for (const id of list(dependency.artifactIds, `dependency ${from} -> ${to} artifacts`)) {
      if (!artifactIndex.has(id)) throw new ReferenceError(`Unknown dependency artifact ${id}.`);
      if (produced.get(id) !== from || !taskIndex.get(from).outputs.includes(id)) throw new TypeError(`Dependency ${from} must produce artifact ${id}.`);
      if (!taskIndex.get(to).inputs.includes(id)) throw new TypeError(`Dependency ${to} must consume artifact ${id}.`);
      if (!group.artifactIds.includes(id)) group.artifactIds.push(id);
      consumed.add(JSON.stringify([to, id]));
    }
  }
  for (const task of taskIndex.values()) for (const id of task.inputs) {
    if (artifactIndex.get(id).producer !== null && !consumed.has(JSON.stringify([task.id, id]))) throw new ReferenceError(`Missing artifact dependency for ${task.id} consuming ${id}.`);
  }
  const edges = [...edgeGroups.values()].map(edge => ({ ...edge, reason: edge.reasons.join(' ') }));
  // Keep every declared direct edge. Alternative paths do not erase an input.
  const pending = new Map([...taskIndex.keys()].map(id => [id, edges.filter(edge => edge.to === id).length]));
  const depth = new Map([...taskIndex.keys()].map(id => [id, 0]));
  const ready = [...taskIndex.keys()].filter(id => pending.get(id) === 0);
  const topologicalOrder = [];
  while (ready.length) {
    const id = ready.shift(); topologicalOrder.push(id);
    for (const edge of edges.filter(item => item.from === id)) {
      depth.set(edge.to, Math.max(depth.get(edge.to), depth.get(id) + 1));
      pending.set(edge.to, pending.get(edge.to) - 1);
      if (pending.get(edge.to) === 0) ready.push(edge.to);
    }
  }
  if (topologicalOrder.length !== taskIndex.size) throw new TypeError('The task artifact dependency graph contains a cycle.');
  const checkIndex = indexUnique(source.checks, 'check');
  for (const check of checkIndex.values()) {
    if (check.status !== 'not-run' || check.receipt !== null) throw new TypeError(`Planned check ${check.id} cannot claim a run or receipt.`);
    refs(check.requirements, `${check.id}.requirements`);
  }
  const releaseIndex = indexUnique(source.releases, 'release');
  for (const target of process.releaseTargets) {
    const release = releaseIndex.get(target.id);
    if (!release || release.status !== 'planned' || release.receipt !== null) throw new TypeError(`Release ${target.id} must remain a planned target with no receipt.`);
    text(release.title, `${release.id}.title`);
    if (!Array.isArray(release.artifactRefs) || release.artifactRefs.length !== target.artifactRefs.length || target.artifactRefs.some(id => !release.artifactRefs.includes(id)) || release.artifactRefs.some(id => !artifactIndex.has(id))) throw new TypeError(`Release ${target.id} must reference its declared planned artifacts.`);
  }
  if (releaseIndex.size !== process.releaseTargets.length) throw new TypeError('A planned release must match a declared lifecycle release target.');
  const gates = process.lifecycle.map(stage => ({ ...structuredClone(stage.gate), stageId: stage.id }));
  const gateIndex = indexUnique(gates, 'gate');
  const expectedGateRelations = new Set();
  const relationKey = (gateId, successor) => `${gateId}:${successor?.kind}:${successor?.id}`;
  for (const gate of gates) {
    for (const id of gate.evidenceRefs) if (!artifactIndex.has(id)) throw new ReferenceError(`Gate ${gate.id} references unknown evidence ${id}.`);
    for (const condition of gate.conditions) if (condition.predicate === 'all-required-checks-passed') {
      if (condition.checkRefs.length !== checkIndex.size || condition.checkRefs.some(id => !checkIndex.has(id))) throw new ReferenceError(`Gate ${gate.id} must name every required acceptance check exactly once.`);
    }
    for (const successor of gate.protectedSuccessors) expectedGateRelations.add(relationKey(gate.id, successor));
  }
  const seenGateRelations = new Set();
  const gateDependencies = list(source.gateDependencies, 'gate dependencies').map(relation => {
    const gate = gateIndex.get(relation.gateId), successor = relation.successor;
    if (!gate) throw new ReferenceError(`Unknown planned gate ${relation.gateId}.`);
    if (successor?.kind === 'task' ? !taskIndex.has(successor.id) : successor?.kind !== 'release' || !releaseIndex.has(successor.id)) throw new ReferenceError(`Gate ${gate.id} has an unknown successor.`);
    const key = relationKey(gate.id, successor);
    if (!expectedGateRelations.has(key) || seenGateRelations.has(key)) throw new TypeError(`Gate ${gate.id} successor relation must match the lifecycle plan exactly once.`);
    if (relation.requiredOutcome !== gate.releasePolicy.requiredOutcome) throw new TypeError(`Gate ${gate.id} requires its declared satisfied outcome.`);
    if (relation.status !== 'planned' || relation.observedResult !== null) throw new TypeError(`Gate relation ${gate.id} must remain planned with no observed outcome.`);
    seenGateRelations.add(key);
    return { ...structuredClone(relation), id: key };
  });
  if (seenGateRelations.size !== expectedGateRelations.size) throw new TypeError('Every planned gate must protect its declared task or release successor.');
  for (const version of indexUnique(source.versions, 'version').values()) {
    if (version.productionRelease !== false || !['current-authored-target', 'planned'].includes(version.status)) throw new TypeError(`Authored version ${version.id} cannot claim a production release.`);
  }
  const nodes = [...taskIndex.values()].map(task => ({ ...structuredClone(task), depth: depth.get(task.id) }));
  return {
    snapshot: source.snapshot, application: source.application, provenance: structuredClone(provenance), process,
    nodes, edges, topologicalOrder, requirements, requirementsById,
    artifacts: structuredClone(source.artifacts), phases: structuredClone(source.phases),
    checks: structuredClone(source.checks), versions: structuredClone(source.versions),
    gates, gateDependencies, releases: structuredClone(source.releases),
    counts: {
      tasks: nodes.length, nodes: nodes.length, edges: edges.length, dependencies: edges.length,
      artifactDependencies: edges.reduce((sum, edge) => sum + edge.artifactIds.length, 0),
      artifacts: artifactIndex.size, phases: phaseIndex.size, checks: source.checks.length,
      gates: gates.length, gateDependencies: gateDependencies.length,
      requirementBindings: new Set(nodes.flatMap(node => [...node.requirements, ...node.acceptance])).size,
      planned: nodes.length, completed: 0,
    },
  };
}

export function getBuildTaskDetails(graph, id) {
  const node = graph.nodes.find(task => task.id === id);
  if (!node) return null;
  const incoming = graph.edges.filter(edge => edge.to === id);
  const outgoing = graph.edges.filter(edge => edge.from === id);
  return {
    ...node, incoming, outgoing,
    predecessors: incoming.map(edge => graph.nodes.find(task => task.id === edge.from)),
    successors: outgoing.map(edge => graph.nodes.find(task => task.id === edge.to)),
    inputArtifacts: node.inputs.map(artifactId => graph.artifacts.find(artifact => artifact.id === artifactId)),
    outputArtifacts: node.outputs.map(artifactId => graph.artifacts.find(artifact => artifact.id === artifactId)),
    requirementDetails: node.requirements.map(requirementId => graph.requirementsById[requirementId]),
    acceptanceDetails: node.acceptance.map(requirementId => graph.requirementsById[requirementId]),
    incomingGates: graph.gateDependencies.filter(relation => relation.successor.kind === 'task' && relation.successor.id === id).map(relation => graph.gates.find(gate => gate.id === relation.gateId)),
  };
}
