import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {createServer} from '../server.mjs';
import {createLocalUser} from '../authentication.mjs';
import {readRevision,canonicalJson,sha256} from '../database.mjs';
import {AREAS,AREA_VIEWS,SOURCE,validateAppearanceResult} from '../appearance-model.mjs';
import {APPEARANCE_ROLES as R} from '../appearance.mjs';

const PASSWORD='isolated-test-password';
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+XlFkAAAAASUVORK5CYII=','base64');
const PNG_RETAKE=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
const DESCRIPTOR={schema:'aisep-app-model-runtime/1',protocol:'deepseek-chat-completions/1',profileHash:'b5fb55038d401f9f8e270a0a72e049d3e15ce7f2ef4829e3ab0e4cefc2d7524b',bindingIds:['io.galaxy.component-assessment'],providerId:'deepseek-official',modelId:'deepseek-flash',reasoningEffort:'high',endpoint:'http://127.0.0.1:9/chat/completions',revision:'isolated-test-runtime',limits:{timeoutMs:120000,maxImages:8,maxImageBytes:8388608,maxTextBytes:131072,maxRequestBytes:12582912,maxResponseBytes:8388608,maxContentBytes:65536,maxTokens:65536}};
const ENV={AISEP_APP_MODEL_DESCRIPTOR:JSON.stringify(DESCRIPTOR),AISEP_APP_MODEL_API_KEY:'isolated-unit-test-key-never-used-for-network'};
function modelResult(request) {
  const input=JSON.parse(request.text.split('\n').at(-1));
  return {ok:true,meta:{providerId:DESCRIPTOR.providerId,modelId:DESCRIPTOR.modelId,reasoningEffort:DESCRIPTOR.reasoningEffort,revision:DESCRIPTOR.revision},value:{findings:AREAS.map(area=>{
    const evidence=input.evidence.filter(row=>AREA_VIEWS[area].includes(row.view));
    return {area,finding:'Recorded visible condition for '+area,status:evidence.length?'pass':'unknown',views:[...new Set(evidence.map(row=>row.view))],evidenceIds:evidence.map(row=>row.id),rationale:'Isolated test model response; no real model evaluation is claimed.',sourceRefs:[area==='display-appearance'?'clause.ecoatm.lcd-y':'clause.ecoatm.mechanical-y'],...(area==='frame-bend'?{visibleBend:'no'}:{})};
  })}};
}
async function harness(t,{env=ENV,observeJson=modelResult}={}) {
  const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'galaxy-appearance-test-'));
  const app=createServer({dataDir,appearanceEnv:env,appearanceConnector:{observeJson}});
  for (const [username,roles] of Object.entries({intake:[R.intake],inspector:[R.inspector],adminA:[R.administrator,R.senior,R.reviewer],adminB:[R.administrator],senior:[R.senior],final:[R.reviewer]})) createLocalUser(app.db,username,PASSWORD,roles);
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+app.server.address().port;
  t.after(async()=>{await app.close();assert.equal(path.dirname(path.resolve(dataDir)),path.resolve(os.tmpdir()));fs.rmSync(dataDir,{recursive:true,force:true});});
  const sessions={};
  for (const username of ['intake','inspector','adminA','adminB','senior','final']) {
    const response=await fetch(base+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,password:PASSWORD})});
    assert.equal(response.status,200);const body=await response.json();sessions[username]={cookie:response.headers.get('set-cookie').split(';')[0],csrfToken:body.csrfToken,principal:body.principal};
  }
  const h={app,base,dataDir,sessions,revision:0,async get(user='inspector') {const response=await fetch(base+'/api/appearance',{headers:{cookie:sessions[user].cookie}});const body=await response.json();assert.equal(response.status,200,JSON.stringify(body));h.revision=body.revision;return body;},async command(user,body,headers={}) {
    const response=await fetch(base+'/api/appearance/commands',{method:'POST',headers:{'content-type':'application/json',cookie:sessions[user].cookie,'x-csrf-token':sessions[user].csrfToken,'if-match':String(h.revision),'idempotency-key':crypto.randomUUID(),...headers},body:JSON.stringify(body)});
    const value=await response.json();if(Number.isSafeInteger(value.revision))h.revision=value.revision;return {status:response.status,body:value,headers:response.headers};
  },async ok(user,body) {const result=await h.command(user,body);assert.equal(result.status,200,JSON.stringify(result.body));assert.equal(result.body.status,'allowed',JSON.stringify(result.body));return result.body;}};
  return h;
}
async function sample(h) {await h.ok('intake',{action:'importUpstream',fixture:'sample'});return (await h.get()).devices[0].id;}
async function photos(h,deviceId,views=['front','back','edges','lit']) {for(const view of views) await h.ok('inspector',{action:'uploadEvidence',deviceId,view,fileName:view+'.png',mimeType:'image/png',bytesBase64:PNG.toString('base64'),note:'Isolated synthetic image bytes for a workflow test.'});}
function opinions(device,changes={}) {return device.assessment.findings.map(row=>({findingId:row.id,decision:'accept',rationale:'Independent test review.',...(changes[row.id]??{})}));}
async function review(h,user,deviceId,changes={},extra={}) {const device=(await h.get(user)).devices.find(row=>row.id===deviceId);return h.ok(user,{action:'submitReview',deviceId,opinions:opinions(device,changes),appearanceSummary:'Reviewer-entered prose is not report authority.',rationale:'Independently reviewed the current evidence.',...extra});}

test('evidence requests persist, seal peer wording and require fresh photographs plus reassessment',async t=>{
  const h=await harness(t),id=await sample(h);await photos(h,id);await h.ok('inspector',{action:'assess',deviceId:id});await review(h,'adminA',id);
  const requested=await h.ok('adminA',{action:'requestEvidence',deviceId:id,views:['back'],findingIds:['finding-back-glass'],rationale:'PRIVATE-REQUEST-WORDING: obtain another original back view.'});
  let device=(await h.get('adminB')).devices[0];assert.equal(device.evidenceRequests[0].id,requested.requestId);assert.equal(device.evidenceRequests[0].status,'requested');assert.equal(Object.hasOwn(device.evidenceRequests[0],'rationale'),false);assert.equal(Object.hasOwn(device.evidenceRequests[0],'findingIds'),false);assert.equal(Object.hasOwn(device.evidenceRequests[0],'actorId'),false);assert.ok(!JSON.stringify(device).includes('PRIVATE-REQUEST-WORDING'));assert.match((await h.get('inspector')).devices[0].evidenceRequests[0].rationale,/PRIVATE-REQUEST-WORDING/);
  const reopened=createServer({dataDir:h.dataDir,appearanceEnv:{}});try{const saved=JSON.parse(reopened.db.prepare('SELECT state_json FROM galaxy_appearance_state').get().state_json);assert.equal(saved.devices[0].evidenceRequests[0].id,requested.requestId);}finally{await reopened.close();}
  await review(h,'adminB',id);let blocked=await h.command('final',{action:'approve',deviceId:id,rationale:'A pending request cannot be bypassed.'});assert.equal(blocked.status,409);
  await photos(h,id,['back']);device=(await h.get()).devices[0];assert.equal(device.evidenceRequests[0].status,'requested','Reuploading the same original bytes is not a new retake.');
  await h.ok('inspector',{action:'uploadEvidence',deviceId:id,view:'back',fileName:'fresh-back.png',mimeType:'image/png',bytesBase64:PNG_RETAKE.toString('base64')});device=(await h.get()).devices[0];assert.equal(device.evidenceRequests[0].status,'evidence_received');assert.equal(device.reviewCount,0);assert.equal(device.permissions.approve,false);
  await h.ok('inspector',{action:'assess',deviceId:id});device=(await h.get()).devices[0];assert.equal(device.evidenceRequests[0].status,'reassessed');assert.equal(device.reviewCount,0);
  await review(h,'adminA',id);await review(h,'adminB',id);await h.ok('final',{action:'approve',deviceId:id,rationale:'Reviewed the newly assessed originals and both current reviews.'});
  blocked=await h.command('adminA',{action:'requestEvidence',deviceId:id,views:['front'],rationale:'Reopen is required before requesting a new approved basis.'});assert.equal(blocked.status,409);
});

test('batch maintenance creates empty batches and moves ordinary phones without changing their inspection basis',async t=>{
  const h=await harness(t),id=await sample(h);await photos(h,id);await h.ok('inspector',{action:'assess',deviceId:id});let before=(await h.get()).devices[0];
  let result=await h.command('inspector',{action:'createBatch',label:'Unauthorized batch'});assert.equal(result.status,403);
  const batch=await h.ok('intake',{action:'createBatch',label:'Intake continuation'});let state=await h.get();assert.equal(state.batches.find(row=>row.id===batch.batchId).status,'empty');
  await h.ok('intake',{action:'addBatchMember',batchId:batch.batchId,deviceId:id});state=await h.get();let device=state.devices[0];assert.equal(device.batchId,batch.batchId);assert.equal(device.assessment.id,before.assessment.id);assert.equal(device.assessment.basisHash,before.assessment.basisHash);assert.equal(state.batches[0].total,5);assert.equal(state.batches.find(row=>row.id===batch.batchId).total,1);
  result=await h.command('intake',{action:'addBatchMember',batchId:batch.batchId,deviceId:id});assert.equal(result.status,409);
  await review(h,'adminA',id);await review(h,'adminB',id);await h.ok('final',{action:'approve',deviceId:id,rationale:'Independent approval before a movement attempt.'});
  result=await h.command('intake',{action:'addBatchMember',batchId:state.batches[0].id,deviceId:id});assert.equal(result.status,409);assert.match(result.body.message,/reopen/i);
  assert.equal(readRevision(h.app.db),0);
});

test('review reopening requires a completed current assessment and cannot reset an input-only or running inspection',async t=>{
  let started,release;const began=new Promise(resolve=>{started=resolve;});
  const h=await harness(t,{observeJson:async request=>{started();await new Promise(resolve=>{release=resolve;});return modelResult(request);}}),id=await sample(h);
  let state=await h.get(),device=state.devices[0],revision=state.revision;assert.equal(device.assessment,null);assert.equal(device.permissions.reopen,false);
  let result=await h.command('inspector',{action:'reopen',deviceId:id,rationale:'There is no assessment to reopen yet.'});assert.equal(result.status,409);assert.equal((await h.get()).revision,revision);
  await photos(h,id);const pending=h.command('inspector',{action:'assess',deviceId:id});await began;
  state=await h.get();device=state.devices[0];revision=state.revision;assert.equal(device.assessment.status,'pending');assert.equal(device.permissions.reopen,false);
  result=await h.command('inspector',{action:'reopen',deviceId:id,rationale:'A running model assessment cannot be reopened as a finished review.'});assert.equal(result.status,409);assert.equal((await h.get()).revision,revision);
  release();result=await pending;assert.equal(result.body.status,'allowed');device=(await h.get()).devices[0];assert.equal(device.permissions.reopen,true);
  await h.ok('inspector',{action:'reopen',deviceId:id,rationale:'A completed unapproved inspection can begin another review cycle.'});device=(await h.get()).devices[0];assert.equal(device.assessment,null);assert.equal(device.permissions.reopen,false);
});

test('only original reviewers may explicitly validate and draft unchanged opinions; drafts never count as reviews',async t=>{
  const h=await harness(t),id=await sample(h);await photos(h,id);await h.ok('inspector',{action:'assess',deviceId:id});await review(h,'adminA',id);let device=(await h.get('adminA')).devices[0],oldReview=device.reviews[0],back=device.evidence.find(row=>row.view==='back');
  await h.ok('inspector',{action:'uploadEvidence',deviceId:id,view:'back',predecessorId:back.id,fileName:'new-back.png',mimeType:'image/png',bytesBase64:PNG.toString('base64')});await h.ok('inspector',{action:'assess',deviceId:id});
  device=(await h.get('adminA')).devices[0];assert.equal(device.ownReviewHistory[0].id,oldReview.id);assert.equal(device.ownReviewHistory[0].current,false);assert.equal((await h.get('adminB')).devices[0].ownReviewHistory.length,0);
  const all=AREAS.map(area=>'finding-'+area),validation=await h.ok('adminA',{action:'validateCarry',deviceId:id,reviewId:oldReview.id,findingIds:all});assert.deepEqual(validation.findings.filter(row=>row.eligible).map(row=>row.findingId),['finding-front-glass','finding-housing-separation','finding-buttons','finding-display-appearance']);
  let result=await h.command('adminB',{action:'validateCarry',deviceId:id,reviewId:oldReview.id,findingIds:['finding-front-glass']});assert.equal(result.status,403);
  result=await h.command('adminA',{action:'carryOpinion',deviceId:id,reviewId:oldReview.id,findingIds:['finding-back-glass'],rationale:'A replaced region cannot be carried.'});assert.equal(result.status,422);
  const eligible=validation.findings.filter(row=>row.eligible).map(row=>row.findingId),carried=await h.ok('adminA',{action:'carryOpinion',deviceId:id,reviewId:oldReview.id,findingIds:eligible,rationale:'I explicitly revalidated these unchanged regions.'});assert.equal(carried.opinions.length,4);
  device=(await h.get('adminA')).devices[0];assert.equal(device.reviewCount,0);assert.equal(device.ownOpinionDrafts[0].current,true);assert.equal(device.carryValidations.length,1);assert.equal((await h.get('adminB')).devices[0].ownOpinionDrafts.length,0);
  const rows=opinions(device).map(row=>carried.opinions.find(item=>item.findingId===row.findingId)??row);await h.ok('adminA',{action:'submitReview',deviceId:id,opinions:rows,rationale:'Submitted one complete new review after checking the changed regions.'});
  device=(await h.get('adminA')).devices[0];assert.equal(device.reviewCount,1);assert.equal(device.reviews[0].carriedFrom.length,4);assert.ok(device.reviews[0].carriedFrom.every(row=>row.reviewId===oldReview.id));assert.equal(device.approval,null);
  await h.ok('inspector',{action:'reopen',deviceId:id,rationale:'Another cycle makes the draft stale.'});device=(await h.get('adminA')).devices[0];assert.equal(device.ownOpinionDrafts[0].current,false);
});

test('standard illustrations and placeholders remain labelled reference material and cannot authorize physical-unit findings',async t=>{
  const h=await harness(t),id=await sample(h);let result=await h.command('inspector',{action:'uploadEvidence',deviceId:id,view:'front',fileName:'bad-kind.png',mimeType:'image/png',bytesBase64:PNG.toString('base64'),evidenceKind:'photo-from-somewhere'});assert.equal(result.status,400);
  for(const view of ['front','back','edges','lit']) await h.ok('inspector',{action:'uploadEvidence',deviceId:id,view,fileName:'standard-'+view+'.png',mimeType:'image/png',bytesBase64:PNG.toString('base64'),evidenceKind:view==='lit'?'test-placeholder':'source-standard-illustration'});
  await h.ok('inspector',{action:'assess',deviceId:id});let device=(await h.get()).devices[0];assert.ok(device.assessment.findings.every(row=>row.status==='unknown'));assert.deepEqual(device.missingViews,['front','back','edges','lit']);assert.ok(device.evidence.every(row=>row.evidenceKind!=='device-photo'));
  result=await h.command('adminA',{action:'submitReview',deviceId:id,opinions:opinions(device,{'finding-front-glass':{decision:'revise',status:'pass',finding:'A source example must not describe this physical unit.'}}),rationale:'Invalid physical-unit conclusion from a source illustration.'});assert.equal(result.status,422);
  await review(h,'adminA',id);await review(h,'adminB',id);result=await h.command('final',{action:'approve',deviceId:id,rationale:'Examples cannot authorize a physical unit.'});assert.equal(result.status,409);
});

test('senior adjudication accepts an explicit corrected visible-bend observation',async t=>{
  const h=await harness(t),id=await sample(h);await photos(h,id);await h.ok('inspector',{action:'assess',deviceId:id});
  await review(h,'adminA',id,{'finding-frame-bend':{decision:'unknown',visibleBend:'yes'}});await review(h,'adminB',id);
  let device=(await h.get('senior')).devices[0];assert.deepEqual(device.conflicts,['finding-frame-bend']);
  await h.ok('senior',{action:'adjudicate',deviceId:id,resolutions:[{findingId:'finding-frame-bend',status:'pass',visibleBend:'no',finding:'The attributable current edge view does not show a visible bend.',rationale:'Compared both independent observations against the original edge view.'}],rationale:'Resolved the explicit visible-bend disagreement.'});
  device=(await h.get('final')).devices[0];assert.deepEqual(device.conflicts,[]);assert.equal(device.resolvedFindings.find(row=>row.id==='finding-frame-bend').visibleBend,'no');assert.equal(device.status,'awaiting_approval');
});

test('bend exemptions use the complete human candidate review and human non-conflicting findings during adjudication',async t=>{
  const h=await harness(t,{observeJson:request=>{const response=modelResult(request);response.value.findings.find(row=>row.area==='front-glass').status='unknown';const bend=response.value.findings.find(row=>row.area==='frame-bend');bend.visibleBend='yes';return response;}}),id=await sample(h);await photos(h,id);await h.ok('inspector',{action:'assess',deviceId:id});
  let device=(await h.get()).devices[0];assert.equal(device.assessment.findings.find(row=>row.area==='front-glass').status,'unknown');assert.equal(device.assessment.findings.find(row=>row.area==='frame-bend').status,'unknown');
  const front={decision:'revise',status:'pass',finding:'The original front image independently supports glass acceptance.'};
  await review(h,'adminA',id,{'finding-front-glass':front,'finding-frame-bend':{decision:'revise',status:'pass',visibleBend:'yes',finding:'The visible bend meets the complete source exemption using the human glass and display findings.'}});
  await review(h,'adminB',id,{'finding-front-glass':front,'finding-frame-bend':{decision:'unknown',visibleBend:'yes'}});
  device=(await h.get('senior')).devices[0];assert.deepEqual(device.conflicts,['finding-frame-bend']);assert.equal(device.resolvedFindings.find(row=>row.area==='front-glass').status,'pass');
  await h.ok('senior',{action:'adjudicate',deviceId:id,resolutions:[{findingId:'finding-frame-bend',status:'pass',visibleBend:'yes',finding:'The source exemption is proved by the supplied functional facts and agreed human glass/display findings.',rationale:'Checked every conjunct of the source exemption on the current basis.'}],rationale:'Resolved against the complete human candidate set.'});
  device=(await h.get('final')).devices[0];assert.equal(device.status,'awaiting_approval');assert.equal(device.resolvedFindings.find(row=>row.area==='frame-bend').status,'pass');
  const oldReview=device.reviews.find(row=>row.actorId===h.sessions.adminA.principal.actorId);await h.ok('intake',{action:'replaceUpstream',deviceId:id,sourceDeviceId:id,upstream:{...device.upstream,revision:'candidate-basis-u2',providerRecordId:'metadata-correction'},rationale:'Only a provider metadata correction; dependent appearance inputs are unchanged.'});await h.ok('inspector',{action:'assess',deviceId:id});
  const validation=await h.ok('adminA',{action:'validateCarry',deviceId:id,reviewId:oldReview.id,findingIds:AREAS.map(area=>'finding-'+area)});assert.equal(validation.findings.find(row=>row.findingId==='finding-frame-bend').eligible,true);
});

test('a model glass pass cannot authorize a bend exemption after the human candidate makes that glass finding unknown',async t=>{
  const h=await harness(t),id=await sample(h);await photos(h,id);await h.ok('inspector',{action:'assess',deviceId:id});const device=(await h.get()).devices[0];
  const result=await h.command('adminA',{action:'submitReview',deviceId:id,opinions:opinions(device,{'finding-front-glass':{decision:'unknown'},'finding-frame-bend':{decision:'revise',status:'pass',visibleBend:'yes',finding:'This exemption lacks a human accepted front-glass finding.'}}),rationale:'Missing human prerequisites must remain blocked.'});assert.equal(result.status,422);assert.equal((await h.get()).devices[0].reviewCount,0);
});

test('opinion validation tracks extra cross-region originals cited by its original author',async t=>{
  const h=await harness(t),id=await sample(h);await photos(h,id);await h.ok('inspector',{action:'assess',deviceId:id});let device=(await h.get()).devices[0],front=device.evidence.find(row=>row.view==='front'),back=device.evidence.find(row=>row.view==='back');
  await review(h,'adminA',id,{'finding-front-glass':{evidenceIds:[front.id,back.id]}});const source=(await h.get('adminA')).devices[0].reviews[0];
  await h.ok('inspector',{action:'uploadEvidence',deviceId:id,view:'back',predecessorId:back.id,fileName:'back-correction.png',mimeType:'image/png',bytesBase64:PNG.toString('base64')});await h.ok('inspector',{action:'assess',deviceId:id});
  const result=await h.ok('adminA',{action:'validateCarry',deviceId:id,reviewId:source.id,findingIds:['finding-front-glass']});assert.equal(result.findings[0].eligible,false);assert.match(result.findings[0].reason,/photograph/i);
});

test('pre-upgrade dependency recovery uses the original creation snapshot rather than later snapshots retaining an old record',async t=>{
  const h=await harness(t),id=await sample(h);await photos(h,id);await h.ok('inspector',{action:'assess',deviceId:id});await review(h,'adminA',id);const source=(await h.get('adminA')).devices[0].reviews[0];
  const persisted=JSON.parse(h.app.db.prepare('SELECT state_json FROM galaxy_appearance_state').get().state_json);delete persisted.devices[0].assessments[0].findingDependencies;delete persisted.devices[0].reviews[0].findingDependencies;h.app.db.prepare('UPDATE galaxy_appearance_state SET state_json=?').run(canonicalJson(persisted));
  await photos(h,id,['front']);const peer=(await h.get()).devices[1];await photos(h,peer.id,['front']);await h.ok('inspector',{action:'assess',deviceId:peer.id});
  let device=(await h.get()).devices[0];assert.ok(device.expiredFindings.some(row=>row.area==='front-glass'));
  await h.ok('inspector',{action:'assess',deviceId:id});await review(h,'adminB',id);const result=await h.ok('adminA',{action:'validateCarry',deviceId:id,reviewId:source.id,findingIds:['finding-front-glass']});assert.equal(result.findings[0].eligible,false);assert.match(result.findings[0].reason,/photograph/i);
});

test('authenticated isolated appearance import preserves source inputs and legacy native state',async t=>{
  const h=await harness(t),response=await fetch(h.base+'/api/appearance');assert.equal(response.status,401);
  const initial=await h.get();assert.equal(initial.revision,0);assert.equal(initial.devices.length,0);
  let result=await h.command('intake',{action:'importUpstream',fixture:'sample'},{'x-csrf-token':''});assert.equal(result.status,403);
  result=await h.command('inspector',{action:'importUpstream',fixture:'sample'});assert.equal(result.status,403);
  result=await h.command('intake',{action:'importUpstream',fixture:'sample',actorId:'forged'});assert.equal(result.status,400);
  const key=crypto.randomUUID(),headers={'idempotency-key':key,'if-match':'0'};
  result=await h.command('intake',{action:'importUpstream',fixture:'sample'},headers);assert.equal(result.status,200);
  const replay=await h.command('intake',{action:'importUpstream',fixture:'sample'},headers);assert.equal(replay.status,200);assert.equal(replay.headers.get('x-idempotent-replay'),'true');assert.deepEqual(replay.body,result.body);
  result=await h.command('intake',{action:'importUpstream',payload:{devices:[]}},headers);assert.equal(result.status,409);assert.equal(result.body.code,'idempotency-conflict');
  const state=await h.get();assert.equal(state.devices.length,6);assert.equal(state.batches[0].pending,6);
  for(const device of state.devices){assert.equal(device.evidence.length,0);assert.equal(device.assessment,null);assert.equal(device.reviewCount,0);assert.equal(device.reports.length,0);assert.equal(device.deliveries.length,0);assert.equal(device.upstream.origin,'simulated-upstream');assert.equal(device.upstream.realMeasurement,false);}
  assert.equal(state.principal.username,'inspector');assert.equal(state.identities[state.principal.actorId].username,'inspector');
  assert.equal(readRevision(h.app.db),0);assert.equal(h.app.db.prepare('SELECT count(*) as n FROM native_entity_0').get().n,1);
  result=await h.command('inspector',{action:'assess',deviceId:state.devices[0].id},{'if-match':'0'});assert.equal(result.status,409);assert.equal(result.body.code,'stale-revision');
});

test('actual image storage validates types, preserves bytes and enforces original-read roles',async t=>{
  const h=await harness(t),id=await sample(h);
  let result=await h.command('inspector',{action:'uploadEvidence',deviceId:id,view:'front',fileName:'bad.png',mimeType:'image/png',bytesBase64:Buffer.from('not an image').toString('base64')});assert.equal(result.status,400);
  const upload=await h.ok('inspector',{action:'uploadEvidence',deviceId:id,view:'front',fileName:'original.png',mimeType:'image/png',bytesBase64:PNG.toString('base64'),note:'Original note retained verbatim.\nSecond line.'});
  let response=await fetch(h.base+'/api/appearance/evidence/'+upload.evidenceId,{headers:{cookie:h.sessions.adminB.cookie}});assert.equal(response.status,200);assert.deepEqual(Buffer.from(await response.arrayBuffer()),PNG);assert.equal(response.headers.get('x-content-sha256'),sha256(PNG));
  response=await fetch(h.base+'/api/appearance/evidence/'+upload.evidenceId,{headers:{cookie:h.sessions.intake.cookie}});assert.equal(response.status,403);
  const device=(await h.get()).devices.find(row=>row.id===id);assert.equal(device.evidence[0].note,'Original note retained verbatim.\nSecond line.');assert.deepEqual(device.missingViews,['back','edges','lit']);assert.equal(device.assessment,null);
});

test('two blind reviews, independent adjudication, explicit final approval and partial delivery',async t=>{
  const h=await harness(t),id=await sample(h);await photos(h,id);await h.ok('inspector',{action:'assess',deviceId:id});
  let device=(await h.get()).devices.find(row=>row.id===id);assert.equal(device.assessment.status,'succeeded');assert.equal(device.assessment.findings.length,7);assert.equal(device.status,'awaiting_review');
  const firstSecret='FIRST-REVIEW-TEXT-MUST-STAY-SEALED';await review(h,'adminA',id,{}, {rationale:firstSecret});
  let state=await h.get('adminB');device=state.devices.find(row=>row.id===id);assert.equal(device.reviewCount,1);assert.equal(device.reviews.length,0);assert.equal(device.reviewDisclosure,'sealed');assert.ok(!JSON.stringify(state).includes(firstSecret));assert.ok(!JSON.stringify(state).includes('Reviewer-entered prose'));
  state=await h.get('adminA');assert.equal(state.devices.find(row=>row.id===id).reviews.length,1);
  let result=await h.command('adminA',{action:'submitReview',deviceId:id,opinions:opinions(state.devices.find(row=>row.id===id)),rationale:'Attempted duplicate.'});assert.equal(result.status,409);
  result=await h.command('final',{action:'approve',deviceId:id,rationale:'Premature approval.'});assert.equal(result.status,409);
  await review(h,'adminB',id,{'finding-front-glass':{decision:'revise',status:'fail',finding:'A visible front-glass crack needs repair.'}});
  state=await h.get('senior');device=state.devices.find(row=>row.id===id);assert.equal(device.reviews.length,2);assert.equal(device.reviewDisclosure,'open');assert.equal(device.status,'conflict');assert.deepEqual(device.conflicts,['finding-front-glass']);
  const adjudicate={action:'adjudicate',deviceId:id,resolutions:[{findingId:'finding-front-glass',status:'fail',finding:'A visible front-glass crack is confirmed.',rationale:'Compared the original front image and both reviews.'}],rationale:'Independent adjudication of the conflicting finding.'};
  result=await h.command('adminA',adjudicate);assert.equal(result.status,409);assert.match(result.body.message,/distinct/);
  await h.ok('senior',adjudicate);device=(await h.get('final')).devices.find(row=>row.id===id);assert.equal(device.status,'awaiting_approval');
  result=await h.command('senior',{action:'approve',deviceId:id,rationale:'Wrong role.'});assert.equal(result.status,403);
  result=await h.command('adminA',{action:'approve',deviceId:id,rationale:'Initial reviewer cannot sign final approval.'});assert.equal(result.status,409);
  result=await h.command('final',{action:'createReport',deviceId:id});assert.equal(result.status,409);
  await h.ok('final',{action:'approve',deviceId:id,rationale:'The final reviewer independently checked the resolved findings.'});
  result=await h.command('inspector',{action:'reopen',deviceId:id,rationale:'Attempted to reopen an approved inspection.'});assert.equal(result.status,409);
  const report=await h.ok('final',{action:'createReport',deviceId:id});
  const response=await fetch(h.base+'/api/appearance/reports/'+report.reportId,{headers:{cookie:h.sessions.final.cookie}});assert.equal(response.status,200);const bytes=Buffer.from(await response.arrayBuffer()),content=JSON.parse(bytes);assert.equal(sha256(bytes),response.headers.get('x-content-sha256'));assert.equal(content.findings.find(row=>row.area==='front-glass').status,'fail');assert.equal(content.appearanceSummary,'Appearance criteria failed in one or more confirmed findings.');assert.ok(!Object.hasOwn(content,'alpha'));assert.ok(!Object.hasOwn(content,'grade'));assert.equal(content.suppliedContext.upstream.recordId,device.upstream.recordId);assert.equal(content.suppliedContext.hardwareParameters.storageGb.value,128);assert.equal(content.reviews.length,2);assert.equal(new Set(content.reviews.map(row=>row.actorId)).size,2);
  await h.ok('final',{action:'deliver',deviceId:id,rationale:'SEALED-DELIVERY: Released this approved phone and its immutable report.'});state=await h.get('final');assert.equal(state.batches[0].delivered,1);assert.equal(state.batches[0].pending,5);assert.equal(state.batches[0].status,'partially_delivered');assert.equal(state.devices.find(row=>row.id===id).status,'delivered');
  await h.ok('final',{action:'reopen',deviceId:id,rationale:'A new appearance check is required.'});state=await h.get();device=state.devices.find(row=>row.id===id);assert.equal(device.approval,null);assert.equal(device.reviewCount,0);assert.equal(device.assessment,null);assert.equal(device.reports[0].current,false);assert.equal(device.deliveries[0].current,false);assert.equal(state.batches[0].delivered,0);
  const oldReport=await fetch(h.base+'/api/appearance/reports/'+report.reportId,{headers:{cookie:h.sessions.final.cookie}});assert.equal(oldReport.status,403);assert.equal((await oldReport.json()).code,'pending-review');assert.equal(device.reports[0].contentAvailable,false);assert.equal(device.reports[0].url,null);assert.equal(Object.hasOwn(device.reports[0],'content'),false);
  assert.ok(!JSON.stringify(state).includes('SEALED-DELIVERY'));assert.equal(Object.hasOwn(device.deliveries[0],'rationale'),false);
  const persisted=JSON.parse(h.app.db.prepare('SELECT state_json FROM galaxy_appearance_state').get().state_json).devices.find(row=>row.id===id).reports[0];assert.deepEqual(Buffer.from(canonicalJson(persisted.content)),bytes);
  result=await h.command('final',{action:'deliver',deviceId:id,rationale:'An old report cannot authorize redelivery.'});assert.equal(result.status,409);
  assert.equal(readRevision(h.app.db),0);
});

test('unknown upstream illumination and absent physical tool facts cannot become fabricated visual facts',async t=>{
  const h=await harness(t);await sample(h);const state=await h.get(),device=state.devices[4];await photos(h,device.id);await h.ok('inspector',{action:'assess',deviceId:device.id});
  const current=(await h.get()).devices.find(row=>row.id===device.id);assert.equal(current.assessment.findings.find(row=>row.area==='display-appearance').status,'unknown');
  const badReview=opinions(current,{'finding-display-appearance':{decision:'revise',status:'pass',finding:'Unsupported illuminated screen claim.'}});
  const result=await h.command('adminA',{action:'submitReview',deviceId:device.id,opinions:badReview,rationale:'Trying to replace an unknown upstream fact.'});assert.equal(result.status,422);
  const evidence=current.evidence.map(row=>({...row})),value=modelResult({text:'\n'+JSON.stringify({evidence})}).value;
  value.findings.find(row=>row.area==='housing-separation').status='fail';value.findings.find(row=>row.area==='display-appearance').status='fail';
  const normalized=validateAppearanceResult(value,evidence,state.devices[0].upstream);assert.equal(normalized.find(row=>row.area==='housing-separation').status,'unknown');assert.equal(normalized.find(row=>row.area==='display-appearance').status,'unknown');
});

test('upstream correction is immutable, invalidates dependent work and never touches peer phones',async t=>{
  const h=await harness(t),id=await sample(h);await photos(h,id);await h.ok('inspector',{action:'assess',deviceId:id});await review(h,'adminA',id);
  let state=await h.get(),before=structuredClone(state.devices[1]),device=state.devices[0];
  let result=await h.command('intake',{action:'replaceUpstream',deviceId:id,sourceDeviceId:id,upstream:{...device.upstream,origin:'correction'},rationale:'Same-revision content is prohibited.'});assert.equal(result.status,409);
  const upstream={...device.upstream,revision:'u2',acquisitionSessionId:'corrected-session'};await h.ok('intake',{action:'replaceUpstream',deviceId:id,sourceDeviceId:id,upstream,rationale:'A new acquisition session was supplied.'});
  state=await h.get();device=state.devices[0];assert.equal(device.upstreamHistory.length,2);assert.equal(device.assessment,null);assert.equal(device.reviewCount,0);assert.deepEqual(device.missingViews,['front','back','edges','lit']);assert.ok(device.evidence.every(row=>!row.current));assert.deepEqual(state.devices[1],before);
});

test('unconfigured model is unavailable, never creates findings or synthetic success',async t=>{
  let calls=0;const h=await harness(t,{env:{},observeJson:()=>{calls++;throw new Error('Must not be called.');}}),id=await sample(h);await photos(h,id,['front']);
  const result=await h.command('inspector',{action:'assess',deviceId:id});assert.equal(result.status,200);assert.equal(result.body.status,'unavailable');assert.equal(calls,0);
  const device=(await h.get()).devices[0];assert.equal(device.assessment.status,'unavailable');assert.equal(device.assessment.findings.length,0);assert.equal(device.reviewCount,0);assert.equal(device.status,'assessment_unavailable');
});

test('awaited inference accepts unrelated-phone revisions but rejects changed evidence and revoked sessions',async t=>{
  let release,started;let began=new Promise(resolve=>{started=resolve;});
  const h=await harness(t,{observeJson:async request=>{started();await new Promise(resolve=>{release=resolve;});return modelResult(request);}}),id=await sample(h);await photos(h,id);
  let pending=h.command('inspector',{action:'assess',deviceId:id});await began;
  let state=await h.get();await photos(h,state.devices[1].id,['front']);release();let result=await pending;assert.equal(result.body.status,'allowed');assert.equal((await h.get()).devices[0].assessment.status,'succeeded');
  await h.ok('inspector',{action:'reopen',deviceId:id,rationale:'An isolated new model attempt.'});began=new Promise(resolve=>{started=resolve;});pending=h.command('inspector',{action:'assess',deviceId:id});await began;state=await h.get();await photos(h,id,['front']);release();result=await pending;assert.equal(result.body.status,'stale');assert.equal((await h.get()).devices[0].assessment,null);
  began=new Promise(resolve=>{started=resolve;});pending=h.command('inspector',{action:'assess',deviceId:id});await began;await h.get();const logout=await fetch(h.base+'/auth/logout',{method:'POST',headers:{cookie:h.sessions.inspector.cookie,'x-csrf-token':h.sessions.inspector.csrfToken}});assert.equal(logout.status,200);release();result=await pending;assert.equal(result.body.status,'stale');state=await h.get('final');assert.equal(state.devices[0].assessment.status,'stale');assert.equal(state.devices[0].assessment.findings.length,0);
});

test('appearance state and original bytes survive closing and reopening the same isolated database',async t=>{
  const h=await harness(t),id=await sample(h);await photos(h,id,['front']);const state=await h.get(),photo=state.devices[0].evidence[0];
  // Open another application owner against the same isolated SQLite file; no server or network is started.
  const reopened=createServer({dataDir:h.dataDir,appearanceEnv:{}});try{assert.equal(reopened.db.prepare('SELECT revision FROM galaxy_appearance_state').get().revision,state.revision);assert.deepEqual(Buffer.from(reopened.db.prepare('SELECT original_bytes FROM galaxy_appearance_evidence WHERE id=?').get(photo.id).original_bytes),PNG);}finally{await reopened.close();}
});

test('source-specific thresholds reject explicit counterevidence and inappropriate clause references',()=>{
  const evidence=['front','back','edges','lit'].map((view,index)=>({id:'photo-'+index,view}));
  const value=modelResult({text:'\n'+JSON.stringify({evidence})}).value;
  const upstream={functionalChecks:{displayIlluminates:{status:'known',value:true}},physicalCheckRecords:{simToolCanEnterSeam:{status:'known',value:false},defectSizeRelativeToPinkyTool:{status:'known',value:{relation:'smaller',count:1}}}};
  for(const area of ['housing-separation','display-appearance','camera-cover']) value.findings.find(row=>row.area===area).status='fail';
  let findings=validateAppearanceResult(value,evidence,upstream);
  assert.equal(findings.find(row=>row.area==='housing-separation').status,'unknown');assert.equal(findings.find(row=>row.area==='display-appearance').status,'unknown');assert.equal(findings.find(row=>row.area==='camera-cover').status,'unknown');
  upstream.physicalCheckRecords.simToolCanEnterSeam.value=true;upstream.physicalCheckRecords.defectSizeRelativeToPinkyTool.value={relation:'smaller',count:4};
  findings=validateAppearanceResult(value,evidence,upstream);assert.equal(findings.find(row=>row.area==='housing-separation').status,'fail');assert.equal(findings.find(row=>row.area==='display-appearance').status,'fail');
  value.findings.find(row=>row.area==='front-glass').sourceRefs=['clause.ecoatm.lcd-y'];assert.throws(()=>validateAppearanceResult(value,evidence,upstream),/unsupported/);
});

test('a multi-role evidence author cannot review or give final approval; two agreeing unknowns still block release',async t=>{
  const h=await harness(t),id=await sample(h);await photos(h,id,['front']);await h.ok('inspector',{action:'assess',deviceId:id});
  h.app.db.prepare('UPDATE aisep_auth_users SET role_ids_json=? WHERE username=?').run(JSON.stringify([R.inspector,R.administrator,R.reviewer,R.senior]),'inspector');
  let device=(await h.get()).devices[0],result=await h.command('inspector',{action:'submitReview',deviceId:id,opinions:opinions(device),rationale:'Evidence authors remain ineligible despite extra roles.'});assert.equal(result.status,409);assert.match(result.body.message,/evidence author/i);
  await review(h,'adminA',id);await review(h,'adminB',id);
  device=(await h.get('final')).devices[0];assert.equal(device.reviewCount,2);assert.equal(device.conflicts.length,0);assert.ok(device.unknownFindings.length>0);assert.equal(device.permissions.approve,false);
  result=await h.command('final',{action:'approve',deviceId:id,rationale:'Matching unknowns cannot authorize release.'});assert.equal(result.status,409);
});

test('equivalent structured review outcomes preserve both descriptions without inventing a conflict',async t=>{
  const h=await harness(t),id=await sample(h);await photos(h,id);await h.ok('inspector',{action:'assess',deviceId:id});
  await review(h,'adminA',id,{'finding-front-glass':{decision:'revise',status:'pass',finding:'No front-glass crack is visible in the supplied front view.'}});
  await review(h,'adminB',id,{'finding-front-glass':{decision:'revise',status:'pass',finding:'The recorded front view meets the no-crack criterion.'}});
  const device=(await h.get('final')).devices[0];assert.deepEqual(device.conflicts,[]);assert.equal(device.status,'awaiting_approval');const resolved=device.resolvedFindings.find(row=>row.id==='finding-front-glass');assert.equal(resolved.reviewerObservations.length,2);assert.match(resolved.finding,/No front-glass crack/);assert.match(resolved.finding,/no-crack criterion/);
});

test('replacing a back photograph expires only dependent regions and retains original supported observations',async t=>{
  const h=await harness(t),id=await sample(h);await photos(h,id);await h.ok('inspector',{action:'assess',deviceId:id});await review(h,'adminA',id,{}, {rationale:'SEALED-REVIEW-MUST-NOT-BECOME-RETAINED-OBSERVATION'});
  let state=await h.get(),device=state.devices[0],old=structuredClone(device.assessment),back=device.evidence.find(row=>row.view==='back');
  await h.ok('inspector',{action:'uploadEvidence',deviceId:id,view:'back',predecessorId:back.id,fileName:'replacement-back.png',mimeType:'image/png',bytesBase64:PNG.toString('base64'),note:'Explicit replacement of the same-device back view.'});
  state=await h.get('adminB');device=state.devices[0];assert.equal(device.assessment,null);assert.equal(device.reviewCount,0);assert.deepEqual(device.changedBasis.expiredAreas,['back-glass','camera-cover','frame-bend']);assert.deepEqual(device.changedBasis.retainedAreas,['front-glass','housing-separation','buttons','display-appearance']);
  for(const finding of device.retainedFindings){assert.equal(finding.current,false);assert.equal(finding.retained,true);assert.equal(finding.originalAssessmentId,old.id);assert.equal(finding.originalBasisHash,old.basisHash);assert.equal(finding.originalSupportBasisHash,finding.currentSupportBasisHash);assert.equal(Object.hasOwn(finding,'reviewerObservations'),false);}
  assert.ok(!JSON.stringify(state).includes('SEALED-REVIEW-MUST-NOT-BECOME-RETAINED-OBSERVATION'));assert.ok(device.expiredFindings.every(row=>row.expired && row.changedDependencies.some(reason=>reason.includes('photographs'))));
  await h.ok('inspector',{action:'assess',deviceId:id});device=(await h.get('adminB')).devices[0];assert.equal(device.assessment.status,'succeeded');assert.notEqual(device.assessment.id,old.id);assert.equal(device.reviewCount,0);assert.equal(device.approval,null);assert.equal(device.permissions.approve,false);assert.deepEqual(device.retainedFindings,[]);
});

test('adding a new same-region photograph invalidates that observation even when its cited original remains',async t=>{
  const h=await harness(t),id=await sample(h);await photos(h,id);await h.ok('inspector',{action:'assess',deviceId:id});const before=(await h.get()).devices[0],original=before.evidence.find(row=>row.view==='front');
  await photos(h,id,['front']);const device=(await h.get()).devices[0];assert.ok(device.evidence.find(row=>row.id===original.id).current);assert.deepEqual(device.changedBasis.expiredAreas,['front-glass','frame-bend']);assert.equal(device.retainedFindings.length,5);
});

test('upstream corrections expire only facts consumed by each region; metadata changes retain observations but not authorization',async t=>{
  const h=await harness(t),id=await sample(h);await photos(h,id);await h.ok('inspector',{action:'assess',deviceId:id});
  let device=(await h.get()).devices[0],upstream=structuredClone(device.upstream);upstream.revision='u2';upstream.providerRecordId='corrected-provider-reference';
  await h.ok('intake',{action:'replaceUpstream',deviceId:id,sourceDeviceId:id,upstream,rationale:'Corrected supplier metadata only.'});device=(await h.get()).devices[0];assert.equal(device.retainedFindings.length,7);assert.equal(device.expiredFindings.length,0);assert.equal(device.reviewCount,0);assert.equal(device.approval,null);assert.equal(device.assessment,null);
  upstream=structuredClone(device.upstream);upstream.revision='u3';upstream.functionalChecks.displayIlluminates={...upstream.functionalChecks.displayIlluminates,status:'unknown',value:null};
  await h.ok('intake',{action:'replaceUpstream',deviceId:id,sourceDeviceId:id,upstream,rationale:'The upstream illumination observation was withdrawn.'});device=(await h.get()).devices[0];assert.deepEqual(device.changedBasis.expiredAreas,['frame-bend','display-appearance']);assert.equal(device.retainedFindings.length,5);assert.ok(device.expiredFindings.every(row=>row.changedDependencies.some(reason=>reason.includes('displayIlluminates'))));
  upstream=structuredClone(device.upstream);upstream.revision='u4';upstream.functionalChecks.displayIlluminates={...(await h.get()).devices[1].upstream.functionalChecks.displayIlluminates};upstream.physicalCheckRecords.simToolCanEnterSeam={status:'known',value:true,origin:'supplied-physical-check'};
  await h.ok('intake',{action:'replaceUpstream',deviceId:id,sourceDeviceId:id,upstream,rationale:'The authenticated SIM-tool observation was supplied.'});device=(await h.get()).devices[0];assert.deepEqual(device.changedBasis.expiredAreas,['housing-separation']);assert.equal(device.retainedFindings.length,6);
});

test('changed acquisition lineage expires every region and returning a session identifier cannot revive observations',async t=>{
  const h=await harness(t),id=await sample(h);await photos(h,id);await h.ok('inspector',{action:'assess',deviceId:id});const original=(await h.get()).devices[0].upstream;
  await h.ok('intake',{action:'replaceUpstream',deviceId:id,sourceDeviceId:id,upstream:{...original,revision:'u2',acquisitionSessionId:'new-acquisition-session'},rationale:'Started a new same-phone acquisition session.'});let device=(await h.get()).devices[0];assert.equal(device.retainedFindings.length,0);assert.equal(device.expiredFindings.length,7);
  await h.ok('intake',{action:'replaceUpstream',deviceId:id,sourceDeviceId:id,upstream:{...original,revision:'u3'},rationale:'The identifier is reused but the acquisition lineage changed.'});device=(await h.get()).devices[0];assert.equal(device.retainedFindings.length,0);assert.equal(device.expiredFindings.length,7);assert.ok(device.expiredFindings.every(row=>row.changedDependencies.some(reason=>reason.includes('lineage'))));
});

test('unknown observations do not become supported retained facts and old records recover only exact persisted dependency snapshots',async t=>{
  const h=await harness(t),id=await sample(h);await photos(h,id,['front']);await h.ok('inspector',{action:'assess',deviceId:id});
  // Remove only the new optional metadata to model a pre-upgrade persisted attempt.
  const persisted=JSON.parse(h.app.db.prepare('SELECT state_json FROM galaxy_appearance_state').get().state_json);delete persisted.devices[0].assessments[0].findingDependencies;h.app.db.prepare('UPDATE galaxy_appearance_state SET state_json=?').run(canonicalJson(persisted));
  await h.ok('inspector',{action:'reopen',deviceId:id,rationale:'Inspect the preserved support after a software upgrade.'});const device=(await h.get()).devices[0];assert.deepEqual(device.retainedFindings.map(row=>row.area),['front-glass']);assert.ok(device.expiredFindings.every(row=>row.status==='unknown'));assert.ok(device.retainedFindings[0].originalSupportBasisHash);
});

test('upstream correction requires same-device identity and record/session lineage',async t=>{
  const h=await harness(t),id=await sample(h);let state=await h.get(),device=state.devices[0],other=state.devices[1];
  let result=await h.command('intake',{action:'replaceUpstream',deviceId:id,upstream:{...device.upstream,revision:'u2'},rationale:'Missing source device identity.'});assert.equal(result.status,422);
  result=await h.command('intake',{action:'replaceUpstream',deviceId:id,sourceDeviceId:other.id,upstream:{...device.upstream,revision:'u2'},rationale:'Wrong outer device identity.'});assert.equal(result.status,422);
  result=await h.command('intake',{action:'replaceUpstream',deviceId:id,sourceDeviceId:id,upstream:{...other.upstream,revision:'u2'},rationale:'A peer record must not be rebound.'});assert.equal(result.status,422);
  result=await h.command('intake',{action:'replaceUpstream',deviceId:id,sourceDeviceId:id,upstream:{...device.upstream,recordId:'fresh-record',revision:'u2'},rationale:'New records need explicit lineage.'});assert.equal(result.status,422);
  await h.ok('intake',{action:'replaceUpstream',deviceId:id,sourceDeviceId:id,upstream:{...device.upstream,recordId:'fresh-record',previousRecordId:device.upstream.recordId,revision:'u2'},rationale:'A same-session replacement explicitly references the previous record.'});
  state=await h.get();assert.equal(state.devices[0].upstream.recordId,'fresh-record');assert.deepEqual(state.devices[1],other);
});

test('typed visible-bend observations cannot use an exemption with unknown or contradicted prerequisites',()=>{
  const evidence=['front','back','edges','lit'].map((view,index)=>({id:'photo-'+index,view}));
  const make=()=>modelResult({text:'\n'+JSON.stringify({evidence})}).value;
  const upstream={functionalChecks:{displayIlluminates:{status:'known',value:true},powersOn:{status:'unknown',value:null}},physicalCheckRecords:{simToolCanEnterSeam:{status:'not-provided',value:null},defectSizeRelativeToPinkyTool:{status:'not-provided',value:null}}};
  let value=make();value.findings.find(row=>row.area==='frame-bend').visibleBend='yes';let result=validateAppearanceResult(value,evidence,upstream);assert.equal(result.find(row=>row.area==='frame-bend').status,'unknown');
  upstream.functionalChecks.powersOn={status:'known',value:true};result=validateAppearanceResult(value,evidence,upstream);assert.equal(result.find(row=>row.area==='frame-bend').status,'pass');
  value.findings.find(row=>row.area==='front-glass').status='fail';result=validateAppearanceResult(value,evidence,upstream);assert.equal(result.find(row=>row.area==='frame-bend').status,'unknown');
  value=make();value.findings.find(row=>row.area==='frame-bend').visibleBend='unknown';result=validateAppearanceResult(value,evidence,upstream);assert.equal(result.find(row=>row.area==='frame-bend').status,'unknown');
  value=make();delete value.findings.find(row=>row.area==='frame-bend').visibleBend;assert.throws(()=>validateAppearanceResult(value,evidence,upstream),/invalid|unsupported/);
});
