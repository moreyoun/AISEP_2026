import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyWorld, executeCommand, executeQuery, validateInput, OPERATION_METADATA} from '../domain.mjs';

const INTAKE='role.intake';
const INSPECTOR='role.inspector';
const ADMIN='evolution.change-3307d5691b64eac93d2daddc.role.administrator';
const SENIOR='evolution.change-3307d5691b64eac93d2daddc.role.seniorAdministrator';
const proposalId='proposal-';
function proposalInput(component, id, inspectionId='INS-1') {
  const prefix='evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.';
  return {
    'test.inspectionId':inspectionId, 'test.grade':'', 'test.functionalPass':false,
    [prefix+'proposalId']:id, [prefix+'component']:component, [prefix+'proposal']:'Y',
    [prefix+'sessionId']:'session-1', [prefix+'evidenceId']:'evidence-'+component,
    [prefix+'method']:'authenticated-in-person',
    [prefix+'measurementMethod']:component==='power'?'charger-and-observed-signals':component==='lcd'?'physical-pinky-tool':'physical-sim-tool-and-visual',
    [prefix+'observationNote']:'Authenticated in-person observation recorded for the exact device.',
    [prefix+'charging']:'Y', [prefix+'vibration']:'Y', [prefix+'sound']:'N', [prefix+'lights']:'N',
    [prefix+'lcdIlluminates']:'Y', [prefix+'computerDetection']:'N', [prefix+'otherPowerSignal']:'N',
    [prefix+'otherPowerSignalNote']:'', [prefix+'noOtherPowerSigns']:'N', [prefix+'powersOn']:'Y',
    [prefix+'availableScreenInspected']:'Y', [prefix+'smallDefectCount']:0, [prefix+'largeDefectCount']:0,
    [prefix+'equalDefectCount']:0, [prefix+'unclassifiedDefectCount']:0, [prefix+'pinkHue']:'N',
    [prefix+'burnIn']:'N', [prefix+'yellowEdges']:'N', [prefix+'frontGlass']:'none',
    [prefix+'backGlass']:'none', [prefix+'housing']:'secure-sim-tool-cannot-enter',
    [prefix+'buttons']:'all-present', [prefix+'visibleBend']:'N',
  };
}
function reviewInput(reviewer, inspectionId='INS-1', basis=['pl-power','pl-lcd','pl-mechanical']) {
  return {
    'evolution.change-c2c8d8a8f9d3c8a3e7408efb.review.proposalId':basis[0],
    'evolution.change-c2c8d8a8f9d3c8a3e7408efb.review.decision':'Y',
    'evolution.change-c2c8d8a8f9d3c8a3e7408efb.review.note':'Independent source-consistent review.',
    'evolution.change-3307d5691b64eac93d2daddc.input.inspectionId':inspectionId,
    'evolution.change-3307d5691b64eac93d2daddc.input.basisProposalIds':basis,
    'evolution.change-3307d5691b64eac93d2daddc.input.opinions':['power','lcd','mechanical'].map((component,index)=>({component,proposalId:basis[index],result:'Y',reason:'Independent source-consistent review.'})),
  };
}
function completeWorld() {
  let world=emptyWorld();
  let result=executeCommand(world,'action.inspection.register',{'register.inspectionId':'INS-1','register.imei':'356938035643809'},[INTAKE],'');
  assert.equal(result.status,'allowed'); world=result.state;
  result=executeCommand(world,'action.inspection.recordImeiCheck',{'check.inspectionId':'INS-1'},[INSPECTOR],'inspector-1');
  assert.equal(result.status,'allowed'); world=result.state;
  for (const [component,id] of [['power','pl-power'],['lcd','pl-lcd'],['mechanical','pl-mechanical']]) {
    result=executeCommand(world,'action.inspection.recordTest',proposalInput(component,id),[INSPECTOR],'inspector-1');
    assert.equal(result.status,'allowed'); world=result.state;
  }
  result=executeCommand(world,'action.inspection.submitReview',{'submit.inspectionId':'INS-1'},[INSPECTOR],'inspector-1');
  assert.equal(result.status,'allowed'); world=result.state;
  return world;
}

test('native input schema is exact', () => {
  const metadata=OPERATION_METADATA.find(item=>item.id==='action.inspection.register');
  assert.equal(validateInput(metadata,{'register.inspectionId':'A','register.imei':'B'}),null);
  assert.match(validateInput(metadata,{'register.inspectionId':'A'}),/incomplete/u);
  assert.match(validateInput(metadata,{'register.inspectionId':1,'register.imei':'B'}),/text/u);
});

test('denied and duplicate commands preserve the world', () => {
  const empty=emptyWorld();
  const denied=executeCommand(empty,'action.inspection.register',{'register.inspectionId':'INS-1','register.imei':'1'},[INSPECTOR],'actor');
  assert.equal(denied.status,'denied');
  assert.deepEqual(denied.reasonCodes,['ROLE_DENIED']);
  assert.deepEqual(denied.state,empty);
  const first=executeCommand(empty,'action.inspection.register',{'register.inspectionId':'INS-1','register.imei':'1'},[INTAKE],'actor');
  const duplicate=executeCommand(first.state,'action.inspection.register',{'register.inspectionId':'INS-1','register.imei':'1'},[INTAKE],'actor');
  assert.equal(duplicate.status,'denied');
  assert.deepEqual(duplicate.reasonCodes,['GUARD_DENIED']);
  assert.equal(duplicate.notices[0],'This inspection ID is already registered; use the existing inspection record.');
  assert.deepEqual(duplicate.state,first.state);
});

test('complete evidence, two independent reviews, approval, report, and delivery', () => {
  let world=completeWorld();
  assert.equal(world['evolution.change-c2c8d8a8f9d3c8a3e7408efb.field.componentProposals'].length,3);
  let review=executeCommand(world,'evolution.change-c2c8d8a8f9d3c8a3e7408efb.action.reviewComponent',reviewInput('admin-1'),[ADMIN],'admin-1');
  assert.equal(review.status,'allowed'); world=review.state;
  assert.equal(world['evolution.change-3307d5691b64eac93d2daddc.field.reviewOpinions'].length,3);
  review=executeCommand(world,'evolution.change-c2c8d8a8f9d3c8a3e7408efb.action.reviewComponent',reviewInput('admin-2'),[ADMIN],'admin-2');
  assert.equal(review.status,'allowed'); world=review.state;
  assert.equal(world['evolution.change-3307d5691b64eac93d2daddc.field.reviewOpinions'].length,6);
  const approve=executeCommand(world,'action.inspection.approve',{'approve.inspectionId':'INS-1'},[ADMIN],'admin-1');
  assert.equal(approve.status,'allowed'); world=approve.state;
  assert.equal(world['field.inspection.rows'][0].grade,'A');
  const report=executeCommand(world,'evolution.change-817c68aab7fba007864f2b7e.action.createReport',{
    'evolution.change-817c68aab7fba007864f2b7e.input.report.reportId':'REPORT-1',
    'evolution.change-817c68aab7fba007864f2b7e.input.report.inspectionId':'INS-1',
  },[ADMIN],'admin-1');
  assert.equal(report.status,'allowed'); world=report.state;
  assert.equal(world['evolution.change-817c68aab7fba007864f2b7e.field.reports'].length,1);
  const delivery=executeCommand(world,'evolution.change-817c68aab7fba007864f2b7e.action.deliverPhone',{
    'evolution.change-817c68aab7fba007864f2b7e.input.deliver.deliveryId':'DELIVERY-1',
    'evolution.change-817c68aab7fba007864f2b7e.input.deliver.inspectionId':'INS-1',
    'evolution.change-817c68aab7fba007864f2b7e.input.deliver.reportId':'REPORT-1',
  },[ADMIN],'admin-1');
  assert.equal(delivery.status,'allowed'); world=delivery.state;
  assert.equal(world['evolution.change-817c68aab7fba007864f2b7e.field.deliveries'].length,1);
});

test('unknown component and missing identity stay pending or denied', () => {
  let world=completeWorld();
  const unknown=executeCommand(world,'action.inspection.recordTest',proposalInput('camera','bad'),[INSPECTOR],'inspector-1');
  assert.equal(unknown.status,'denied');
  assert.deepEqual(unknown.reasonCodes,['GUARD_DENIED']);
  const missingIdentity=executeCommand(emptyWorld(),'action.inspection.recordImeiCheck',{'check.inspectionId':'none'},[INSPECTOR],'');
  assert.equal(missingIdentity.status,'denied');
  assert.deepEqual(missingIdentity.state,emptyWorld());
});

test('queries return current non-blind and batch projections', () => {
  const world=completeWorld();
  const history=executeQuery(world,'query.inspection.history',{},[INSPECTOR],'inspector-1');
  assert.equal(history.status,'allowed');
  assert.equal(history.rows.length,1);
  assert.equal(history.rows[0].inspectionId,'INS-1');
  const batches=executeQuery(world,'evolution.change-817c68aab7fba007864f2b7e.query.batchProgress',{},[INTAKE],'intake-1');
  assert.equal(batches.status,'allowed');
  assert.ok(Array.isArray(batches.rows));
});

test('senior adjudication requires a distinct nonparticipating senior account', () => {
  let world=completeWorld();
  let result=executeCommand(world,'evolution.change-c2c8d8a8f9d3c8a3e7408efb.action.reviewComponent',reviewInput('admin-1'),[ADMIN],'admin-1');
  world=result.state;
  const conflicting=reviewInput('admin-2');
  conflicting['evolution.change-3307d5691b64eac93d2daddc.input.opinions'][0].result='N';
  result=executeCommand(world,'evolution.change-c2c8d8a8f9d3c8a3e7408efb.action.reviewComponent',conflicting,[ADMIN],'admin-2');
  assert.equal(result.status,'allowed'); world=result.state;
  const wrong=executeCommand(world,'evolution.change-3307d5691b64eac93d2daddc.action.adjudicate',{
    'evolution.change-3307d5691b64eac93d2daddc.adjudicationInput.inspectionId':'INS-1',
    'evolution.change-3307d5691b64eac93d2daddc.adjudicationInput.basisProposalIds':['pl-power','pl-lcd','pl-mechanical'],
    'evolution.change-3307d5691b64eac93d2daddc.adjudicationInput.component':'power',
    'evolution.change-3307d5691b64eac93d2daddc.adjudicationInput.result':'Y',
    'evolution.change-3307d5691b64eac93d2daddc.adjudicationInput.rationale':'Grounded source/evidence rationale.',
  },[SENIOR],'admin-2');
  assert.equal(wrong.status,'denied');
  const right=executeCommand(world,'evolution.change-3307d5691b64eac93d2daddc.action.adjudicate',{
    'evolution.change-3307d5691b64eac93d2daddc.adjudicationInput.inspectionId':'INS-1',
    'evolution.change-3307d5691b64eac93d2daddc.adjudicationInput.basisProposalIds':['pl-power','pl-lcd','pl-mechanical'],
    'evolution.change-3307d5691b64eac93d2daddc.adjudicationInput.component':'power',
    'evolution.change-3307d5691b64eac93d2daddc.adjudicationInput.result':'Y',
    'evolution.change-3307d5691b64eac93d2daddc.adjudicationInput.rationale':'Grounded source/evidence rationale.',
  },[SENIOR],'senior-3');
  assert.equal(right.status,'allowed');
});
let conflictInput;

