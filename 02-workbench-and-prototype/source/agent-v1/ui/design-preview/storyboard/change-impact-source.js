// Authored interpretation of the two feedback rounds. Object and scenario
// inventories are derived from the corresponding semantic projections at review.
export const changeImpactSources = Object.freeze({
  'CR-01': {
    id: 'CR-01', fromSnapshot: 'S1', toSnapshot: 'S2', sourceId: 'source.cr-01',
    title: 'Independent review and conflict resolution',
    preservedSourceIds: ['source.ecoatm', 'source.ecoatm-power', 'source.ecoatm-lcd', 'source.ecoatm-mechanical', 'external.upstream-agent', 'source.upstream-fixture'],
    preservedScopeKeys: ['platform', 'devices', 'inputBoundary', 'outputBoundary'],
    consequences: [
      { title: 'Persistence and identity', text: 'Add attributable independent reviews and conflict records; enforce distinct accounts and eligible third-person resolution.' },
      { title: 'Services and interface', text: 'Update review forms, restricted query projections, the senior worklist and separate final-approval guards.' },
      { title: 'Acceptance and downstream plan', text: 'Reconsider identity, hidden opinions, disagreement, missing evidence and stale-basis cases before planning implementation.' },
    ],
  },
  'CR-02': {
    id: 'CR-02', fromSnapshot: 'S2', toSnapshot: 'S3', sourceId: 'source.cr-02',
    title: 'Per-phone delivery with unresolved batch members',
    preservedSourceIds: ['source.ecoatm', 'source.ecoatm-power', 'source.ecoatm-lcd', 'source.ecoatm-mechanical', 'external.upstream-agent', 'source.upstream-fixture'],
    preservedScopeKeys: ['platform', 'devices', 'inputBoundary', 'reviewPolicy'],
    consequences: [
      { title: 'Persistent outputs', text: 'Add batch membership, immutable approved reports and delivery records linked to the exact current phone basis.' },
      { title: 'Evidence and review lifecycle', text: 'Reconsider source changes, explicit reopening of approved results, selective invalidation and validated own-component carry without rewriting historical decisions.' },
      { title: 'Acceptance and downstream plan', text: 'Plan current-basis delivery, unresolved peers, report content, authority and correction checks; no task execution is implied by this change.' },
    ],
  },
});
