import { validateProcessPlan } from './process-plan-model.js';

export const processSteps = [
  ['project', 'Project', '10a-project-analysis.html'], ['method', 'Method', '10b-method-selection.html'],
  ['lifecycle', 'Lifecycle', '10c-lifecycle.html'], ['decomposition', 'Decomposition', '10d-task-decomposition.html'],
];
const el = (tag, className = '', text) => {
  const n = document.createElement(tag); if (className) n.className = className;
  if (text !== undefined) n.textContent = text; return n;
};

export function initProcessPlan(root, { plan = validateProcessPlan(), graph, initialStep = 'project', onRequirement, onTask, onDependencies } = {}) {
  const nav = el('nav', 'process-plan__steps'); nav.setAttribute('aria-label', 'Planning steps');
  const content = el('article', 'process-plan__document');
  const buttons = new Map();
  const artifacts = new Map(graph.artifacts.map(a => [a.id, a.title]));
  const checks = new Map(graph.checks.map(check => [check.id, check.title]));
  const name = id => artifacts.get(id) || id;
  const link = (text, fn) => {
    const n = el('button', 'build-plan__link', text); n.type = 'button'; n.addEventListener('click', fn); return n;
  };
  const requirement = id => link(graph.requirementsById[id]?.title || id, () => onRequirement?.(id));
  const refs = (ids, fn = name) => {
    const list = el('ul', 'process-plan__list'); for (const id of ids) list.append(el('li', '', fn(id))); return list;
  };
  function section(title, copy) {
    const n = el('section', 'process-plan__section'); n.append(el('h2', '', title));
    if (copy) n.append(el('p', '', copy)); content.append(n); return n;
  }
  function table(headers, rows) {
    const wrap = el('div', 'process-plan__table-wrap'), t = el('table', 'process-plan__table');
    const head = el('thead'), tr = el('tr'); headers.forEach(h => tr.append(el('th', '', h))); head.append(tr);
    const body = el('tbody'); for (const cells of rows) {
      const row = el('tr'); cells.forEach(value => { const td = el('td'); if (value instanceof Node) td.append(value); else td.textContent = value; row.append(td); }); body.append(row);
    }
    t.append(head, body); wrap.append(t); return wrap;
  }
  function showStep(step) {
    if (!processSteps.some(([key]) => key === step)) step = 'project';
    root.dataset.processStep = step; content.replaceChildren();
    for (const [key, control] of buttons) control.setAttribute('aria-current', key === step ? 'step' : 'false');
    const titles = { project: 'Project characterization', method: 'Method selection', lifecycle: 'Lifecycle and review gates', decomposition: 'Task decomposition' };
    const header = el('header', 'process-plan__heading');
    header.append(el('p', 'process-plan__eyebrow', `S3 · ${processSteps.findIndex(([key]) => key === step) + 1} of 4`), el('h1', '', titles[step])); content.append(header);
    if (step === 'project') {
      const s = section('Galaxy Inspection', 'Receive the existing diagnostic agent’s records, inspect iPhone appearance, and deliver each supported result after human review.');
      s.append(table(['Characteristic', 'Project evidence', 'Planning consequence'], plan.profile.map(fact => {
        const evidence = el('div'); evidence.append(el('strong', '', fact.value), requirement(fact.evidence));
        return [fact.label, evidence, fact.consequence];
      })));
      section('Engineering priorities', 'Protect the evidence basis, independent judgments and saved history first. Keep hardware collection upstream. A pending peer phone must not block an eligible phone’s delivery.');
    } else if (step === 'method') {
      section('Selected approach', plan.selectedMethod.name).append(el('p', '', plan.selectedMethod.summary));
      const rationale = section('Why it fits this project');
      for (const reason of plan.selectedMethod.rationale) {
        const fact = plan.profile.find(f => f.id === reason.profileRef), row = el('div', 'process-plan__reason');
        row.append(el('h3', '', fact.value), el('p', '', reason.reason), requirement(fact.evidence)); rationale.append(row);
      }
      section('Alternatives considered').append(table(['Approach', 'Benefit', 'Trade-off'], plan.methods.map(method => [method.name + (method.selected ? ' · Selected' : ''), method.strengths, method.limitation])));
    } else if (step === 'lifecycle') {
      section('From contracts to local release', 'Each stage declares its inputs, deliverables and completion gate. Task dependencies determine which deliverables can proceed independently; stages do not impose an extra all-to-all task order.');
      plan.lifecycle.forEach((stage, index) => {
        const s = section(`${String(index + 1).padStart(2, '0')}  ${stage.title}`);
        const pairs = el('div', 'process-plan__io');
        for (const [label, ids] of [['Inputs', stage.inputs], ['Outputs', stage.outputs]]) { const col = el('div'); col.append(el('h3', '', label), refs(ids)); pairs.append(col); }
        const gate = el('div', 'process-plan__gate');
        gate.dataset.plannedGate = stage.gate.id;
        gate.append(el('h3', '', stage.gate.title), el('span', 'build-plan__status', 'Gate planned'), refs(stage.gate.criteria, value => value));
        gate.append(el('h3', '', 'Required evidence'), refs(stage.gate.evidenceRefs));
        for (const condition of stage.gate.conditions) {
          gate.append(el('h3', '', 'Release condition'), el('p', '', condition.description));
          if (condition.checkRefs?.length) gate.append(refs(condition.checkRefs, id => checks.get(id) || id));
        }
        gate.append(el('h3', '', 'Protects'));
        const protectedLinks = el('div', 'process-plan__task-links');
        for (const target of stage.gate.protectedSuccessors) {
          if (target.kind === 'task') protectedLinks.append(link(`${target.id} · ${graph.nodes.find(task => task.id === target.id).title}`, () => onTask?.(target.id)));
          else protectedLinks.append(el('span', '', plan.releaseTargets.find(release => release.id === target.id).title));
        }
        gate.append(protectedLinks, el('p', 'process-plan__gate-policy', 'Missing evidence or an unsatisfied condition blocks this successor. No gate decision or observed outcome is recorded.'));
        const tasks = el('div', 'process-plan__task-links'); stage.taskIds.forEach(id => tasks.append(link(`${id} · ${graph.nodes.find(t => t.id === id).title}`, () => onTask?.(id))));
        s.append(pairs, gate, tasks);
      });
    } else {
      section('Inputs to decomposition').append(refs(plan.decomposition.inputs));
      section('Deliverable boundary', plan.decomposition.granularity);
      section('Requirements become engineering outcomes').append(table(['Requirement concern', 'Tasks', 'Deliverable'], plan.decomposition.mapping.map(mapping => {
        const concern = el('div'); concern.append(el('strong', '', mapping.concern)); mapping.requirementRefs.forEach(id => concern.append(requirement(id)));
        const tasks = el('div', 'process-plan__task-links'); mapping.tasks.forEach(id => tasks.append(link(id, () => onTask?.(id))));
        return [concern, tasks, mapping.outcome];
      })));
      section('Task contract').append(table(['Field', 'Meaning'], [
        ['Identity and stage', 'Stable task ID and lifecycle stage'], ['Requirement basis', 'Exact S3 objects and acceptance obligations'],
        ['Inputs and outputs', 'Required artifacts and one coherent deliverable'], ['Execution capability', 'The kind of engineering work needed; no actual agent assignment'],
        ['Dependency hints', 'Producers required by deliverable inputs; resolver checks follow'],
      ]));
      section('Dependency resolution', plan.decomposition.dependencyPolicy).append(link(`Inspect ${graph.nodes.length} tasks and ${graph.edges.length} dependency relations`, () => onDependencies?.()));
    }
    const footer = el('p', 'process-plan__provenance', 'Authored planning artifact · no model selection run, implementation or acceptance execution recorded.');
    content.append(footer);
  }
  for (const [key, label] of processSteps) { const control = link(label, () => showStep(key)); control.className = 'process-plan__step'; nav.append(control); buttons.set(key, control); }
  root.classList.add('process-plan'); root.replaceChildren(nav, content); showStep(initialStep);
  return { showStep };
}
