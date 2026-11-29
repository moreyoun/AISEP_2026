import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {openDatabase, writeState, withinTransaction, sha256, canonicalJson, nowIso} from '../database.mjs';
import {createLocalUser} from '../authentication.mjs';
import {emptyWorld, executeCommand} from '../domain.mjs';
import {createServer} from '../server.mjs';

let child, base, dataDir, stderr='';
async function startServer() {
  dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'galaxy-api-'));
  const db=openDatabase(dataDir);
  createLocalUser(db,'intake.one','correct-horse-battery','role.intake'.split(','));
  createLocalUser(db,'reviewer.one','correct-horse-battery','role.reviewer'.split(','));
  createLocalUser(db,'inspector.one','correct-horse-battery','role.inspector'.split(','));
  db.close();
  child=spawn(process.execPath,['application/server.mjs','--host','127.0.0.1','--port','0','--data-dir',dataDir],{cwd:process.cwd(),stdio:['ignore','pipe','pipe']});
  child.stderr.on('data',chunk=>{stderr+=chunk;});
  const ready=await new Promise((resolve,reject)=>{
    let buffer=''; const timeout=setTimeout(()=>reject(new Error('Server readiness timed out '+stderr)),15000);
    child.stdout.on('data',chunk=>{
      buffer+=chunk;
      for (const line of buffer.split(/\r?\n/)) {
        if (!line) continue;
        try { const value=JSON.parse(line); if (value.schema==='aisep-generated-application-ready/1') { clearTimeout(timeout); resolve(value); return; } } catch {}
      }
    });
    child.once('exit',code=>{ clearTimeout(timeout); reject(new Error('Server exited '+code+' '+stderr)); });
  });
  base='http://127.0.0.1:'+ready.port;
}
async function login(username,password='correct-horse-battery') {
  const response=await fetch(base+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,password})});
  const data=await response.json();
  assert.equal(response.status,200);
  const cookie=response.headers.get('set-cookie').split(';')[0];
  return {cookie,csrfToken:data.csrfToken,principal:data.principal};
}
async function command(session, id, body, extraHeaders={}) {
  return fetch(base+'/api/commands/'+id,{method:'POST',headers:{'content-type':'application/json',cookie:session.cookie,'x-csrf-token':session.csrfToken,'if-match':'0','idempotency-key':'key-'+Math.random(),...extraHeaders},body:JSON.stringify(body)});
}
before(startServer);
after(async()=>{
  if (child && child.exitCode===null) { child.kill('SIGTERM'); await new Promise(resolve=>child.once('exit',resolve)); }
  if (dataDir) fs.rmSync(dataDir,{recursive:true,force:true});
});
test('health and authentication session contract', async()=>{
  let response=await fetch(base+'/health');
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{ok:true});
  response=await fetch(base+'/auth/session');
  assert.deepEqual(await response.json(),{principal:null,csrfToken:null});
  const session=await login('intake.one');
  assert.deepEqual(session.principal.roles,['role.intake']);
  response=await fetch(base+'/auth/session',{headers:{cookie:session.cookie}});
  const data=await response.json();
  assert.deepEqual(data.principal,session.principal);
  assert.equal(data.csrfToken,session.csrfToken);
});

test('runtime configuration read is authenticated and exposes no provisioned secrets', async()=>{
  let response=await fetch(base+'/api/runtime/status');
  assert.equal(response.status,401);
  const inspector=await login('inspector.one');
  response=await fetch(base+'/api/runtime/status',{headers:{cookie:inspector.cookie}});
  assert.equal(response.status,200);
  const body=await response.json();
  assert.deepEqual(Object.keys(body).sort(),['model','nativeRevision']);
  assert.deepEqual(Object.keys(body.model).sort(),['configured','modelId','providerId','reasoningEffort']);
  assert.equal(typeof body.model.configured,'boolean');
  assert.equal(body.model.modelId,'deepseek-flash');
});

test('original evidence inventory is authorized and distinguishes empty from missing inspection', async()=>{
  let response=await fetch(base+'/storage/evidence?inspectionId=missing');
  assert.equal(response.status,401);
  const intake=await login('intake.one');
  response=await fetch(base+'/storage/evidence?inspectionId=missing',{headers:{cookie:intake.cookie}});
  assert.equal(response.status,403);
  const inspector=await login('inspector.one');
  response=await fetch(base+'/storage/evidence?inspectionId=missing',{headers:{cookie:inspector.cookie}});
  assert.equal(response.status,404);
});
test('unauthenticated and missing CSRF mutations fail without state change', async()=>{
  let response=await fetch(base+'/api/commands/action.inspection.register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({'register.inspectionId':'NOAUTH','register.imei':'1'})});
  assert.equal(response.status,401);
  assert.equal((await response.json()).code,'unauthenticated');
  const session=await login('intake.one');
  response=await fetch(base+'/api/commands/action.inspection.register',{method:'POST',headers:{'content-type':'application/json',cookie:session.cookie,'if-match':'0','idempotency-key':'no-csrf'},body:JSON.stringify({'register.inspectionId':'NOCSRF','register.imei':'1'})});
  assert.equal(response.status,403);
  assert.equal((await response.json()).code,'forbidden');
  response=await fetch(base+'/api/queries/query.inspection.history',{headers:{cookie:session.cookie}});
  const query=await response.json();
  assert.equal(query.rows.length,0);
});
test('native command, idempotency replay, conflict, and stale revision', async()=>{
  const session=await login('intake.one');
  const body={'register.inspectionId':'INS-API-1','register.imei':'356938035643809'};
  let response=await command(session,'action.inspection.register',body,{'idempotency-key':'stable-key'});
  assert.equal(response.status,200);
  let data=await response.json();
  assert.equal(data.status,'allowed'); assert.equal(data.revision,1);
  response=await command(session,'action.inspection.register',body,{'idempotency-key':'stable-key'});
  assert.equal(response.status,200);
  assert.equal(response.headers.get('x-idempotent-replay'),'true');
  data=await response.json(); assert.equal(data.revision,1);
  response=await command(session,'action.inspection.register',{'register.inspectionId':'OTHER','register.imei':'2'},{'idempotency-key':'stable-key'});
  assert.equal(response.status,409);
  assert.equal((await response.json()).code,'idempotency-conflict');
  response=await command(session,'action.inspection.register',{'register.inspectionId':'INS-API-2','register.imei':'2'},{'idempotency-key':'fresh-key'});
  assert.equal(response.status,409);
  assert.equal((await response.json()).code,'stale-revision');
  response=await command(session,'action.inspection.register',{'register.inspectionId':'INS-API-2','register.imei':'2'},{'idempotency-key':'fresh-key-2','if-match':'1'});
  assert.equal(response.status,200);
  data=await response.json(); assert.equal(data.revision,2);
  response=await fetch(base+'/api/queries/query.inspection.history',{headers:{cookie:session.cookie}});
  data=await response.json();
  assert.equal(data.status,'allowed'); assert.equal(data.rows.length,2); assert.equal(data.revision,2);
});
test('server-derived roles forbid an unauthorized native command', async()=>{
  const reviewer=await login('reviewer.one');
  const response=await command(reviewer,'action.inspection.register',{'register.inspectionId':'REVIEWER-CANNOT','register.imei':'1'},{'idempotency-key':'reviewer-key','if-match':'2'});
  assert.equal(response.status,403);
  assert.equal((await response.json()).code,'forbidden');
});
test('logout invalidates the server session', async()=>{
  const session=await login('intake.one');
  let response=await fetch(base+'/auth/logout',{method:'POST',headers:{'content-type':'application/json',cookie:session.cookie,'x-csrf-token':session.csrfToken},body:'{}'});
  assert.equal(response.status,200); assert.deepEqual(await response.json(),{ok:true});
  response=await fetch(base+'/api/queries/query.inspection.history',{headers:{cookie:session.cookie}});
  assert.equal(response.status,401);
});

test('authenticated report reads are scoped and intake cannot acquire evidence', async()=>{
  let response=await fetch(base+'/api/reports?inspectionId=missing');
  assert.equal(response.status,401);
  const intake=await login('intake.one');
  response=await fetch(base+'/api/reports?inspectionId=missing',{headers:{cookie:intake.cookie}});
  assert.equal(response.status,404);
  assert.equal((await response.json()).code,'not-found');
  response=await fetch(base+'/api/reports',{headers:{cookie:intake.cookie}});
  assert.equal(response.status,400);
  assert.equal((await response.json()).code,'invalid-input');
  response=await fetch(base+'/storage/evidence',{method:'POST',headers:{'content-type':'application/json',cookie:intake.cookie,'x-csrf-token':intake.csrfToken,'if-match':'2','idempotency-key':'intake-evidence-key'},body:JSON.stringify({inspectionId:'x',sessionId:'x',predecessorId:null,sha256:'0'.repeat(64),mimeType:'text/plain',originalName:'x.txt',bytesBase64:'eA==',acquisitionMethod:'authenticated-in-person',originalNote:''})});
  assert.equal(response.status,403);
  assert.equal((await response.json()).code,'forbidden');
});

test('missing native records are distinguished without mutation', async()=>{
  const inspector=await login('inspector.one');
  const before=await fetch(base+'/api/queries/query.inspection.history',{headers:{cookie:inspector.cookie}});
  const beforeRevision=(await before.json()).revision;
  const response=await fetch(base+'/api/commands/action.inspection.recordImeiCheck',{method:'POST',headers:{'content-type':'application/json',cookie:inspector.cookie,'x-csrf-token':inspector.csrfToken,'if-match':String(beforeRevision),'idempotency-key':'missing-record-key'},body:JSON.stringify({'check.inspectionId':'DOES-NOT-EXIST'})});
  assert.equal(response.status,404);
  const data=await response.json();
  assert.equal(data.code,'not-found');
  assert.equal(data.currentRevision,beforeRevision);
  const after=await fetch(base+'/api/queries/query.inspection.history',{headers:{cookie:inspector.cookie}});
  assert.equal((await after.json()).revision,beforeRevision);
});



const REPORT_PREFIX='evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.';
const REPORT_ADMIN='evolution.change-3307d5691b64eac93d2daddc.role.administrator';
function reportProposal(component, proposalId) {
  return {
    'test.inspectionId':'INS-REPORT','test.grade':'','test.functionalPass':false,
    [REPORT_PREFIX+'proposalId']:proposalId,[REPORT_PREFIX+'component']:component,
    [REPORT_PREFIX+'proposal']:'Y',[REPORT_PREFIX+'sessionId']:'report-session',
    [REPORT_PREFIX+'evidenceId']:'evidence-'+component,[REPORT_PREFIX+'method']:'authenticated-in-person',
    [REPORT_PREFIX+'measurementMethod']:component==='power'?'charger-and-observed-signals':component==='lcd'?'physical-pinky-tool':'physical-sim-tool-and-visual',
    [REPORT_PREFIX+'observationNote']:'Synthetic authenticated report regression observation.',
    [REPORT_PREFIX+'charging']:'Y',[REPORT_PREFIX+'vibration']:'Y',[REPORT_PREFIX+'sound']:'N',[REPORT_PREFIX+'lights']:'N',
    [REPORT_PREFIX+'lcdIlluminates']:'Y',[REPORT_PREFIX+'computerDetection']:'N',[REPORT_PREFIX+'otherPowerSignal']:'N',
    [REPORT_PREFIX+'otherPowerSignalNote']:'',[REPORT_PREFIX+'noOtherPowerSigns']:'N',[REPORT_PREFIX+'powersOn']:'Y',
    [REPORT_PREFIX+'availableScreenInspected']:'Y',[REPORT_PREFIX+'smallDefectCount']:0,[REPORT_PREFIX+'largeDefectCount']:0,
    [REPORT_PREFIX+'equalDefectCount']:0,[REPORT_PREFIX+'unclassifiedDefectCount']:0,[REPORT_PREFIX+'pinkHue']:'N',
    [REPORT_PREFIX+'burnIn']:'N',[REPORT_PREFIX+'yellowEdges']:'N',[REPORT_PREFIX+'frontGlass']:'none',
    [REPORT_PREFIX+'backGlass']:'none',[REPORT_PREFIX+'housing']:'secure-sim-tool-cannot-enter',
    [REPORT_PREFIX+'buttons']:'all-present',[REPORT_PREFIX+'visibleBend']:'N',
  };
}
function reportReview(basis) {
  return {
    'evolution.change-c2c8d8a8f9d3c8a3e7408efb.review.proposalId':basis[0],
    'evolution.change-c2c8d8a8f9d3c8a3e7408efb.review.decision':'Y',
    'evolution.change-c2c8d8a8f9d3c8a3e7408efb.review.note':'Independent synthetic report review.',
    'evolution.change-3307d5691b64eac93d2daddc.input.inspectionId':'INS-REPORT',
    'evolution.change-3307d5691b64eac93d2daddc.input.basisProposalIds':basis,
    'evolution.change-3307d5691b64eac93d2daddc.input.opinions':['power','lcd','mechanical'].map((component,index)=>({component,proposalId:basis[index],result:'Y',reason:'Independent synthetic report review.'})),
  };
}
function approvedReportWorld() {
  let world=emptyWorld();
  let result=executeCommand(world,'action.inspection.register',{'register.inspectionId':'INS-REPORT','register.imei':'356938035643809'},['role.intake'],'intake-1');
  world=result.state;
  result=executeCommand(world,'action.inspection.recordImeiCheck',{'check.inspectionId':'INS-REPORT'},['role.inspector'],'inspector-1');
  world=result.state;
  for (const [component,proposalId] of [['power','report-power'],['lcd','report-lcd'],['mechanical','report-mechanical']]) {
    result=executeCommand(world,'action.inspection.recordTest',reportProposal(component,proposalId),['role.inspector'],'inspector-1');
    assert.equal(result.status,'allowed');
    world=result.state;
  }
  result=executeCommand(world,'action.inspection.submitReview',{'submit.inspectionId':'INS-REPORT'},['role.inspector'],'inspector-1');
  world=result.state;
  const basis=['report-power','report-lcd','report-mechanical'];
  result=executeCommand(world,'evolution.change-c2c8d8a8f9d3c8a3e7408efb.action.reviewComponent',reportReview(basis),[REPORT_ADMIN],'admin-report-1');
  world=result.state;
  result=executeCommand(world,'evolution.change-c2c8d8a8f9d3c8a3e7408efb.action.reviewComponent',reportReview(basis),[REPORT_ADMIN],'admin-report-2');
  world=result.state;
  result=executeCommand(world,'action.inspection.approve',{'approve.inspectionId':'INS-REPORT'},[REPORT_ADMIN],'admin-report-1');
  assert.equal(result.status,'allowed');
  return result.state;
}

test('authenticated observations persist before assessment and arbitrary prefixes cannot bypass attempts', async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'galaxy-observation-api-'));
  let app=null;
  try {
    const seed=openDatabase(dir);
    createLocalUser(seed,'intake.obs','correct-horse-battery-staple',['role.intake']);
    createLocalUser(seed,'inspector.obs','correct-horse-battery-staple',['role.inspector']);
    seed.close();
    app=createServer({dataDir:dir});
    await new Promise((resolve,reject)=>{app.server.once('error',reject);app.server.listen(0,'127.0.0.1',resolve);});
    const origin='http://127.0.0.1:'+app.server.address().port;
    async function loginAs(username) {
      const response=await fetch(origin+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,password:'correct-horse-battery-staple'})});
      const data=await response.json();
      return {cookie:response.headers.get('set-cookie').split(';')[0],csrfToken:data.csrfToken,principal:data.principal};
    }
    const intake=await loginAs('intake.obs');
    let response=await fetch(origin+'/api/commands/action.inspection.register',{
      method:'POST',headers:{'content-type':'application/json',cookie:intake.cookie,'x-csrf-token':intake.csrfToken,'if-match':'0','idempotency-key':'obs-register-key'},
      body:JSON.stringify({'register.inspectionId':'INS-REPORT','register.imei':'356938035643809'}),
    });
    assert.equal(response.status,200);
    const inspector=await loginAs('inspector.obs');
    const bytes=Buffer.from('Synthetic original evidence for observation capture.');
    response=await fetch(origin+'/storage/evidence',{
      method:'POST',headers:{'content-type':'application/json',cookie:inspector.cookie,'x-csrf-token':inspector.csrfToken,'if-match':'1','idempotency-key':'obs-evidence-key'},
      body:JSON.stringify({inspectionId:'INS-REPORT',sessionId:'report-session',predecessorId:null,sha256:sha256(bytes),mimeType:'text/plain',originalName:'observation-evidence.txt',bytesBase64:bytes.toString('base64'),acquisitionMethod:'authenticated-in-person',originalNote:'Exact original bytes.'}),
    });
    assert.equal(response.status,200);
    const evidence=await response.json();
    const observationBody={
      recordId:'OBS-API-1', inspectionId:'INS-REPORT', sessionId:'report-session',
      measurementMethod:'charger-and-observed-signals',
      observationFields:{[REPORT_PREFIX+'charging']:'Y',[REPORT_PREFIX+'vibration']:'N',[REPORT_PREFIX+'observationNote']:'Observed on the exact device.'},
      evidenceRevisionIds:[evidence.evidenceId],
    };
    response=await fetch(origin+'/api/observations',{
      method:'POST',headers:{'content-type':'application/json',cookie:inspector.cookie,'x-csrf-token':inspector.csrfToken,'if-match':'1','idempotency-key':'observation-capture-key'},
      body:JSON.stringify(observationBody),
    });
    assert.equal(response.status,200);
    const observation=await response.json();
    assert.equal(observation.recordId,'OBS-API-1');
    assert.equal(observation.attestingActorId,inspector.principal.actorId);
    assert.equal(observation.sessionId,'report-session');
    assert.equal(observation.observationFields[REPORT_PREFIX+'charging'],'Y');
    const envelope={recordId:observation.recordId,inspectionId:observation.inspectionId,sessionId:observation.sessionId,attestingActorId:observation.attestingActorId,recordedAt:observation.recordedAt,measurementMethod:observation.measurementMethod,observationFields:observation.observationFields,evidenceRevisionIds:observation.evidenceRevisionIds};
    assert.equal(observation.contentSha256,sha256(canonicalJson(envelope)));
    response=await fetch(origin+'/api/observations',{
      method:'POST',headers:{'content-type':'application/json',cookie:inspector.cookie,'x-csrf-token':inspector.csrfToken,'if-match':'1','idempotency-key':'observation-capture-key'},
      body:JSON.stringify(observationBody),
    });
    assert.equal(response.status,200);
    assert.equal(response.headers.get('x-idempotent-replay'),'true');
    assert.deepEqual(await response.json(),observation);
    response=await fetch(origin+'/api/observations?inspectionId=INS-REPORT&sessionId=report-session',{headers:{cookie:inspector.cookie}});
    assert.equal(response.status,200);
    const observations=await response.json();
    assert.equal(observations.records.length,1);
    assert.equal(observations.records[0].recordId,'OBS-API-1');
    let history=await fetch(origin+'/api/queries/query.inspection.history',{headers:{cookie:inspector.cookie}});
    let historyData=await history.json();
    assert.equal(historyData.revision,1);
    assert.equal(historyData.rows[0].componentProposals.length,0);
    const arbitrary=reportProposal('power','manual-arbitrary-prefix');
    arbitrary[REPORT_PREFIX+'evidenceId']=evidence.evidenceId;
    response=await fetch(origin+'/api/commands/action.inspection.recordTest',{
      method:'POST',headers:{'content-type':'application/json',cookie:inspector.cookie,'x-csrf-token':inspector.csrfToken,'if-match':'1','idempotency-key':'arbitrary-prefix-key'},
      body:JSON.stringify(arbitrary),
    });
    assert.equal(response.status,409);
    const denied=await response.json();
    assert.equal(denied.code,'unavailable-assessment');
    history=await fetch(origin+'/api/queries/query.inspection.history',{headers:{cookie:inspector.cookie}});
    historyData=await history.json();
    assert.equal(historyData.revision,1);
    assert.equal(historyData.rows[0].componentProposals.length,0);
    response=await fetch(origin+'/api/observations',{
      method:'POST',headers:{'content-type':'application/json',cookie:inspector.cookie,'x-csrf-token':inspector.csrfToken,'if-match':'1','idempotency-key':'wrong-observation-field-key'},
      body:JSON.stringify({...observationBody,recordId:'OBS-API-WRONG',observationFields:{[REPORT_PREFIX+'notAField']:'Y'}}),
    });
    assert.equal(response.status,400);
    assert.equal((await response.json()).code,'invalid-input');
  } finally {
    if (app) await app.close();
    fs.rmSync(dir,{recursive:true,force:true});
  }
});
test('create-report keeps the closed receipt and reports preserve exact currentness and bytes', async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'galaxy-report-api-'));
  let app=null;
  try {
    const seed=openDatabase(dir);
    createLocalUser(seed,'admin-report-1','correct-horse-battery-staple',[REPORT_ADMIN]);
    createLocalUser(seed,'admin-report-2','correct-horse-battery-staple',[REPORT_ADMIN]);
    createLocalUser(seed,'intake-report','correct-horse-battery-staple',['role.intake']);
    const world=approvedReportWorld();
    withinTransaction(seed,()=>writeState(seed,9,world,'admin-report-1','action.inspection.approve',sha256('report-api-basis'),nowIso()));
    seed.close();
    app=createServer({dataDir:dir});
    await new Promise((resolve,reject)=>{app.server.once('error',reject);app.server.listen(0,'127.0.0.1',resolve);});
    const origin='http://127.0.0.1:'+app.server.address().port;
    const loginResponse=await fetch(origin+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:'admin-report-1',password:'correct-horse-battery-staple'})});
    const loginData=await loginResponse.json();
    const cookie=loginResponse.headers.get('set-cookie').split(';')[0];
    const createBody={'evolution.change-817c68aab7fba007864f2b7e.input.report.reportId':'REPORT-API','evolution.change-817c68aab7fba007864f2b7e.input.report.inspectionId':'INS-REPORT'};
    const response=await fetch(origin+'/api/commands/evolution.change-817c68aab7fba007864f2b7e.action.createReport',{
      method:'POST',headers:{'content-type':'application/json',cookie,'x-csrf-token':loginData.csrfToken,'if-match':'9','idempotency-key':'report-api-key'},
      body:JSON.stringify(createBody),
    });
    assert.equal(response.status,200);
    assert.equal(response.headers.get('x-native-revision'),'10');
    const receipt=await response.json();
    assert.deepEqual(Object.keys(receipt).sort(),['notices','operationId','revision','status']);
    assert.equal(receipt.status,'allowed');
    assert.equal(receipt.operationId,'evolution.change-817c68aab7fba007864f2b7e.action.createReport');
    assert.equal(receipt.revision,10);
    const replayResponse=await fetch(origin+'/api/commands/evolution.change-817c68aab7fba007864f2b7e.action.createReport',{
      method:'POST',headers:{'content-type':'application/json',cookie,'x-csrf-token':loginData.csrfToken,'if-match':'9','idempotency-key':'report-api-key'},
      body:JSON.stringify(createBody),
    });
    assert.equal(replayResponse.status,200);
    assert.equal(replayResponse.headers.get('x-idempotent-replay'),'true');
    assert.deepEqual(await replayResponse.json(),receipt);
    const readResponse=await fetch(origin+'/api/reports/content?reportId=REPORT-API',{headers:{cookie}});
    assert.equal(readResponse.status,200);
    const report=await readResponse.json();
    assert.deepEqual(Object.keys(report).sort(),['basisHash','content','contentSha256','reportId']);
    assert.equal(report.reportId,'REPORT-API');
    assert.equal(report.content.alpha,'A');
    assert.deepEqual(report.content.componentBasis,['report-power','report-lcd','report-mechanical']);
    assert.equal(report.content.opinionIds.length,6);
    assert.equal(report.contentSha256,sha256(canonicalJson(report.content)));
    const exportResponse=await fetch(origin+'/api/reports/export?reportId=REPORT-API',{headers:{cookie}});
    assert.equal(exportResponse.status,200);
    const exportedBytes=Buffer.from(await exportResponse.arrayBuffer());
    assert.equal(sha256(exportedBytes),report.contentSha256);
    assert.equal(exportedBytes.toString('utf8'),canonicalJson(report.content));
    assert.equal(exportResponse.headers.get('x-content-sha256'),report.contentSha256);
    let basisResponse=await fetch(origin+'/api/reports?inspectionId=INS-REPORT',{headers:{cookie}});
    let basis=await basisResponse.json();
    assert.equal(basis.reports.length,1);
    assert.equal(basis.reports[0].current,true);
    assert.equal(basis.reports[0].contentSha256,report.contentSha256);
    assert.deepEqual(basis.reports[0].content,report.content);
    // An unrelated phone mutation advances the global native revision but not the consumed report basis.
    const intakeLogin=await fetch(origin+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:'intake-report',password:'correct-horse-battery-staple'})});
    const intakeData=await intakeLogin.json();
    const intakeCookie=intakeLogin.headers.get('set-cookie').split(';')[0];
    const registerResponse=await fetch(origin+'/api/commands/action.inspection.register',{
      method:'POST',headers:{'content-type':'application/json',cookie:intakeCookie,'x-csrf-token':intakeData.csrfToken,'if-match':'10','idempotency-key':'unrelated-register-key'},
      body:JSON.stringify({'register.inspectionId':'INS-UNRELATED','register.imei':'356938035643810'}),
    });
    assert.equal(registerResponse.status,200);
    basisResponse=await fetch(origin+'/api/reports?inspectionId=INS-REPORT',{headers:{cookie}});
    basis=await basisResponse.json();
    assert.equal(basis.nativeRevision,11);
    assert.equal(basis.reports[0].current,true);
    assert.equal(basis.reports[0].contentSha256,report.contentSha256);
  } finally {
    if (app) await app.close();
    fs.rmSync(dir,{recursive:true,force:true});
  }
});


