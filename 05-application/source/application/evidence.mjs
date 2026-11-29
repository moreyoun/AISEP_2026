// Immutable original evidence bytes and authenticated physical-observation records.
import crypto from 'node:crypto';
import {sha256, canonicalJson, nowIso} from './database.mjs';

export const MAX_EVIDENCE_BYTES = 8 * 1024 * 1024;
export const OBSERVATION_ACQUISITION_METHOD = 'galaxy.authenticated-physical-observation/1';
export const OBSERVATION_MIME_TYPE = 'application/vnd.galaxy.physical-observation+json';
export const OBSERVATION_FIELD_IDS = Object.freeze([
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.measurementMethod',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.observationNote',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.charging',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.vibration',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.sound',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.lights',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.lcdIlluminates',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.computerDetection',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.otherPowerSignal',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.otherPowerSignalNote',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.noOtherPowerSigns',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.powersOn',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.availableScreenInspected',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.smallDefectCount',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.largeDefectCount',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.equalDefectCount',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.unclassifiedDefectCount',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.pinkHue',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.burnIn',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.yellowEdges',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.frontGlass',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.backGlass',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.housing',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.buttons',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.visibleBend',
]);
const OBSERVATION_FIELD_SET = new Set(OBSERVATION_FIELD_IDS);
const OBSERVATION_INTEGER_FIELDS = new Set([
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.smallDefectCount',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.largeDefectCount',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.equalDefectCount',
  'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.unclassifiedDefectCount',
]);
const OBSERVATION_RECORD_KEYS = Object.freeze(['recordId','inspectionId','sessionId','attestingActorId','recordedAt','measurementMethod','observationFields','evidenceRevisionIds']);
const UPLOAD_KEYS = Object.freeze(['inspectionId','sessionId','predecessorId','sha256','mimeType','originalName','bytesBase64','acquisitionMethod','originalNote']);
const CAPTURE_KEYS = Object.freeze(['recordId','inspectionId','sessionId','measurementMethod','observationFields','evidenceRevisionIds']);

function exactKeys(value, keys) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const own = Object.keys(value);
  return own.length === keys.length && keys.every(key => Object.hasOwn(value, key));
}
function plainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function validText(value, maximum = 1024) {
  return typeof value === 'string' && value.length > 0 && value.length <= maximum;
}
function validIdentifier(value) {
  return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/u.test(value);
}
function sameStringArray(left, right) {
  return Array.isArray(left) && Array.isArray(right)
    && left.length === right.length && left.every((value, index) => value === right[index]);
}
export function validateEvidenceUpload(body) {
  if (!exactKeys(body, UPLOAD_KEYS)) return 'Evidence request has an incomplete or unexpected field set';
  if (!validText(body.inspectionId, 256)) return 'inspectionId must be non-empty text';
  if (!validText(body.sessionId, 256)) return 'sessionId must be non-empty text';
  if (body.predecessorId !== null && !validText(body.predecessorId, 256)) return 'predecessorId must be null or non-empty text';
  if (typeof body.sha256 !== 'string' || !/^[a-f0-9]{64}$/u.test(body.sha256)) return 'sha256 must be 64 lowercase hex characters';
  if (!validText(body.mimeType, 127)) return 'mimeType must be non-empty text';
  if (!validText(body.originalName, 255)) return 'originalName must be non-empty text';
  if (typeof body.bytesBase64 !== 'string') return 'bytesBase64 must be text';
  if (!validText(body.acquisitionMethod, 256)) return 'acquisitionMethod must be non-empty text';
  if (typeof body.originalNote !== 'string' || body.originalNote.length > 4096) return 'originalNote must be bounded text';
  return null;
}
export function isObservationEvidenceRow(row) {
  return Boolean(row && row.acquisition_method === OBSERVATION_ACQUISITION_METHOD);
}
function observationValueProblem(fieldId, value) {
  if (OBSERVATION_INTEGER_FIELDS.has(fieldId)) {
    return Number.isSafeInteger(value) && value >= -1 ? null : `${fieldId} must be an integer greater than or equal to -1`;
  }
  return typeof value === 'string' && value.length <= 4096 ? null : `${fieldId} must be bounded text`;
}
export function validateObservationCapture(body) {
  if (!exactKeys(body, CAPTURE_KEYS)) return 'Observation request has an incomplete or unexpected field set';
  if (!validText(body.inspectionId, 256)) return 'inspectionId must be non-empty text';
  if (!validText(body.sessionId, 256)) return 'sessionId must be non-empty text';
  if (body.recordId !== undefined && !validIdentifier(body.recordId)) return 'recordId must be a bounded identifier';
  if (!validText(body.measurementMethod, 256)) return 'measurementMethod must be non-empty text';
  if (!plainObject(body.observationFields)) return 'observationFields must be an object';
  const fieldIds = Object.keys(body.observationFields);
  if (fieldIds.length === 0) return 'observationFields must contain at least one declared native field';
  for (const fieldId of fieldIds) {
    if (!OBSERVATION_FIELD_SET.has(fieldId)) return `observationFields contains an undeclared native field: ${fieldId}`;
    const problem = observationValueProblem(fieldId, body.observationFields[fieldId]);
    if (problem) return problem;
  }
  const observationMethodField = 'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.measurementMethod';
  if (Object.hasOwn(body.observationFields, observationMethodField)
    && body.observationFields[observationMethodField] !== body.measurementMethod) {
    return 'The observation field measurementMethod must equal the record measurementMethod';
  }
  if (!Array.isArray(body.evidenceRevisionIds) || body.evidenceRevisionIds.length === 0) {
    return 'evidenceRevisionIds must contain at least one immutable evidence reference';
  }
  if (new Set(body.evidenceRevisionIds).size !== body.evidenceRevisionIds.length
    || body.evidenceRevisionIds.some(id => !validText(id, 256))) {
    return 'evidenceRevisionIds must contain unique non-empty evidence identifiers';
  }
  return null;
}
function parseObservationRow(row) {
  if (!isObservationEvidenceRow(row)) return null;
  const bytes = Buffer.from(row.original_bytes);
  if (sha256(bytes) !== row.sha256) throw new Error('Observation content digest does not match its immutable bytes');
  let record;
  try { record = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes)); }
  catch { throw new Error('Observation content is not valid UTF-8 JSON'); }
  if (!exactKeys(record, OBSERVATION_RECORD_KEYS)
    || record.recordId !== row.evidence_id
    || record.inspectionId !== row.inspection_id
    || record.sessionId !== row.session_id
    || record.attestingActorId !== row.actor_id
    || record.recordedAt !== row.recorded_at
    || record.measurementMethod !== row.original_note) {
    throw new Error('Observation envelope does not match its immutable storage identity');
  }
  const captureProblem = validateObservationCapture({
    recordId:record.recordId,
    inspectionId:record.inspectionId,
    sessionId:record.sessionId,
    measurementMethod:record.measurementMethod,
    observationFields:record.observationFields,
    evidenceRevisionIds:record.evidenceRevisionIds,
  });
  if (captureProblem) throw new Error('Stored observation envelope is invalid: ' + captureProblem);
  return {...record, contentSha256:sha256(bytes)};
}
export function observationEnvelope(record) {
  return {
    recordId:record.recordId,
    inspectionId:record.inspectionId,
    sessionId:record.sessionId,
    attestingActorId:record.attestingActorId,
    recordedAt:record.recordedAt,
    measurementMethod:record.measurementMethod,
    observationFields:{...record.observationFields},
    evidenceRevisionIds:[...record.evidenceRevisionIds],
  };
}
export function storeEvidence(db, body, actorId) {
  const problem = validateEvidenceUpload(body);
  if (problem) throw Object.assign(new Error(problem), {code:'invalid-input'});
  const bytes = Buffer.from(body.bytesBase64, 'base64');
  if (bytes.length === 0) throw Object.assign(new Error('Evidence bytes must not be empty'), {code:'invalid-input'});
  if (bytes.length > MAX_EVIDENCE_BYTES) throw Object.assign(new Error('Evidence bytes exceed the 8 MiB limit'), {code:'invalid-input'});
  if (sha256(bytes) !== body.sha256) throw Object.assign(new Error('Evidence bytes do not match sha256'), {code:'incompatible-evidence'});
  const row = db.prepare('SELECT * FROM galaxy_evidence WHERE evidence_id=?').get(body.predecessorId);
  if (body.predecessorId !== null) {
    if (!row || isObservationEvidenceRow(row)) throw Object.assign(new Error('Predecessor evidence was not found'), {code:'not-found'});
    if (row.inspection_id !== body.inspectionId || row.session_id !== body.sessionId) {
      throw Object.assign(new Error('Predecessor evidence belongs to another phone or acquisition session'), {code:'incompatible-evidence'});
    }
  }
  const evidenceId = 'evidence_' + crypto.randomBytes(12).toString('hex');
  db.prepare('INSERT INTO galaxy_evidence (evidence_id, inspection_id, session_id, predecessor_id, sha256, mime_type, original_name, byte_length, original_bytes, acquisition_method, original_note, actor_id, recorded_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(evidenceId, body.inspectionId, body.sessionId, body.predecessorId, body.sha256, body.mimeType,
      body.originalName, bytes.length, bytes, body.acquisitionMethod, body.originalNote, actorId, nowIso());
  return {evidenceId, sha256:body.sha256, mimeType:body.mimeType, byteLength:bytes.length};
}
export function storeObservation(db, body, actorId, recordedAt = nowIso()) {
  const normalized = {...body, recordId:body.recordId ?? 'observation_' + crypto.randomBytes(12).toString('hex')};
  const problem = validateObservationCapture(normalized);
  if (problem) throw Object.assign(new Error(problem), {code:'invalid-input'});
  const recordId = normalized.recordId;
  if (db.prepare('SELECT 1 AS present FROM galaxy_evidence WHERE evidence_id=?').get(recordId)) {
    throw Object.assign(new Error('An immutable record already uses this recordId'), {code:'idempotency-conflict'});
  }
  const evidenceRows = normalized.evidenceRevisionIds.map(evidenceId =>
    db.prepare('SELECT * FROM galaxy_evidence WHERE evidence_id=?').get(evidenceId));
  if (evidenceRows.some(row => !row)) {
    throw Object.assign(new Error('An observation evidence reference was not found'), {code:'incompatible-evidence'});
  }
  if (evidenceRows.some(row => row.inspection_id !== normalized.inspectionId || row.session_id !== normalized.sessionId || isObservationEvidenceRow(row) || sha256(Buffer.from(row.original_bytes)) !== row.sha256)) {
    throw Object.assign(new Error('Observation evidence references must be immutable original evidence for the exact phone and session'), {code:'incompatible-evidence'});
  }
  const record = {
    recordId,
    inspectionId:body.inspectionId,
    sessionId:body.sessionId,
    attestingActorId:actorId,
    recordedAt,
    measurementMethod:body.measurementMethod,
    observationFields:{...body.observationFields},
    evidenceRevisionIds:[...body.evidenceRevisionIds],
  };
  const text = canonicalJson(record);
  const bytes = Buffer.from(text, 'utf8');
  const contentSha256 = sha256(bytes);
  db.prepare('INSERT INTO galaxy_evidence (evidence_id, inspection_id, session_id, predecessor_id, sha256, mime_type, original_name, byte_length, original_bytes, acquisition_method, original_note, actor_id, recorded_at) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(recordId, record.inspectionId, record.sessionId, contentSha256, OBSERVATION_MIME_TYPE,
      recordId + '.observation.json', bytes.length, bytes, OBSERVATION_ACQUISITION_METHOD,
      record.measurementMethod, actorId, record.recordedAt);
  return {...record, contentSha256};
}
export function getObservationRecord(db, recordId) {
  const row = db.prepare('SELECT * FROM galaxy_evidence WHERE evidence_id=?').get(recordId);
  return row ? parseObservationRow(row) : null;
}
export function listObservationRecords(db, inspectionId, sessionId, evidenceIds = null) {
  const rows = db.prepare('SELECT * FROM galaxy_evidence WHERE inspection_id=? AND session_id=? AND acquisition_method=? ORDER BY recorded_at, evidence_id')
    .all(inspectionId, sessionId, OBSERVATION_ACQUISITION_METHOD);
  const records = rows.map(parseObservationRow);
  if (!Array.isArray(evidenceIds)) return records;
  const selected = new Set(evidenceIds);
  return records.filter(record => record.evidenceRevisionIds.length > 0
    && record.evidenceRevisionIds.every(id => selected.has(id)));
}
export function getEvidence(db, evidenceId) {
  const row = db.prepare('SELECT * FROM galaxy_evidence WHERE evidence_id=?').get(evidenceId);
  if (!row || isObservationEvidenceRow(row)) return null;
  return {
    metadata:{evidenceId:row.evidence_id, sha256:row.sha256, mimeType:row.mime_type, byteLength:Number(row.byte_length)},
    bytes:Buffer.from(row.original_bytes),
    inspectionId:row.inspection_id,
    sessionId:row.session_id,
    actorId:row.actor_id,
  };
}
export function listEvidence(db, inspectionId, sessionId) {
  return db.prepare('SELECT * FROM galaxy_evidence WHERE inspection_id=? AND session_id=? AND acquisition_method<>? ORDER BY recorded_at, evidence_id')
    .all(inspectionId, sessionId, OBSERVATION_ACQUISITION_METHOD).map(row => ({
      evidenceId:row.evidence_id, sha256:row.sha256, mimeType:row.mime_type,
      byteLength:Number(row.byte_length), originalName:row.original_name,
      acquisitionMethod:row.acquisition_method, originalNote:row.original_note,
      predecessorId:row.predecessor_id, actorId:row.actor_id, recordedAt:row.recorded_at,
    }));
}




