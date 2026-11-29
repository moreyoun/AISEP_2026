import { proposalDslSource } from './proposal-dsl-source.js';
import { buildProposalDslGraph } from './proposal-dsl-model.js';

const laneDefinitions = [
  { label: 'Actors and sources', sections: ['roles', 'sources'] },
  { label: 'Typed state', sections: ['state'] },
  { label: 'Commands and queries', sections: ['commands', 'queries'] },
  { label: 'Rules and quality', sections: ['invariants', 'qualities'] },
  { label: 'Acceptance and scenarios', sections: ['acceptance', 'scenarios'] },
  { label: 'Presentation', sections: ['presentation'] },
];
const kindLabels = { roles: 'Role', sources: 'Source', state: 'State', commands: 'Command', queries: 'Query', invariants: 'Invariant', qualities: 'Quality', acceptance: 'Acceptance', scenarios: 'Scenario', presentation: 'Presentation' };
const relationLabels = { authorizes: 'Authorizes', provides: 'Provides input', reads: 'Reads', writes: 'Writes', constrains: 'Constrains', measures: 'Measures', covers: 'Covers', verifiedBy: 'Verified by', calls: 'Calls', binds: 'Binds to', cites: 'Cites', typeUses: 'References' };
const incomingRelationLabels = { authorizes: 'Authorized by', provides: 'Input provided by', reads: 'Read by', writes: 'Written by', constrains: 'Constrained by', measures: 'Measured by', covers: 'Covered by', verifiedBy: 'Verifies', calls: 'Called by', binds: 'Bound by', cites: 'Cited by', typeUses: 'Referenced by' };
const geometry = { cardWidth: 236, cardHeight: 180, laneGap: 90, rowGap: 28, left: 24, top: 62 };
let instanceCount = 0;

function el(tag, className = '', value) {
  const result = document.createElement(tag);
  if (className) result.className = className;
  if (value !== undefined) result.textContent = String(value);
  return result;
}
function svgEl(tag, attrs) {
  const result = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attrs || {}).forEach(([key, value]) => result.setAttribute(key, String(value)));
  return result;
}
function button(label, className, onClick, accessibleLabel = label) {
  const result = el('button', className, label);
  result.type = 'button'; result.setAttribute('aria-label', accessibleLabel);
  result.addEventListener('click', onClick);
  return result;
}
function readableKey(value) {
  return value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').replace(/^./, letter => letter.toUpperCase());
}

/** Keep retained objects in their original lane positions; additions follow them. */
export function orderProposalDslLaneNodes(nodes, changes = null, nodeOrder = null) {
  if (nodeOrder) {
    const positions = new Map(nodeOrder.map((id, index) => [id, index]));
    return [...nodes].sort((left, right) => (positions.get(left.id) ?? Infinity) - (positions.get(right.id) ?? Infinity));
  }
  return changes ? [...nodes].sort((left, right) => Number(changes[left.id] === 'Added') - Number(changes[right.id] === 'Added')) : nodes;
}

/** Complete authored definition. No compiler, model or production service is called. */
export function initProposalDsl(root, { source = proposalDslSource, changes = null, nodeOrder = null } = {}) {
  if (!(root instanceof Element)) throw new TypeError('Mount the proposal DSL in a DOM element.');
  const model = buildProposalDslGraph(source);
  const snapshot = source.snapshot || 'DSL';
  const changeStatus = id => changes?.[id] || 'Unchanged';
  const changeBadge = id => el('span', `proposal-dsl__change-status is-${changeStatus(id).toLowerCase()}`, changeStatus(id));
  const instanceId = `proposal-dsl-${++instanceCount}`;
  const nodesById = new Map(model.nodes.map(node => [node.id, node]));
  const categories = model.categories;
  const activeCategories = new Set(categories.map(category => category.key));
  const cards = new Map();
  const paths = [];
  let layout = new Map();
  let visibleNodes = [];
  let visibleEdges = [];
  let graphWidth = 1, graphHeight = 1, scale = .75;
  let pinnedId = '', hoverId = '', focusId = '', shownDetail = null;
  let expanded = false;
  let activeTab = 'graph';
  const abort = new AbortController();
  const priorBodyOverflow = document.body.style.overflow;
  root.classList.add('proposal-dsl'); root.replaceChildren();

  const header = el('div', 'proposal-dsl__header');
  const tabs = el('div', 'proposal-dsl__tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'DSL views');
  const graphPanel = el('section', 'proposal-dsl__graph-panel');
  const sourcePanel = el('section', 'proposal-dsl__source-panel');
  graphPanel.id = `${instanceId}-graph`; sourcePanel.id = `${instanceId}-source`;
  graphPanel.setAttribute('role', 'tabpanel'); sourcePanel.setAttribute('role', 'tabpanel'); sourcePanel.hidden = true;
  const tabButtons = new Map();
  function switchTab(name) {
    activeTab = name;
    tabButtons.forEach((tab, key) => { tab.setAttribute('aria-selected', String(key === name)); tab.tabIndex = key === name ? 0 : -1; });
    graphPanel.hidden = name !== 'graph'; sourcePanel.hidden = name !== 'source';
  }
  for (const [key, label] of [['graph', 'Graph'], ['source', 'Source']]) {
    const tab = button(label, 'proposal-dsl__tab', () => switchTab(key));
    tab.id = `${instanceId}-tab-${key}`; tab.setAttribute('role', 'tab'); tab.setAttribute('aria-controls', `${instanceId}-${key}`);
    tab.setAttribute('aria-selected', String(key === 'graph')); tab.tabIndex = key === 'graph' ? 0 : -1;
    (key === 'graph' ? graphPanel : sourcePanel).setAttribute('aria-labelledby', tab.id);
    tabButtons.set(key, tab); tabs.append(tab);
  }
  tabs.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const key = event.key === 'Home' ? 'graph' : event.key === 'End' ? 'source' : activeTab === 'graph' ? 'source' : 'graph';
    switchTab(key); tabButtons.get(key).focus();
  });
  const note = el('p', 'proposal-dsl__projection-note', `${snapshot} · ${model.counts.coreCategories} semantic categories`);
  note.title = 'Authored target definition. Not compiled native RDL or an observed model run.';
  const expandButton = button('Expand', 'proposal-dsl__tool', () => setExpanded(!expanded), 'Expand DSL');
  expandButton.setAttribute('aria-expanded', 'false');
  const headerTools = el('div', 'proposal-dsl__header-tools'); headerTools.append(note, expandButton); header.append(tabs, headerTools);

  const categoryBar = el('div', 'proposal-dsl__categories'); categoryBar.setAttribute('role', 'group'); categoryBar.setAttribute('aria-label', 'Semantic categories');
  const categoryButtons = new Map();
  for (const category of categories) {
    const count = model.nodes.filter(node => node.category === category.key).length;
    const categoryButton = button('', 'proposal-dsl__category', () => {
      if (activeCategories.has(category.key)) activeCategories.delete(category.key); else activeCategories.add(category.key);
      categoryButtons.forEach((entry, key) => entry.setAttribute('aria-pressed', String(activeCategories.has(key))));
      renderGraph();
    }, `${category.key} ${category.label}, ${count} objects`);
    categoryButton.setAttribute('aria-pressed', 'true');
    categoryButton.append(el('span', 'proposal-dsl__category-key', category.key), el('span', '', category.label), el('span', 'proposal-dsl__category-count', count));
    categoryButtons.set(category.key, categoryButton); categoryBar.append(categoryButton);
  }
  const showAll = button('Show all', 'proposal-dsl__tool', () => {
    categories.forEach(category => activeCategories.add(category.key)); categoryButtons.forEach(entry => entry.setAttribute('aria-pressed', 'true')); renderGraph();
  });
  categoryBar.append(showAll);

  const toolbar = el('div', 'proposal-dsl__toolbar');
  const find = el('div', 'proposal-dsl__find');
  const searchLabel = el('label', 'visually-hidden', 'Find a DSL object'); searchLabel.htmlFor = `${instanceId}-find`;
  const searchInput = el('input', 'proposal-dsl__find-input'); searchInput.id = searchLabel.htmlFor; searchInput.type = 'search'; searchInput.placeholder = 'Find an object…'; searchInput.autocomplete = 'off';
  const searchResults = el('div', 'proposal-dsl__search-results'); searchResults.hidden = true; searchResults.setAttribute('aria-label', 'Matching DSL objects');
  find.append(searchLabel, searchInput, searchResults);
  const zoomControls = el('div', 'proposal-dsl__zoom'); zoomControls.setAttribute('role', 'group'); zoomControls.setAttribute('aria-label', 'Graph zoom');
  const zoomLabel = el('span', 'proposal-dsl__zoom-label', '75%');
  const viewport = el('div', 'proposal-dsl__viewport'); viewport.tabIndex = 0; viewport.setAttribute('aria-label', `${snapshot} semantic graph canvas`);
  const wrap = el('div', 'proposal-dsl__wrap');
  const world = el('div', 'proposal-dsl__world'); wrap.append(world); viewport.append(wrap);
  function setScale(value) {
    scale = Math.max(.25, Math.min(1.6, value)); world.style.transform = `scale(${scale})`;
    wrap.style.width = `${graphWidth * scale}px`; wrap.style.height = `${graphHeight * scale}px`; zoomLabel.textContent = `${Math.round(scale * 100)}%`;
  }
  zoomControls.append(
    button('−', 'proposal-dsl__tool', () => setScale(scale - .1), 'Zoom out'), zoomLabel,
    button('+', 'proposal-dsl__tool', () => setScale(scale + .1), 'Zoom in'),
    button('Fit width', 'proposal-dsl__tool', () => setScale((viewport.clientWidth - 3) / graphWidth)),
    button('100%', 'proposal-dsl__tool', () => setScale(1), 'Reset graph zoom to 100 percent'),
  );
  toolbar.append(find, zoomControls);
  const graphStatus = el('p', 'proposal-dsl__graph-status'); graphStatus.setAttribute('role', 'status');
  const legend = el('div', 'proposal-dsl__legend'); legend.setAttribute('aria-label', 'Relationship types');
  for (const kind of ['authorizes', 'reads', 'writes', 'constrains', 'covers', 'binds']) {
    const entry = el('span', `proposal-dsl__legend-item is-${kind}`); entry.append(el('i'), el('span', '', relationLabels[kind])); legend.append(entry);
  }
  if (changes) for (const status of ['Added', 'Changed', 'Unchanged']) legend.append(el('span', `proposal-dsl__change-status is-${status.toLowerCase()}`, status));
  const inspector = el('section', 'proposal-dsl__inspector'); inspector.setAttribute('aria-label', 'Semantic object details');

  function setExpanded(value) {
    expanded = value; root.classList.toggle('is-expanded', expanded);
    document.body.style.overflow = expanded ? 'hidden' : priorBodyOverflow;
    expandButton.textContent = expanded ? 'Close' : 'Expand'; expandButton.setAttribute('aria-label', expanded ? 'Close expanded DSL' : 'Expand DSL'); expandButton.setAttribute('aria-expanded', String(expanded));
    if (!expanded) expandButton.focus();
  }
  function referenceLink(id) {
    const target = nodesById.get(id);
    return button(target ? target.label : id, 'proposal-dsl__object-link', () => locate(id));
  }
  function appendValue(parent, value, depth = 0) {
    if (typeof value === 'string' && nodesById.has(value)) { parent.append(referenceLink(value)); return; }
    if (value === null || ['string', 'number', 'boolean'].includes(typeof value)) { parent.append(el('span', '', value === null ? 'null' : value)); return; }
    if (Array.isArray(value)) {
      if (!value.length) { parent.append(el('span', 'proposal-dsl__empty-value', 'None')); return; }
      const list = el('ol', 'proposal-dsl__value-list');
      value.forEach(item => { const row = el('li'); appendValue(row, item, depth + 1); list.append(row); }); parent.append(list); return;
    }
    if (value && typeof value === 'object') {
      const list = el('dl', 'proposal-dsl__properties');
      Object.entries(value).forEach(([key, item]) => { const row = el('div'); row.append(el('dt', '', readableKey(key))); const description = el('dd'); appendValue(description, item, depth + 1); row.append(description); list.append(row); }); parent.append(list);
    }
  }
  function fieldTable(fields) {
    const container = el('div', 'proposal-dsl__field-table-wrap');
    const table = el('table', 'proposal-dsl__field-table');
    const head = el('thead'), heading = el('tr');
    for (const label of ['Field', 'Type', 'Contract']) { const th = el('th', '', label); th.scope = 'col'; heading.append(th); }
    head.append(heading); table.append(head); const body = el('tbody');
    Object.entries(fields).forEach(([name, field]) => {
      const row = el('tr'), contract = el('td');
      row.append(el('td', '', name), el('td', '', typeof field === 'string' ? field : field.type || 'Not specified'));
      if (field && typeof field === 'object') {
        if (field.description) contract.append(el('p', '', field.description));
        const flags = [];
        if (field.required !== undefined) flags.push(field.required ? 'Required' : 'Optional');
        if (field.nullable !== undefined) flags.push(field.nullable ? 'Nullable' : 'Non-null');
        if (Object.hasOwn(field, 'default')) flags.push(`Default: ${JSON.stringify(field.default)}`);
        if (flags.length) contract.append(el('span', 'proposal-dsl__field-meta', flags.join(' · ')));
        const extras = Object.fromEntries(Object.entries(field).filter(([key]) => !['type', 'description', 'required', 'nullable', 'default'].includes(key)));
        if (Object.keys(extras).length) appendValue(contract, extras);
      }
      row.append(contract); body.append(row);
    }); table.append(body); container.append(table); return container;
  }
  function renderDetail(id) {
    const detailKey = `${id}|${pinnedId === id}`;
    if (shownDetail === detailKey) return;
    shownDetail = detailKey; inspector.replaceChildren();
    const current = nodesById.get(id);
    if (!current) {
      inspector.append(el('h3', '', `Complete ${snapshot} definition`), el('p', 'proposal-dsl__overview', `Roles, typed state, commands, queries, invariants, quality contracts, acceptance and presentation describe the same ${snapshot === 'S1' ? 'initial Galaxy Inspection proposal' : `${source.application || 'application'} ${snapshot} target`}. Select an object to inspect its complete contract.`));
      const coverage = el('dl', 'proposal-dsl__coverage');
      categories.filter(category => /^[RSCQIKAP]$/.test(category.key)).forEach(category => { const item = el('div'); item.append(el('dt', '', `${category.key} · ${category.label}`), el('dd', '', model.nodes.filter(node => node.category === category.key).length)); coverage.append(item); });
      inspector.append(coverage, el('p', 'proposal-dsl__detail-meta', 'Authored requirements target. Expected outcomes are specifications; they are not executed test results.'));
      return;
    }
    const heading = el('div', 'proposal-dsl__detail-heading');
    heading.append(el('span', `proposal-dsl__kind is-${current.kind}`, kindLabels[current.kind]), el('h3', '', current.label));
    if (changes) heading.append(changeBadge(id));
    if (pinnedId === id) heading.append(el('span', 'proposal-dsl__pinned', 'Pinned'));
    inspector.append(heading, el('p', 'proposal-dsl__detail-id', current.id));
    if (current.source.contract) inspector.append(el('p', 'proposal-dsl__detail-text', current.source.contract));
    const properties = el('div', 'proposal-dsl__object-properties');
    Object.entries(current.source).filter(([key]) => !['name', 'summary', 'contract'].includes(key)).forEach(([key, value]) => {
      const block = el('section', 'proposal-dsl__property'); block.append(el('h4', '', readableKey(key)));
      if (['fields', 'inputs', 'projection'].includes(key) && value && !Array.isArray(value) && typeof value === 'object') block.append(fieldTable(value));
      else appendValue(block, value);
      properties.append(block);
    });
    inspector.append(properties);
    const relations = el('section', 'proposal-dsl__property'); relations.append(el('h4', '', 'Declared relationships'));
    const list = el('ul', 'proposal-dsl__relations');
    model.edges.filter(edge => edge.from === id || edge.to === id).forEach(edge => {
      const row = el('li'); const outgoing = edge.from === id;
      row.append(el('span', 'proposal-dsl__relation-name', outgoing ? relationLabels[edge.kind] || edge.kind : incomingRelationLabels[edge.kind] || edge.kind), referenceLink(outgoing ? edge.to : edge.from)); list.append(row);
    }); relations.append(list); inspector.append(relations);
  }
  function refreshHighlight() {
    const activeId = hoverId || focusId || pinnedId;
    const related = new Set(activeId ? [activeId] : []);
    model.edges.forEach(edge => { if (edge.from === activeId || edge.to === activeId) { related.add(edge.from); related.add(edge.to); } });
    paths.forEach(({edge, path}) => { const connected = edge.from === activeId || edge.to === activeId; path.classList.toggle('is-hot', Boolean(activeId) && connected); path.classList.toggle('is-dim', Boolean(activeId) && !connected); });
    cards.forEach((card, id) => { card.classList.toggle('is-dim', Boolean(activeId) && !related.has(id)); card.classList.toggle('is-neighbor', Boolean(activeId) && id !== activeId && related.has(id)); card.setAttribute('aria-pressed', String(id === pinnedId)); });
    renderDetail(activeId);
  }
  function clearSelection() { pinnedId = ''; hoverId = ''; focusId = ''; shownDetail = null; refreshHighlight(); }
  function locate(id) {
    const node = nodesById.get(id); if (!node) return;
    switchTab('graph');
    if (!activeCategories.has(node.category)) { activeCategories.add(node.category); categoryButtons.get(node.category)?.setAttribute('aria-pressed', 'true'); renderGraph(); }
    searchResults.hidden = true; pinnedId = id; hoverId = ''; focusId = ''; shownDetail = null; refreshHighlight();
    cards.get(id)?.scrollIntoView({block:'nearest', inline:'nearest', behavior:'auto'});
    cards.get(id)?.focus({preventScroll:true});
  }
  function renderGraph() {
    const oldLeft = viewport.scrollLeft, oldTop = viewport.scrollTop;
    visibleNodes = model.nodes.filter(node => activeCategories.has(node.category));
    const visibleIds = new Set(visibleNodes.map(node => node.id));
    visibleEdges = model.edges.filter(edge => visibleIds.has(edge.from) && visibleIds.has(edge.to));
    world.replaceChildren(); cards.clear(); paths.length = 0; layout = new Map();
    const lanes = laneDefinitions.map(lane => ({...lane, nodes: orderProposalDslLaneNodes(lane.sections.flatMap(section => visibleNodes.filter(node => node.section === section)), changes, nodeOrder)})).filter(lane => lane.nodes.length);
    const rows = Math.max(1, ...lanes.map(lane => lane.nodes.length));
    graphWidth = geometry.left * 2 + Math.max(1, lanes.length) * geometry.cardWidth + Math.max(0, lanes.length - 1) * geometry.laneGap;
    graphHeight = geometry.top + rows * (geometry.cardHeight + geometry.rowGap) + 24;
    world.style.width = `${graphWidth}px`; world.style.height = `${graphHeight}px`;
    lanes.forEach((lane, laneIndex) => {
      const x = geometry.left + laneIndex * (geometry.cardWidth + geometry.laneGap);
      const title = el('div', 'proposal-dsl__lane', `${lane.label} · ${lane.nodes.length}`); title.style.left = `${x}px`; title.style.width = `${geometry.cardWidth}px`; world.append(title);
      lane.nodes.forEach((node, row) => layout.set(node.id, {x, y:geometry.top + row * (geometry.cardHeight + geometry.rowGap), w:geometry.cardWidth, h:geometry.cardHeight}));
    });
    const svg = svgEl('svg', {class:'proposal-dsl__edges', width:graphWidth, height:graphHeight, 'aria-hidden':'true'});
    const defs = svgEl('defs');
    new Set(visibleEdges.map(edge => edge.kind)).forEach(kind => {
      const marker = svgEl('marker', {id:`${instanceId}-arrow-${kind}`, viewBox:'0 0 8 8', refX:7, refY:4, markerWidth:6, markerHeight:6, orient:'auto-start-reverse'});
      marker.append(svgEl('path', {d:'M0 0 L8 4 L0 8 Z', class:`proposal-dsl__arrow is-${kind}`})); defs.append(marker);
    }); svg.append(defs);
    const pairIndices = new Map();
    visibleEdges.forEach(edge => {
      const from = layout.get(edge.from), to = layout.get(edge.to);
      const sameLane = from.x === to.x;
      const rightward = to.x > from.x;
      const pair = `${edge.from}>${edge.to}`; const parallel = pairIndices.get(pair) || 0; pairIndices.set(pair, parallel + 1);
      const offset = 42 + (parallel % 4) * 22;
      const sx = sameLane || rightward ? from.x + from.w : from.x;
      const ex = sameLane || !rightward ? to.x + to.w + 4 : to.x - 4;
      const sy = from.y + offset, ey = to.y + offset;
      const bend = sameLane ? sx + 30 + parallel * 9 : (sx + ex) / 2;
      const path = svgEl('path', {d:`M ${sx} ${sy} C ${bend} ${sy}, ${bend} ${ey}, ${ex} ${ey}`, class:`proposal-dsl__edge is-${edge.kind}`, 'data-from':edge.from, 'data-to':edge.to, 'data-relation':edge.kind, 'marker-end':`url(#${instanceId}-arrow-${edge.kind})`});
      const title = svgEl('title'); title.textContent = `${nodesById.get(edge.from).label} → ${nodesById.get(edge.to).label} · ${relationLabels[edge.kind] || edge.kind}`;
      path.append(title); svg.append(path); paths.push({edge,path});
    }); world.prepend(svg);
    visibleNodes.forEach(node => {
      const box = layout.get(node.id);
      const status = changes ? `, ${changeStatus(node.id)}` : '';
      const card = button('', `proposal-dsl__card is-${node.kind}${changes ? ` is-${changeStatus(node.id).toLowerCase()}` : ''}`, () => {pinnedId = node.id; shownDetail = null; refreshHighlight();}, `${node.label}, ${kindLabels[node.kind]}${status}`);
      Object.assign(card.style, {left:`${box.x}px`, top:`${box.y}px`, width:`${box.w}px`, height:`${box.h}px`});
      card.dataset.objectId = node.id; card.dataset.category = node.category; card.setAttribute('aria-pressed', String(pinnedId === node.id));
      const kind = el('span', `proposal-dsl__kind is-${node.kind}`, kindLabels[node.kind]);
      if (changes) {
        const meta = el('span', 'proposal-dsl__node-meta'); meta.append(kind, changeBadge(node.id)); card.append(meta);
        card.dataset.changeStatus = changeStatus(node.id);
      } else card.append(kind);
      card.append(el('strong', 'proposal-dsl__node-name', node.label), el('span', 'proposal-dsl__node-subtitle', node.subtitle || node.source.summary || ''));
      // A scroll can move a card beneath a stationary pointer after Locate.
      // Preview only intentional pointer movement, preserving the located object.
      card.addEventListener('pointermove', () => {if (hoverId !== node.id) {hoverId = node.id; refreshHighlight();}});
      card.addEventListener('pointerleave', () => {hoverId = ''; refreshHighlight();});
      card.addEventListener('focus', () => {focusId = node.id; refreshHighlight();});
      card.addEventListener('blur', () => {focusId = ''; refreshHighlight();});
      cards.set(node.id, card); world.append(card);
    });
    if (!visibleNodes.length) world.append(el('p', 'proposal-dsl__no-categories', 'Choose a category or Show all.'));
    graphStatus.textContent = `${visibleNodes.length} / ${model.nodes.length} objects · ${visibleEdges.length} / ${model.edges.length} relationships · ${model.counts.stateFields} typed state fields`;
    setScale(scale); viewport.scrollLeft = oldLeft; viewport.scrollTop = oldTop; shownDetail = null; hoverId = ''; focusId = ''; refreshHighlight();
  }
  searchInput.addEventListener('input', () => {
    const term = searchInput.value.trim().toLowerCase(); searchResults.replaceChildren(); searchResults.hidden = !term;
    if (!term) return;
    const matches = model.nodes.filter(node => `${node.label} ${node.id} ${node.source.summary || ''}`.toLowerCase().includes(term));
    if (!matches.length) searchResults.append(el('p', '', 'No matching objects.'));
    matches.slice(0, 10).forEach(node => { const entry = button('', 'proposal-dsl__search-result', () => locate(node.id)); entry.append(el('span', '', node.label), el('span', 'proposal-dsl__field-meta', `${kindLabels[node.kind]}${changes ? ` · ${changeStatus(node.id)}` : ''}`)); searchResults.append(entry); });
    if (matches.length > 10) searchResults.append(el('p', '', `${matches.length} matches. Refine the search.`));
  });
  searchInput.addEventListener('keydown', event => {
    if (event.key === 'Escape') {searchInput.value = ''; searchResults.hidden = true;}
    if (event.key === 'Enter') {event.preventDefault(); searchResults.querySelector('button')?.click();}
  });
  viewport.addEventListener('click', event => {if (!event.target.closest('.proposal-dsl__card')) clearSelection();});
  root.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault(); if (expanded) setExpanded(false); else clearSelection();
  }, {signal:abort.signal});
  graphPanel.append(categoryBar, toolbar, graphStatus, viewport, legend, inspector);
  const sourceHeading = el('div', 'proposal-dsl__source-heading'); sourceHeading.append(el('h3', '', `${snapshot} complete definition`), el('span', '', 'Authored target · English JSON'));
  const pre = el('pre', 'proposal-dsl__source'); pre.tabIndex = 0; pre.setAttribute('aria-label', `Complete authored ${snapshot} definition JSON`); pre.append(el('code', '', JSON.stringify(source, null, 2)));
  sourcePanel.append(sourceHeading, pre); root.append(header, graphPanel, sourcePanel); renderGraph();
  return {source, nodes:model.nodes, edges:model.edges, clearSelection, locate, showGraph:()=>switchTab('graph'), showSource:()=>switchTab('source'), destroy() {abort.abort(); if (expanded) document.body.style.overflow = priorBodyOverflow; root.replaceChildren();}};
}
