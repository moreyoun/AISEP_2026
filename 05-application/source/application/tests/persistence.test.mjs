import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {openDatabase, readWorld, readRevision, writeState, withinTransaction, sha256, canonicalJson, nowIso, createBackupAtPath, getReceipt, putReceipt} from '../database.mjs';
import {emptyWorld, executeCommand, OPERATION_METADATA} from '../domain.mjs';
import {createAssessmentService, ASSESSMENT_BINDING_ID} from '../assessment.mjs';
import {persistReportSnapshot, currentReportBasis, listReportSnapshots, reportBasisIsCurrent} from '../reports.mjs';
import {resolveAssessmentAttempt, createServer} from '../server.mjs';
import {createLocalUser, verifyPassword, issueSession, resolveSession, hashToken} from '../authentication.mjs';
import {storeEvidence, getEvidence, storeObservation} from '../evidence.mjs';
import {ASSESSMENT_PREFIX} from '../assessment.mjs';

function tempDir(){ return fs.mkdtempSync(path.join(os.tmpdir(),'galaxy-persistence-')); }
test('ordered migrations seed exact native state and reopen cleanly', () => {
  const dir=tempDir();
  try {
    let db=openDatabase(dir);
    const migrations=db.prepare('SELECT migration_id FROM galaxy_migrations ORDER BY migration_id').all().map(row=>row.migration_id);
    assert.deepEqual(migrations,['aisep-auth','galaxy-domain-001']);
    assert.equal(readRevision(db),0);
    assert.deepEqual(readWorld(db),emptyWorld());
    const runtime=db.prepare("SELECT source_input_hash FROM galaxy_runtime WHERE id='current'").get();
    assert.equal(runtime.source_input_hash,'6b92c981c98f3fb1d586bc747fb8230a6939fae6c254d369c65d6dea65588464');
    db.close();
    db=openDatabase(dir);
    assert.equal(readRevision(db),0);
    db.close();
  } finally { try { db?.close(); } catch {} fs.rmSync(dir,{recursive:true,force:true}); }
});
test('atomic state write persists and backup can be reopened', () => {
  const dir=tempDir(); const backupDir=tempDir(); const backup=path.join(backupDir,'application.sqlite');
  try {
    const db=openDatabase(dir);
    const result=executeCommand(readWorld(db),'action.inspection.register',{'register.inspectionId':'INS-1','register.imei':'1'},['role.intake'],'actor');
    assert.equal(result.status,'allowed');
    withinTransaction(db,()=>writeState(db,1,result.state,'actor','action.inspection.register',sha256('basis'),nowIso()));
    assert.equal(readRevision(db),1);
    assert.equal(readWorld(db)['field.inspection.rows'][0].inspectionId,'INS-1');
    createBackupAtPath(db,backup);
    db.close();
    const copy=new DatabaseSync(backup);
    const runtime=copy.prepare("SELECT revision FROM galaxy_runtime WHERE id='current'").get();
    assert.equal(Number(runtime.revision),1);
    copy.close();
  } finally { fs.rmSync(dir,{recursive:true,force:true}); fs.rmSync(backupDir,{recursive:true,force:true}); }
});
test('accounts use salted scrypt hashes and sessions use hashed tokens', () => {
  const dir=tempDir();
  try {
    const db=openDatabase(dir);
    const user=createLocalUser(db,'operator','correct-horse-battery-staple',['role.intake']);
    const row=db.prepare('SELECT * FROM aisep_auth_users WHERE user_id=?').get(user.userId);
    assert.notEqual(row.password_hash,'correct-horse-battery-staple');
    assert.equal(verifyPassword('correct-horse-battery-staple',row),true);
    assert.equal(verifyPassword('wrong-password',row),false);
    const session=issueSession(db,user.userId);
    const request={headers:{cookie:'galaxy_session='+session.cookieValue},'x-csrf-token':session.csrfToken};
    const resolved=resolveSession(db,request);
    assert.equal(resolved.userId,user.userId);
    const stored=db.prepare('SELECT token_hash FROM aisep_auth_sessions WHERE user_id=?').get(user.userId);
    assert.equal(stored.token_hash,hashToken(session.token));
    assert.notEqual(stored.token_hash,session.token);
    db.close();
  } finally { try { db?.close(); } catch {} fs.rmSync(dir,{recursive:true,force:true}); }
});
test('evidence bytes and report snapshots are immutable persisted records', () => {
  const dir=tempDir();
  try {
    const db=openDatabase(dir);
    const result=executeCommand(readWorld(db),'action.inspection.register',{'register.inspectionId':'INS-1','register.imei':'1'},['role.intake'],'actor');
    withinTransaction(db,()=>writeState(db,1,result.state,'actor','action.inspection.register',sha256('basis'),nowIso()));
    const bytes=Buffer.from('original evidence bytes');
    const digest=sha256(bytes);
    const saved=storeEvidence(db,{inspectionId:'INS-1',sessionId:'session-1',predecessorId:null,sha256:digest,mimeType:'text/plain',originalName:'note.txt',bytesBase64:bytes.toString('base64'),acquisitionMethod:'authenticated-in-person',originalNote:'Exact original note'},'actor');
    const loaded=getEvidence(db,saved.evidenceId);
    assert.equal(loaded.metadata.sha256,digest);
    assert.deepEqual(loaded.bytes,bytes);
    db.close();
  } finally { try { db?.close(); } catch {} fs.rmSync(dir,{recursive:true,force:true}); }
});
test('idempotency receipts store exact response bodies', () => {
  const dir=tempDir();
  try {
    const db=openDatabase(dir);
    const receipt={principalId:'principal',operationId:'action.inspection.register',targetNamespace:'INS-1',idempotencyKey:'key-1',payloadSha256:'a'.repeat(64),statusCode:200,response:{status:'allowed',operationId:'action.inspection.register',revision:1,notices:[]},resultingRevision:1,recordedAt:nowIso()};
    withinTransaction(db,()=>putReceipt(db,receipt));
    const loaded=getReceipt(db,'principal','action.inspection.register','INS-1','key-1');
    assert.deepEqual(JSON.parse(loaded.response_json),receipt.response);
    db.close();
  } finally { try { db?.close(); } catch {} fs.rmSync(dir,{recursive:true,force:true}); }
});


const INTAKE_ROLE='role.intake';
const INSPECTOR_ROLE='role.inspector';
const ADMIN_ROLE='evolution.change-3307d5691b64eac93d2daddc.role.administrator';
const NATIVE_PREFIX='evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.';
const PHYSICAL_FIELDS=new Set(['charging','vibration','sound','lights','lcdIlluminates','computerDetection','otherPowerSignal','otherPowerSignalNote','noOtherPowerSigns','powersOn','availableScreenInspected','equalDefectCount','housing']);
function syntheticProposal(component, proposalId) {
  return {
    'test.inspectionId':'INS-1', 'test.grade':'', 'test.functionalPass':false,
    [NATIVE_PREFIX+'proposalId']:proposalId, [NATIVE_PREFIX+'component']:component,
    [NATIVE_PREFIX+'proposal']:'Y', [NATIVE_PREFIX+'sessionId']:'session-synthetic',
    [NATIVE_PREFIX+'evidenceId']:'evidence-'+component, [NATIVE_PREFIX+'method']:'authenticated-in-person',
    [NATIVE_PREFIX+'measurementMethod']:component==='power'?'charger-and-observed-signals':component==='lcd'?'physical-pinky-tool':'physical-sim-tool-and-visual',
    [NATIVE_PREFIX+'observationNote']:'Synthetic local regression observation.', [NATIVE_PREFIX+'charging']:'Y',
    [NATIVE_PREFIX+'vibration']:'Y', [NATIVE_PREFIX+'sound']:'N', [NATIVE_PREFIX+'lights']:'N',
    [NATIVE_PREFIX+'lcdIlluminates']:'Y', [NATIVE_PREFIX+'computerDetection']:'N',
    [NATIVE_PREFIX+'otherPowerSignal']:'N', [NATIVE_PREFIX+'otherPowerSignalNote']:'',
    [NATIVE_PREFIX+'noOtherPowerSigns']:'N', [NATIVE_PREFIX+'powersOn']:'Y',
    [NATIVE_PREFIX+'availableScreenInspected']:'Y', [NATIVE_PREFIX+'smallDefectCount']:0,
    [NATIVE_PREFIX+'largeDefectCount']:0, [NATIVE_PREFIX+'equalDefectCount']:0,
    [NATIVE_PREFIX+'unclassifiedDefectCount']:0, [NATIVE_PREFIX+'pinkHue']:'N',
    [NATIVE_PREFIX+'burnIn']:'N', [NATIVE_PREFIX+'yellowEdges']:'N',
    [NATIVE_PREFIX+'frontGlass']:'none', [NATIVE_PREFIX+'backGlass']:'none',
    [NATIVE_PREFIX+'housing']:'secure-sim-tool-cannot-enter', [NATIVE_PREFIX+'buttons']:'all-present',
    [NATIVE_PREFIX+'visibleBend']:'N',
  };
}
function syntheticReview(basis) {
  return {
    'evolution.change-c2c8d8a8f9d3c8a3e7408efb.review.proposalId':basis[0],
    'evolution.change-c2c8d8a8f9d3c8a3e7408efb.review.decision':'Y',
    'evolution.change-c2c8d8a8f9d3c8a3e7408efb.review.note':'Independent synthetic regression review.',
    'evolution.change-3307d5691b64eac93d2daddc.input.inspectionId':'INS-1',
    'evolution.change-3307d5691b64eac93d2daddc.input.basisProposalIds':basis,
    'evolution.change-3307d5691b64eac93d2daddc.input.opinions':['power','lcd','mechanical'].map((component,index)=>({component,proposalId:basis[index],result:'Y',reason:'Independent synthetic regression review.'})),
  };
}
function completeSyntheticWorld(approve = true) {
  let world=emptyWorld();
  let result=executeCommand(world,'action.inspection.register',{'register.inspectionId':'INS-1','register.imei':'356938035643809'},[INTAKE_ROLE],'intake-1');
  world=result.state;
  result=executeCommand(world,'action.inspection.recordImeiCheck',{'check.inspectionId':'INS-1'},[INSPECTOR_ROLE],'inspector-1');
  world=result.state;
  for (const [component,proposalId] of [['power','p-power'],['lcd','p-lcd'],['mechanical','p-mechanical']]) {
    result=executeCommand(world,'action.inspection.recordTest',syntheticProposal(component,proposalId),[INSPECTOR_ROLE],'inspector-1');
    assert.equal(result.status,'allowed');
    world=result.state;
  }
  result=executeCommand(world,'action.inspection.submitReview',{'submit.inspectionId':'INS-1'},[INSPECTOR_ROLE],'inspector-1');
  world=result.state;
  const basis=['p-power','p-lcd','p-mechanical'];
  result=executeCommand(world,'evolution.change-c2c8d8a8f9d3c8a3e7408efb.action.reviewComponent',syntheticReview(basis),[ADMIN_ROLE],'admin-1');
  world=result.state;
  result=executeCommand(world,'evolution.change-c2c8d8a8f9d3c8a3e7408efb.action.reviewComponent',syntheticReview(basis),[ADMIN_ROLE],'admin-2');
  world=result.state;
  if (!approve) return world;
  result=executeCommand(world,'action.inspection.approve',{'approve.inspectionId':'INS-1'},[ADMIN_ROLE],'admin-1');
  assert.equal(result.status,'allowed');
  return result.state;
}
function fixtureEvidence(db) {
  const bytes=Buffer.from('Synthetic exact original text evidence for local regression only.');
  return storeEvidence(db,{inspectionId:'INS-1',sessionId:'session-synthetic',predecessorId:null,sha256:sha256(bytes),mimeType:'text/plain',originalName:'evidence.txt',bytesBase64:bytes.toString('base64'),acquisitionMethod:'authenticated-in-person',originalNote:'Synthetic exact original note.'},'inspector-1');
}
function modelEnvironment(revision='rev-test-1') {
  const limits={timeoutMs:120000,maxImages:8,maxImageBytes:8388608,maxTextBytes:131072,maxRequestBytes:12582912,maxResponseBytes:8388608,maxContentBytes:65536,maxTokens:65536};
  const descriptor={schema:'aisep-app-model-runtime/1',protocol:'deepseek-chat-completions/1',profileHash:'b5fb55038d401f9f8e270a0a72e049d3e15ce7f2ef4829e3ab0e4cefc2d7524b',bindingIds:['io.galaxy.component-assessment'],providerId:'deepseek-official',modelId:'deepseek-flash',reasoningEffort:'high',endpoint:'http://127.0.0.1:9/chat/completions',revision,limits};
  return {AISEP_APP_MODEL_DESCRIPTOR:JSON.stringify(descriptor),AISEP_APP_MODEL_API_KEY:'synthetic-test-key'};
}
function modelResponseFromPrompt(value,evidenceId,observation,{wrongField=false,wrongValue=false}={}) {
  const marker='NATIVE INPUT TEMPLATE:' + String.fromCharCode(10);
  const start=value.text.indexOf(marker)+marker.length;
  const end=value.text.indexOf(String.fromCharCode(10,10) + 'REQUIRED RESPONSE SHAPE:',start);
  const template=JSON.parse(value.text.slice(start,end));
  template[NATIVE_PREFIX+'proposal']='Y';
  if (wrongValue) template[NATIVE_PREFIX+'charging']='N';
  if (wrongField) {
    delete observation.observationFields[NATIVE_PREFIX+'charging'];
  }
  const metadata=OPERATION_METADATA.find(item=>item.id==='action.inspection.recordTest');
  const fieldBasis=metadata.inputFields.map(field=>({
    fieldId:field.id,
    evidenceRevisionIds:[evidenceId],
    observationRecordIds:PHYSICAL_FIELDS.has(field.id.slice(NATIVE_PREFIX.length))&&Object.hasOwn(observation.observationFields,field.id)?[observation.recordId]:[],
    support:PHYSICAL_FIELDS.has(field.id.slice(NATIVE_PREFIX.length))&&Object.hasOwn(observation.observationFields,field.id)?'authenticated-physical':'unknown',
    rationale:'Synthetic exact evidence and authenticated observation basis for local regression.',
  }));
  const component=template[NATIVE_PREFIX+'component'];
  return {
    nativeInputProposal:{operation:{operationId:'action.inspection.recordTest',input:template},fieldBasis},
    components:[{
      component, proposal:template[NATIVE_PREFIX+'proposal'], rationale:'Synthetic source-consistent component proposal.',
      sourceClauseIds:component==='power'?['clause.ecoatm.power']:component==='lcd'?['clause.ecoatm.lcd-y','clause.ecoatm.lcd-y-continued','clause.ecoatm.lcd-n']:['clause.ecoatm.mechanical-y','clause.ecoatm.mechanical-n','clause.ecoatm.lcd-y','clause.ecoatm.lcd-y-continued','clause.ecoatm.lcd-n'],
      evidenceRevisionIds:[evidenceId],
    }],
  };
}
function syntheticObservation(db, evidenceId) {
  const values={
    measurementMethod:'physical-pinky-and-sim-tools-and-visual', observationNote:'Synthetic local regression observation.',
    charging:'Y', vibration:'Y', sound:'N', lights:'N', lcdIlluminates:'Y', computerDetection:'N',
    otherPowerSignal:'N', otherPowerSignalNote:'', noOtherPowerSigns:'N', powersOn:'Y',
    availableScreenInspected:'Y', smallDefectCount:0, largeDefectCount:0, equalDefectCount:0,
    unclassifiedDefectCount:0, pinkHue:'N', burnIn:'N', yellowEdges:'N', frontGlass:'none',
    backGlass:'none', housing:'secure-sim-tool-cannot-enter', buttons:'all-present', visibleBend:'N',
  };
  const observationFields={};
  for (const [name, value] of Object.entries(values)) observationFields[ASSESSMENT_PREFIX+name]=value;
  return storeObservation(db,{
    inspectionId:'INS-1', sessionId:'session-synthetic',
    measurementMethod:'physical-pinky-and-sim-tools-and-visual', observationFields,
    evidenceRevisionIds:[evidenceId],
  },'inspector-1');
}
function sparsePowerObservation(db, evidenceId, actorId) {
  const observationFields={
    [ASSESSMENT_PREFIX+'charging']:'Y',
    [ASSESSMENT_PREFIX+'vibration']:'Y',
    [ASSESSMENT_PREFIX+'lcdIlluminates']:'Y',
    [ASSESSMENT_PREFIX+'observationNote']:'Synthetic sparse authenticated Power-only observation.',
  };
  return storeObservation(db,{
    inspectionId:'INS-1', sessionId:'session-synthetic',
    measurementMethod:'charger-and-observed-signals', observationFields,
    evidenceRevisionIds:[evidenceId],
  },actorId);
}

test('mixed physical methods preserve per-field provenance and select the requested component method', async () => {
  const dir=tempDir();
  let db;
  try {
    db=openDatabase(dir);
    let world=emptyWorld();
    world=executeCommand(world,'action.inspection.register',{'register.inspectionId':'INS-1','register.imei':'356938035643809'},[INTAKE_ROLE],'intake-1').state;
    world=executeCommand(world,'action.inspection.recordImeiCheck',{'check.inspectionId':'INS-1'},[INSPECTOR_ROLE],'inspector-1').state;
    withinTransaction(db,()=>writeState(db,2,world,'inspector-1','action.inspection.recordImeiCheck',sha256('mixed-method-basis'),nowIso()));
    const evidence=fixtureEvidence(db);
    const complete=syntheticProposal('power','unused');
    const groups=[
      ['charger-and-observed-signals',['charging','vibration','sound','lights','lcdIlluminates','computerDetection','otherPowerSignal','otherPowerSignalNote','noOtherPowerSigns','powersOn']],
      ['physical-pinky-tool',['availableScreenInspected','smallDefectCount','largeDefectCount','equalDefectCount','unclassifiedDefectCount','pinkHue','burnIn','yellowEdges']],
      ['physical-sim-tool-and-visual',['frontGlass','backGlass','housing','buttons','visibleBend']],
    ];
    const observations=groups.map(([measurementMethod,fields])=>storeObservation(db,{
      inspectionId:'INS-1',sessionId:'session-synthetic',measurementMethod,
      observationFields:{...Object.fromEntries(fields.map(name=>[NATIVE_PREFIX+name,complete[NATIVE_PREFIX+name]])),
        [NATIVE_PREFIX+'observationNote']:'Synthetic regression '+measurementMethod+'.'},
      evidenceRevisionIds:[evidence.evidenceId],
    },'inspector-1'));
    const connector={async observeJson(value){
      const input=promptNativeInput(value);
      input[NATIVE_PREFIX+'proposal']='Y';
      return {ok:true,value:{
        nativeInputProposal:{operation:{operationId:'action.inspection.recordTest',input},
          fieldBasis:OPERATION_METADATA.find(item=>item.id==='action.inspection.recordTest').inputFields.map(field=>{
            const source=observations.find(item=>Object.hasOwn(item.observationFields,field.id));
            return {fieldId:field.id,evidenceRevisionIds:[evidence.evidenceId],observationRecordIds:source?[source.recordId]:[],
              support:source?'authenticated-physical':'supplied-business-input',rationale:'Synthetic split-method provenance regression.'};
          })},
        components:[{component:input[NATIVE_PREFIX+'component'],proposal:'Y',rationale:'Synthetic source-consistent current observation.',
          sourceClauseIds:input[NATIVE_PREFIX+'component']==='power'?['clause.ecoatm.power']:input[NATIVE_PREFIX+'component']==='lcd'?['clause.ecoatm.lcd-y']:['clause.ecoatm.mechanical-y'],evidenceRevisionIds:[evidence.evidenceId]}],
      },meta:{providerId:'deepseek-official',modelId:'deepseek-flash',reasoningEffort:'high',revision:'rev-test-1'}};
    }};
    for(const [component,method] of [['power','charger-and-observed-signals'],['lcd','physical-pinky-tool'],['mechanical','physical-sim-tool-and-visual']]) {
      const result=await createAssessmentService({env:modelEnvironment(),connector}).propose({db,inspectionId:'INS-1',sessionId:'session-synthetic',component,
        nativeRevision:2,evidenceIds:[evidence.evidenceId],actorId:'inspector-1',actorRoles:[INSPECTOR_ROLE],expectedRevision:2,
        idempotencyKey:'mixed-method-'+component,payloadSha256:sha256('mixed-method-'+component),recheck:()=>({actorId:'inspector-1',roles:[INSPECTOR_ROLE]})});
      assert.equal(result.response.status,'succeeded',component+': '+JSON.stringify(result.response.failure));
      assert.equal(result.response.nativeInputProposal.operation.input[NATIVE_PREFIX+'measurementMethod'],method);
      assert.equal(result.response.nativeInputProposal.operation.input[NATIVE_PREFIX+'charging'],'Y');
      assert.equal(result.response.nativeInputProposal.operation.input[NATIVE_PREFIX+'housing'],'secure-sim-tool-cannot-enter');
      assert.ok(result.response.nativeInputProposal.operation.input[NATIVE_PREFIX+'observationNote'].includes('Synthetic regression charger-and-observed-signals.'));
    }
  } finally { try { db?.close(); } catch {} fs.rmSync(dir,{recursive:true,force:true}); }
});
test('known physical values require a compatible attested field method across mixed records', async () => {
  const cases=[
    {component:'power',field:'charging',wrongMethod:'physical-pinky-tool',validMethod:'charger-and-observed-signals'},
    {component:'lcd',field:'equalDefectCount',wrongMethod:'visual-screen-test',validMethod:'physical-pinky-tool'},
    {component:'mechanical',field:'housing',wrongMethod:'charger-and-observed-signals',validMethod:'physical-sim-tool-and-visual'},
  ];
  for(const item of cases) {
    const dir=tempDir();
    let db;
    try {
      db=openDatabase(dir);
      let world=executeCommand(emptyWorld(),'action.inspection.register',{'register.inspectionId':'INS-1','register.imei':'356938035643809'},[INTAKE_ROLE],'intake-1').state;
      world=executeCommand(world,'action.inspection.recordImeiCheck',{'check.inspectionId':'INS-1'},[INSPECTOR_ROLE],'inspector-1').state;
      withinTransaction(db,()=>writeState(db,2,world,'inspector-1','action.inspection.recordImeiCheck',sha256('wrong-field-method'),nowIso()));
      const evidence=fixtureEvidence(db);
      const complete=syntheticProposal(item.component,'unused');
      const fields=Object.fromEntries(Object.entries(complete).filter(([key])=>key.startsWith(NATIVE_PREFIX)&&!['proposalId','component','proposal','sessionId','evidenceId','method','measurementMethod',item.field].includes(key.slice(NATIVE_PREFIX.length))));
      const good=storeObservation(db,{inspectionId:'INS-1',sessionId:'session-synthetic',measurementMethod:'physical-pinky-and-sim-tools-and-visual',
        observationFields:fields,evidenceRevisionIds:[evidence.evidenceId]},'inspector-1');
      const wrong=storeObservation(db,{inspectionId:'INS-1',sessionId:'session-synthetic',measurementMethod:item.wrongMethod,
        observationFields:{[NATIVE_PREFIX+item.field]:complete[NATIVE_PREFIX+item.field]},evidenceRevisionIds:[evidence.evidenceId]},'inspector-1');
      storeObservation(db,{inspectionId:'INS-1',sessionId:'session-synthetic',measurementMethod:item.validMethod,
        observationFields:{[NATIVE_PREFIX+'observationNote']:complete[NATIVE_PREFIX+'observationNote']},evidenceRevisionIds:[evidence.evidenceId]},'inspector-1');
      const connector={async observeJson(value){
        const input=promptNativeInput(value); input[NATIVE_PREFIX+'proposal']='Y';
        return {ok:true,value:{nativeInputProposal:{operation:{operationId:'action.inspection.recordTest',input},
          fieldBasis:OPERATION_METADATA.find(operation=>operation.id==='action.inspection.recordTest').inputFields.map(field=>{
            const source=field.id===NATIVE_PREFIX+item.field?wrong:Object.hasOwn(fields,field.id)?good:null;
            return {fieldId:field.id,evidenceRevisionIds:[evidence.evidenceId],observationRecordIds:source?[source.recordId]:[],
              support:source?'authenticated-physical':'supplied-business-input',rationale:'Synthetic wrong-method rejection regression.'};
          })},components:[{component:item.component,proposal:'Y',rationale:'Synthetic wrong-method rejection regression.',
            sourceClauseIds:[item.component==='power'?'clause.ecoatm.power':item.component==='lcd'?'clause.ecoatm.lcd-y':'clause.ecoatm.mechanical-y'],evidenceRevisionIds:[evidence.evidenceId]}]},
          meta:{providerId:'deepseek-official',modelId:'deepseek-flash',reasoningEffort:'high',revision:'rev-test-1'}};
      }};
      const result=await createAssessmentService({env:modelEnvironment(),connector}).propose({db,inspectionId:'INS-1',sessionId:'session-synthetic',component:item.component,
        nativeRevision:2,evidenceIds:[evidence.evidenceId],actorId:'inspector-1',actorRoles:[INSPECTOR_ROLE],expectedRevision:2,
        idempotencyKey:'wrong-field-method-'+item.field,payloadSha256:sha256(item.field),recheck:()=>({actorId:'inspector-1',roles:[INSPECTOR_ROLE]})});
      assert.equal(result.response.status,'failed',item.field+' with '+item.wrongMethod+' must fail');
      assert.equal(result.response.failure.code,'INVALID_MODEL_RESULT');
      assert.match(result.response.failure.message,/compatible measurement method/u);
    } finally {try {db?.close();} catch {} fs.rmSync(dir,{recursive:true,force:true});}
  }
});
function promptNativeInput(value) {
  const marker='NATIVE INPUT TEMPLATE:' + String.fromCharCode(10);
  const start=value.text.indexOf(marker)+marker.length;
  const end=value.text.indexOf(String.fromCharCode(10,10) + 'REQUIRED RESPONSE SHAPE:',start);
  if (start < marker.length || end < start) throw new Error('Synthetic prompt did not contain the exact native input template');
  return JSON.parse(value.text.slice(start,end));
}

function unknownModelResponseFromPrompt(value, evidenceId) {
  const template=promptNativeInput(value);
  template[NATIVE_PREFIX+'proposal']='U';
  const metadata=OPERATION_METADATA.find(item=>item.id==='action.inspection.recordTest');
  const fieldBasis=metadata.inputFields.map(field=>({
    fieldId:field.id,
    evidenceRevisionIds:[evidenceId],
    observationRecordIds:[],
    support:'unknown',
    rationale:'Synthetic still-image-only basis; absent physical facts remain unknown.',
  }));
  const component=template[NATIVE_PREFIX+'component'];
  return {
    nativeInputProposal:{operation:{operationId:'action.inspection.recordTest',input:template},fieldBasis},
    components:[{
      component, proposal:'U', rationale:'Synthetic photo-only evidence cannot establish physical facts; the authorized native proposal remains unknown.',
      sourceClauseIds:component==='power'?['clause.ecoatm.power']:component==='lcd'?['clause.ecoatm.lcd-y','clause.ecoatm.lcd-y-continued','clause.ecoatm.lcd-n']:['clause.ecoatm.mechanical-y','clause.ecoatm.mechanical-n','clause.ecoatm.lcd-y','clause.ecoatm.lcd-y-continued','clause.ecoatm.lcd-n'],
      evidenceRevisionIds:[evidenceId],
    }],
  };
}

test('native guard pending assessment stays pending instead of becoming an invalid model failure', async () => {
  const dir=tempDir();
  let db;
  try {
    db=openDatabase(dir);
    const world=executeCommand(emptyWorld(),'action.inspection.register',{'register.inspectionId':'INS-1','register.imei':'356938035643809'},[INTAKE_ROLE],'intake-1').state;
    withinTransaction(db,()=>writeState(db,1,world,'intake-1','action.inspection.register',sha256('guard-pending-basis'),nowIso()));
    const evidence=fixtureEvidence(db);
    const observedInput=syntheticProposal('mechanical','unused');
    observedInput[NATIVE_PREFIX+'visibleBend']='Y';
    const observationFields=Object.fromEntries(Object.entries(observedInput).filter(([key])=>key.startsWith(NATIVE_PREFIX)&&!['proposalId','component','proposal','sessionId','evidenceId','method','measurementMethod'].includes(key.slice(NATIVE_PREFIX.length))));
    const observation=storeObservation(db,{inspectionId:'INS-1',sessionId:'session-synthetic',measurementMethod:'physical-pinky-and-sim-tools-and-visual',observationFields,evidenceRevisionIds:[evidence.evidenceId]},'inspector-1');
    const connector={async observeJson(value){return {ok:true,value:modelResponseFromPrompt(value,evidence.evidenceId,observation),
      meta:{providerId:'deepseek-official',modelId:'deepseek-flash',reasoningEffort:'high',revision:'rev-test-1'}};}};
    const common={db,inspectionId:'INS-1',sessionId:'session-synthetic',component:'mechanical',nativeRevision:1,
      evidenceIds:[evidence.evidenceId],actorId:'inspector-1',actorRoles:[INSPECTOR_ROLE],expectedRevision:1,
      idempotencyKey:'guard-pending-key',payloadSha256:sha256('guard-pending-payload'),recheck:()=>({actorId:'inspector-1',roles:[INSPECTOR_ROLE]})};
    const assessed=await createAssessmentService({env:modelEnvironment(),connector}).propose(common);
    assert.equal(assessed.response.status,'pending',JSON.stringify(assessed.response.failure));
    assert.equal(assessed.response.failure.code,'NATIVE_GUARD_PENDING');
    assert.equal(assessed.response.components[0].proposal,'Y');
    assert.ok(assessed.response.nativeInputProposal);
    assert.equal(db.prepare('SELECT status FROM galaxy_assessment_attempts WHERE attempt_id=?').get(assessed.response.attemptId).status,'pending');
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM galaxy_assessment_proposal_links').get().count,0);
    assert.equal(readRevision(db),1);
    assert.deepEqual(readWorld(db),world);
    const replay=await createAssessmentService({env:modelEnvironment(),connector}).propose(common);
    assert.equal(replay.replay,true);
    assert.equal(replay.response.status,'pending');
    assert.equal(replay.response.failure.code,'NATIVE_GUARD_PENDING');
  } finally {try {db?.close();} catch {} fs.rmSync(dir,{recursive:true,force:true});}
});

test('assessment requests consume actual observations and exact configured attempts', async () => {
  const dir=tempDir();
  let db;
  try {
    db=openDatabase(dir);
    let world=emptyWorld();
    world=executeCommand(world,'action.inspection.register',{'register.inspectionId':'INS-1','register.imei':'356938035643809'},[INTAKE_ROLE],'intake-1').state;
    world=executeCommand(world,'action.inspection.recordImeiCheck',{'check.inspectionId':'INS-1'},[INSPECTOR_ROLE],'inspector-1').state;
    withinTransaction(db,()=>writeState(db,2,world,'inspector-1','action.inspection.recordImeiCheck',sha256('synthetic-basis'),nowIso()));
    const evidence=fixtureEvidence(db);
    const observation=syntheticObservation(db,evidence.evidenceId);
    let release;
    const gate=new Promise(resolve=>{ release=resolve; });
    let calls=0;
    const connector={async observeJson(value){
      calls+=1;
      await gate;
      return {ok:true,value:modelResponseFromPrompt(value,evidence.evidenceId,observation),
        meta:{providerId:'deepseek-official',modelId:'deepseek-flash',reasoningEffort:'high',revision:'rev-test-1'}};
    }};
    const service=createAssessmentService({env:modelEnvironment(),connector});
    const common={db,inspectionId:'INS-1',sessionId:'session-synthetic',component:'power',nativeRevision:2,evidenceIds:[evidence.evidenceId],actorId:'inspector-1',actorRoles:[INSPECTOR_ROLE],expectedRevision:2,idempotencyKey:'assessment-concurrent-key',payloadSha256:sha256('assessment-concurrent-payload'),recheck:()=>({actorId:'inspector-1',roles:[INSPECTOR_ROLE]})};
    const first=service.propose(common);
    const replay=await service.propose(common);
    assert.equal(replay.statusCode,202);
    assert.equal(replay.response.status,'pending');
    release();
    const completed=await first;
    assert.equal(completed.response.status,'succeeded');
    assert.equal(replay.response.attemptId,completed.response.attemptId);
    assert.equal(calls,1);
    const attempt=db.prepare('SELECT request_json, basis_json, result_json, model_identity_json, adapter_hash, status FROM galaxy_assessment_attempts WHERE attempt_id=?').get(completed.response.attemptId);
    assert.equal(attempt.status,'succeeded');
    const request=JSON.parse(attempt.request_json);
    assert.deepEqual(Object.keys(request).sort(),['authenticatedObservations','basis','evidence','operation','sourceClauses']);
    assert.equal(request.evidence[0].metadata.evidenceId,evidence.evidenceId);
    assert.match(request.evidence[0].content.text,/Synthetic exact original text evidence/u);
    assert.equal(request.authenticatedObservations[0].recordId,observation.recordId);
    assert.equal(request.authenticatedObservations[0].attestingActorId,'inspector-1');
    assert.equal(request.authenticatedObservations[0].observationFields[ASSESSMENT_PREFIX+'charging'],'Y');
    assert.ok(request.sourceClauses.some(item=>item.sourceId==='clause.ecoatm.power'&&item.text.includes('signs of power')));
    assert.equal(JSON.parse(attempt.basis_json).nativeRevision,2);
    assert.equal(JSON.parse(attempt.model_identity_json).configured,true);
    const nativeInput=completed.response.nativeInputProposal.operation.input;
    const linked=resolveAssessmentAttempt(db,{input:nativeInput,actorId:'inspector-1',priorRevision:2});
    assert.equal(linked.attemptId,completed.response.attemptId);
    assert.deepEqual(linked.observationRecordIds,[observation.recordId]);
    assert.equal(linked.fieldBasis.length,OPERATION_METADATA.find(item=>item.id==='action.inspection.recordTest').inputFields.length);
    assert.throws(()=>resolveAssessmentAttempt(db,{input:nativeInput,actorId:'inspector-1',priorRevision:3}),error=>error.code==='stale-revision');
    assert.throws(()=>resolveAssessmentAttempt(db,{input:nativeInput,actorId:'someone-else',priorRevision:2}),error=>error.code==='forbidden');
    const arbitraryPrefix=structuredClone(nativeInput);
    arbitraryPrefix[NATIVE_PREFIX+'proposalId']='manual-arbitrary-prefix';
    assert.throws(()=>resolveAssessmentAttempt(db,{input:arbitraryPrefix,actorId:'inspector-1',priorRevision:2}),error=>error.code==='unavailable-assessment');
    const mismatched=structuredClone(nativeInput);
    mismatched[NATIVE_PREFIX+'proposal']='N';
    assert.throws(()=>resolveAssessmentAttempt(db,{input:mismatched,actorId:'inspector-1',priorRevision:2}),error=>error.code==='incompatible-evidence');

    const wrongValueConnector={async observeJson(value){return {ok:true,value:modelResponseFromPrompt(value,evidence.evidenceId,observation,{wrongValue:true}),meta:{providerId:'deepseek-official',modelId:'deepseek-flash',reasoningEffort:'high',revision:'rev-test-1'}};}};
    const wrongValue=await createAssessmentService({env:modelEnvironment(),connector:wrongValueConnector}).propose({...common,idempotencyKey:'assessment-wrong-value-key',payloadSha256:sha256('wrong-value-payload')});
    assert.equal(wrongValue.response.status,'failed');
    assert.equal(wrongValue.response.failure.code,'INVALID_MODEL_RESULT');
    assert.match(wrongValue.response.failure.message,/does not match the exact value attested/u);

    const wrongFieldConnector={async observeJson(value){return {ok:true,value:modelResponseFromPrompt(value,evidence.evidenceId,structuredClone(observation),{wrongField:true}),meta:{providerId:'deepseek-official',modelId:'deepseek-flash',reasoningEffort:'high',revision:'rev-test-1'}};}};
    const wrongField=await createAssessmentService({env:modelEnvironment(),connector:wrongFieldConnector}).propose({...common,idempotencyKey:'assessment-wrong-field-key',payloadSha256:sha256('wrong-field-payload')});
    assert.equal(wrongField.response.status,'failed');
    assert.equal(wrongField.response.failure.code,'INVALID_MODEL_RESULT');

    const unconfigured=createAssessmentService({env:{}});
    const unavailable=await unconfigured.propose({...common,idempotencyKey:'assessment-unconfigured-key',payloadSha256:sha256('assessment-unconfigured-payload')});
    assert.equal(unavailable.statusCode,200);
    assert.deepEqual(Object.keys(unavailable.response).sort(),['attemptId','basisHash','components','failure','nativeInputProposal','status']);
    assert.equal(unavailable.response.status,'unavailable');
    assert.equal(unavailable.response.failure.code,'MODEL_NOT_CONFIGURED');

    withinTransaction(db,()=>{
      db.prepare('INSERT INTO galaxy_assessment_proposal_links (native_proposal_id, attempt_id, operation_id, native_revision, basis_hash, field_basis_json, recorded_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run('manual-consumed-link',completed.response.attemptId,'action.inspection.recordTest',2,linked.basisHash,JSON.stringify(linked.fieldBasis),nowIso());
    });
    assert.throws(()=>resolveAssessmentAttempt(db,{input:nativeInput,actorId:'inspector-1',priorRevision:2}),error=>error.code==='idempotency-conflict');
    db.close();
  } finally { try { db?.close(); } catch {} fs.rmSync(dir,{recursive:true,force:true}); }
});
function deliveredSyntheticWorld() {
  let world=completeSyntheticWorld();
  let result=executeCommand(world,'evolution.change-817c68aab7fba007864f2b7e.action.createReport',{
    'evolution.change-817c68aab7fba007864f2b7e.input.report.reportId':'REPORT-1',
    'evolution.change-817c68aab7fba007864f2b7e.input.report.inspectionId':'INS-1',
  },[ADMIN_ROLE],'admin-1');
  assert.equal(result.status,'allowed');
  world=result.state;
  result=executeCommand(world,'evolution.change-817c68aab7fba007864f2b7e.action.deliverPhone',{
    'evolution.change-817c68aab7fba007864f2b7e.input.deliver.deliveryId':'DELIVERY-1',
    'evolution.change-817c68aab7fba007864f2b7e.input.deliver.inspectionId':'INS-1',
    'evolution.change-817c68aab7fba007864f2b7e.input.deliver.reportId':'REPORT-1',
  },[ADMIN_ROLE],'admin-1');
  assert.equal(result.status,'allowed');
  return result.state;
}
test('approved and delivered phone supports a replacement assessment without inference writes', async () => {
  const dir=tempDir();
  let db;
  try {
    db=openDatabase(dir);
    const delivered=deliveredSyntheticWorld();
    assert.equal(delivered['field.inspection.rows'][0].status,'approved');
    assert.equal(delivered['evolution.change-817c68aab7fba007864f2b7e.field.reports'].length,1);
    assert.equal(delivered['evolution.change-817c68aab7fba007864f2b7e.field.deliveries'].length,1);
    withinTransaction(db,()=>writeState(db,9,delivered,'admin-1','evolution.change-817c68aab7fba007864f2b7e.action.deliverPhone',sha256('replacement-regression-basis'),nowIso()));
    const revisionBefore=readRevision(db);
    const worldBefore=readWorld(db);
    const evidence=fixtureEvidence(db);
    const observation=syntheticObservation(db,evidence.evidenceId);
    assert.equal(readRevision(db),revisionBefore);
    assert.deepEqual(readWorld(db),worldBefore);
    assert.equal(readWorld(db)['field.inspection.rows'][0].status,'approved');

    let calls=0;
    const connector={async observeJson(value){
      calls+=1;
      return {ok:true,value:modelResponseFromPrompt(value,evidence.evidenceId,observation),
        meta:{providerId:'deepseek-official',modelId:'deepseek-flash',reasoningEffort:'high',revision:'rev-test-1'}};
    }};
    const service=createAssessmentService({env:modelEnvironment(),connector});
    const common={db,inspectionId:'INS-1',sessionId:'session-synthetic',component:'power',nativeRevision:revisionBefore,evidenceIds:[evidence.evidenceId],actorId:'inspector-1',actorRoles:[INSPECTOR_ROLE],expectedRevision:revisionBefore,idempotencyKey:'replacement-approved-delivered-key',payloadSha256:sha256('replacement-approved-delivered-payload'),recheck:()=>({actorId:'inspector-1',roles:[INSPECTOR_ROLE]})};
    const assessed=await service.propose(common);
    assert.equal(assessed.statusCode,200);
    assert.equal(assessed.response.status,'succeeded');
    assert.equal(calls,1);
    assert.equal(readRevision(db),revisionBefore);
    assert.deepEqual(readWorld(db),worldBefore);
    const proposal=assessed.response.nativeInputProposal.operation.input;
    const linked=resolveAssessmentAttempt(db,{input:proposal,actorId:'inspector-1',priorRevision:revisionBefore});
    assert.equal(linked.attemptId,assessed.response.attemptId);

    assert.throws(()=>resolveAssessmentAttempt(db,{input:proposal,actorId:'another-inspector',priorRevision:revisionBefore}),error=>error.code==='forbidden');
    assert.throws(()=>resolveAssessmentAttempt(db,{input:proposal,actorId:'inspector-1',priorRevision:revisionBefore+1}),error=>error.code==='stale-revision');
    const arbitrary=structuredClone(proposal);
    arbitrary[NATIVE_PREFIX+'proposalId']='manual-replacement-proposal';
    assert.throws(()=>resolveAssessmentAttempt(db,{input:arbitrary,actorId:'inspector-1',priorRevision:revisionBefore}),error=>error.code==='unavailable-assessment');
    const missingInspection=await service.propose({...common,inspectionId:'MISSING-INSPECTION',idempotencyKey:'replacement-missing-inspection-key',payloadSha256:sha256('replacement-missing-inspection-payload')});
    assert.equal(missingInspection.statusCode,404);
    assert.equal(missingInspection.response.code,'not-found');

    const failedConnector={async observeJson(){return {ok:false,code:'MODEL_TRANSPORT_FAILED'};}};
    const failed=await createAssessmentService({env:modelEnvironment(),connector:failedConnector}).propose({...common,idempotencyKey:'replacement-failed-key',payloadSha256:sha256('replacement-failed-payload')});
    assert.equal(failed.response.status,'failed');
    const unavailable=await createAssessmentService({env:{}}).propose({...common,idempotencyKey:'replacement-unavailable-key',payloadSha256:sha256('replacement-unavailable-payload')});
    assert.equal(unavailable.response.status,'unavailable');
    assert.equal(readRevision(db),revisionBefore);
    assert.deepEqual(readWorld(db),worldBefore);

    const proposalCount=worldBefore['evolution.change-c2c8d8a8f9d3c8a3e7408efb.field.componentProposals'].length;
    const consumed=executeCommand(worldBefore,'action.inspection.recordTest',proposal,[INSPECTOR_ROLE],'inspector-1');
    assert.equal(consumed.status,'allowed');
    const inspectorRow=consumed.state['field.inspection.rows'].find(row=>row.inspectionId==='INS-1');
    assert.equal(inspectorRow.status,'inspected');
    assert.equal(inspectorRow.grade,'');
    assert.equal(consumed.state['evolution.change-c2c8d8a8f9d3c8a3e7408efb.field.componentProposals'].length,proposalCount+1);
    db.close();
  } finally { try { db?.close(); } catch {} fs.rmSync(dir,{recursive:true,force:true}); }
});
test('conflicting authenticated observations leave physical values unknown', async () => {
  const dir=tempDir();
  let db;
  try {
    db=openDatabase(dir);
    let world=emptyWorld();
    world=executeCommand(world,'action.inspection.register',{'register.inspectionId':'INS-1','register.imei':'356938035643809'},[INTAKE_ROLE],'intake-1').state;
    world=executeCommand(world,'action.inspection.recordImeiCheck',{'check.inspectionId':'INS-1'},[INSPECTOR_ROLE],'inspector-1').state;
    withinTransaction(db,()=>writeState(db,2,world,'inspector-1','action.inspection.recordImeiCheck',sha256('synthetic-basis'),nowIso()));
    const evidence=fixtureEvidence(db);
    const firstObservation=syntheticObservation(db,evidence.evidenceId);
    storeObservation(db,{
      recordId:'OBS-CONFLICTING-CHARGE', inspectionId:'INS-1', sessionId:'session-synthetic',
      measurementMethod:'charger-and-observed-signals',
      observationFields:{[ASSESSMENT_PREFIX+'charging']:'N',[ASSESSMENT_PREFIX+'observationNote']:'A conflicting physical observation.'},
      evidenceRevisionIds:[evidence.evidenceId],
    },'inspector-1');
    const connector={async observeJson(value){
      const response=modelResponseFromPrompt(value,evidence.evidenceId,firstObservation);
      response.nativeInputProposal.operation.input[NATIVE_PREFIX+'charging']='Y';
      return {ok:true,value:response,meta:{providerId:'deepseek-official',modelId:'deepseek-flash',reasoningEffort:'high',revision:'rev-test-1'}};
    }};
    const result=await createAssessmentService({env:modelEnvironment(),connector}).propose({db,inspectionId:'INS-1',sessionId:'session-synthetic',component:'power',nativeRevision:2,evidenceIds:[evidence.evidenceId],actorId:'inspector-1',actorRoles:[INSPECTOR_ROLE],expectedRevision:2,idempotencyKey:'conflicting-observation-key',payloadSha256:sha256('conflicting-observation-payload'),recheck:()=>({actorId:'inspector-1',roles:[INSPECTOR_ROLE]})});
    assert.equal(result.response.status,'failed');
    assert.equal(result.response.failure.code,'INVALID_MODEL_RESULT');
    assert.match(result.response.failure.message,/conflicting current authenticated observations/u);
    db.close();
  } finally { try { db?.close(); } catch {} fs.rmSync(dir,{recursive:true,force:true}); }
});
test('sparse Power assessment defaults unrelated categories to canonical unknown and consumes through HTTP', async () => {
  const dir=tempDir();
  let db;
  let application;
  try {
    db=openDatabase(dir);
    const inspector=createLocalUser(db,'sparse.inspector','correct-horse-battery',[INTAKE_ROLE,INSPECTOR_ROLE]);
    let world=emptyWorld();
    world=executeCommand(world,'action.inspection.register',{'register.inspectionId':'INS-1','register.imei':'356938035643809'},[INTAKE_ROLE],inspector.userId).state;
    world=executeCommand(world,'action.inspection.recordImeiCheck',{'check.inspectionId':'INS-1'},[INSPECTOR_ROLE],inspector.userId).state;
    withinTransaction(db,()=>writeState(db,2,world,inspector.userId,'action.inspection.recordImeiCheck',sha256('sparse-power-basis'),nowIso()));
    const evidence=fixtureEvidence(db);
    const observation=sparsePowerObservation(db,evidence.evidenceId,inspector.userId);
    let capturedInput=null;
    const connector={async observeJson(value){
      capturedInput=promptNativeInput(value);
      return {ok:true,value:modelResponseFromPrompt(value,evidence.evidenceId,observation),
        meta:{providerId:'deepseek-official',modelId:'deepseek-flash',reasoningEffort:'high',revision:'rev-test-1'}};
    }};
    const beforeRevision=readRevision(db);
    const beforeWorld=readWorld(db);
    const result=await createAssessmentService({env:modelEnvironment(),connector}).propose({
      db,inspectionId:'INS-1',sessionId:'session-synthetic',component:'power',nativeRevision:beforeRevision,
      evidenceIds:[evidence.evidenceId],actorId:inspector.userId,actorRoles:[INSPECTOR_ROLE],
      expectedRevision:beforeRevision,idempotencyKey:'sparse-power-key',payloadSha256:sha256('sparse-power-payload'),
      recheck:()=>({actorId:inspector.userId,roles:[INSPECTOR_ROLE]}),
    });
    assert.equal(result.response.status,'succeeded');
    assert.ok(capturedInput,'the controlled connector must receive the generated request');
    for (const field of ['frontGlass','backGlass','housing','buttons']) {
      assert.equal(capturedInput[NATIVE_PREFIX+field],'unknown');
    }
    assert.equal(capturedInput[NATIVE_PREFIX+'charging'],'Y');
    assert.equal(capturedInput[NATIVE_PREFIX+'vibration'],'Y');
    assert.equal(capturedInput[NATIVE_PREFIX+'lcdIlluminates'],'Y');
    assert.equal(capturedInput[NATIVE_PREFIX+'smallDefectCount'],-1);
    assert.equal(capturedInput[NATIVE_PREFIX+'pinkHue'],'U');
    const housingWithoutBasisConnector={async observeJson(value){
      const response=modelResponseFromPrompt(value,evidence.evidenceId,observation);
      response.nativeInputProposal.operation.input[NATIVE_PREFIX+'housing']='secure-sim-tool-cannot-enter';
      return {ok:true,value:response,meta:{providerId:'deepseek-official',modelId:'deepseek-flash',reasoningEffort:'high',revision:'rev-test-1'}};
    }};
    const housingFailure=await createAssessmentService({env:modelEnvironment(),connector:housingWithoutBasisConnector}).propose({
      db,inspectionId:'INS-1',sessionId:'session-synthetic',component:'power',nativeRevision:beforeRevision,
      evidenceIds:[evidence.evidenceId],actorId:inspector.userId,actorRoles:[INSPECTOR_ROLE],
      expectedRevision:beforeRevision,idempotencyKey:'sparse-power-housing-key',payloadSha256:sha256('sparse-power-housing-payload'),
      recheck:()=>({actorId:inspector.userId,roles:[INSPECTOR_ROLE]}),
    });
    assert.equal(housingFailure.response.status,'failed');
    assert.equal(housingFailure.response.failure.code,'INVALID_MODEL_RESULT');
    assert.match(housingFailure.response.failure.message,/housing cannot be inferred/u);
    assert.equal(readRevision(db),beforeRevision);
    assert.deepEqual(readWorld(db),beforeWorld);
    const proposalInput=result.response.nativeInputProposal.operation.input;
    const proposalId=proposalInput[NATIVE_PREFIX+'proposalId'];
    assert.equal(db.prepare('SELECT 1 AS present FROM galaxy_assessment_proposal_links WHERE native_proposal_id=?').get(proposalId),undefined);
    db.close();
    db=null;

    application=createServer({dataDir:dir});
    await new Promise((resolve,reject)=>{
      application.server.once('error',reject);
      application.server.listen(0,'127.0.0.1',resolve);
    });
    const base='http://127.0.0.1:'+application.server.address().port;
    let response=await fetch(base+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:'sparse.inspector',password:'correct-horse-battery'})});
    assert.equal(response.status,200);
    const login=await response.json();
    const cookie=response.headers.get('set-cookie').split(';')[0];
    response=await fetch(base+'/api/commands/action.inspection.recordTest',{
      method:'POST',
      headers:{'content-type':'application/json',cookie,'x-csrf-token':login.csrfToken,'if-match':String(beforeRevision),'idempotency-key':'sparse-power-http-key'},
      body:JSON.stringify(proposalInput),
    });
    assert.equal(response.status,200);
    const accepted=await response.json();
    assert.equal(accepted.status,'allowed');
    assert.equal(accepted.revision,beforeRevision+1);
    const links=application.db.prepare('SELECT native_proposal_id, attempt_id, native_revision FROM galaxy_assessment_proposal_links WHERE native_proposal_id=?').all(proposalId);
    assert.equal(links.length,1);
    assert.equal(links[0].attempt_id,result.response.attemptId);
    assert.equal(links[0].native_revision,accepted.revision);
    const afterWorld=readWorld(application.db);
    assert.equal(afterWorld['evolution.change-c2c8d8a8f9d3c8a3e7408efb.field.componentProposals'].filter(item=>item.proposalId===proposalId).length,1);
    assert.equal(afterWorld['evolution.change-817c68aab7fba007864f2b7e.field.proposalBindings'].filter(item=>item.proposalId===proposalId).length,1);
  } finally {
    if (application) await application.close();
    try { db?.close(); } catch {}
    fs.rmSync(dir,{recursive:true,force:true});
  }
});

test('photo-only unknown assessment permits native U without manufacturing physical facts or final outcomes', async () => {
  const dir=tempDir();
  let db;
  try {
    db=openDatabase(dir);
    const inspector=createLocalUser(db,'photo.inspector','correct-horse-battery',[INTAKE_ROLE,INSPECTOR_ROLE]);
    let world=emptyWorld();
    world=executeCommand(world,'action.inspection.register',{'register.inspectionId':'INS-1','register.imei':'356938035643809'},[INTAKE_ROLE],inspector.userId).state;
    world=executeCommand(world,'action.inspection.recordImeiCheck',{'check.inspectionId':'INS-1'},[INSPECTOR_ROLE],inspector.userId).state;
    withinTransaction(db,()=>writeState(db,2,world,inspector.userId,'action.inspection.recordImeiCheck',sha256('photo-only-basis'),nowIso()));
    const imageBytes=Buffer.from('Synthetic still-image-only evidence bytes; not an actual phone photo.');
    const evidence=storeEvidence(db,{
      inspectionId:'INS-1', sessionId:'session-photo', predecessorId:null,
      sha256:sha256(imageBytes), mimeType:'image/png', originalName:'synthetic-still-image.png',
      bytesBase64:imageBytes.toString('base64'), acquisitionMethod:'authenticated-in-person',
      originalNote:'Synthetic still image; never a physical-fact attestation.',
    },inspector.userId);
    const connector={async observeJson(value){
      return {ok:true,value:unknownModelResponseFromPrompt(value,evidence.evidenceId),
        meta:{providerId:'deepseek-official',modelId:'deepseek-flash',reasoningEffort:'high',revision:'rev-test-1'}};
    }};
    const beforeRevision=readRevision(db);
    const beforeWorld=readWorld(db);
    const assessed=await createAssessmentService({env:modelEnvironment(),connector}).propose({
      db,inspectionId:'INS-1',sessionId:'session-photo',component:'lcd',nativeRevision:beforeRevision,
      evidenceIds:[evidence.evidenceId],actorId:inspector.userId,actorRoles:[INSPECTOR_ROLE],
      expectedRevision:beforeRevision,idempotencyKey:'photo-only-key',payloadSha256:sha256('photo-only-payload'),
      recheck:()=>({actorId:inspector.userId,roles:[INSPECTOR_ROLE]}),
    });
    assert.equal(assessed.response.status,'succeeded');
    assert.equal(assessed.response.components[0].proposal,'U');
    const nativeInput=assessed.response.nativeInputProposal.operation.input;
    for (const field of ['charging','vibration','sound','lights','lcdIlluminates','computerDetection','otherPowerSignal','noOtherPowerSigns','powersOn','availableScreenInspected']) {
      assert.equal(nativeInput[NATIVE_PREFIX+field],'U');
    }
    for (const field of ['frontGlass','backGlass','housing','buttons']) {
      assert.equal(nativeInput[NATIVE_PREFIX+field],'unknown');
    }
    for (const field of ['smallDefectCount','largeDefectCount','equalDefectCount','unclassifiedDefectCount']) {
      assert.equal(nativeInput[NATIVE_PREFIX+field],-1);
    }
    assert.equal(readRevision(db),beforeRevision);
    assert.deepEqual(readWorld(db),beforeWorld);
    const consumed=executeCommand(beforeWorld,'action.inspection.recordTest',nativeInput,[INSPECTOR_ROLE],inspector.userId);
    assert.equal(consumed.status,'allowed');
    const row=consumed.state['field.inspection.rows'].find(item=>item.inspectionId==='INS-1');
    assert.equal(row.status,'inspected');
    assert.equal(row.grade,'');
    assert.equal(consumed.state['evolution.change-c2c8d8a8f9d3c8a3e7408efb.field.componentProposals'].find(item=>item.proposalId===nativeInput[NATIVE_PREFIX+'proposalId']).derivedDecision,'U');
    assert.equal(consumed.state['evolution.change-3307d5691b64eac93d2daddc.field.reviewOpinions'].length,0);
    assert.equal(consumed.state['evolution.change-3307d5691b64eac93d2daddc.field.adjudications'].length,0);
    assert.equal(consumed.state['evolution.change-817c68aab7fba007864f2b7e.field.reports'].length,0);
    assert.equal(consumed.state['evolution.change-817c68aab7fba007864f2b7e.field.deliveries'].length,0);
    const approval=executeCommand(consumed.state,'action.inspection.approve',{'approve.inspectionId':'INS-1'},[ADMIN_ROLE],'admin-synthetic');
    assert.equal(approval.status,'denied');
    assert.ok(approval.reasonCodes.includes('GUARD_DENIED'));
    db.close();
  } finally { try { db?.close(); } catch {} fs.rmSync(dir,{recursive:true,force:true}); }
});

test('report snapshots preserve exact current basis, bytes, alpha, and history', () => {
  const dir=tempDir();
  let db;
  try {
    db=openDatabase(dir);
    let world=completeSyntheticWorld();
    let result=executeCommand(world,'evolution.change-817c68aab7fba007864f2b7e.action.createReport',{
      'evolution.change-817c68aab7fba007864f2b7e.input.report.reportId':'REPORT-1',
      'evolution.change-817c68aab7fba007864f2b7e.input.report.inspectionId':'INS-1',
    },[ADMIN_ROLE],'admin-1');
    assert.equal(result.status,'allowed');
    world=result.state;
    withinTransaction(db,()=>writeState(db,9,world,'admin-1','evolution.change-817c68aab7fba007864f2b7e.action.createReport',sha256('report-basis'),nowIso()));
    const snapshot=persistReportSnapshot(db,world,'REPORT-1','admin-1',nowIso(),9);
    assert.deepEqual(Object.keys(snapshot).sort(),['basisHash','content','contentSha256','reportId']);
    assert.deepEqual(Object.keys(snapshot.content).sort(),['adjudicationIds','alpha','componentBasis','nativeRevision','opinionIds','sourceIds']);
    assert.equal(snapshot.content.alpha,'A');
    assert.deepEqual(snapshot.content.componentBasis,['p-power','p-lcd','p-mechanical']);
    assert.equal(snapshot.content.nativeRevision,9);
    assert.equal(snapshot.content.opinionIds.length,6);
    assert.equal(snapshot.contentSha256,sha256(canonicalJson(snapshot.content)));
    assert.equal(snapshot.contentSha256,sha256(canonicalJson(snapshot.content)));
    assert.equal(snapshot.basisHash,currentReportBasis(world,'INS-1',9).basisHash);
    const stored=listReportSnapshots(db,'INS-1');
    assert.equal(stored.length,1);
    assert.equal(stored[0].contentSha256,snapshot.contentSha256);
    assert.deepEqual(stored[0].content,snapshot.content);
    assert.equal(stored[0].contentJson,canonicalJson(snapshot.content));
    assert.equal(reportBasisIsCurrent(world,'INS-1',stored[0].basis),true);
    assert.notEqual(currentReportBasis(world,'INS-1',10).basisHash,snapshot.basisHash);
    assert.equal(reportBasisIsCurrent(world,'INS-1',stored[0].basis),true);
    const delivered=executeCommand(world,'evolution.change-817c68aab7fba007864f2b7e.action.deliverPhone',{
      'evolution.change-817c68aab7fba007864f2b7e.input.deliver.deliveryId':'DELIVERY-1',
      'evolution.change-817c68aab7fba007864f2b7e.input.deliver.inspectionId':'INS-1',
      'evolution.change-817c68aab7fba007864f2b7e.input.deliver.reportId':'REPORT-1',
    },[ADMIN_ROLE],'admin-1');
    assert.equal(delivered.status,'allowed');
    assert.equal(reportBasisIsCurrent(delivered.state,'INS-1',stored[0].basis),true);
    const changed=executeCommand(world,'action.inspection.recordTest',syntheticProposal('power','p-power-2'),[INSPECTOR_ROLE],'inspector-1');
    assert.equal(changed.status,'allowed');
    const revised=currentReportBasis(changed.state,'INS-1',10);
    assert.ok(revised === null || revised.basisHash !== snapshot.basisHash);
    assert.equal(reportBasisIsCurrent(changed.state,'INS-1',stored[0].basis),false);
    assert.equal(listReportSnapshots(db,'INS-1').length,1);
    db.close();
  } finally { try { db?.close(); } catch {} fs.rmSync(dir,{recursive:true,force:true}); }
});













