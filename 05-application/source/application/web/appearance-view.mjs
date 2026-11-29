// Presentation helpers. Server projections remain the authorization authority.
export const VIEWS = Object.freeze({front:'Front',back:'Back',edges:'Edges',lit:'Lit screen'});
export const STATUS_LABELS = Object.freeze({
  'awaiting-evidence':'Evidence needed','assessment-needed':'Assessment needed','awaiting-review':'Awaiting reviews',
  'awaiting-second-review':'1 review submitted','awaiting-adjudication':'Needs adjudication',
  'awaiting-final-approval':'Awaiting final approval',approved:'Approved',delivered:'Delivered',
  'review-reopened':'Review reopened',partially_delivered:'Partly delivered',pending:'Pending',
  pass:'Supported',fail:'Defect found',unknown:'Unknown',stale:'Previous basis',succeeded:'Assessment complete',
  failed:'Assessment failed',unavailable:'Assessment unavailable',ready:'Ready',
});
export function humanize(value) { return String(value ?? '').replace(/([a-z])([A-Z])/gu,'$1 $2').replace(/[_-]/gu,' ').replace(/^./u, char => char.toUpperCase()); }
export function statusLabel(value) { return STATUS_LABELS[value] || humanize(value) || 'Pending'; }
export function displayFact(fact) {
  if (fact === undefined || fact === null) return 'Not provided';
  if (typeof fact !== 'object') return typeof fact === 'boolean' ? (fact ? 'Yes' : 'No') : String(fact);
  if (Array.isArray(fact)) return fact.map(displayFact).join(' · ');
  if (fact.status === 'unknown') return 'Unknown';
  if (fact.status === 'not-provided') return 'Not provided';
  if (Object.hasOwn(fact,'value')) return displayFact(fact.value);
  return Object.entries(fact).map(([key,value]) => humanize(key) + ': ' + displayFact(value)).join(' · ') || 'Not provided';
}
export function storageLabel(device) {
  const value = displayFact(device?.hardwareParameters?.storageGb);
  return ['Not provided','Unknown'].includes(value) ? value : value + ' GB';
}
export function filterDevices(devices, query = '', status = 'all') {
  const normalized = query.trim().toLowerCase();
  return devices.filter(device => (status === 'all' || device.status === status) &&
    (!normalized || [device.id,device.model,device.batchId].some(value => String(value || '').toLowerCase().includes(normalized))));
}
export function reviewDraftKey(actorId, deviceId, basisHash) { return JSON.stringify([actorId,deviceId,basisHash]); }
export function makeReviewPayload(findings, choices, appearanceSummary, rationale) {
  if (!appearanceSummary?.trim() || !rationale?.trim()) throw new Error('Add an appearance summary and your rationale.');
  const opinions = findings.map(finding => {
    const value = choices[finding.id];
    if (!value || !['accept','revise','unknown'].includes(value.decision)) throw new Error('Choose a decision for ' + finding.area + '.');
    if (value.decision === 'revise' && (!value.finding?.trim() || !['pass','fail','unknown'].includes(value.status))) throw new Error('Add a supported revised finding and result for ' + finding.area + '.');
    if (value.decision === 'revise' && finding.area === 'frame-bend' && !['yes','no','unknown'].includes(value.visibleBend)) throw new Error('Record whether a bend is visible.');
    return {findingId:finding.id,decision:value.decision,
      ...(value.decision === 'revise' ? {finding:value.finding.trim(),status:value.status,
        ...(Array.isArray(value.evidenceIds) ? {evidenceIds:[...value.evidenceIds]} : {}),
        ...(finding.area === 'frame-bend' && ['yes','no','unknown'].includes(value.visibleBend) ? {visibleBend:value.visibleBend} : {})} : {}),
      ...(value.decision === 'unknown' ? {status:'unknown'} : {}),
      rationale:value.rationale?.trim() || rationale.trim()};
  });
  return {opinions,appearanceSummary:appearanceSummary.trim(),rationale:rationale.trim()};
}
