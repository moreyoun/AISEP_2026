// Exact current report basis, immutable snapshots, and delivery history.
import {sha256, canonicalJson, nowIso} from './database.mjs';

const COMPONENTS = Object.freeze(['power', 'lcd', 'mechanical']);
const BUSINESS_BASIS_KEYS = Object.freeze([
  'inspectionId','sessionId','evidenceRevisionIds','sourceHashes','componentBasis',
  'opinionIds','adjudicationIds','sourceIds','alpha',
]);

function sameArray(left, right) {
  return Array.isArray(left) && Array.isArray(right)
    && left.length === right.length && left.every((value, index) => value === right[index]);
}
function unique(values) {
  return [...new Set(values.filter(value => typeof value === 'string' && value.length > 0))];
}
function latestCurrentProposals(world, inspectionId) {
  const all = world['evolution.change-c2c8d8a8f9d3c8a3e7408efb.field.componentProposals']
    .filter(item => item.inspectionId === inspectionId);
  return COMPONENTS.map(component => all
    .filter(item => item.component === component)
    .sort((left, right) => right.sequence - left.sequence)[0] ?? null);
}
function adjudicationId(item) {
  return [item.inspectionId, item.component, item.proposalId, item.seniorId].join(':');
}

/**
 * Recompute the settled business basis from current native state. This function
 * deliberately omits the global native revision: currentness follows the exact
 * consumed component/evidence/source/opinion/adjudication basis.
 */
export function settledReportBasis(world, inspectionId) {
  const proposals = latestCurrentProposals(world, inspectionId);
  if (proposals.some(item => !item)) return null;
  if (!proposals.every(item => item.sessionId === proposals[0].sessionId)) return null;
  const componentBasis = proposals.map(item => item.proposalId);
  const opinions = world['evolution.change-3307d5691b64eac93d2daddc.field.reviewOpinions']
    .filter(item => item.inspectionId === inspectionId && sameArray(item.basisProposalIds, componentBasis));
  const carriedOpinions = world['evolution.change-817c68aab7fba007864f2b7e.field.opinionCarries']
    .filter(item => item.inspectionId === inspectionId && sameArray(item.targetBasisProposalIds, componentBasis))
    .map(item => item.opinion).filter(Boolean);
  const opinionMap = new Map([...opinions, ...carriedOpinions].map(item => [item.opinionId, item]));
  const adjudications = world['evolution.change-3307d5691b64eac93d2daddc.field.adjudications']
    .filter(item => item.inspectionId === inspectionId && sameArray(item.basisProposalIds, componentBasis));
  const row = world['field.inspection.rows'].find(item => item.inspectionId === inspectionId) ?? null;
  if (!row || typeof row.grade !== 'string' || row.grade.length === 0) return null;
  const sourceIds = unique(proposals.flatMap(item => item.sourceClauses));
  const sourceHashes = unique(proposals.map(item => item.sourceHash));
  const evidenceRevisionIds = unique(proposals.map(item => item.evidenceId));
  const opinionIds = [...opinionMap.values()].map(item => item.opinionId).filter(id => typeof id === 'string' && id.length > 0);
  if (opinionIds.length !== 6) return null;
  const adjudicationIds = adjudications.map(adjudicationId);
  return {
    inspectionId,
    sessionId:proposals[0].sessionId,
    evidenceRevisionIds,
    sourceHashes,
    componentBasis,
    opinionIds,
    adjudicationIds,
    sourceIds,
    alpha:row.grade,
  };
}

/**
 * Return the identity used by a report generated at `nativeRevision`. The
 * generation revision is part of the immutable report/hash identity, but is not
 * part of settled-basis currentness.
 */
export function currentReportBasis(world, inspectionId, nativeRevision) {
  const settled = settledReportBasis(world, inspectionId);
  if (!settled) return null;
  const identity = {...settled, nativeRevision};
  return {identity, basisHash:sha256(canonicalJson(identity))};
}

export function reportBasisIsCurrent(world, inspectionId, recordedBasis) {
  if (recordedBasis === null || typeof recordedBasis !== 'object' || Array.isArray(recordedBasis)) return false;
  const settled = settledReportBasis(world, inspectionId);
  if (!settled) return false;
  return BUSINESS_BASIS_KEYS.every(key => canonicalJson(settled[key]) === canonicalJson(recordedBasis[key]));
}

export function reportContentFromBasis(basis) {
  return {
    sourceIds:[...basis.identity.sourceIds],
    nativeRevision:basis.identity.nativeRevision,
    componentBasis:[...basis.identity.componentBasis],
    opinionIds:[...basis.identity.opinionIds],
    adjudicationIds:[...basis.identity.adjudicationIds],
    alpha:basis.identity.alpha,
  };
}

export function persistReportSnapshot(db, world, reportId, actorId, recordedAt = nowIso(), nativeRevision) {
  const report = world['evolution.change-817c68aab7fba007864f2b7e.field.reports'].find(item => item.reportId === reportId);
  if (!report) return null;
  const basis = currentReportBasis(world, report.inspectionId, nativeRevision);
  if (!basis) throw new Error('The current report basis is incomplete and cannot be serialized');
  if (report.grade !== basis.identity.alpha) throw new Error('The report alpha does not match the current native grade');
  const content = reportContentFromBasis(basis);
  const contentText = canonicalJson(content);
  const contentHash = sha256(contentText);
  const prior = db.prepare('SELECT report_id FROM galaxy_reports WHERE inspection_id=? ORDER BY recorded_at DESC, report_id DESC LIMIT 1').get(report.inspectionId);
  db.prepare('INSERT INTO galaxy_reports (report_id, inspection_id, basis_hash, basis_json, content_json, content_sha256, actor_id, recorded_at, supersedes_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(report.reportId, report.inspectionId, basis.basisHash, canonicalJson({...basis.identity, basisHash:basis.basisHash}),
      contentText, contentHash, actorId, recordedAt, prior?.report_id ?? null);
  return {reportId:report.reportId, basisHash:basis.basisHash, contentSha256:contentHash, content};
}

export function persistDeliveryEvent(db, world, deliveryId, actorId, recordedAt = nowIso()) {
  const delivery = world['evolution.change-817c68aab7fba007864f2b7e.field.deliveries'].find(item => item.deliveryId === deliveryId);
  if (!delivery) return null;
  const report = db.prepare('SELECT report_id, basis_hash FROM galaxy_reports WHERE report_id=?').get(delivery.reportId);
  if (!report) throw new Error('The delivered report snapshot does not exist');
  db.prepare('INSERT OR IGNORE INTO galaxy_delivery_events (event_id, report_id, inspection_id, basis_hash, actor_id, recorded_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(delivery.deliveryId, delivery.reportId, delivery.inspectionId, report.basis_hash, actorId, recordedAt);
  return {deliveryId:delivery.deliveryId, basisHash:report.basis_hash};
}

export function verifyStoredReport(row) {
  if (!row || typeof row.content_json !== 'string' || typeof row.content_sha256 !== 'string') return false;
  if (sha256(row.content_json) !== row.content_sha256) return false;
  try {
    const content = JSON.parse(row.content_json);
    return canonicalJson(content) === row.content_json;
  } catch {
    return false;
  }
}

function snapshotFromRow(row) {
  if (!verifyStoredReport(row)) throw new Error('Stored report bytes do not match their recorded SHA-256');
  return {
    reportId:row.report_id,
    inspectionId:row.inspection_id,
    basisHash:row.basis_hash,
    basis:JSON.parse(row.basis_json),
    contentSha256:row.content_sha256,
    content:JSON.parse(row.content_json),
    contentJson:row.content_json,
    recordedAt:row.recorded_at,
    delivered:Boolean(row.delivered),
  };
}

export function listReportSnapshots(db, inspectionId) {
  return db.prepare(`SELECT report_id, inspection_id, basis_hash, basis_json, content_json, content_sha256, recorded_at,
      EXISTS(SELECT 1 FROM galaxy_delivery_events d WHERE d.report_id=galaxy_reports.report_id) AS delivered
    FROM galaxy_reports WHERE inspection_id=? ORDER BY recorded_at DESC, report_id DESC`).all(inspectionId)
    .map(snapshotFromRow);
}

export function getReportSnapshot(db, reportId) {
  const row = db.prepare(`SELECT report_id, inspection_id, basis_hash, basis_json, content_json, content_sha256, recorded_at,
      EXISTS(SELECT 1 FROM galaxy_delivery_events d WHERE d.report_id=galaxy_reports.report_id) AS delivered
    FROM galaxy_reports WHERE report_id=?`).get(reportId);
  return row ? snapshotFromRow(row) : null;
}
