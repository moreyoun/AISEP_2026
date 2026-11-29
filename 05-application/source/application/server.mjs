// Galaxy used-phone inspection HTTP application.
import http from 'node:http';
import crypto from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openDatabase, readRevision, readWorld, withinTransaction, writeState, insertAudit, getReceipt, putReceipt, sha256, canonicalJson, nowIso} from './database.mjs';
import {OPERATION_METADATA, executeCommand, executeQuery, validateInput} from './domain.mjs';
import {issueSession, resolveSession, principalOf, csrfMatches, revokeSession, sessionCookie, expiredSessionCookie, verifyPassword, findEnabledUser} from './authentication.mjs';
import {readJsonBody, sendJson, sendError, sendStatic, parseRevisionHeader, HttpError} from './transport.mjs';
import {storeEvidence, getEvidence, listEvidence, storeObservation, getObservationRecord, listObservationRecords, observationEnvelope, isObservationEvidenceRow} from './evidence.mjs';
import {persistReportSnapshot, persistDeliveryEvent, listReportSnapshots, getReportSnapshot, currentReportBasis, reportBasisIsCurrent} from './reports.mjs';
import {createAssessmentService, ASSESSMENT_OPERATION_ID, ASSESSMENT_TARGET_NAMESPACE, ASSESSMENT_ADAPTER_HASH, ASSESSMENT_PREFIX, assessmentModelIdentity, assessmentSourceClauses, assessmentBasisHash, validateModelValue} from './assessment.mjs';
import {createAppearanceService} from './appearance.mjs';
const OBSERVATION_CAPTURE_OPERATION_ID = 'transport.galaxy.observation-capture';
const OBSERVATION_TARGET_NAMESPACE = 'galaxy.observation';

const COMMANDS = new Map(OPERATION_METADATA.filter(item => item.kind === 'command').map(item => [item.id, item]));
const QUERIES = new Map(OPERATION_METADATA.filter(item => item.kind === 'query').map(item => [item.id, item]));
const COMMAND_PATHS = new Map([...COMMANDS.keys()].map(id => ['/api/commands/' + id, id]));
const QUERY_PATHS = new Map([...QUERIES.keys()].map(id => ['/api/queries/' + id, id]));

function cliValue(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}
function requireSession(db, request, response) {
  const session = resolveSession(db, request);
  if (!session) throw new HttpError(401, 'unauthenticated', 'A current authenticated session is required', readRevision(db), 'denied');
  const enabled = findEnabledUser(db, session.userId);
  if (!enabled) throw new HttpError(401, 'unauthenticated', 'The account is no longer enabled', readRevision(db), 'denied');
  return session;
}
function requireCsrf(session, request, db) {
  if (!csrfMatches(session, request)) throw new HttpError(403, 'forbidden', 'A valid CSRF token is required', readRevision(db), 'denied');
}
function requireMutationHeaders(request, db) {
  const expectedRevision = parseRevisionHeader(request.headers['if-match']);
  const idempotencyKey = request.headers['idempotency-key'];
  if (expectedRevision === null) throw new HttpError(400, 'invalid-input', 'If-Match must contain the current native revision', readRevision(db));
  if (typeof idempotencyKey !== 'string' || idempotencyKey.length < 1 || idempotencyKey.length > 200) {
    throw new HttpError(400, 'invalid-input', 'Idempotency-Key is required and must be 1-200 characters', readRevision(db));
  }
  return {expectedRevision, idempotencyKey};
}
function exactObject(value, keys) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const own = Object.keys(value);
  return own.length === keys.length && keys.every(key => Object.hasOwn(value, key));
}
function sameStringArray(left, right) {
  return Array.isArray(left) && Array.isArray(right) && left.length === right.length && left.every((value, index) => value === right[index]);
}
function receiptResponse(row) {
  return {body:JSON.parse(row.response_json), statusCode:Number(row.status_code), resultingRevision:Number(row.resulting_revision), replay:true};
}
function storeReceiptOutcome(db, receipt) {
  putReceipt(db, receipt);
  return receipt;
}
function auditOutcome(db, {session, operationId, subjectId, priorRevision, nextRevision, basisHash, correlationId, outcome, details}) {
  insertAudit(db, {
    eventId:'audit_' + crypto.randomBytes(12).toString('hex'), actorId:session.actorId,
    operationId, subjectId, priorRevision, resultingRevision:nextRevision, basisHash,
    correlationId, outcome, details, recordedAt:nowIso(),
  });
}

async function handleLogin(db, request, response, secureCookies) {
  const body = await readJsonBody(request, 16384);
  if (!exactObject(body, ['username','password']) || typeof body.username !== 'string' || typeof body.password !== 'string' || !body.username || !body.password) {
    throw new HttpError(400, 'invalid-input', 'Login requires username and password');
  }
  const user = db.prepare('SELECT * FROM aisep_auth_users WHERE username=?').get(body.username);
  const candidate = user ?? {password_hash:'00'.repeat(64), password_salt:'00'.repeat(16), disabled:0};
  const valid = verifyPassword(body.password, candidate) && Boolean(user);
  if (!valid) throw new HttpError(401, 'unauthenticated', 'Invalid username or password', null, 'denied');
  if (user.disabled) throw new HttpError(403, 'forbidden', 'The account is disabled', null, 'denied');
  const session = issueSession(db, user.user_id);
  response.setHeader('set-cookie', sessionCookie(session.cookieValue, secureCookies));
  let roles = [];
  try { roles = JSON.parse(user.role_ids_json); } catch {}
  sendJson(response, 200, {principal:{actorId:user.user_id, roles}, csrfToken:session.csrfToken});
}
function handleSession(db, request, response) {
  const session = resolveSession(db, request);
  if (!session) return sendJson(response, 200, {principal:null, csrfToken:null});
  sendJson(response, 200, {principal:principalOf(session), csrfToken:session.csrfToken});
}
function handleLogout(db, request, response) {
  const session = resolveSession(db, request);
  if (session && !csrfMatches(session, request)) throw new HttpError(403, 'forbidden', 'A valid CSRF token is required', null, 'denied');
  if (session) revokeSession(db, session);
  response.setHeader('set-cookie', expiredSessionCookie());
  sendJson(response, 200, {ok:true});
}

async function handleCommand(db, request, response, operationId) {
  const operation = COMMANDS.get(operationId);
  const session = requireSession(db, request, response);
  requireCsrf(session, request, db);
  const {expectedRevision, idempotencyKey} = requireMutationHeaders(request, db);
  const body = await readJsonBody(request, 2 * 1024 * 1024);
  const inputProblem = validateInput(operation, body);
  if (inputProblem) throw new HttpError(400, 'invalid-input', inputProblem, readRevision(db));
  const correlationId = 'corr_' + crypto.randomBytes(12).toString('hex');
  const targetNamespace = 'native.entity.inspection';
  const payloadSha256 = sha256(canonicalJson({operationId, body, expectedRevision}));
  const outcome = withinTransaction(db, () => {
    if (!session.roles.some(role => operation.allowedRoles.includes(role))) throw new HttpError(403, 'forbidden', 'The authenticated principal lacks the adopted role for this operation.', readRevision(db), 'denied');
    const existing = getReceipt(db, session.actorId, operationId, targetNamespace, idempotencyKey);
    if (existing) {
      if (existing.payload_sha256 !== payloadSha256) throw new HttpError(409, 'idempotency-conflict', 'The idempotency key was already used with a different payload', readRevision(db), 'error');
      return receiptResponse(existing);
    }
    const priorRevision = readRevision(db);
    if (priorRevision !== expectedRevision) throw new HttpError(409, 'stale-revision', 'The native revision is stale', priorRevision, 'stale');
    const world = readWorld(db);
    const targetInspectionId = operationInspectionId(operationId, body);
    if (targetInspectionId !== null && !world['field.inspection.rows'].some(row => row.inspectionId === targetInspectionId)) {
      throw new HttpError(404, 'not-found', 'Inspection was not found', priorRevision, 'error');
    }
    let assessmentLink = null;
    if (operationId === 'action.inspection.recordTest') {
      assertRecordTestEvidence(db, body);
      assessmentLink = resolveAssessmentAttempt(db, {input:body, actorId:session.actorId, priorRevision});
    }
    const native = executeCommand(world, operationId, body, session.roles, session.actorId);
    const basisHash = sha256(canonicalJson({operationId, input:body, priorRevision, world}));
    const recordedAt = nowIso();
    if (native.status !== 'allowed') {
      let statusCode = 409;
      let errorBody;
      if (native.reasonCodes.includes('ROLE_DENIED')) {
        statusCode = 403;
        errorBody = {status:'denied', code:'forbidden', message:'The authenticated principal lacks the adopted role for this operation.', currentRevision:priorRevision};
      } else if (native.reasonCodes.includes('INVALID_INPUT')) {
        statusCode = 400;
        errorBody = {status:'error', code:'invalid-input', message:native.message || 'The native input is invalid.', currentRevision:priorRevision};
      } else {
        const message = native.notices?.[0] || 'The native guard did not allow this transition in the current state.';
        let code = 'pending-review';
        if (/already registered/u.test(message)) {
          statusCode = 400;
          code = 'invalid-input';
        } else if (operationId === 'action.inspection.recordTest' && !['power','lcd','mechanical'].includes(body['evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.component'])) {
          statusCode = 400;
          code = 'invalid-input';
        } else if (operationId === 'action.inspection.approve') {
          const current = ['power','lcd','mechanical'].map(component => world['evolution.change-c2c8d8a8f9d3c8a3e7408efb.field.componentProposals']
            .filter(item => item.inspectionId === targetInspectionId && item.component === component)
            .sort((left, right) => right.sequence - left.sequence)[0] ?? null);
          if (current.some(item => !item || item.derivedDecision === 'U')) code = 'unknown-fact';
        }
        errorBody = {status:statusCode === 400 ? 'denied' : 'pending', code, message, currentRevision:priorRevision};
      }      storeReceiptOutcome(db, {principalId:session.actorId, operationId, targetNamespace, idempotencyKey, payloadSha256, statusCode, response:errorBody, resultingRevision:priorRevision, recordedAt});
      auditOutcome(db, {session, operationId, subjectId:targetNamespace, priorRevision, nextRevision:priorRevision, basisHash, correlationId, outcome:native.reasonCodes.join(','), details:{notices:native.notices}});
      return {body:errorBody, statusCode, resultingRevision:priorRevision, replay:false};
    }
    const nextRevision = priorRevision + 1;
    writeState(db, nextRevision, native.state, session.actorId, operationId, basisHash, recordedAt);
    if (operationId === 'evolution.change-817c68aab7fba007864f2b7e.action.createReport') {
      const persistedReport = persistReportSnapshot(db, native.state, body['evolution.change-817c68aab7fba007864f2b7e.input.report.reportId'], session.actorId, recordedAt, nextRevision);
      if (!persistedReport) throw new Error('The immutable report snapshot could not be created');
    }
    if (operationId === 'evolution.change-817c68aab7fba007864f2b7e.action.deliverPhone') {
      persistDeliveryEvent(db, native.state, body['evolution.change-817c68aab7fba007864f2b7e.input.deliver.deliveryId'], session.actorId, recordedAt);
    }
    if (operationId === 'action.inspection.recordTest' && assessmentLink) {
      const proposalId = body['evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.proposalId'];
      db.prepare('INSERT INTO galaxy_assessment_proposal_links (native_proposal_id, attempt_id, operation_id, native_revision, basis_hash, field_basis_json, recorded_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(proposalId, assessmentLink.attemptId, operationId, nextRevision, assessmentLink.basisHash,
          JSON.stringify(assessmentLink.fieldBasis), recordedAt);
    }
    const responseBody = {status:'allowed', operationId, revision:nextRevision,
      notices:(native.notices || []).map(message => ({status:'allowed', message}))};
    storeReceiptOutcome(db, {principalId:session.actorId, operationId, targetNamespace, idempotencyKey, payloadSha256, statusCode:200, response:responseBody, resultingRevision:nextRevision, recordedAt});
    auditOutcome(db, {session, operationId, subjectId:targetNamespace, priorRevision, nextRevision, basisHash, correlationId, outcome:'allowed', details:{notices:native.notices}});
    return {body:responseBody, statusCode:200, resultingRevision:nextRevision, replay:false};
  });
  const headers = outcome.replay ? {'x-idempotent-replay':'true'} : {};
  if (Number.isSafeInteger(outcome.resultingRevision)) {
    headers.etag = '"' + outcome.resultingRevision + '"';
    headers['x-native-revision'] = String(outcome.resultingRevision);
  }
  sendJson(response, outcome.statusCode, outcome.body, headers);
}
function handleQuery(db, request, response, operationId) {
  const operation = QUERIES.get(operationId);
  const session = requireSession(db, request, response);
  const revision = readRevision(db);
  const native = executeQuery(readWorld(db), operationId, {}, session.roles, session.actorId);
  if (native.status !== 'allowed') {
    if (native.reasonCodes.includes('ROLE_DENIED')) throw new HttpError(403, 'forbidden', 'The authenticated principal lacks the adopted role for this query.', revision, 'denied');
    throw new HttpError(400, 'invalid-input', native.message || 'The native query was not allowed.', revision);
  }
  sendJson(response, 200, {status:'allowed', operationId, revision, notices:[], rows:native.rows});
}

async function handleEvidenceUpload(db, request, response) {
  const session = requireSession(db, request, response);
  requireCsrf(session, request, db);
  if (!session.roles.includes('role.inspector')) throw new HttpError(403, 'forbidden', 'The inspector capability is required to acquire evidence', readRevision(db), 'denied');
  const {expectedRevision, idempotencyKey} = requireMutationHeaders(request, db);
  const body = await readJsonBody(request, 16 * 1024 * 1024);
  const payloadSha256 = sha256(canonicalJson({operationId:'transport.galaxy.evidence-upload', body, expectedRevision}));
  const targetNamespace = 'galaxy.evidence';
  const outcome = withinTransaction(db, () => {
    const existing = getReceipt(db, session.actorId, 'transport.galaxy.evidence-upload', targetNamespace, idempotencyKey);
    if (existing) {
      if (existing.payload_sha256 !== payloadSha256) throw new HttpError(409, 'idempotency-conflict', 'The idempotency key was already used with a different payload', readRevision(db), 'error');
      return receiptResponse(existing);
    }
    const revision = readRevision(db);
    if (revision !== expectedRevision) throw new HttpError(409, 'stale-revision', 'The native revision is stale', revision, 'stale');
    const world = readWorld(db);
    if (!world['field.inspection.rows'].some(row => row.inspectionId === body.inspectionId)) throw new HttpError(404, 'not-found', 'Inspection was not found', revision);
    let saved;
    try { saved = storeEvidence(db, body, session.actorId); }
    catch (error) { throw new HttpError(error.code === 'incompatible-evidence' ? 422 : 400, error.code || 'invalid-input', error.message, revision); }
    const responseBody = saved;
    storeReceiptOutcome(db, {principalId:session.actorId, operationId:'transport.galaxy.evidence-upload', targetNamespace, idempotencyKey, payloadSha256, statusCode:200, response:responseBody, resultingRevision:revision, recordedAt:nowIso()});
    auditOutcome(db, {session, operationId:'transport.galaxy.evidence-upload', subjectId:body.inspectionId, priorRevision:revision, nextRevision:revision, basisHash:sha256(JSON.stringify({evidenceId:saved.evidenceId, sha256:saved.sha256})), correlationId:'corr_' + crypto.randomBytes(12).toString('hex'), outcome:'allowed', details:{evidenceId:saved.evidenceId, byteLength:saved.byteLength}});
    return {body:responseBody, statusCode:200, resultingRevision:revision, replay:false};
  });
  const headers = outcome.replay ? {'x-idempotent-replay':'true'} : {};
  if (Number.isSafeInteger(outcome.resultingRevision)) headers['x-native-revision'] = String(outcome.resultingRevision);
  sendJson(response, outcome.statusCode, outcome.body, headers);
}

function handleEvidenceRead(db, request, response, url) {
  const session = requireSession(db, request, response);
  const evidenceId = url.searchParams.get('evidenceId');
  if (!evidenceId) throw new HttpError(400, 'invalid-input', 'evidenceId query parameter is required');
  const item = getEvidence(db, evidenceId);
  if (!item) throw new HttpError(404, 'not-found', 'Evidence was not found');
  const roles = new Set(session.roles);
  const allowed = ['role.inspector','role.reviewer','evolution.change-3307d5691b64eac93d2daddc.role.administrator','evolution.change-3307d5691b64eac93d2daddc.role.seniorAdministrator'];
  if (!allowed.some(role => roles.has(role))) throw new HttpError(403, 'forbidden', 'The authenticated principal cannot read evidence', null, 'denied');
  sendJson(response, 200, {metadata:item.metadata, bytesBase64:item.bytes.toString('base64')});
}

function normalizeObservationRequest(body, actorId) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'invalid-input', 'Observation request must be one JSON object');
  }
  const required = ['inspectionId','sessionId','measurementMethod','observationFields','evidenceRevisionIds'];
  const optional = ['recordId','attestingActorId','recordedAt'];
  const allowed = new Set([...required, ...optional]);
  if (Object.keys(body).some(key => !allowed.has(key))) throw new HttpError(400, 'invalid-input', 'Observation request has an unexpected field');
  if (required.some(key => !Object.hasOwn(body, key))) throw new HttpError(400, 'invalid-input', 'Observation request has an incomplete field set');
  if (Object.hasOwn(body, 'attestingActorId') && body.attestingActorId !== actorId) {
    throw new HttpError(403, 'forbidden', 'Observation actor identity is derived from the current server session', null, 'denied');
  }
  if (Object.hasOwn(body, 'recordedAt') && (typeof body.recordedAt !== 'string' || Number.isNaN(Date.parse(body.recordedAt)))) {
    throw new HttpError(400, 'invalid-input', 'recordedAt must be a valid timestamp when supplied; the server derives the persisted time');
  }
  return {
    ...(Object.hasOwn(body, 'recordId') ? {recordId:body.recordId} : {}),
    inspectionId:body.inspectionId,
    sessionId:body.sessionId,
    measurementMethod:body.measurementMethod,
    observationFields:body.observationFields,
    evidenceRevisionIds:body.evidenceRevisionIds,
  };
}
function handleEvidenceInventory(db, request, response, url) {
  const session = requireSession(db, request, response);
  if (!observationReadRoles(session)) throw new HttpError(403, 'forbidden', 'The authenticated principal cannot read evidence', readRevision(db), 'denied');
  const inspectionId = url.searchParams.get('inspectionId');
  const sessionId = url.searchParams.get('sessionId');
  if (!inspectionId) throw new HttpError(400, 'invalid-input', 'inspectionId query parameter is required', readRevision(db));
  if (!readWorld(db)['field.inspection.rows'].some(row => row.inspectionId === inspectionId)) throw new HttpError(404, 'not-found', 'Inspection was not found', readRevision(db));
  const sessions = sessionId ? [sessionId] : db.prepare('SELECT DISTINCT session_id FROM galaxy_evidence WHERE inspection_id=? ORDER BY session_id')
    .all(inspectionId).map(row => row.session_id);
  const records = sessions.flatMap(id => listEvidence(db, inspectionId, id).map(item => ({...item, sessionId:id})));
  sendJson(response, 200, {inspectionId, sessionId:sessionId || null, records});
}
function observationReadRoles(session) {
  return ['role.inspector','role.reviewer','evolution.change-3307d5691b64eac93d2daddc.role.administrator','evolution.change-3307d5691b64eac93d2daddc.role.seniorAdministrator']
    .some(role => session.roles.includes(role));
}
async function handleObservationCapture(db, request, response) {
  const session = requireSession(db, request, response);
  requireCsrf(session, request, db);
  if (!session.roles.includes('role.inspector')) throw new HttpError(403, 'forbidden', 'The inspector capability is required to capture authenticated physical observations', readRevision(db), 'denied');
  const {expectedRevision, idempotencyKey} = requireMutationHeaders(request, db);
  const body = await readJsonBody(request, 512 * 1024);
  const captureBody = normalizeObservationRequest(body, session.actorId);
  const payloadSha256 = sha256(canonicalJson({operationId:OBSERVATION_CAPTURE_OPERATION_ID, body, expectedRevision}));
  const outcome = withinTransaction(db, () => {
    const existing = getReceipt(db, session.actorId, OBSERVATION_CAPTURE_OPERATION_ID, OBSERVATION_TARGET_NAMESPACE, idempotencyKey);
    if (existing) {
      if (existing.payload_sha256 !== payloadSha256) throw new HttpError(409, 'idempotency-conflict', 'The idempotency key was already used with a different payload', readRevision(db), 'error');
      return receiptResponse(existing);
    }
    const revision = readRevision(db);
    if (revision !== expectedRevision) throw new HttpError(409, 'stale-revision', 'The native revision is stale', revision, 'stale');
    const world = readWorld(db);
    if (!world['field.inspection.rows'].some(row => row.inspectionId === captureBody.inspectionId)) {
      throw new HttpError(404, 'not-found', 'Inspection was not found', revision);
    }
    let saved;
    try { saved = storeObservation(db, captureBody, session.actorId); }
    catch (error) {
      throw new HttpError(error.code === 'incompatible-evidence' ? 422 : error.code === 'idempotency-conflict' ? 409 : 400,
        error.code || 'invalid-input', error.message, revision, error.code === 'incompatible-evidence' ? 'error' : 'denied');
    }
    const responseBody = saved;
    storeReceiptOutcome(db, {
      principalId:session.actorId, operationId:OBSERVATION_CAPTURE_OPERATION_ID, targetNamespace:OBSERVATION_TARGET_NAMESPACE,
      idempotencyKey, payloadSha256, statusCode:200, response:responseBody,
      resultingRevision:revision, recordedAt:nowIso(),
    });
    auditOutcome(db, {
      session, operationId:OBSERVATION_CAPTURE_OPERATION_ID, subjectId:captureBody.inspectionId,
      priorRevision:revision, nextRevision:revision, basisHash:saved.contentSha256,
      correlationId:'corr_' + crypto.randomBytes(12).toString('hex'), outcome:'allowed',
      details:{recordId:saved.recordId, sessionId:saved.sessionId, measurementMethod:saved.measurementMethod,
        observationFieldIds:Object.keys(saved.observationFields), evidenceRevisionIds:saved.evidenceRevisionIds},
    });
    return {body:responseBody, statusCode:200, resultingRevision:revision, replay:false};
  });
  const headers = outcome.replay ? {'x-idempotent-replay':'true'} : {};
  if (Number.isSafeInteger(outcome.resultingRevision)) headers['x-native-revision'] = String(outcome.resultingRevision);
  if (!outcome.replay && typeof outcome.body?.contentSha256 === 'string') headers['x-content-sha256'] = outcome.body.contentSha256;
  sendJson(response, outcome.statusCode, outcome.body, headers);
}
function handleObservationRead(db, request, response, url) {
  const session = requireSession(db, request, response);
  if (!observationReadRoles(session)) throw new HttpError(403, 'forbidden', 'The authenticated principal cannot read authenticated observations', readRevision(db), 'denied');
  const inspectionId = url.searchParams.get('inspectionId');
  if (!inspectionId) throw new HttpError(400, 'invalid-input', 'inspectionId query parameter is required', readRevision(db));
  const sessionId = url.searchParams.get('sessionId');
  const recordId = url.searchParams.get('recordId');
  const world = readWorld(db);
  if (!world['field.inspection.rows'].some(row => row.inspectionId === inspectionId)) throw new HttpError(404, 'not-found', 'Inspection was not found', readRevision(db));
  if (recordId) {
    const record = getObservationRecord(db, recordId);
    if (!record || record.inspectionId !== inspectionId || (sessionId && record.sessionId !== sessionId)) throw new HttpError(404, 'not-found', 'Authenticated observation was not found', readRevision(db));
    return sendJson(response, 200, record);
  }
  let records;
  try {
    if (sessionId) records = listObservationRecords(db, inspectionId, sessionId);
    else {
      const sessions = db.prepare('SELECT DISTINCT session_id FROM galaxy_evidence WHERE inspection_id=? AND acquisition_method=? ORDER BY session_id')
        .all(inspectionId, 'galaxy.authenticated-physical-observation/1').map(row => row.session_id);
      records = sessions.flatMap(id => listObservationRecords(db, inspectionId, id));
    }
  } catch (error) {
    throw new HttpError(422, 'incompatible-evidence', 'Stored authenticated observations could not be verified: ' + error.message, readRevision(db), 'error');
  }
  sendJson(response, 200, {inspectionId, sessionId:sessionId || null, records});
}async function handleAssessment(db, request, response, assessmentService) {
  const session = requireSession(db, request, response);
  requireCsrf(session, request, db);
  if (!session.roles.includes('role.inspector')) throw new HttpError(403, 'forbidden', 'The inspector capability is required', readRevision(db), 'denied');
  const {expectedRevision, idempotencyKey} = requireMutationHeaders(request, db);
  const body = await readJsonBody(request, 1024 * 1024);
  if (!exactObject(body, ['inspectionId','sessionId','component','nativeRevision','evidenceIds'])) throw new HttpError(400, 'invalid-input', 'Assessment request has an incomplete or unexpected field set', expectedRevision);
  if (typeof body.inspectionId !== 'string' || !body.inspectionId || typeof body.sessionId !== 'string' || !body.sessionId
    || !['power','lcd','mechanical'].includes(body.component) || !Number.isSafeInteger(body.nativeRevision)
    || !Array.isArray(body.evidenceIds) || body.evidenceIds.some(id => typeof id !== 'string' || !id)) {
    throw new HttpError(400, 'invalid-input', 'Assessment request values are invalid', expectedRevision);
  }
  if (body.nativeRevision !== expectedRevision) throw new HttpError(409, 'stale-revision', 'If-Match and nativeRevision must agree', readRevision(db), 'stale');
  const payloadSha256 = sha256(canonicalJson({operationId:ASSESSMENT_OPERATION_ID, body, expectedRevision}));
  const result = await assessmentService.propose({
    db, inspectionId:body.inspectionId, sessionId:body.sessionId, component:body.component,
    nativeRevision:body.nativeRevision, evidenceIds:body.evidenceIds, actorId:session.actorId,
    actorRoles:session.roles, expectedRevision, idempotencyKey, payloadSha256,
    recheck:() => {
      const current = resolveSession(db, request);
      if (!current || current.tokenHash !== session.tokenHash || current.actorId !== session.actorId) return null;
      const currentRoles = [...current.roles].sort();
      const originalRoles = [...session.roles].sort();
      if (currentRoles.length !== originalRoles.length || currentRoles.some((role, index) => role !== originalRoles[index])) return null;
      return current;
    },
  });
  const headers = result.replay ? {'x-idempotent-replay':'true'} : {};
  if (result.statusCode === 202) headers['retry-after'] = '1';
  if (Number.isSafeInteger(result.resultingRevision)) headers['x-native-revision'] = String(result.resultingRevision);
  sendJson(response, result.statusCode, result.response, headers);
}
function reportReaderAllowed(session) {
  const allowed = ['role.intake','role.inspector','role.reviewer','evolution.change-3307d5691b64eac93d2daddc.role.administrator','evolution.change-3307d5691b64eac93d2daddc.role.seniorAdministrator'];
  return allowed.some(role => session.roles.includes(role));
}
function handleReportRead(db, request, response, url) {
  const session = requireSession(db, request, response);
  if (!reportReaderAllowed(session)) throw new HttpError(403, 'forbidden', 'The authenticated principal cannot read reports', readRevision(db), 'denied');
  const inspectionId = url.searchParams.get('inspectionId');
  if (!inspectionId) throw new HttpError(400, 'invalid-input', 'inspectionId query parameter is required', readRevision(db));
  const world = readWorld(db);
  const revision = readRevision(db);
  if (!world['field.inspection.rows'].some(row => row.inspectionId === inspectionId)) throw new HttpError(404, 'not-found', 'Inspection was not found', revision);
  const current = currentReportBasis(world, inspectionId, revision);
  const reports = listReportSnapshots(db, inspectionId).map(item => {
    const {contentJson, ...publicItem} = item;
    return {...publicItem, current:reportBasisIsCurrent(world, inspectionId, item.basis)};
  });
  sendJson(response, 200, {
    inspectionId,
    nativeRevision:revision,
    currentBasis:current?.identity ?? null,
    currentBasisHash:current?.basisHash ?? null,
    reports,
  });
}
function reportSnapshotForRead(db, url) {
  const reportId = url.searchParams.get('reportId');
  if (!reportId) throw new HttpError(400, 'invalid-input', 'reportId query parameter is required', readRevision(db));
  const snapshot = getReportSnapshot(db, reportId);
  if (!snapshot) throw new HttpError(404, 'not-found', 'Report was not found', readRevision(db));
  const world = readWorld(db);
  return {snapshot, current:reportBasisIsCurrent(world, snapshot.inspectionId, snapshot.basis)};
}
function handleReportContent(db, request, response, url) {
  const session = requireSession(db, request, response);
  if (!reportReaderAllowed(session)) throw new HttpError(403, 'forbidden', 'The authenticated principal cannot read reports', readRevision(db), 'denied');
  const {snapshot, current} = reportSnapshotForRead(db, url);
  if (url.searchParams.get('raw') === '1' || url.searchParams.get('export') === '1') return sendReportBytes(response, snapshot, current);
  sendJson(response, 200, {
    reportId:snapshot.reportId,
    basisHash:snapshot.basisHash,
    contentSha256:snapshot.contentSha256,
    content:snapshot.content,
  }, {'etag':'"' + snapshot.contentSha256 + '"', 'x-content-sha256':snapshot.contentSha256, 'x-report-current':String(current)});
}
function sendReportBytes(response, snapshot, current) {
  const bytes = Buffer.from(snapshot.contentJson, 'utf8');
  if (sha256(bytes) !== snapshot.contentSha256) throw new HttpError(500, 'internal-error', 'The stored report bytes failed SHA-256 verification');
  response.writeHead(200, {
    'content-type':'application/json; charset=utf-8',
    'content-length':String(bytes.length),
    'content-disposition':'attachment; filename="' + snapshot.reportId.replace(/[^A-Za-z0-9_.-]/gu, '_') + '.json"',
    'cache-control':'no-store',
    'etag':'"' + snapshot.contentSha256 + '"',
    'x-content-sha256':snapshot.contentSha256,
    'x-report-current':String(current),
    'x-content-type-options':'nosniff',
  });
  response.end(bytes);
}
function handleReportExport(db, request, response, url) {
  const session = requireSession(db, request, response);
  if (!reportReaderAllowed(session)) throw new HttpError(403, 'forbidden', 'The authenticated principal cannot export reports', readRevision(db), 'denied');
  const {snapshot, current} = reportSnapshotForRead(db, url);
  sendReportBytes(response, snapshot, current);
}export function createServer({dataDir, secureCookies = false, appearanceConnector, appearanceEnv = process.env}) {
  const db = openDatabase(dataDir);
  const appearance = createAppearanceService({db,env:appearanceEnv,connector:appearanceConnector});
  const assessmentService = createAssessmentService({env:process.env});
  const modelIdentity = assessmentModelIdentity(process.env);
  const server = http.createServer(async (request, response) => {
    response.setHeader('x-content-type-options', 'nosniff');
    response.setHeader('x-frame-options', 'DENY');
    response.setHeader('referrer-policy', 'no-referrer');
    response.setHeader('content-security-policy', "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
    try {
      const url = new URL(request.url || '/', 'http://127.0.0.1');
      const pathname = decodeURIComponent(url.pathname);
      if (request.method === 'GET' && pathname === '/health') return sendJson(response, 200, {ok:true});
      if (request.method === 'GET' && pathname === '/api/runtime/status') {
        requireSession(db, request, response);
        return sendJson(response, 200, {nativeRevision:readRevision(db), model:{configured:modelIdentity.configured,
          providerId:modelIdentity.providerId, modelId:modelIdentity.modelId, reasoningEffort:modelIdentity.reasoningEffort}});
      }
      if (request.method === 'GET' && (pathname === '/' || pathname === '/index.html' || pathname === '/app.mjs' || pathname === '/appearance-view.mjs' || pathname === '/styles.css' || pathname === '/design-tokens.css' || pathname.startsWith('/assets/'))) {
        if (sendStatic(response, pathname)) return;
        throw new HttpError(404, 'not-found', 'Asset was not found');
      }
      if (request.method === 'POST' && pathname === '/auth/login') return await handleLogin(db, request, response, secureCookies);
      if (request.method === 'GET' && pathname === '/auth/session') return handleSession(db, request, response);
      if (request.method === 'POST' && pathname === '/auth/logout') return handleLogout(db, request, response);
      if (request.method === 'GET' && pathname === '/api/appearance') {
        const session=requireSession(db,request,response);
        const body=appearance.projection(session);
        return sendJson(response,200,body,{etag:'"'+body.revision+'"','x-appearance-revision':String(body.revision)});
      }
      if (request.method === 'POST' && pathname === '/api/appearance/commands') {
        const session=requireSession(db,request,response); requireCsrf(session,request,db);
        const expectedRevision=parseRevisionHeader(request.headers['if-match']);
        const body=await readJsonBody(request,16*1024*1024);
        const outcome=await appearance.command(session,body,{expectedRevision,idempotencyKey:request.headers['idempotency-key'],
          recheck:()=>resolveSession(db,request)});
        return sendJson(response,outcome.statusCode,outcome.body,{etag:'"'+outcome.body.revision+'"','x-appearance-revision':String(outcome.body.revision),...(outcome.replay?{'x-idempotent-replay':'true'}:{})});
      }
      if (request.method === 'GET' && pathname.startsWith('/api/appearance/evidence/')) {
        const session=requireSession(db,request,response),item=appearance.readEvidence(session,pathname.slice('/api/appearance/evidence/'.length));
        response.writeHead(200,{'content-type':item.metadata.mimeType,'content-length':item.bytes.length,'cache-control':'no-store','x-content-sha256':item.metadata.sha256});
        return response.end(item.bytes);
      }
      if (request.method === 'GET' && pathname.startsWith('/api/appearance/reports/')) {
        const session=requireSession(db,request,response),item=appearance.readReport(session,pathname.slice('/api/appearance/reports/'.length));
        response.writeHead(200,{'content-type':'application/json; charset=utf-8','content-length':item.bytes.length,'cache-control':'no-store','content-disposition':'attachment; filename="'+item.report.id+'.json"','x-content-sha256':item.report.contentSha256,'x-report-current':String(item.current)});
        return response.end(item.bytes);
      }
      if (request.method === 'POST' && pathname === '/storage/evidence') return await handleEvidenceUpload(db, request, response);
      if (request.method === 'GET' && pathname === '/storage/evidence') return handleEvidenceInventory(db, request, response, url);
      if (request.method === 'GET' && pathname === '/storage/evidence/content') return handleEvidenceRead(db, request, response, url);
      if (request.method === 'POST' && (pathname === '/api/observations' || pathname === '/api/observations/capture' || pathname === '/storage/observations')) return await handleObservationCapture(db, request, response);
      if (request.method === 'GET' && (pathname === '/api/observations' || pathname === '/api/observations/content' || pathname === '/api/observations/read' || pathname === '/storage/observations' || pathname === '/storage/observations/content')) return handleObservationRead(db, request, response, url);
      if (request.method === 'POST' && pathname === '/api/assessments/propose') return await handleAssessment(db, request, response, assessmentService);
      if (request.method === 'GET' && pathname === '/api/reports') return handleReportRead(db, request, response, url);
      if (request.method === 'GET' && (pathname === '/api/reports/export' || pathname === '/api/reports/content/export' || pathname === '/api/reports/bytes')) return handleReportExport(db, request, response, url);
      if (request.method === 'GET' && pathname === '/api/reports/content') return handleReportContent(db, request, response, url);
      if (COMMAND_PATHS.has(pathname)) {
        if (request.method !== 'POST') return sendJson(response, 405, {status:'error', code:'invalid-input', message:'Method not allowed', currentRevision:readRevision(db)}, {allow:'POST'});
        return await handleCommand(db, request, response, COMMAND_PATHS.get(pathname));
      }
      if (QUERY_PATHS.has(pathname)) {
        if (request.method !== 'GET') return sendJson(response, 405, {status:'error', code:'invalid-input', message:'Method not allowed', currentRevision:readRevision(db)}, {allow:'GET'});
        return handleQuery(db, request, response, QUERY_PATHS.get(pathname));
      }
      throw new HttpError(404, 'not-found', 'Route was not found');
    } catch (error) {
      if (!response.headersSent) sendError(response, error instanceof HttpError ? error : new HttpError(500, 'internal-error', 'The application could not complete the request'));
    }
  });
  function close() {
    return new Promise(resolve => server.close(() => { try { db.close(); } catch {} resolve(); }));
  }
  return {server, db, close};
}

async function main() {
  const host = cliValue('--host') ?? '127.0.0.1';
  const portText = cliValue('--port') ?? '0';
  const dataDir = cliValue('--data-dir');
  if (!['127.0.0.1','::1'].includes(host)) throw new Error('--host must be a loopback address');
  if (!/^[0-9]+$/u.test(portText) || Number(portText) > 65535) throw new Error('--port must be an integer from 0 to 65535');
  if (!dataDir || !path.isAbsolute(dataDir)) throw new Error('--data-dir must be an absolute external directory');
  const application = createServer({dataDir, secureCookies:process.env.GALAXY_SECURE_COOKIES === '1'});
  await new Promise((resolve, reject) => {
    application.server.once('error', reject);
    application.server.listen(Number(portText), host, resolve);
  });
  const address = application.server.address();
  process.stdout.write(JSON.stringify({schema:'aisep-generated-application-ready/1', port:Number(address.port)}) + '\n');
  const stop = async () => { await application.close(); process.exit(0); };
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main().catch(error => { process.stderr.write(String(error?.message ?? error) + '\n'); process.exit(1); });
}









const RECORD_TEST_PREFIX = 'evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.';
export function assertRecordTestEvidence(db, input) {
  const inspectionId = input['test.inspectionId'];
  const sessionId = input[RECORD_TEST_PREFIX + 'sessionId'];
  const evidenceId = input[RECORD_TEST_PREFIX + 'evidenceId'];
  const row = db.prepare('SELECT * FROM galaxy_evidence WHERE evidence_id=?').get(evidenceId);
  if (!row || isObservationEvidenceRow(row) || row.inspection_id !== inspectionId || row.session_id !== sessionId || sha256(Buffer.from(row.original_bytes)) !== row.sha256) {
    throw new HttpError(422, 'incompatible-evidence', 'The evidence reference does not belong to the exact phone and acquisition session', readRevision(db), 'error');
  }
  return row;
}
export function operationInspectionId(operationId, input) {
  if (operationId === 'action.inspection.register' || operationId === 'evolution.change-817c68aab7fba007864f2b7e.action.createBatch') return null;
  const entry = Object.entries(input).find(([key]) => key === 'test.inspectionId' || key.endsWith('.inspectionId'));
  return entry ? entry[1] : null;
}
function evidenceEnvelopeContentProblem(item) {
  if (item === null || typeof item !== 'object' || Array.isArray(item)
    || !exactObject(item, ['metadata','content']) || item.metadata === null || typeof item.metadata !== 'object' || Array.isArray(item.metadata)
    || !exactObject(item.metadata, ['evidenceId','sha256','mimeType','byteLength'])
    || item.content === null || typeof item.content !== 'object' || Array.isArray(item.content)) return 'Exact evidence envelope is malformed';
  let bytes;
  try {
    if (item.content.kind === 'text' && exactObject(item.content, ['kind','text']) && typeof item.content.text === 'string') {
      bytes = Buffer.from(item.content.text, 'utf8');
    } else if (item.content.kind === 'image' && exactObject(item.content, ['kind','bytesBase64']) && typeof item.content.bytesBase64 === 'string') {
      bytes = Buffer.from(item.content.bytesBase64, 'base64');
    } else return 'Exact evidence content has an unsupported envelope';
  } catch {
    return 'Exact evidence content cannot be decoded';
  }
  if (bytes.length !== item.metadata.byteLength || sha256(bytes) !== item.metadata.sha256) return 'Exact evidence content digest or byte length is invalid';
  return null;
}
function observationEnvelopesMatch(left, right) {
  return Array.isArray(left) && Array.isArray(right)
    && canonicalJson(left) === canonicalJson(right);
}
export function resolveAssessmentAttempt(db, {input, actorId, priorRevision}) {
  const inspectionId = input['test.inspectionId'];
  const component = input[RECORD_TEST_PREFIX + 'component'];
  const proposalId = input[RECORD_TEST_PREFIX + 'proposalId'];
  const rows = db.prepare(`SELECT attempt_id, operation_id, status, basis_hash, basis_json, request_json, request_sha256,
      response_json, response_sha256, result_json, model_identity_json, adapter_hash, actor_id
    FROM galaxy_assessment_attempts WHERE inspection_id=? AND component=?
    ORDER BY started_at DESC, attempt_id DESC`).all(inspectionId, component);
  let row = null;
  for (const candidateRow of rows) {
    try {
      const candidateResult = JSON.parse(candidateRow.result_json || 'null');
      if (candidateResult?.nativeInputProposal?.operation?.input?.[RECORD_TEST_PREFIX + 'proposalId'] === proposalId) {
        row = candidateRow;
        break;
      }
    } catch {}
  }
  if (!row) {
    throw new HttpError(409, 'unavailable-assessment', 'A native component proposal requires one exact successful configured assessment attempt; none matches this proposal identity', readRevision(db), 'pending');
  }
  if (row.status !== 'succeeded') {
    const code = row.status === 'pending' ? 'pending-review' : 'unavailable-assessment';
    throw new HttpError(409, code, 'The matching assessment attempt is not a current successful configured attempt', readRevision(db), 'pending');
  }
  if (row.actor_id !== actorId) {
    throw new HttpError(403, 'forbidden', 'The assessment attempt belongs to a different authenticated principal', readRevision(db), 'denied');
  }
  if (row.operation_id !== 'action.inspection.recordTest') {
    throw new HttpError(422, 'incompatible-evidence', 'The assessment attempt operation identity is invalid', readRevision(db), 'error');
  }
  const existingLink = db.prepare('SELECT native_proposal_id FROM galaxy_assessment_proposal_links WHERE attempt_id=?').get(row.attempt_id);
  if (existingLink) {
    throw new HttpError(409, 'idempotency-conflict', 'The assessment attempt has already been consumed by a native proposal', readRevision(db), 'error');
  }
  let basis;
  let request;
  let result;
  let observed;
  let modelIdentity;
  try {
    basis = JSON.parse(row.basis_json);
    request = JSON.parse(row.request_json);
    result = JSON.parse(row.result_json);
    observed = JSON.parse(row.response_json);
    modelIdentity = JSON.parse(row.model_identity_json);
  } catch {
    throw new HttpError(422, 'incompatible-evidence', 'The assessment attempt evidence is unreadable', readRevision(db), 'error');
  }
  if (!exactObject(basis, ['inspectionId','sessionId','evidenceRevisionIds','sourceHashes','nativeRevision','basisHash'])
    || !exactObject(request, ['operation','basis','evidence','authenticatedObservations','sourceClauses'])
    || !exactObject(result, ['status','attemptId','basisHash','components','failure','nativeInputProposal'])
    || !exactObject(modelIdentity, ['configured','schema','protocol','profileHash','bindingIds','providerId','modelId','reasoningEffort','revision','limits'])
    || modelIdentity.configured !== true
    || row.adapter_hash !== ASSESSMENT_ADAPTER_HASH
    || row.basis_hash !== basis.basisHash) {
    throw new HttpError(422, 'incompatible-evidence', 'The assessment attempt basis or configured model identity is invalid', readRevision(db), 'error');
  }
  if (row.request_sha256 !== sha256(canonicalJson(request))) {
    throw new HttpError(422, 'incompatible-evidence', 'The assessment request digest is invalid', readRevision(db), 'error');
  }
  if (row.response_sha256 !== sha256(row.response_json)) {
    throw new HttpError(422, 'incompatible-evidence', 'The assessment response digest is invalid', readRevision(db), 'error');
  }
  if (observed?.ok !== true || !exactObject(observed, ['ok','value','meta'])
    || observed.meta?.providerId !== modelIdentity.providerId
    || observed.meta?.modelId !== modelIdentity.modelId
    || observed.meta?.reasoningEffort !== modelIdentity.reasoningEffort
    || observed.meta?.revision !== modelIdentity.revision
    || !exactObject(observed.value, ['nativeInputProposal','components'])
    || canonicalJson(observed.value.nativeInputProposal) !== canonicalJson(result.nativeInputProposal)
    || canonicalJson(observed.value.components) !== canonicalJson(result.components)) {
    throw new HttpError(422, 'incompatible-evidence', 'The assessment response and persisted field basis differ', readRevision(db), 'error');
  }
  if (result.status !== 'succeeded' || result.attemptId !== row.attempt_id || result.failure !== null
    || result.basisHash !== basis.basisHash
    || canonicalJson(result.nativeInputProposal?.operation?.input) !== canonicalJson(input)) {
    throw new HttpError(422, 'incompatible-evidence', 'The submitted native input differs from the exact successful assessment proposal', readRevision(db), 'error');
  }
  if (!exactObject(request.operation, ['operationId','input'])
    || request.operation.operationId !== 'action.inspection.recordTest'
    || request.basis === null || typeof request.basis !== 'object' || Array.isArray(request.basis)
    || canonicalJson(basis) !== canonicalJson(request.basis)
    || basis.inspectionId !== inspectionId
    || basis.sessionId !== input[RECORD_TEST_PREFIX + 'sessionId']
    || basis.nativeRevision !== priorRevision) {
    throw new HttpError(basis.nativeRevision !== priorRevision ? 409 : 422,
      basis.nativeRevision !== priorRevision ? 'stale-revision' : 'incompatible-evidence',
      basis.nativeRevision !== priorRevision ? 'The assessment attempt was made against a stale native revision' : 'The assessment basis identity differs from the submitted proposal',
      readRevision(db), basis.nativeRevision !== priorRevision ? 'stale' : 'error');
  }
  if (!Array.isArray(basis.evidenceRevisionIds) || !basis.evidenceRevisionIds.includes(input[RECORD_TEST_PREFIX + 'evidenceId'])) {
    throw new HttpError(422, 'incompatible-evidence', 'The submitted evidence identity is not part of the assessment basis', readRevision(db), 'error');
  }
  const expectedSourceClauses = assessmentSourceClauses(component);
  if (canonicalJson(request.sourceClauses) !== canonicalJson(expectedSourceClauses)
    || !sameStringArray([...new Set(expectedSourceClauses.map(item => item.sha256))].sort(), [...basis.sourceHashes].sort())) {
    throw new HttpError(422, 'incompatible-evidence', 'The source clause identities in the assessment basis are invalid', readRevision(db), 'error');
  }
  if (!Array.isArray(request.evidence) || request.evidence.length === 0
    || !sameStringArray(request.evidence.map(item => item?.metadata?.evidenceId), basis.evidenceRevisionIds)) {
    throw new HttpError(422, 'incompatible-evidence', 'The assessment evidence envelope does not match its exact basis', readRevision(db), 'error');
  }
  for (const item of request.evidence) {
    const contentProblem = evidenceEnvelopeContentProblem(item);
    if (contentProblem) throw new HttpError(422, 'incompatible-evidence', contentProblem, readRevision(db), 'error');
    const current = db.prepare('SELECT * FROM galaxy_evidence WHERE evidence_id=?').get(item.metadata.evidenceId);
    if (!current || isObservationEvidenceRow(current)
      || current.inspection_id !== inspectionId || current.session_id !== basis.sessionId
      || current.sha256 !== item.metadata.sha256 || Number(current.byte_length) !== item.metadata.byteLength
      || sha256(Buffer.from(current.original_bytes)) !== current.sha256) {
      throw new HttpError(422, 'incompatible-evidence', 'Consumed original evidence changed after the assessment attempt', readRevision(db), 'error');
    }
  }
  let currentObservations;
  try { currentObservations = listObservationRecords(db, inspectionId, basis.sessionId, basis.evidenceRevisionIds); }
  catch {
    throw new HttpError(422, 'incompatible-evidence', 'Consumed authenticated observations could not be verified', readRevision(db), 'error');
  }
  if (!observationEnvelopesMatch(request.authenticatedObservations, currentObservations.map(observationEnvelope))) {
    throw new HttpError(422, 'incompatible-evidence', 'Consumed authenticated observations changed after the assessment attempt', readRevision(db), 'error');
  }
  const recomputedBasisHash = assessmentBasisHash({
    inspectionId,
    sessionId:basis.sessionId,
    evidence:request.evidence,
    sourceClauses:expectedSourceClauses,
    nativeRevision:basis.nativeRevision,
    observations:currentObservations,
    modelIdentity,
    adapterHash:row.adapter_hash,
  });
  if (basis.basisHash !== recomputedBasisHash || row.basis_hash !== recomputedBasisHash) {
    throw new HttpError(422, 'incompatible-evidence', 'The assessment basis digest is invalid', readRevision(db), 'error');
  }
  const world = readWorld(db);
  const checked = validateModelValue({nativeInputProposal:result.nativeInputProposal, components:result.components}, {
    inspectionId,
    sessionId:basis.sessionId,
    component,
    proposalId,
    evidenceId:input[RECORD_TEST_PREFIX + 'evidenceId'],
    basis,
    observations:currentObservations,
    sourceClauseIds:expectedSourceClauses.map(item => item.sourceId),
    operationInput:request.operation.input,
  }, world, actorId);
  if (checked.problem || checked.status !== 'succeeded') {
    throw new HttpError(422, 'incompatible-evidence', 'The persisted model result no longer satisfies the exact native or field-basis contract: ' + (checked.problem || checked.status || 'unknown validation failure'), readRevision(db), 'error');
  }
  return {
    attemptId:row.attempt_id,
    basisHash:row.basis_hash,
    fieldBasis:result.nativeInputProposal.fieldBasis,
    observationRecordIds:currentObservations.map(item => item.recordId),
    observationContentHashes:currentObservations.map(item => item.contentSha256),
  };
}








