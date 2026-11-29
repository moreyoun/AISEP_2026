import { buildPlanSource } from './build-plan-source.js';
import { buildTaskGraph, getBuildTaskDetails } from './build-plan-model.js';
import { initProcessPlan, processSteps } from './process-plan-view.js';
import {
  projectDevelopmentTaskConnections, developmentTaskConnectionPath,
  developmentTaskNeighborhood, navigateDevelopmentTaskGraph,
} from '../../studio/task-graph-layout.js';

let instance = 0;
const list = value => Array.isArray(value) ? value : [];
const phaseLabels = { foundation: 'Foundation', services: 'Services', interface: 'Interfaces', integration: 'Assembly', verification: 'Verification', delivery: 'Local delivery' };
const phases = Object.keys(phaseLabels);
const node = (tag, className = '', text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = String(text);
  return element;
};
const svgNode = (tag, attributes = {}) => {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  return element;
};
const button = (text, action, className = 'proposal-dsl__tool', label = text) => {
  const element = node('button', className, text); element.type = 'button'; element.setAttribute('aria-label', label);
  element.addEventListener('click', action); return element;
};
const textOf = value => typeof value === 'string' ? value : value?.label || value?.title || value?.name || value?.id || '';

/** Authored engineering plan only. Display controls do not execute tasks. */
export function initBuildPlan(root, { source = buildPlanSource, onRequirement, initialTab = 'tasks', initialStep = 'project' } = {}) {
  if (!root || typeof root.replaceChildren !== 'function') throw new TypeError('A Build mount is required.');
  const built = buildTaskGraph(source);
  const graph = { ...built, edges: built.edges.map(edge => ({ ...edge, source: edge.source || edge.from, target: edge.target || edge.to })) };
  const id = `build-plan-${++instance}`;
  const expanded = new Set();
  const byId = new Map(graph.nodes.map(entry => [entry.id, entry]));
  const abort = new AbortController();
  const priorOverflow = document.body.style.overflow;
  let pinned = '', hovered = '', focused = '', activeTab = initialTab, fullscreen = false, zoom = .8;
  let layout, positions, cardControls = new Map(), edgeControls = [], resizeObserver;
  let visibleNodes = [], graphWidth = 1, graphHeight = 1;
  let detailKey = '', inspectedId = '', suppressHoverUntilMove = false;
  root.classList.add('build-plan', 'proposal-dsl'); root.replaceChildren();

  const header = node('header', 'build-plan__header');
  const heading = node('div', 'build-plan__heading');
  heading.append(node('h1', '', 'Build'), node('span', 'build-plan__basis', 'S3'), node('span', 'build-plan__status', 'Planned'));
  const tabs = node('div', 'proposal-dsl__tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Build views');
  const panels = new Map(), tabButtons = new Map();
  function setTab(name) {
    activeTab = name;
    for (const [key, panel] of panels) panel.hidden = key !== name;
    for (const [key, control] of tabButtons) { control.setAttribute('aria-selected', String(key === name)); control.tabIndex = key === name ? 0 : -1; }
  }
  for (const [key, title] of [['process', 'Process'], ['tasks', 'Tasks'], ['checks', 'Checks'], ['versions', 'Versions']]) {
    const panel = node('section', `build-plan__panel build-plan__panel--${key}`);
    panel.id = `${id}-${key}`; panel.setAttribute('role', 'tabpanel'); panel.hidden = key !== activeTab;
    const control = button(title, () => setTab(key), 'proposal-dsl__tab');
    control.id = `${id}-tab-${key}`; control.setAttribute('role', 'tab'); control.setAttribute('aria-selected', String(key === activeTab));
    control.setAttribute('aria-controls', panel.id); control.tabIndex = key === activeTab ? 0 : -1; panel.setAttribute('aria-labelledby', control.id);
    tabs.append(control); panels.set(key, panel); tabButtons.set(key, control);
  }
  tabs.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault(); const keys = [...panels.keys()], index = keys.indexOf(activeTab);
    const key = event.key === 'Home' ? keys[0] : event.key === 'End' ? keys.at(-1) : keys[(index + (event.key === 'ArrowRight' ? 1 : -1) + keys.length) % keys.length];
    setTab(key); tabButtons.get(key).focus();
  });
  header.append(heading, tabs); root.append(header, ...panels.values());

  const taskPanel = panels.get('tasks');
  const summary = node('p', 'build-plan__summary', `${graph.nodes.length} tasks · ${graph.edges.length} dependency relations · ${graph.gates.length} planned gates`);
  const toolbar = node('div', 'build-plan__toolbar');
  const viewTools = node('div', 'build-plan__tools');
  const overviewButton = button('Overview', () => { expanded.clear(); clearSelection(); renderGraph(); }, 'proposal-dsl__tool');
  const allButton = button('All tasks', () => { phases.forEach(phase => expanded.add(phase)); renderGraph(); }, 'proposal-dsl__tool');
  viewTools.append(overviewButton, allButton);
  const zoomTools = node('div', 'proposal-dsl__zoom'); zoomTools.setAttribute('role', 'group'); zoomTools.setAttribute('aria-label', 'Task graph zoom');
  const zoomLabel = node('span', 'proposal-dsl__zoom-label', '80%');
  const viewport = node('div', 'build-plan__viewport proposal-dsl__viewport'); viewport.tabIndex = 0; viewport.setAttribute('aria-label', 'Task dependency graph');
  const spacer = node('div', 'proposal-dsl__wrap');
  const world = node('div', 'proposal-dsl__world'); spacer.append(world); viewport.append(spacer);
  const expandButton = button('Expand', () => setFullscreen(!fullscreen), 'proposal-dsl__tool', 'Expand task graph');
  expandButton.setAttribute('aria-expanded', 'false');
  function setScale(value) {
    zoom = Math.max(.3, Math.min(1.6, value)); world.style.transform = `scale(${zoom})`;
    spacer.style.width = `${graphWidth * zoom}px`; spacer.style.height = `${graphHeight * zoom}px`;
    zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
  }
  zoomTools.append(button('−', () => setScale(zoom - .1), 'proposal-dsl__tool', 'Zoom out task graph'), zoomLabel,
    button('+', () => setScale(zoom + .1), 'proposal-dsl__tool', 'Zoom in task graph'),
    button('Fit', () => setScale(Math.min((viewport.clientWidth - 12) / graphWidth, (viewport.clientHeight - 12) / graphHeight))), expandButton);
  toolbar.append(viewTools, zoomTools);
  const inspector = node('section', 'build-plan__inspector'); inspector.id = `${id}-details`; inspector.setAttribute('aria-label', 'Task details');
  const processTrail = node('nav', 'process-plan__trail'); processTrail.setAttribute('aria-label', 'Inputs to the task plan');
  for (const [key, label] of processSteps) processTrail.append(button(label, () => { setTab('process'); processView.showStep(key); }, 'build-plan__link'));
  processTrail.append(node('span', '', '→ Dependencies'));
  taskPanel.append(processTrail, summary, toolbar, viewport, inspector);

  const artifactArray = Array.isArray(graph.artifacts) ? graph.artifacts : Object.values(graph.artifacts || {});
  const artifactsById = new Map(artifactArray.map(entry => [entry.id, entry]));
  const artifactName = value => { const key = typeof value === 'string' ? value : value?.artifactId || value?.id; return textOf(artifactsById.get(key)) || textOf(value); };
  function appendList(parent, values, labelOf = textOf) {
    const items = node('ul', 'build-plan__list');
    for (const value of list(values)) items.append(node('li', '', labelOf(value)));
    if (items.childNodes.length) parent.append(items); else parent.append(node('p', 'build-plan__muted', 'None'));
  }
  function disclosure(title, open = false) {
    const detail = node('details', 'build-plan__detail'); detail.open = open; detail.append(node('summary', '', title)); return detail;
  }
  function requirementControl(requirement) {
    const requirementId = typeof requirement === 'string' ? requirement : requirement.id;
    const declaration = graph.requirementsById?.[requirementId];
    const title = declaration?.title || declaration?.label || requirementId;
    const control = button('', () => onRequirement?.(requirementId), 'build-plan__link build-plan__requirement-link', `Inspect ${title}`);
    control.append(node('span', '', title));
    if (title !== requirementId) control.append(node('span', 'build-plan__requirement-id', requirementId));
    if (declaration?.summary) control.title = declaration.summary;
    return control;
  }
  function dependencyDetails(taskId, incoming) {
    const group = disclosure(incoming ? 'Predecessors' : 'Successors', true);
    const edges = graph.edges.filter(edge => edge[incoming ? 'target' : 'source'] === taskId);
    for (const edge of edges) {
      const other = byId.get(edge[incoming ? 'source' : 'target']);
      const row = node('div', 'build-plan__dependency');
      row.append(button(other ? `${other.id} · ${other.title}` : edge[incoming ? 'source' : 'target'], () => locateTask(other?.id), 'build-plan__link'));
      const reasons = list(edge.reasons).length ? edge.reasons : edge.reason ? [edge.reason] : [];
      for (const reason of reasons) row.append(node('p', '', typeof reason === 'string' ? reason : reason.reason || reason.description || textOf(reason)));
      appendList(row, edge.artifactIds || edge.artifacts, artifactName); group.append(row);
    }
    if (!edges.length) group.append(node('p', 'build-plan__muted', incoming ? 'No predecessor tasks.' : 'No successor tasks.'));
    return group;
  }
  function renderDetails(selectedId) {
    const key = `${selectedId}:${pinned === selectedId}`; if (detailKey === key) return; detailKey = key;
    const scroll = inspectedId === selectedId ? inspector.scrollTop : 0; inspectedId = selectedId; inspector.replaceChildren();
    const task = byId.get(selectedId);
    const phase = selectedId.startsWith('phase.') ? selectedId.slice(6) : '';
    if (phase) {
      inspector.append(node('h2', '', phaseLabels[phase] || phase));
      const members = graph.nodes.filter(entry => entry.phase === phase);
      inspector.append(node('p', 'build-plan__muted', `${members.length} planned tasks`));
      const group = node('div', 'build-plan__task-links');
      for (const member of members) group.append(button(`${member.id} · ${member.title}`, () => locateTask(member.id), 'build-plan__link'));
      inspector.append(group);
    } else if (task) {
      const complete = getBuildTaskDetails(graph, task.id) || task;
      const title = node('div', 'build-plan__detail-title');
      title.append(node('span', 'build-plan__task-id', task.id), node('h2', '', task.title));
      if (pinned === task.id) title.append(node('span', 'build-plan__muted', 'Pinned'));
      inspector.append(title, node('p', 'build-plan__detail-summary', task.summary || complete.summary || ''), node('span', 'build-plan__status', 'Planned'));
      inspector.append(node('p', 'build-plan__capability', `Capability · ${task.ownerHint}`));
      if (complete.incomingGates.length) {
        const gates = disclosure('Required gates', true);
        for (const gate of complete.incomingGates) {
          const row = node('div', 'build-plan__dependency');
          row.append(button(gate.title, () => { setTab('process'); processView.showStep('lifecycle'); }, 'build-plan__link'));
          for (const condition of gate.conditions) row.append(node('p', '', condition.description));
          row.append(node('p', '', 'Planned · missing or failed evidence blocks this task.'));
          gates.append(row);
        }
        inspector.append(gates);
      }
      const requirements = disclosure(`Requirements · ${list(task.requirements).length}`);
      const refs = node('div', 'build-plan__requirement-links'); list(task.requirements).forEach(value => refs.append(requirementControl(value))); requirements.append(refs);
      const inputs = disclosure(`Inputs · ${list(task.inputs).length}`); appendList(inputs, task.inputs, artifactName);
      const outputs = disclosure(`Outputs · ${list(task.outputs).length}`); appendList(outputs, task.outputs, artifactName);
      const acceptance = disclosure('Acceptance');
      const acceptanceLinks = node('div', 'build-plan__requirement-links');
      for (const value of list(task.acceptance)) acceptanceLinks.append(requirementControl(value));
      acceptance.append(acceptanceLinks);
      inspector.append(requirements, inputs, outputs, acceptance, dependencyDetails(task.id, true), dependencyDetails(task.id, false));
    } else {
      inspector.append(node('h2', '', 'From requirements to software'), node('p', 'build-plan__detail-summary', 'The plan binds S3 requirements to implementation artifacts, acceptance checks and a runnable local application.'));
      const totals = node('dl', 'build-plan__totals');
      for (const [label, value] of [['Tasks', graph.nodes.length], ['Dependencies', graph.edges.length], ['Phases', phases.filter(phase => graph.nodes.some(task => task.phase === phase)).length]]) {
        const cell = node('div'); cell.append(node('dt', '', label), node('dd', '', value)); totals.append(cell);
      }
      inspector.append(totals);
      const provenance = disclosure('Plan basis');
      provenance.append(node('p', '', 'Authored implementation plan for the current S3 target. Tasks and checks have not run. A task is a deliverable definition, not a recorded Harness invocation.'));
      provenance.append(node('p', '', 'The application includes persistent storage, separate accounts and server-enforced review and delivery rules. Supplied hardware and functional results remain upstream inputs.'));
      inspector.append(provenance);
    }
    inspector.scrollTop = scroll;
  }
  function activeSelection() { return hovered || focused || pinned; }
  function updateSelection() {
    const selected = activeSelection();
    const selectedPosition = positions?.get(selected);
    const members = new Set(selectedPosition?.memberIds || (selected ? [selected] : []));
    const related = new Set([...members].flatMap(taskId => developmentTaskNeighborhood(graph, taskId).related));
    for (const [visibleId, { control, position }] of cardControls) {
      const own = position.memberIds || [visibleId];
      control.classList.toggle('is-dim', Boolean(selected) && !own.some(member => related.has(member)));
      control.classList.toggle('is-neighbor', Boolean(selected) && visibleId !== selected && own.some(member => related.has(member)));
      control.setAttribute('aria-pressed', String(Boolean(pinned) && own.includes(pinned)));
    }
    for (const { line, connection } of edgeControls) {
      const direct = connection.edges.some(edge => members.has(edge.source) || members.has(edge.target));
      line.classList.toggle('is-hot', Boolean(selected) && direct); line.classList.toggle('is-dim', Boolean(selected) && !direct);
    }
    inspector.classList.toggle('is-preview', Boolean(selected) && selected !== pinned);
    renderDetails(selected);
  }
  function clearSelection() { pinned = ''; hovered = ''; focused = ''; detailKey = ''; viewport.focus({ preventScroll: true }); updateSelection(); }
  function setFullscreen(value) {
    fullscreen = value; root.classList.toggle('is-expanded', value); document.body.style.overflow = value ? 'hidden' : priorOverflow;
    expandButton.textContent = value ? 'Collapse' : 'Expand'; expandButton.setAttribute('aria-label', value ? 'Collapse task graph' : 'Expand task graph');
    expandButton.setAttribute('aria-expanded', String(value));
    if (!value) expandButton.focus({ preventScroll: true });
  }
  function makeLayout() {
    const groups = phases.map(phase => ({ phase, members: graph.nodes.filter(task => task.phase === phase) })).filter(group => group.members.length);
    const width = 204, height = 120, gapX = 68, gapY = 28, left = 24, top = 66;
    const maximum = Math.max(...groups.map(group => expanded.has(group.phase) ? group.members.length : 1));
    graphWidth = left * 2 + groups.length * width + (groups.length - 1) * gapX;
    graphHeight = top + maximum * (height + gapY) + 16;
    visibleNodes = []; const entries = [];
    groups.forEach((group, column) => {
      const members = expanded.has(group.phase) ? group.members : [{ id: `phase.${group.phase}`, phase: group.phase, title: phaseLabels[group.phase], status: 'planned', memberIds: group.members.map(task => task.id) }];
      members.forEach((entry, row) => {
        visibleNodes.push(entry); entries.push({ id: entry.id, x: left + column * (width + gapX), y: top + row * (height + gapY), width, height, column, row, memberIds: entry.memberIds || [entry.id] });
      });
    });
    return { positions: entries, groups, width: graphWidth, height: graphHeight };
  }
  function renderGraph() {
    layout = makeLayout(); positions = new Map(layout.positions.map(position => [position.id, position]));
    if (hovered && !positions.has(hovered)) hovered = '';
    if (focused && !positions.has(focused)) focused = '';
    root.classList.toggle('is-overview', expanded.size === 0);
    world.replaceChildren(); cardControls = new Map(); edgeControls = [];
    world.style.width = `${graphWidth}px`; world.style.height = `${graphHeight}px`;
    const svg = svgNode('svg', { class: 'proposal-dsl__edges', width: graphWidth, height: graphHeight, 'aria-hidden': 'true' });
    const defs = svgNode('defs'), marker = svgNode('marker', { id: `${id}-arrow`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' });
    marker.append(svgNode('path', { d: 'M 0 0 L 10 5 L 0 10 z', class: 'proposal-dsl__arrow' })); defs.append(marker); svg.append(defs);
    const projected = projectDevelopmentTaskConnections(graph, layout);
    for (const connection of projected.connections) {
      const line = svgNode('path', { class: 'proposal-dsl__edge', d: developmentTaskConnectionPath(positions.get(connection.source), positions.get(connection.target)), 'marker-end': `url(#${id}-arrow)`, 'data-build-source': connection.source, 'data-build-target': connection.target, 'data-build-artifact-count': connection.edges.reduce((total, edge) => total + list(edge.artifactIds).length, 0) });
      const title = svgNode('title'); title.textContent = connection.edges.flatMap(edge => list(edge.artifactIds).map(artifactName)).join('\n'); line.append(title); svg.append(line); edgeControls.push({ line, connection });
    }
    world.append(svg);
    layout.groups.forEach((group, column) => {
      const heading = button(phaseLabels[group.phase], () => { expanded.has(group.phase) ? expanded.delete(group.phase) : expanded.add(group.phase); renderGraph(); }, 'proposal-dsl__lane build-plan__lane', `${expanded.has(group.phase) ? 'Collapse' : 'Expand'} ${phaseLabels[group.phase]} phase`);
      heading.style.left = `${24 + column * 272}px`; heading.style.width = '204px'; heading.setAttribute('aria-expanded', String(expanded.has(group.phase))); world.append(heading);
    });
    for (const entry of visibleNodes) {
      const position = positions.get(entry.id), group = entry.id.startsWith('phase.');
      const control = button('', () => {
        if (group) { expanded.add(entry.phase); hovered = ''; focused = ''; renderGraph(); }
        else { pinned = entry.id; hovered = ''; focused = ''; updateSelection(); }
      }, 'proposal-dsl__card build-plan__card', group ? `Expand ${entry.title}, ${entry.memberIds.length} planned tasks` : `${entry.id} ${entry.title}, planned`);
      control.dataset.buildNode = entry.id; control.setAttribute('aria-controls', inspector.id); control.setAttribute('aria-pressed', String(entry.id === pinned));
      if (group) control.setAttribute('aria-expanded', 'false');
      for (const key of ['left', 'top', 'width', 'height']) control.style[key] = `${position[{ left: 'x', top: 'y', width: 'width', height: 'height' }[key]]}px`;
      control.append(node('span', 'proposal-dsl__kind is-state', group ? 'Phase' : entry.id), node('strong', 'proposal-dsl__node-name', entry.title), node('span', 'proposal-dsl__node-subtitle', group ? `${entry.memberIds.length} planned tasks` : 'Planned'));
      control.addEventListener('pointerenter', () => { if (suppressHoverUntilMove) return; hovered = entry.id; updateSelection(); });
      control.addEventListener('pointerleave', () => { hovered = ''; updateSelection(); });
      control.addEventListener('focus', () => { focused = entry.id; updateSelection(); });
      control.addEventListener('blur', () => { focused = ''; updateSelection(); });
      control.addEventListener('keydown', event => {
        const next = navigateDevelopmentTaskGraph(layout, entry.id, event.key);
        if (next) { event.preventDefault(); cardControls.get(next)?.control.focus({ preventScroll: true }); }
      });
      cardControls.set(entry.id, { control, position }); world.append(control);
    }
    overviewButton.setAttribute('aria-pressed', String(expanded.size === 0)); allButton.setAttribute('aria-pressed', String(expanded.size === layout.groups.length));
    setScale(zoom); updateSelection();
  }
  function locateTask(taskId) {
    const task = byId.get(taskId); if (!task) return false;
    // Scrolling can place a different card under a stationary pointer. Only an
    // actual pointer movement may replace the task explicitly located here.
    suppressHoverUntilMove = true;
    setTab('tasks'); expanded.add(task.phase); pinned = taskId; hovered = ''; focused = ''; renderGraph();
    const position = positions.get(taskId);
    viewport.scrollLeft = Math.max(0, position.x * zoom - 30); viewport.scrollTop = Math.max(0, position.y * zoom - 30);
    cardControls.get(taskId)?.control.focus({ preventScroll: true }); return true;
  }
  viewport.addEventListener('pointermove', event => {
    if (!suppressHoverUntilMove) return;
    suppressHoverUntilMove = false;
    const control = event.target instanceof Element ? event.target.closest('[data-build-node]') : null;
    hovered = control && world.contains(control) ? control.dataset.buildNode : '';
    updateSelection();
  });
  viewport.addEventListener('click', event => { if ([viewport, spacer, world].includes(event.target) || event.target instanceof SVGElement) clearSelection(); });
  root.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); clearSelection(); if (fullscreen) setFullscreen(false); } }, { signal: abort.signal });

  const checksPanel = panels.get('checks');
  checksPanel.append(node('h2', '', 'Acceptance checks'), node('p', 'build-plan__muted', 'Not run'));
  for (const check of list(graph.checks)) {
    const row = node('section', 'build-plan__check');
    row.append(node('h3', '', textOf(check)), node('span', 'build-plan__status', 'Not run'));
    if (check.description || check.summary) row.append(node('p', '', check.description || check.summary));
    if (list(check.requirements).length) { const refs = node('div', 'build-plan__requirement-links'); check.requirements.forEach(value => refs.append(requirementControl(value))); row.append(refs); }
    const expected = check.acceptance || check.expected || check.conditions;
    if (list(expected).length) { const details = disclosure('Expected result'); appendList(details, expected); row.append(details); }
    checksPanel.append(row);
  }
  const versionsPanel = panels.get('versions');
  versionsPanel.append(node('h2', '', 'Version basis'));
  const versionList = node('dl', 'build-plan__version-list');
  for (const [label, value] of [['Requirements', 'S3 · current authored target'], ['Task definitions', 'Planned · linked to S3'], ['Generation run', 'Not started'], ['Application build', 'Not available'], ['Local deployment', 'Not available']]) {
    const row = node('div'); row.append(node('dt', '', label), node('dd', '', value)); versionList.append(row);
  }
  versionsPanel.append(versionList);
  const basis = disclosure('Source and execution boundary');
  basis.append(node('p', '', 'This plan is a directly authored presentation artifact. It does not compile native DSL, call a model, schedule Harness runs, verify generated code or publish a deployed application.'));
  basis.append(node('p', '', 'The historical r10/r11 requirement anchors remain separate from authored S2/S3 story labels. No execution or delivery receipt is created by inspecting this view.'));
  versionsPanel.append(basis);
  const processView = initProcessPlan(panels.get('process'), { plan: graph.process, graph, initialStep, onRequirement,
    onTask: locateTask, onDependencies: () => setTab('tasks') });
  renderGraph(); setTab(activeTab);
  if (typeof ResizeObserver === 'function') { resizeObserver = new ResizeObserver(() => setScale(zoom)); resizeObserver.observe(viewport); }
  return { locateTask, graph, showTasks() { setTab('tasks'); }, showProcess(step) { setTab('process'); processView.showStep(step); }, destroy() { abort.abort(); resizeObserver?.disconnect(); document.body.style.overflow = priorOverflow; root.classList.remove('is-expanded'); root.replaceChildren(); } };
}
