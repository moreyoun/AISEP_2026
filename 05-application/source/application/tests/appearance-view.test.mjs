import test from 'node:test';
import assert from 'node:assert/strict';
import {displayFact, filterDevices, makeReviewPayload, reviewDraftKey, storageLabel} from '../web/appearance-view.mjs';

test('supplied values preserve negative, unknown and missing distinctions', () => {
  assert.equal(displayFact({status:'known',value:false}), 'No');
  assert.equal(displayFact({status:'known',value:true}), 'Yes');
  assert.equal(displayFact({status:'unknown',value:null}), 'Unknown');
  assert.equal(displayFact({status:'not-provided',value:null}), 'Not provided');
  assert.equal(displayFact(undefined), 'Not provided');
  assert.equal(displayFact({status:'known',value:{largerCount:0,smallerCount:3}}), 'Larger Count: 0 · Smaller Count: 3');
  assert.equal(storageLabel({hardwareParameters:{storageGb:{status:'provided',value:128}}}), '128 GB');
});

test('device search and filtering compose without mutating returned records', () => {
  const records = [{id:'MOCK-IPH-001',model:'iPhone 13',batchId:'B1',status:'approved'}, {id:'MOCK-IPH-002',model:'iPhone 13',batchId:'B1',status:'awaiting-evidence'}];
  assert.deepEqual(filterDevices(records, 'iph', 'approved'), [records[0]]);
  assert.deepEqual(filterDevices(records, 'missing', 'all'), []);
  assert.equal(records.length, 2);
});

test('a review cannot silently default decisions or omit finding revisions', () => {
  const findings = [{id:'front',area:'Display glass'}, {id:'back',area:'Back cover'}];
  assert.throws(() => makeReviewPayload(findings, {}, 'Summary', 'Rationale'), /Choose a decision/u);
  assert.throws(() => makeReviewPayload(findings, {front:{decision:'accept'},back:{decision:'revise',status:'fail'}}, 'Summary', 'Rationale'), /revised finding/u);
  const result = makeReviewPayload(findings, {front:{decision:'accept'},back:{decision:'revise',status:'fail',finding:'Visible crack',rationale:'Original back image'}}, 'Visible wear', 'Checked the original evidence.');
  assert.equal(result.opinions[1].finding, 'Visible crack');
  assert.equal(result.opinions.length, 2);
  assert.equal(result.appearanceSummary, 'Visible wear');
});

test('review drafts are isolated by identity, phone and exact assessment basis', () => {
  const keys = [reviewDraftKey('A','1','x'),reviewDraftKey('B','1','x'),reviewDraftKey('A','2','x'),reviewDraftKey('A','1','y')];
  assert.equal(new Set(keys).size, 4);
});

test('a human frame correction carries its typed bend observation', () => {
  const findings=[{id:'frame',area:'frame-bend',visibleBend:'no'}];
  const choices={frame:{decision:'revise',finding:'A bend is visible.',status:'fail'}};
  assert.throws(()=>makeReviewPayload(findings,choices,'Visible bend','Checked the edges.'),/bend is visible/u);
  choices.frame.visibleBend='yes';
  const review=makeReviewPayload(findings,choices,'Visible bend','Checked the edges.');
  assert.equal(review.opinions[0].visibleBend,'yes');
  assert.equal(review.opinions[0].status,'fail');
});
