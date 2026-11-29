const CORE_CATEGORY_KEYS = new Set(['R', 'S', 'C', 'Q', 'I', 'K', 'A', 'P']);
const AUXILIARY_CATEGORIES = [
  { key: 'Source', label: 'Sources', section: 'sources' },
  { key: 'Scenario', label: 'Scenarios', section: 'scenarios' },
];

const owns = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const objectPath = (parent, key) => `${parent}[${JSON.stringify(key)}]`;

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function requireRecord(value, path) {
  if (!isRecord(value)) throw new TypeError(`Expected an object at ${path}.`);
  return value;
}

function requireString(value, path) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`Expected a non-empty string at ${path}.`);
  }
  return value;
}

function references(object, key, path, { allowSingle = false } = {}) {
  if (!owns(object, key)) return [];
  const value = object[key];
  const referencePath = `${path}.${key}`;
  if (allowSingle && typeof value === 'string') return [{ id: requireString(value, referencePath), path: referencePath }];
  if (!Array.isArray(value)) throw new TypeError(`Expected an array of reference IDs at ${referencePath}.`);
  return value.map((id, index) => ({ id: requireString(id, `${referencePath}[${index}]`), path: `${referencePath}[${index}]` }));
}

function countDeclarations(value) {
  if (Array.isArray(value)) return value.length;
  if (isRecord(value)) return Object.keys(value).length;
  return 0;
}

/**
 * Derive the authored semantic graph without DOM access or source mutation.
 * Collections and references are read only from the explicitly named contract
 * properties below. Text, nested field contracts and identifiers in prose never
 * become graph nodes or inferred edges.
 */
export function buildProposalDslGraph(source) {
  requireRecord(source, 'source');
  if (!Array.isArray(source.semanticCategories)) {
    throw new TypeError('Expected an array at source.semanticCategories.');
  }

  const seenCategoryKeys = new Set();
  const seenSections = new Set(['sources', 'scenarios']);
  const coreCategories = source.semanticCategories.map((entry, index) => {
    const path = `source.semanticCategories[${index}]`;
    requireRecord(entry, path);
    const key = requireString(entry.key, `${path}.key`);
    const label = requireString(entry.label, `${path}.label`);
    const section = requireString(entry.section, `${path}.section`);
    if (!CORE_CATEGORY_KEYS.has(key)) throw new TypeError(`Unknown semantic category ${JSON.stringify(key)} at ${path}.key.`);
    if (seenCategoryKeys.has(key)) throw new TypeError(`Duplicate semantic category ${JSON.stringify(key)} at ${path}.key.`);
    if (seenSections.has(section)) throw new TypeError(`Duplicate or reserved collection ${JSON.stringify(section)} at ${path}.section.`);
    seenCategoryKeys.add(key); seenSections.add(section);
    return { ...entry, key, label, section };
  });
  const categoryDefinitions = [...coreCategories, ...AUXILIARY_CATEGORIES];
  const nodes = [];
  const edges = [];
  const indexed = new Map();
  const edgeKeys = new Set();
  const categoryCounts = new Map(categoryDefinitions.map(({ key }) => [key, 0]));
  const sectionCounts = new Map(categoryDefinitions.map(({ section }) => [section, 0]));
  const declarations = { fields: 0, inputs: 0, projection: 0 };
  let stateFields = 0;

  for (const category of categoryDefinitions) {
    const collectionPath = `source.${category.section}`;
    const collection = owns(source, category.section) ? requireRecord(source[category.section], collectionPath) : {};
    for (const [id, value] of Object.entries(collection)) {
      const path = objectPath(collectionPath, id);
      requireString(id, path); requireRecord(value, path);
      if (indexed.has(id)) {
        throw new TypeError(`Duplicate object ID ${JSON.stringify(id)} at ${path}; first declared at ${indexed.get(id).path}.`);
      }
      const node = {
        id, kind: category.section, category: category.key, section: category.section,
        label: typeof value.name === 'string' && value.name.length ? value.name : id,
        subtitle: typeof value.summary === 'string' && value.summary.length ? value.summary :
          typeof value.contract === 'string' ? value.contract : '',
        source: value,
      };
      nodes.push(node); indexed.set(id, { node, path });
      categoryCounts.set(category.key, categoryCounts.get(category.key) + 1);
      sectionCounts.set(category.section, sectionCounts.get(category.section) + 1);
      for (const key of Object.keys(declarations)) declarations[key] += countDeclarations(value[key]);
      if (category.key === 'S') stateFields += countDeclarations(value.fields);
    }
  }

  function resolve(reference) {
    const target = indexed.get(reference.id);
    if (!target) throw new ReferenceError(`Unknown reference ${JSON.stringify(reference.id)} at ${reference.path}.`);
    return target.node;
  }

  function addEdge(from, to, kind) {
    const key = JSON.stringify([from, to, kind]);
    if (edgeKeys.has(key)) return;
    edgeKeys.add(key); edges.push({ from, to, kind });
  }

  function outgoing(node, key, kind) {
    const { path } = indexed.get(node.id);
    for (const reference of references(node.source, key, path)) {
      resolve(reference); addEdge(node.id, reference.id, kind);
    }
  }

  function categoryNodes(key) { return nodes.filter((node) => node.category === key); }

  for (const node of [...categoryNodes('C'), ...categoryNodes('Q')]) {
    const { path } = indexed.get(node.id);
    for (const reference of references(node.source, 'actors', path)) {
      const actor = resolve(reference);
      addEdge(actor.id, node.id, actor.category === 'Source' ? 'provides' : 'authorizes');
    }
    outgoing(node, 'reads', 'reads');
    if (node.category === 'C') outgoing(node, 'writes', 'writes');
  }
  for (const node of categoryNodes('S')) outgoing(node, 'references', 'typeUses');
  for (const node of categoryNodes('I')) outgoing(node, 'constrains', 'constrains');
  for (const node of categoryNodes('K')) outgoing(node, 'targets', 'measures');
  for (const node of categoryNodes('A')) {
    outgoing(node, 'targets', 'covers');
    const { path } = indexed.get(node.id);
    for (const reference of references(node.source, 'scenarioRefs', path)) {
      const scenario = resolve(reference);
      if (scenario.category !== 'Scenario') throw new TypeError(`Expected a scenario reference at ${reference.path}; found ${JSON.stringify(reference.id)} in ${scenario.section}.`);
      addEdge(node.id, scenario.id, 'verifiedBy');
    }
  }

  for (const node of categoryNodes('Scenario')) {
    const { path } = indexed.get(node.id);
    for (const reference of references(node.source, 'acceptanceRefs', path)) {
      const acceptance = resolve(reference);
      if (acceptance.category !== 'A') throw new TypeError(`Expected an acceptance reference at ${reference.path}; found ${JSON.stringify(reference.id)} in ${acceptance.section}.`);
      addEdge(acceptance.id, node.id, 'verifiedBy');
    }
    if (owns(node.source, 'steps')) {
      if (!Array.isArray(node.source.steps)) throw new TypeError(`Expected an array at ${path}.steps.`);
      node.source.steps.forEach((step, index) => {
        // Narrative steps are allowed, but only an explicit .ref creates a link.
        if (!isRecord(step) || !owns(step, 'ref')) return;
        const reference = { id: requireString(step.ref, `${path}.steps[${index}].ref`), path: `${path}.steps[${index}].ref` };
        const operation = resolve(reference);
        if (!['C', 'Q'].includes(operation.category)) throw new TypeError(`Expected an operation reference at ${reference.path}; found ${JSON.stringify(reference.id)} in ${operation.section}.`);
        if (operation.category === 'C' && step.expect?.status === 'allowed') {
          const inputPath = `${path}.steps[${index}].input`;
          const input = requireRecord(step.input, inputPath);
          const declaredInputs = requireRecord(operation.source.inputs, `${indexed.get(operation.id).path}.inputs`);
          for (const [key, declaration] of Object.entries(declaredInputs)) {
            if (declaration.required && !owns(declaration, 'default') && !owns(input, key)) throw new TypeError(`Missing required input ${JSON.stringify(key)} at ${inputPath} for ${operation.id}.`);
            if (owns(input, key) && input[key] === null && !declaration.nullable) throw new TypeError(`Non-null input ${JSON.stringify(key)} is null at ${inputPath} for ${operation.id}.`);
          }
          for (const key of Object.keys(input)) if (!owns(declaredInputs, key)) throw new TypeError(`Undeclared input ${JSON.stringify(key)} at ${inputPath} for ${operation.id}.`);
          if (owns(step, 'actor') && !operation.source.actors.includes(step.actor)) throw new TypeError(`Unauthorized allowed-step actor ${JSON.stringify(step.actor)} at ${path}.steps[${index}].actor for ${operation.id}.`);
        }
        addEdge(node.id, operation.id, 'calls');
      });
    }
  }

  for (const node of categoryNodes('P')) {
    const { path } = indexed.get(node.id);
    for (const reference of references(node.source, 'roles', path)) {
      resolve(reference); addEdge(reference.id, node.id, 'authorizes');
    }
    outgoing(node, 'reads', 'typeUses');
    for (const key of ['commands', 'queries']) outgoing(node, key, 'binds');
    if (owns(node.source, 'regions')) {
      const regions = node.source.regions;
      if (!Array.isArray(regions) && !isRecord(regions)) throw new TypeError(`Expected a region array or object at ${path}.regions.`);
      for (const [key, region] of Object.entries(regions)) {
        const regionPath = Array.isArray(regions) ? `${path}.regions[${key}]` : objectPath(`${path}.regions`, key);
        requireRecord(region, regionPath);
        for (const reference of references(region, 'bindsTo', regionPath, { allowSingle: true })) {
          const target = resolve(reference);
          if (!['C', 'Q'].includes(target.category)) throw new TypeError(`Operational binding at ${reference.path} must target a command or query; use dependencyRefs for ${reference.id}.`);
          addEdge(node.id, reference.id, 'binds');
        }
        for (const reference of references(region, 'dependencyRefs', regionPath)) {
          resolve(reference); addEdge(node.id, reference.id, 'typeUses');
        }
      }
    }
    if (owns(node.source, 'operationalBindings')) {
      if (!Array.isArray(node.source.operationalBindings)) throw new TypeError(`Expected operational binding array at ${path}.operationalBindings.`);
      node.source.operationalBindings.forEach((binding, index) => {
        const bindingPath = `${path}.operationalBindings[${index}]`;
        requireRecord(binding, bindingPath);
        requireString(binding.controlId, `${bindingPath}.controlId`);
        const operation = resolve({ id: requireString(binding.operation, `${bindingPath}.operation`), path: `${bindingPath}.operation` });
        if (!['C', 'Q'].includes(operation.category)) throw new TypeError(`Expected operational C/Q target at ${bindingPath}.operation.`);
        if (!Array.isArray(binding.inputBindings)) throw new TypeError(`Expected declared input mappings at ${bindingPath}.inputBindings.`);
        const mappedInputs = new Set();
        binding.inputBindings.forEach((mapping, mappingIndex) => {
          const mappingPath = `${bindingPath}.inputBindings[${mappingIndex}]`;
          requireRecord(mapping, mappingPath);
          requireString(mapping.controlId, `${mappingPath}.controlId`);
          requireString(mapping.valueFrom, `${mappingPath}.valueFrom`);
          const input = requireString(mapping.input, `${mappingPath}.input`);
          if (!owns(operation.source.inputs, input)) throw new TypeError(`Undeclared operation input ${JSON.stringify(input)} at ${mappingPath}.input.`);
          if (mappedInputs.has(input)) throw new TypeError(`Duplicate operation input ${JSON.stringify(input)} at ${mappingPath}.input.`);
          if (mapping.declaredType !== operation.source.inputs[input].type) throw new TypeError(`Input type mismatch at ${mappingPath}.declaredType.`);
          mappedInputs.add(input);
        });
        for (const [input, declaration] of Object.entries(operation.source.inputs)) if (declaration.required && !owns(declaration, 'default') && !mappedInputs.has(input)) throw new TypeError(`Missing bound input ${JSON.stringify(input)} at ${bindingPath}.inputBindings.`);
        if (binding.resultQuery !== undefined && binding.resultQuery !== null) {
          const query = resolve({ id: binding.resultQuery, path: `${bindingPath}.resultQuery` });
          if (query.category !== 'Q') throw new TypeError(`Expected query result target at ${bindingPath}.resultQuery.`);
        }
        addEdge(node.id, operation.id, 'binds');
      });
    }
  }

  for (const node of nodes) {
    const { path } = indexed.get(node.id);
    for (const reference of references(node.source, 'sourceRefs', path)) {
      const cited = resolve(reference);
      if (cited.category !== 'Source') throw new TypeError(`Expected a source reference at ${reference.path}; found ${JSON.stringify(reference.id)} in ${cited.section}.`);
      addEdge(node.id, cited.id, 'cites');
    }
  }

  const byCategory = Object.fromEntries(categoryCounts);
  const bySection = Object.fromEntries(sectionCounts);
  return {
    nodes, edges,
    categories: categoryDefinitions.map((category) => ({ ...category, count: categoryCounts.get(category.key) })),
    counts: {
      totalNodes: nodes.length, totalEdges: edges.length,
      coreCategories: coreCategories.length,
      typedFields: declarations.fields + declarations.inputs + declarations.projection,
      fields: declarations.fields, inputs: declarations.inputs, projection: declarations.projection,
      stateFields, inputFields: declarations.inputs, projectionFields: declarations.projection,
      scenarios: byCategory.Scenario, sources: byCategory.Source,
      byCategory, bySection,
    },
  };
}
