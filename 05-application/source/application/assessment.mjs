// Optional source-grounded model assessment using the maintained generic connector.
import crypto from 'node:crypto';
import {createModelConnector, validateModelRuntimeDescriptor} from './vendor/aisep-model-connector/index.mjs';
import {OPERATION_METADATA, validateInput, executeCommand} from './domain.mjs';
import {sha256, canonicalJson, nowIso, readRevision, readWorld, withinTransaction, getReceipt, putReceipt, updateReceipt, insertAudit} from './database.mjs';
import {OBSERVATION_FIELD_IDS, listObservationRecords, observationEnvelope, isObservationEvidenceRow} from './evidence.mjs';

export const ASSESSMENT_BINDING_ID = 'io.galaxy.component-assessment';
export const ASSESSMENT_OPERATION_ID = 'transport.galaxy.assessment-propose';
export const ASSESSMENT_TARGET_NAMESPACE = 'galaxy.assessment';
export const ASSESSMENT_ADAPTER_HASH = sha256('galaxy-component-assessment-adapter/6');
export const ASSESSMENT_PREFIX = 'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.';
const RECORD_TEST = OPERATION_METADATA.find(operation => operation.id === 'action.inspection.recordTest');
const FIELD_NAMES = RECORD_TEST.inputFields.map(field => field.id);
const PREFIX = 'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.';
const ADAPTER_HASH = ASSESSMENT_ADAPTER_HASH;
const INSPECTOR_ROLE = 'role.inspector';
const SUPPORT_KINDS = new Set(['observed-image', 'authenticated-physical', 'source-derived', 'supplied-business-input', 'unknown']);
const NON_IMAGE_PHYSICAL_FIELDS = new Set([
  PREFIX + 'charging', PREFIX + 'vibration', PREFIX + 'sound', PREFIX + 'lights',
  PREFIX + 'lcdIlluminates', PREFIX + 'computerDetection', PREFIX + 'otherPowerSignal',
  PREFIX + 'otherPowerSignalNote', PREFIX + 'noOtherPowerSigns', PREFIX + 'powersOn',
  PREFIX + 'availableScreenInspected', PREFIX + 'equalDefectCount', PREFIX + 'housing',
]);
const COMPONENT_METHODS = Object.freeze({
  power:['charger-and-observed-signals','physical-pinky-and-sim-tools-and-visual'],
  lcd:['physical-pinky-tool','visual-screen-test','physical-pinky-and-sim-tools-and-visual'],
  mechanical:['physical-sim-tool-and-visual','physical-pinky-and-sim-tools-and-visual'],
});
const COMBINED_PHYSICAL_METHOD = 'physical-pinky-and-sim-tools-and-visual';
const POWER_FIELD_METHODS = new Set(['charger-and-observed-signals', COMBINED_PHYSICAL_METHOD]);
const SCREEN_FIELD_METHODS = new Set(['physical-pinky-tool', 'visual-screen-test', COMBINED_PHYSICAL_METHOD]);
const PINKY_FIELD_METHODS = new Set(['physical-pinky-tool', COMBINED_PHYSICAL_METHOD]);
const HOUSING_FIELD_METHODS = new Set(['physical-sim-tool-and-visual', COMBINED_PHYSICAL_METHOD]);
function compatiblePhysicalFieldMethod(field, method) {
  const methods = field === PREFIX + 'housing' ? HOUSING_FIELD_METHODS
    : field === PREFIX + 'equalDefectCount' ? PINKY_FIELD_METHODS
    : field === PREFIX + 'availableScreenInspected' ? SCREEN_FIELD_METHODS
    : POWER_FIELD_METHODS;
  return methods.has(method);
}
const CLAUSE_IDS_BY_COMPONENT = Object.freeze({
  power:Object.freeze(['clause.ecoatm.power']),
  lcd:Object.freeze(['clause.ecoatm.lcd-y', 'clause.ecoatm.lcd-y-continued', 'clause.ecoatm.lcd-n']),
  mechanical:Object.freeze(['clause.ecoatm.mechanical-y', 'clause.ecoatm.mechanical-n', 'clause.ecoatm.lcd-y', 'clause.ecoatm.lcd-y-continued', 'clause.ecoatm.lcd-n']),
});
const CLAUSE_TEXT = Object.freeze({"clause.ecoatm.power":"Power “N” criteria (position 1 - Nxx)\nDetermined by plugging a device into a charger and\nnot detecting any signs of power, including any of the\nfollowing:\na) No vibration\nb) No sounds\nc) No lights\nd) No LCD Illumination\ne) No detection by computer with third party\napplication\nPower - “Y” criteria (position 1 - Yxx)\nDetermined by plugging the device into a charger and\ndetecting any signs of power, including the following:\na) Vibration\nb) Sounds\nc) Lights\nd) LCD Illumination\ne) Detection by computer with third party application","clause.ecoatm.lcd-y":"LCD “Y” criteria (position 2 - xYx)\nDetermined by inspecting the illuminated LCD with a\nquick visual test from the screen that is available.\na) No defects (Fig. 2.1)\nb) Three (3) moderate defects (Fig. 2.2)\nc) Three (3) defects allowed that are smaller than a\n“Pinky Tool” (Fig. 2.3)\nd) Pink hue (Fig. 2.4)","clause.ecoatm.lcd-y-continued":"LCD “Y” Criteria (Position 2 - xYx) con’t\nDetermined by inspecting the illuminated LCD with a\nquick visual test from the screen that is available.\ne) Burn-in (Fig. 2.5)\nf) Yellowing edges (Fig. 2.6)\ng) Good based on the screen available (Fig. 2.7 and\n2.8)","clause.ecoatm.lcd-n":"LCD “N” Criteria (Position 2 - xNx)\nLCD “N” (position 2 - xNx)\nDetermined by inspecting the illuminated LCD with a\nquick visual test from the screen that is available.\na) LCD does not illuminate\nb) One or more severe defect\na) Severe defect is larger than the “Pinky Tool” (Fig.\n2.3)\nb) Four or more moderate defects\na) Moderate defect is smaller than the “Pinky Tool”","clause.ecoatm.mechanical-y":"Visual Mechanical Inspection - (position 3 - xxY)\ndevices exhibit the following:\na) No cracks in the front glass (Fig. 3.13)\ni. Small chips on the edge will not be counted as\ncracks (Fig. 3.14)\nb) No cracks in the back glass (if applicable)\nas cracks\nCracks in camera lens are acceptable\nCracks in removable backs are acceptable\nc) Device is not bent\nIf all these conditions are met, the device\nwill not be graded as bent\nDevice powers on, LCD illuminates,\nLCD is graded as a “Y”, No cracks in\nfront glass, No cracks in back glass\nFor all other devices, the device must not\nhave a visible bend","clause.ecoatm.mechanical-n":"Mechanicals/Cosmetics (Position 3 - xxN)\nVisual Mechanical Inspection “N” (position 3 - xxN)\ndevices exhibit the following:\na) Cracks in the front glass (Fig. 3.17 and 3.18)\nb) Cracks in the back glass (Fig. 3.19)\nc) Bent device (Fig. 3.20)\ni. Device has bend that is easily detectable with a\nvisual inspection\nd) Housing separation\nHousing is separated enough that a SIM tool\ncan easily be inserted into the separation\ne) Button missing (Fig. 3.22 and Fig. 3.23)"});
const SOURCE_CLAUSES = Object.freeze(Object.fromEntries(Object.entries(CLAUSE_TEXT).map(([sourceId, text]) => [sourceId, Object.freeze({sourceId, sha256:sha256(text), text})])));

function plainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function exactKeys(value, keys) {
  if (!plainObject(value)) return false;
  const own = Object.keys(value);
  return own.length === keys.length && keys.every(key => Object.hasOwn(value, key));
}
function stringArray(value, {nonEmpty = true} = {}) {
  return Array.isArray(value) && value.every(item => typeof item === 'string' && (!nonEmpty || item.length > 0));
}
function sameStringArray(left, right) {
  return Array.isArray(left) && Array.isArray(right)
    && left.length === right.length && left.every((value, index) => value === right[index]);
}
export function assessmentModelIdentity(env) {
  const fallback = {configured:false, providerId:'deepseek-official', modelId:'deepseek-flash', reasoningEffort:'high'};
  try {
    if (!env || typeof env !== 'object' || typeof env.AISEP_APP_MODEL_DESCRIPTOR !== 'string'
      || typeof env.AISEP_APP_MODEL_API_KEY !== 'string' || env.AISEP_APP_MODEL_API_KEY.length === 0) return fallback;
    const checked = validateModelRuntimeDescriptor(JSON.parse(env.AISEP_APP_MODEL_DESCRIPTOR));
    if (!checked.ok) return fallback;
    const descriptor = checked.value;
    return {
      configured:true,
      schema:descriptor.schema,
      protocol:descriptor.protocol,
      profileHash:descriptor.profileHash,
      bindingIds:[...descriptor.bindingIds],
      providerId:descriptor.providerId,
      modelId:descriptor.modelId,
      reasoningEffort:descriptor.reasoningEffort,
      revision:descriptor.revision,
      limits:{...descriptor.limits},
    };
  } catch {
    return fallback;
  }
}
export function assessmentSourceClauses(component) {
  return (CLAUSE_IDS_BY_COMPONENT[component] ?? []).map(id => ({...SOURCE_CLAUSES[id]}));
}
function consensusValues(observations, fieldIds) {
  const values = new Map();
  const conflicts = new Set();
  for (const record of observations) {
    for (const fieldId of fieldIds) {
      if (!Object.hasOwn(record.observationFields, fieldId)) continue;
      if (!values.has(fieldId)) values.set(fieldId, []);
      values.get(fieldId).push(record.observationFields[fieldId]);
    }
  }
  const result = new Map();
  for (const [fieldId, items] of values) {
    const serialized = [...new Set(items.map(value => canonicalJson(value)))];
    if (serialized.length === 1) result.set(fieldId, JSON.parse(serialized[0]));
    else conflicts.add(fieldId);
  }
  return {values:result, conflicts};
}
function consensusMeasurementMethod(observations, component) {
  const methods = [...new Set(observations.map(record => record.measurementMethod))];
  if (methods.length === 1) return methods[0];
  // A phone normally has separate charger, screen and housing observations.
  // Select an actually attested method for this component; retain each other
  // physical field's own attested method in its immutable field-basis record.
  const componentMethod = (COMPONENT_METHODS[component] || []).find(method => methods.includes(method));
  if (componentMethod) return componentMethod;
  const fieldId = PREFIX + 'measurementMethod';
  const observed = observations
    .filter(record => Object.hasOwn(record.observationFields, fieldId))
    .map(record => record.observationFields[fieldId]);
  const unique = [...new Set(observed)];
  return unique.length === 1 ? unique[0] : '';
}
function loadEvidenceRows(db, inspectionId, sessionId, requestedIds) {
  const rows = db.prepare('SELECT * FROM galaxy_evidence WHERE inspection_id=? AND session_id=? ORDER BY recorded_at, evidence_id')
    .all(inspectionId, sessionId).filter(row => !isObservationEvidenceRow(row));
  if (rows.some(row => sha256(Buffer.from(row.original_bytes)) !== row.sha256)) {
    throw Object.assign(new Error('Stored original evidence bytes do not match their recorded SHA-256'), {code:'EVIDENCE_CONTENT_CHANGED'});
  }
  if (!Array.isArray(requestedIds) || requestedIds.length === 0) return rows;
  if (new Set(requestedIds).size !== requestedIds.length) throw Object.assign(new Error('Evidence IDs must be unique'), {code:'EVIDENCE_NOT_FOUND'});
  const byId = new Map(rows.map(row => [row.evidence_id, row]));
  const selected = requestedIds.map(id => byId.get(id));
  if (selected.some(item => !item)) throw Object.assign(new Error('One or more selected evidence records do not belong to the inspection and session'), {code:'EVIDENCE_NOT_FOUND'});
  return selected;
}
function evidenceContent(row) {
  const bytes = Buffer.from(row.original_bytes);
  if (['image/png', 'image/jpeg', 'image/webp'].includes(row.mime_type)) {
    return {kind:'image', bytesBase64:bytes.toString('base64')};
  }
  if (row.mime_type.startsWith('text/') || ['application/json', 'application/xml', 'application/xhtml+xml'].includes(row.mime_type)) {
    return {kind:'text', text:new TextDecoder('utf-8', {fatal:true}).decode(bytes)};
  }
  throw Object.assign(new Error('Evidence MIME type cannot be represented by the model IO envelope'), {code:'EVIDENCE_CONTENT_UNSUPPORTED'});
}
function buildEvidenceEnvelope(rows) {
  return rows.map(row => ({
    metadata:{
      evidenceId:row.evidence_id,
      sha256:row.sha256,
      mimeType:row.mime_type,
      byteLength:Number(row.byte_length),
    },
    content:evidenceContent(row),
  }));
}
function nativeInputTemplate(observations, inspectionId, sessionId, component, proposalId, evidenceId) {
  const template = {
    'test.inspectionId':inspectionId,
    'test.grade':'',
    'test.functionalPass':false,
    [PREFIX + 'proposalId']:proposalId,
    [PREFIX + 'component']:component,
    [PREFIX + 'proposal']:'U',
    [PREFIX + 'sessionId']:sessionId,
    [PREFIX + 'evidenceId']:evidenceId,
    [PREFIX + 'method']:'authenticated-in-person',
    [PREFIX + 'measurementMethod']:consensusMeasurementMethod(observations, component),
    [PREFIX + 'observationNote']:'',
    [PREFIX + 'charging']:'U',
    [PREFIX + 'vibration']:'U',
    [PREFIX + 'sound']:'U',
    [PREFIX + 'lights']:'U',
    [PREFIX + 'lcdIlluminates']:'U',
    [PREFIX + 'computerDetection']:'U',
    [PREFIX + 'otherPowerSignal']:'U',
    [PREFIX + 'otherPowerSignalNote']:'',
    [PREFIX + 'noOtherPowerSigns']:'U',
    [PREFIX + 'powersOn']:'U',
    [PREFIX + 'availableScreenInspected']:'U',
    [PREFIX + 'smallDefectCount']:-1,
    [PREFIX + 'largeDefectCount']:-1,
    [PREFIX + 'equalDefectCount']:-1,
    [PREFIX + 'unclassifiedDefectCount']:-1,
    [PREFIX + 'pinkHue']:'U',
    [PREFIX + 'burnIn']:'U',
    [PREFIX + 'yellowEdges']:'U',
    [PREFIX + 'frontGlass']:'unknown',
    [PREFIX + 'backGlass']:'unknown',
    [PREFIX + 'housing']:'unknown',
    [PREFIX + 'buttons']:'unknown',
    [PREFIX + 'visibleBend']:'U',
  };
  const {values} = consensusValues(observations, OBSERVATION_FIELD_IDS);
  for (const fieldId of OBSERVATION_FIELD_IDS) {
    if (fieldId === PREFIX + 'measurementMethod') continue;
    if (values.has(fieldId) && Object.hasOwn(template, fieldId)) template[fieldId] = values.get(fieldId);
  }
  const notes = observations.map(record => record.observationFields[PREFIX + 'observationNote'])
    .filter(value => typeof value === 'string' && value.trim().length > 0);
  // Separate test notes describe different tasks; preserve each verbatim note
  // instead of treating their different wording as a contradictory fact.
  if (notes.length) template[PREFIX + 'observationNote'] = [...new Set(notes)].join('\n');
  return template;
}
export function assessmentBasisHash({inspectionId, sessionId, evidence, sourceClauses, nativeRevision, observations, modelIdentity, adapterHash}) {
  const evidenceBasis = evidence.map(item => ({
    evidenceId:item.metadata.evidenceId,
    sha256:item.metadata.sha256,
    mimeType:item.metadata.mimeType,
    byteLength:item.metadata.byteLength,
    content:item.content,
  }));
  const sourceBasis = sourceClauses.map(item => ({sourceId:item.sourceId, sha256:item.sha256}));
  return sha256(canonicalJson({
    inspectionId,
    sessionId,
    evidenceBasis,
    sourceBasis,
    nativeRevision,
    observationBasis:observations.map(observationEnvelope),
    modelIdentity,
    adapterHash,
  }));
}
function buildPrompt(request, imageMetadata) {
  const textEvidence = request.evidence.filter(item => item.content.kind === 'text');
  return [
    'You are producing one source-grounded Galaxy used-phone component observation proposal.',
    'Return one JSON object only. Do not use Markdown. Do not claim human review, a final grade, a report, or delivery.',
    'The sole active supplier criteria are the immutable source clauses below. Never invent a compatibility table or numeric Pinky Tool dimension.',
    'Still images cannot establish charging, power-on, vibration, sound, computer detection, or tool fit. Missing physical facts must stay unknown.',
    'The native input proposal must contain every exact native field. Preserve proposalId, inspectionId, sessionId, component, and evidenceId from the supplied native input template.',
    'Every native field must have exactly one fieldBasis row. A physical value needs an authenticated observation record; an image value needs an evidence revision.',
    'Preserve the template measurementMethod for the requested component. Other physical fields can cite their own authenticated records with different measurement methods; preserve those exact per-field facts and record identities.',
    'For charging, vibration, sound, lights, lcdIlluminates, computerDetection, otherPowerSignal, otherPowerSignalNote, noOtherPowerSigns and powersOn, cite a charger-and-observed-signals or physical-pinky-and-sim-tools-and-visual record.',
    'For housing tool fit, cite physical-sim-tool-and-visual or physical-pinky-and-sim-tools-and-visual. For equalDefectCount, cite physical-pinky-tool or physical-pinky-and-sim-tools-and-visual. For availableScreenInspected, cite physical-pinky-tool, visual-screen-test or physical-pinky-and-sim-tools-and-visual.',
    '',
    'SOURCE CLAUSES:',
    JSON.stringify(request.sourceClauses, null, 2),
    '',
    'AUTHENTICATED OBSERVATIONS:',
    JSON.stringify(request.authenticatedObservations, null, 2),
    '',
    'TEXT EVIDENCE CONTENT:',
    JSON.stringify(textEvidence, null, 2),
    '',
    'IMAGE EVIDENCE METADATA (bytes are attached separately in this order):',
    JSON.stringify(imageMetadata, null, 2),
    '',
    'NATIVE INPUT TEMPLATE:',
    JSON.stringify(request.operation.input, null, 2),
    '',
    'REQUIRED RESPONSE SHAPE:',
    JSON.stringify({
      nativeInputProposal:{
        operation:{operationId:'action.inspection.recordTest', input:request.operation.input},
        fieldBasis:[{
          fieldId:'<one exact native field id>',
          evidenceRevisionIds:['<selected evidence id or empty>'],
          observationRecordIds:['<authenticated observation record id or empty>'],
          support:'observed-image|authenticated-physical|source-derived|supplied-business-input|unknown',
          rationale:'<non-empty grounded rationale>',
        }],
      },
      components:[{
        component:request.operation.input[PREFIX + 'component'],
        proposal:'Y|N|U',
        rationale:'<non-empty rationale>',
        sourceClauseIds:['<exact source clause id>'],
        evidenceRevisionIds:['<exact selected evidence id>'],
      }],
    }, null, 2),
  ].join('\n');
}
function unknownPhysicalValue(field, value) {
  if (field === PREFIX + 'otherPowerSignalNote') return value === '';
  if (field === PREFIX + 'housing') return value === 'unknown';
  if (field === PREFIX + 'equalDefectCount') return value === -1;
  return value === 'U';
}
function fieldBasisProblem(value, plan) {
  if (!Array.isArray(value) || value.length !== FIELD_NAMES.length) return 'fieldBasis must contain one row for every exact native field';
  const seen = new Set();
  const evidenceIds = new Set(plan.basis.evidenceRevisionIds);
  const observationById = new Map(plan.observations.map(item => [item.recordId, item]));
  for (const row of value) {
    if (!exactKeys(row, ['fieldId', 'evidenceRevisionIds', 'observationRecordIds', 'support', 'rationale'])) return 'A fieldBasis row has an incomplete or unexpected field set';
    if (typeof row.fieldId !== 'string' || !FIELD_NAMES.includes(row.fieldId) || seen.has(row.fieldId)) return 'fieldBasis field IDs must be exact, unique native fields';
    seen.add(row.fieldId);
    if (!stringArray(row.evidenceRevisionIds, {nonEmpty:false}) || row.evidenceRevisionIds.some(id => !evidenceIds.has(id))) return 'A fieldBasis evidence reference is not part of the exact consumed evidence basis';
    if (!stringArray(row.observationRecordIds, {nonEmpty:false})) return 'A fieldBasis observation reference must be an array of record identifiers';
    for (const recordId of row.observationRecordIds) {
      const observation = observationById.get(recordId);
      if (!observation) return 'A fieldBasis observation reference is not part of the authenticated observation set';
      if (observation.evidenceRevisionIds.length === 0 || observation.evidenceRevisionIds.some(id => !evidenceIds.has(id))) {
        return 'An authenticated observation references evidence outside the exact consumed evidence basis';
      }
    }
    if (!SUPPORT_KINDS.has(row.support)) return 'A fieldBasis support value is not declared';
    if (row.support === 'observed-image' && row.evidenceRevisionIds.length === 0) return 'An observed-image field basis needs an evidence revision';
    if (row.support === 'authenticated-physical' && row.observationRecordIds.length === 0) return 'An authenticated-physical field basis needs an authenticated observation record';
    if (typeof row.rationale !== 'string' || row.rationale.trim().length === 0) return 'Every fieldBasis row needs a non-empty rationale';
  }
  if (seen.size !== FIELD_NAMES.length) return 'fieldBasis must cover every exact native field';
  return null;
}
function componentProposalProblem(value, plan) {
  if (!Array.isArray(value) || value.length !== 1) return 'components must contain exactly one requested component';
  const item = value[0];
  if (!exactKeys(item, ['component', 'proposal', 'rationale', 'sourceClauseIds', 'evidenceRevisionIds'])) return 'The component proposal has an incomplete or unexpected field set';
  if (item.component !== plan.component) return 'The component proposal does not match the requested component';
  if (!['Y', 'N', 'U'].includes(item.proposal)) return 'The component proposal must be Y, N, or U';
  if (typeof item.rationale !== 'string' || item.rationale.trim().length === 0) return 'The component proposal needs a non-empty rationale';
  if (!stringArray(item.sourceClauseIds) || item.sourceClauseIds.length === 0 || item.sourceClauseIds.some(id => !plan.sourceClauseIds.includes(id))) return 'The component proposal must cite at least one exact source clause from the request basis';
  if (!stringArray(item.evidenceRevisionIds) || item.evidenceRevisionIds.length === 0 || item.evidenceRevisionIds.some(id => !plan.basis.evidenceRevisionIds.includes(id))) return 'The component proposal must cite at least one exact evidence revision from the request basis';
  return null;
}
function unsupportedPhysicalFactProblem(input, fieldBasis, plan) {
  const observationById = new Map(plan.observations.map(item => [item.recordId, item]));
  const basisByField = new Map(fieldBasis.map(row => [row.fieldId, row]));
  const measurementMethod = input[PREFIX + 'measurementMethod'];
  for (const field of NON_IMAGE_PHYSICAL_FIELDS) {
    const value = input[field];
    if (unknownPhysicalValue(field, value)) continue;
    const observedValues = [...new Set(plan.observations
      .filter(observation => Object.hasOwn(observation.observationFields, field))
      .map(observation => canonicalJson(observation.observationFields[field])))];
    if (observedValues.length > 1) return field + ' has conflicting current authenticated observations and must remain unknown until the existing policy resolves the conflict';
    const basis = basisByField.get(field);
    if (!basis || basis.support !== 'authenticated-physical' || basis.observationRecordIds.length === 0) {
      return field + ' cannot be inferred from still images, source text, or a missing observation basis';
    }
    if (typeof measurementMethod !== 'string' || measurementMethod.length === 0) return field + ' needs the exact authenticated measurement method';
    for (const recordId of basis.observationRecordIds) {
      const observation = observationById.get(recordId);
      if (!observation || !Object.hasOwn(observation.observationFields, field)) return field + ' is not the exact field attested by its referenced observation';
      if (canonicalJson(observation.observationFields[field]) !== canonicalJson(value)) return field + ' does not match the exact value attested by its referenced observation';
      if (!compatiblePhysicalFieldMethod(field, observation.measurementMethod)) return field + ' does not have a compatible measurement method attested by its referenced observation';
    }
  }
  return null;
}
export function validateModelValue(value, plan, world, actorId) {
  if (!exactKeys(value, ['nativeInputProposal', 'components'])) return {problem:'Model response must contain only nativeInputProposal and components'};
  const proposal = value.nativeInputProposal;
  if (!exactKeys(proposal, ['operation', 'fieldBasis'])) return {problem:'nativeInputProposal must contain only operation and fieldBasis'};
  if (!exactKeys(proposal.operation, ['operationId', 'input']) || proposal.operation.operationId !== 'action.inspection.recordTest') return {problem:'nativeInputProposal.operation is not the adopted recordTest operation'};
  const inputProblem = validateInput(RECORD_TEST, proposal.operation.input);
  if (inputProblem) return {problem:'Native input proposal failed the source-owned schema: ' + inputProblem};
  if (proposal.operation.input['test.inspectionId'] !== plan.inspectionId
    || proposal.operation.input[PREFIX + 'sessionId'] !== plan.sessionId
    || proposal.operation.input[PREFIX + 'component'] !== plan.component
    || proposal.operation.input[PREFIX + 'proposalId'] !== plan.proposalId
    || proposal.operation.input[PREFIX + 'evidenceId'] !== plan.evidenceId
    || proposal.operation.input[PREFIX + 'method'] !== 'authenticated-in-person'
    || proposal.operation.input['test.grade'] !== ''
    || proposal.operation.input['test.functionalPass'] !== false
    || !['Y', 'N', 'U'].includes(proposal.operation.input[PREFIX + 'proposal'])
    || proposal.operation.input[PREFIX + 'measurementMethod'] !== plan.operationInput[PREFIX + 'measurementMethod']
    || proposal.operation.input[PREFIX + 'observationNote'] !== plan.operationInput[PREFIX + 'observationNote']) {
    return {problem:'The native input proposal changed a fixed identity, observed measurement method, observation note, component, session, evidence, or method field'};
  }
  const basisProblem = fieldBasisProblem(proposal.fieldBasis, plan);
  if (basisProblem) return {problem:basisProblem};
  const componentProblem = componentProposalProblem(value.components, plan);
  if (componentProblem) return {problem:componentProblem};
  if (value.components[0].proposal !== proposal.operation.input[PREFIX + 'proposal']) return {problem:'The component proposal disagrees with the native input proposal'};
  const physicalProblem = unsupportedPhysicalFactProblem(proposal.operation.input, proposal.fieldBasis, plan);
  if (physicalProblem) return {problem:physicalProblem};
  const native = executeCommand(world, 'action.inspection.recordTest', proposal.operation.input, [INSPECTOR_ROLE], actorId);
  if (native.status !== 'allowed') {
    return {status:'pending', problem:'The exact native guard cannot represent the current unknown or incomplete observation basis', failureCode:'NATIVE_GUARD_PENDING', nativeInputProposal:proposal, components:value.components};
  }
  const derived = native.state['evolution.change-c2c8d8a8f9d3c8a3e7408efb.field.componentProposals']
    .find(item => item.proposalId === plan.proposalId)?.derivedDecision;
  if (!['Y', 'N', 'U'].includes(derived) || derived !== value.components[0].proposal) {
    return {problem:'The native derived decision does not match the proposed component result'};
  }
  return {status:'succeeded', nativeInputProposal:proposal, components:value.components};
}
function errorBody(status, code, message, currentRevision = null) {
  return {status, code, message, currentRevision};
}
function assessmentResponse(status, attemptId, basisHash, components = [], failure = null, nativeInputProposal = null) {
  return {status, attemptId, basisHash, components, failure, nativeInputProposal};
}
function receiptReplay(row) {
  return {statusCode:Number(row.status_code), response:JSON.parse(row.response_json), resultingRevision:Number(row.resulting_revision), replay:true};
}
function connectorMetadataProblem(meta, expected) {
  if (meta === undefined || meta === null) return null;
  if (!plainObject(meta)) return 'Connector metadata must be an object';
  for (const key of ['providerId','modelId','reasoningEffort','revision']) {
    if (Object.hasOwn(meta, key) && meta[key] !== expected[key]) return 'Connector metadata does not match the provisioned model identity: ' + key;
  }
  return null;
}

/** Create the optional configured assessment adapter. Construction is network-free. */
export function createAssessmentService({env = process.env, connector = null} = {}) {
  const modelConnector = connector ?? createModelConnector({env});
  const modelIdentity = assessmentModelIdentity(env);
  return Object.freeze({
    async propose({db, inspectionId, sessionId, component, nativeRevision, evidenceIds = [], actorId, actorRoles = [], expectedRevision, idempotencyKey, payloadSha256, recheck}) {
      const revision = readRevision(db);
      const world = readWorld(db);
      if (!world['field.inspection.rows'].some(row => row.inspectionId === inspectionId)) {
        return {statusCode:404, response:errorBody('error', 'not-found', 'Inspection was not found', revision)};
      }
      if (revision !== nativeRevision || expectedRevision !== nativeRevision) {
        return {statusCode:409, response:errorBody('stale', 'stale-revision', 'The native revision is stale', revision)};
      }
      if (!['power', 'lcd', 'mechanical'].includes(component)) {
        return {statusCode:400, response:errorBody('error', 'invalid-input', 'Unknown component', revision)};
      }
      let selected;
      try { selected = loadEvidenceRows(db, inspectionId, sessionId, evidenceIds); }
      catch (error) { return {statusCode:422, response:errorBody('error', 'incompatible-evidence', error.message, revision)}; }
      if (selected.length === 0) {
        return {statusCode:422, response:errorBody('pending', 'unknown-fact', 'At least one exact original evidence item is required', revision)};
      }
      let evidence;
      try { evidence = buildEvidenceEnvelope(selected); }
      catch (error) { return {statusCode:422, response:errorBody('error', 'incompatible-evidence', error.message, revision)}; }
      let observations;
      try { observations = listObservationRecords(db, inspectionId, sessionId, selected.map(row => row.evidence_id)); }
      catch (error) { return {statusCode:422, response:errorBody('error', 'incompatible-evidence', 'Authenticated observations could not be verified: ' + error.message, revision)}; }
      const sourceClauses = assessmentSourceClauses(component);
      const attemptId = 'assessment_' + crypto.randomBytes(12).toString('hex');
      const correlationId = 'corr_' + crypto.randomBytes(12).toString('hex');
      const proposalId = 'model-proposal-' + attemptId;
      const evidenceId = selected[0].evidence_id;
      const operationInput = nativeInputTemplate(observations, inspectionId, sessionId, component, proposalId, evidenceId);
      const evidenceRevisionIds = selected.map(row => row.evidence_id);
      const sourceHashes = [...new Set(sourceClauses.map(item => item.sha256))];
      const basisHash = assessmentBasisHash({
        inspectionId, sessionId, evidence, sourceClauses, nativeRevision,
        observations, modelIdentity, adapterHash:ADAPTER_HASH,
      });
      const basis = {inspectionId, sessionId, evidenceRevisionIds, sourceHashes, nativeRevision, basisHash};
      const observationEnvelopes = observations.map(observationEnvelope);
      const request = {
        operation:{operationId:'action.inspection.recordTest', input:operationInput},
        basis,
        evidence,
        authenticatedObservations:observationEnvelopes,
        sourceClauses,
      };
      const requestText = canonicalJson(request);
      const imageMetadata = selected.filter(row => ['image/png', 'image/jpeg', 'image/webp'].includes(row.mime_type))
        .map(row => ({evidenceId:row.evidence_id, mimeType:row.mime_type, byteLength:Number(row.byte_length), sha256:row.sha256}));
      const images = selected.filter(row => ['image/png', 'image/jpeg', 'image/webp'].includes(row.mime_type))
        .map(row => ({mimeType:row.mime_type, bytes:Buffer.from(row.original_bytes)}));
      const pending = assessmentResponse('pending', attemptId, basis.basisHash);
      let reservation;
      try {
        reservation = withinTransaction(db, () => {
          const existing = getReceipt(db, actorId, ASSESSMENT_OPERATION_ID, ASSESSMENT_TARGET_NAMESPACE, idempotencyKey);
          if (existing) return existing;
          const predecessor = db.prepare('SELECT attempt_id FROM galaxy_assessment_attempts WHERE inspection_id=? AND component=? ORDER BY started_at DESC, attempt_id DESC LIMIT 1').get(inspectionId, component);
          db.prepare('INSERT INTO galaxy_assessment_attempts (attempt_id, operation_id, inspection_id, component, basis_hash, basis_json, request_json, request_sha256, response_json, response_sha256, model_identity_json, adapter_hash, status, result_json, failure_json, predecessor_id, actor_id, started_at, completed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?, NULL, NULL, ?, ?, ?, NULL)')
            .run(attemptId, 'action.inspection.recordTest', inspectionId, component, basis.basisHash, canonicalJson(basis),
              requestText, sha256(requestText), JSON.stringify(modelIdentity), ADAPTER_HASH, 'pending',
              predecessor?.attempt_id ?? null, actorId, nowIso());
          putReceipt(db, {
            principalId:actorId, operationId:ASSESSMENT_OPERATION_ID, targetNamespace:ASSESSMENT_TARGET_NAMESPACE,
            idempotencyKey, payloadSha256, statusCode:202, response:pending,
            resultingRevision:revision, recordedAt:nowIso(),
          });
          return null;
        });
      } catch (error) {
        return {statusCode:500, response:errorBody('error', 'unavailable-assessment', 'The assessment request could not be reserved: ' + error.message, revision)};
      }
      if (reservation) {
        if (reservation.payload_sha256 !== payloadSha256) {
          return {statusCode:409, response:errorBody('error', 'idempotency-conflict', 'The idempotency key was already used with a different payload', revision)};
        }
        return receiptReplay(reservation);
      }
      let observed = null;
      let final;
      try {
        observed = await modelConnector.observeJson({
          bindingId:ASSESSMENT_BINDING_ID,
          text:buildPrompt(request, imageMetadata),
          images,
        });
        if (!observed.ok) {
          const status = observed.code === 'MODEL_NOT_CONFIGURED' ? 'unavailable' : 'failed';
          final = {
            statusCode:200,
            response:assessmentResponse(status, attemptId, basis.basisHash, [], {
              code:observed.code || 'MODEL_UNAVAILABLE',
              message:status === 'unavailable'
                ? 'Model runtime is not configured; capture authenticated physical observations or configure the model runtime.'
                : 'Model assessment is unavailable or failed; capture authenticated physical observations or request evidence.',
            }),
          };
        } else if (!modelIdentity.configured) {
          final = {
            statusCode:200,
            response:assessmentResponse('unavailable', attemptId, basis.basisHash, [], {
              code:'MODEL_NOT_CONFIGURED',
              message:'No exact configured model runtime was provisioned for this process; the unconfigured result cannot become a native proposal.',
            }),
          };
        } else {
          const metadataProblem = connectorMetadataProblem(observed.meta, modelIdentity);
          let authority = null;
          try { authority = typeof recheck === 'function' ? await recheck() : null; } catch { authority = null; }
          const currentRevision = readRevision(db);
          const rolesMatch = authority && sameStringArray([...authority.roles].sort(), [...actorRoles].sort());
          let currentEvidence = null;
          try { currentEvidence = loadEvidenceRows(db, inspectionId, sessionId, evidenceIds); } catch {}
          const evidenceMatch = currentEvidence && sameStringArray(currentEvidence.map(row => row.evidence_id), basis.evidenceRevisionIds)
            && currentEvidence.every((row, index) => row.sha256 === selected[index].sha256);
          let currentObservations = null;
          try { currentObservations = listObservationRecords(db, inspectionId, sessionId, evidenceRevisionIds); } catch {}
          const observationsMatch = currentObservations
            && canonicalJson(currentObservations.map(observationEnvelope)) === canonicalJson(observationEnvelopes);
          if (!authority || !rolesMatch || currentRevision !== basis.nativeRevision || !evidenceMatch || !observationsMatch || metadataProblem) {
            final = {
              statusCode:409,
              response:errorBody('stale', 'stale-revision', metadataProblem || 'Session authority, native revision, consumed evidence, or authenticated observations changed after the awaited model call', currentRevision),
            };
          } else {
            const checked = validateModelValue(observed.value, {
              inspectionId, sessionId, component, proposalId, evidenceId, basis,
              observations, sourceClauseIds:sourceClauses.map(item => item.sourceId), operationInput,
            }, world, actorId);
            if (checked.status === 'pending') {
              final = {
                statusCode:200,
                response:assessmentResponse('pending', attemptId, basis.basisHash, checked.components, {
                  code:checked.failureCode,
                  message:checked.problem,
                }, checked.nativeInputProposal),
              };
            } else if (checked.problem) {
              final = {
                statusCode:200,
                response:assessmentResponse('failed', attemptId, basis.basisHash, [], {code:'INVALID_MODEL_RESULT', message:checked.problem}),
              };
            } else {
              final = {
                statusCode:200,
                response:assessmentResponse('succeeded', attemptId, basis.basisHash, checked.components, null, checked.nativeInputProposal),
              };
            }
          }
        }
      } catch (error) {
        observed = observed ?? {ok:false, code:'MODEL_TRANSPORT_FAILED'};
        final = {
          statusCode:200,
          response:assessmentResponse('failed', attemptId, basis.basisHash, [], {
            code:'MODEL_TRANSPORT_FAILED',
            message:'Model assessment failed: ' + String(error?.message ?? error),
          }),
        };
      }
      const completedAt = nowIso();
      const attemptStatus = final.response.status === 'stale' ? 'stale'
        : final.response.status === 'succeeded' ? 'succeeded'
        : final.response.status === 'unavailable' ? 'unavailable'
        : final.response.status === 'pending' ? 'pending' : 'failed';
      withinTransaction(db, () => {
        const responseText = JSON.stringify(observed);
        db.prepare('UPDATE galaxy_assessment_attempts SET status=?, response_json=?, response_sha256=?, result_json=?, failure_json=?, completed_at=? WHERE attempt_id=?')
          .run(attemptStatus, responseText, sha256(responseText), JSON.stringify(final.response),
            final.response.failure ? JSON.stringify(final.response.failure) : null, completedAt, attemptId);
        const resultingRevision = readRevision(db);
        updateReceipt(db, {
          principalId:actorId, operationId:ASSESSMENT_OPERATION_ID, targetNamespace:ASSESSMENT_TARGET_NAMESPACE,
          idempotencyKey, statusCode:final.statusCode, response:final.response,
          resultingRevision, recordedAt:completedAt,
        });
        insertAudit(db, {
          eventId:'audit_' + crypto.randomBytes(12).toString('hex'), actorId, operationId:ASSESSMENT_OPERATION_ID,
          subjectId:inspectionId, priorRevision:basis.nativeRevision, resultingRevision, basisHash:basis.basisHash,
          correlationId, outcome:final.response.status,
          details:{attemptId, component, evidenceRevisionIds:basis.evidenceRevisionIds,
            observationRecordIds:observationEnvelopes.map(item => item.recordId),
            observationContentHashes:observations.map(item => item.contentSha256)},
          recordedAt:completedAt,
        });
      });
      return {statusCode:final.statusCode, response:final.response, resultingRevision:readRevision(db)};
    },
  });
}


