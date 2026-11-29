// Independent, durable appearance workflow. Legacy native records remain untouched.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {canonicalJson,sha256,nowIso,withinTransaction} from './database.mjs';
import {HttpError} from './transport.mjs';
import {createAppearanceModel,AREAS,AREA_VIEWS,STATUSES,SOURCE,supportProblem} from './appearance-model.mjs';
import {findingDependencyBasis,compareFindingDependencies} from './appearance-dependencies.mjs';

export const APPEARANCE_ROLES=Object.freeze({intake:'role.intake',inspector:'role.inspector',administrator:'evolution.change-3307d5691b64eac93d2daddc.role.administrator',senior:'evolution.change-3307d5691b64eac93d2daddc.role.seniorAdministrator',reviewer:'role.reviewer'});
const ACTION_ROLES={importUpstream:['intake'],createBatch:['intake'],addBatchMember:['intake'],uploadEvidence:['inspector'],requestEvidence:['inspector','administrator','senior','reviewer'],assess:['inspector'],submitReview:['administrator'],validateCarry:['administrator'],carryOpinion:['administrator'],adjudicate:['senior'],approve:['reviewer'],createReport:['reviewer'],deliver:['reviewer'],reopen:['inspector','reviewer','senior'],replaceUpstream:['intake','inspector']};
const VIEWS=['front','back','edges','lit'];
const EVIDENCE_KINDS=['device-photo','source-standard-illustration','test-placeholder'];
const ident=prefix=>prefix+'_'+crypto.randomBytes(12).toString('hex');
const clone=value=>structuredClone(value);
const plain=value=>value!==null && typeof value==='object' && !Array.isArray(value);
const string=(value,max=4000)=>typeof value==='string' && value.trim().length>0 && value.length<=max;
const fail=(status,code,message,revision=null)=>{throw new HttpError(status,code,message,revision);};
function requireText(value,label,max=4000) { if (!string(value,max)) fail(400,'invalid-input',label+' is required and must be at most '+max+' characters.'); return value; }
function exactKeys(value,allowed,required=[]) { if (!plain(value) || Object.keys(value).some(key=>!allowed.includes(key)) || required.some(key=>!Object.hasOwn(value,key))) fail(400,'invalid-input','The operation contains missing or unsupported fields.'); }
function roleAllowed(principal,action) { return (ACTION_ROLES[action]??[]).some(name=>principal.roles.includes(APPEARANCE_ROLES[name])); }
function requireRole(principal,action) { if (!roleAllowed(principal,action)) fail(403,'forbidden','Your authenticated role cannot perform '+action+'.'); }
function enabled(principal) { if (!principal || !string(principal.actorId) || !Array.isArray(principal.roles) || !Object.values(APPEARANCE_ROLES).some(role=>principal.roles.includes(role))) fail(403,'forbidden','An enabled Galaxy inspection role is required.'); }

export function initializeAppearance(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS galaxy_appearance_state (id TEXT PRIMARY KEY CHECK(id='current'),revision INTEGER NOT NULL,state_json TEXT NOT NULL CHECK(json_valid(state_json))) STRICT;
    CREATE TABLE IF NOT EXISTS galaxy_appearance_versions (revision INTEGER PRIMARY KEY,state_json TEXT NOT NULL CHECK(json_valid(state_json)),actor_id TEXT NOT NULL,action TEXT NOT NULL,recorded_at TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS galaxy_appearance_receipts (actor_id TEXT NOT NULL,idempotency_key TEXT NOT NULL,payload_hash TEXT NOT NULL,status_code INTEGER NOT NULL,response_json TEXT NOT NULL CHECK(json_valid(response_json)),PRIMARY KEY(actor_id,idempotency_key)) STRICT;
    CREATE TABLE IF NOT EXISTS galaxy_appearance_evidence (id TEXT PRIMARY KEY,device_id TEXT NOT NULL,sha256 TEXT NOT NULL,mime_type TEXT NOT NULL,original_bytes BLOB NOT NULL) STRICT;`);
  const state={schema:'galaxy-appearance-state/1',devices:[],batches:[]};
  db.prepare('INSERT OR IGNORE INTO galaxy_appearance_state VALUES(?,?,?)').run('current',0,canonicalJson(state));
}
function load(db) { const row=db.prepare("SELECT revision,state_json FROM galaxy_appearance_state WHERE id='current'").get(); return {revision:Number(row.revision),state:JSON.parse(row.state_json)}; }
function save(db,snapshot,principal,action) {
  const revision=snapshot.revision+1;
  const changed=db.prepare("UPDATE galaxy_appearance_state SET revision=?,state_json=? WHERE id='current' AND revision=?").run(revision,canonicalJson(snapshot.state),snapshot.revision);
  if (Number(changed.changes)!==1) fail(409,'stale-revision','The appearance workspace changed. Refresh and retry.',load(db).revision);
  db.prepare('INSERT INTO galaxy_appearance_versions VALUES(?,?,?,?,?)').run(revision,canonicalJson(snapshot.state),principal.actorId,action,nowIso());
  return revision;
}
function activeEvidence(device) { return device.evidence.filter(row=>!row.obsoleteSession && row.acquisitionSessionId===device.acquisitionSessionId && !device.evidence.some(other=>other.predecessorId===row.id)); }
export function appearanceBasis(device) { return sha256(canonicalJson({deviceId:device.id,cycle:device.cycle,upstream:device.upstream,source:SOURCE.pdfSha256,evidence:activeEvidence(device).map(row=>({id:row.id,sha256:row.sha256,view:row.view})).sort((a,b)=>a.id.localeCompare(b.id))})); }
function currentAssessment(device) { const basis=appearanceBasis(device); return [...device.assessments].reverse().find(row=>row.basisHash===basis)??null; }
function currentReviews(device) { const assessment=currentAssessment(device); if (assessment?.status!=='succeeded') return []; return device.reviews.filter(row=>row.assessmentId===assessment.id && row.basisHash===assessment.basisHash); }
function currentAdjudications(device) { const assessment=currentAssessment(device); return assessment ? device.adjudications.filter(row=>row.assessmentId===assessment.id && row.basisHash===assessment.basisHash) : []; }
function currentApproval(device) { const assessment=currentAssessment(device); return assessment ? [...device.approvals].reverse().find(row=>row.assessmentId===assessment.id && row.basisHash===assessment.basisHash)??null : null; }
function currentReport(device) { const approval=currentApproval(device); return approval ? [...device.reports].reverse().find(row=>row.approvalId===approval.id && row.basisHash===appearanceBasis(device))??null : null; }
function currentDelivery(device) { const report=currentReport(device); return report ? device.deliveries.find(row=>row.reportId===report.id)??null : null; }
function requestStatus(device,request) {
  if(request.acquisitionSessionId!==device.acquisitionSessionId || device.upstreamHistory.slice(request.upstreamHistoryLength??0).some(row=>row.upstream.acquisitionSessionId!==request.acquisitionSessionId)) return 'superseded';
  const fresh=row=>(row.evidenceKind??'device-photo')==='device-photo' && !request.existingEvidenceIds.includes(row.id) && !(request.existingEvidenceHashes??[]).includes(row.sha256);
  const received=request.views.every(view=>activeEvidence(device).some(row=>row.view===view && fresh(row)));
  if(!received) return 'requested';
  const assessment=currentAssessment(device);
  const assessed=request.views.every(view=>activeEvidence(device).some(row=>row.view===view && fresh(row) && assessment?.inputEvidenceIds?.includes(row.id)));
  return assessment?.status==='succeeded' && assessment.id!==request.assessmentId && assessed?'reassessed':'evidence_received';
}
function pendingRequests(device) { return (device.evidenceRequests??[]).filter(row=>['requested','evidence_received'].includes(requestStatus(device,row))); }
function evidenceAuthors(device) { return new Set(activeEvidence(device).map(row=>row.actorId)); }
function isParticipant(device,actorId) { return evidenceAuthors(device).has(actorId) || currentReviews(device).some(row=>row.actorId===actorId); }
function resolution(device,{validateSupport=true}={}) {
  const assessment=currentAssessment(device),reviews=currentReviews(device),adjudications=currentAdjudications(device);
  if (!assessment || assessment.status!=='succeeded' || reviews.length!==2) return {findings:[],conflicts:[],unknown:[]};
  const findings=[],conflicts=[];
  for (const original of assessment.findings) {
    const opinions=reviews.map(review=>review.opinions.find(row=>row.findingId===original.id));
    const override=[...adjudications].reverse().flatMap(row=>row.resolutions).find(row=>row.findingId===original.id);
    if (override) findings.push({...original,...override,id:original.id,decidedBy:'senior-adjudication'});
    else if (opinions[0].status===opinions[1].status && (original.area!=='frame-bend' || opinions[0].visibleBend===opinions[1].visibleBend)) {
      const observations=opinions.map((row,index)=>({actorId:reviews[index].actorId,finding:row.finding,rationale:row.rationale,evidenceIds:[...row.evidenceIds],...(row.visibleBend?{visibleBend:row.visibleBend}:{})}));
      findings.push({...original,id:original.id,status:opinions[0].status,finding:[...new Set(opinions.map(row=>row.finding))].join(' / '),
        rationale:opinions.map(row=>row.rationale).join('\n'),evidenceIds:[...new Set(opinions.flatMap(row=>row.evidenceIds))],views:[...new Set(opinions.flatMap(row=>row.views))],...(original.area==='frame-bend'?{visibleBend:opinions[0].visibleBend}:{}),reviewerObservations:observations,decidedBy:'independent-review-agreement'});
    }
    else { conflicts.push(original.id); findings.push({...original,status:'unknown',decidedBy:'unresolved-conflict'}); }
  }
  for(const row of validateSupport?[...findings.filter(item=>item.area!=='frame-bend'),...findings.filter(item=>item.area==='frame-bend')]:[]) {
    const problem=supportProblem(row,activeEvidence(device),device.upstream,findings);
    if(problem) {row.status='unknown';row.rationale=problem+' '+row.rationale;row.supportProblem=problem;}
  }
  return {findings,conflicts,unknown:findings.filter(row=>row.status==='unknown').map(row=>row.id)};
}
function statusOf(device) {
  if (currentDelivery(device)) return 'delivered';
  if (currentReport(device)) return 'reported';
  if (currentApproval(device)) return 'approved';
  const assessment=currentAssessment(device);
  if (!assessment) return activeEvidence(device).length?'ready_for_assessment':'awaiting_evidence';
  if (assessment.status==='pending') return 'assessing';
  if (assessment.status!=='succeeded') return assessment.status==='unavailable'?'assessment_unavailable':'assessment_failed';
  if (pendingRequests(device).length) return 'awaiting_evidence';
  if (currentReviews(device).length<2) return 'awaiting_review';
  const result=resolution(device);
  if (result.conflicts.length) return 'conflict';
  if (result.unknown.length) return 'awaiting_evidence';
  return 'awaiting_approval';
}
function guard(device,action,principal) {
  if (!roleAllowed(principal,action)) return 'Your current role cannot perform this action.';
  const assessment=currentAssessment(device),reviews=currentReviews(device),settled=resolution(device),sealed=Boolean(currentApproval(device));
  if (action==='reopen' && sealed && !principal.roles.includes(APPEARANCE_ROLES.reviewer)) return 'Only the final-review role can reopen an approved or delivered inspection.';
  if(action==='reopen' && assessment?.status!=='succeeded') return assessment?.status==='pending'?'Wait for the running appearance assessment to finish before reopening its review.':'A current completed appearance assessment is required before reopening its review.';
  if (['uploadEvidence','assess','replaceUpstream','requestEvidence','addBatchMember'].includes(action) && sealed) return 'Reopen the inspection before changing its approved basis.';
  if (action==='assess') {
    if (!activeEvidence(device).length) return 'Upload an attributable appearance photograph first.';
    if (assessment?.status==='pending') return 'An appearance assessment is already running.';
    if (reviews.length) return 'Reopen the inspection before replacing a reviewed assessment.';
  }
  if (action==='submitReview') {
    if (assessment?.status!=='succeeded') return 'A current successful appearance assessment is required.';
    if (sealed) return 'This inspection already has human final approval.';
    if (evidenceAuthors(device).has(principal.actorId)) return 'An evidence author cannot independently review that evidence.';
    if (reviews.some(row=>row.actorId===principal.actorId)) return 'Your independent review has already been submitted for this basis.';
    if (reviews.length>=2) return 'Two independent reviews have already been submitted.';
  }
  if (['validateCarry','carryOpinion'].includes(action)) {
    if(assessment?.status!=='succeeded') return 'A current successful assessment is required before validating earlier opinions.';
    if(sealed || reviews.some(row=>row.actorId===principal.actorId) || reviews.length>=2) return 'Earlier opinions can only be drafted before submitting your current independent review.';
    if(evidenceAuthors(device).has(principal.actorId)) return 'An evidence author cannot independently validate or carry review opinions.';
  }
  if (action==='adjudicate') {
    if (sealed) return 'This inspection already has human final approval.';
    if (reviews.length!==2 || !settled.conflicts.length) return 'Two current conflicting reviews are required for adjudication.';
    if (isParticipant(device,principal.actorId)) return 'The adjudicator must be distinct from both reviewers and the evidence author.';
  }
  if (action==='approve') {
    if (sealed) return 'Human final approval has already been recorded.';
    if (pendingRequests(device).length) return 'Fulfil the outstanding original-evidence requests and reassess the new evidence before human final approval.';
    if (reviews.length!==2 || settled.conflicts.length || settled.unknown.length || !settled.findings.length) return 'Resolve both independent reviews, all conflicts and all unknown findings before human final approval.';
    if (isParticipant(device,principal.actorId)) return 'The final reviewer must be distinct from both initial reviewers and the evidence author.';
  }
  if (action==='createReport') {
    if (!currentApproval(device)) return 'Explicit human final approval is required before creating a report.';
    if (currentReport(device)) return 'A current immutable report already exists.';
  }
  if (action==='deliver') {
    if (!currentReport(device)) return 'Create a current approved report before delivery.';
    if (currentDelivery(device)) return 'This phone has already been delivered against its current report.';
  }
  return null;
}
function event(device,action,principal,details={}) { device.history.push({id:ident('event'),action,actorId:principal.actorId,createdAt:nowIso(),...details}); }
function deviceById(state,id) { const found=state.devices.find(row=>row.id===id); if (!found) fail(404,'not-found','The phone was not found.'); return found; }
function validateUpstream(value) {
  if (!plain(value)) fail(400,'invalid-input','A structured upstream record is required.');
  for (const key of ['recordId','revision','acquisitionSessionId']) requireText(value[key],'Upstream '+key,200);
  if (!plain(value.functionalChecks) || !plain(value.physicalCheckRecords)) fail(400,'invalid-input','Upstream functionalChecks and physicalCheckRecords are required.');
  if (Object.keys(value).some(key=>/appearance|cosmetic|grade|alpha/i.test(key))) fail(400,'invalid-input','Do not include upstream appearance grades in the appearance-agent input.');
  for (const row of Object.values(value.functionalChecks)) if (!plain(row) || !['known','unknown','not-provided','not-applicable'].includes(row.status) || !Object.hasOwn(row,'value')) fail(400,'invalid-input','Each functional observation requires its original status and value.');
  return clone(value);
}
function importBatch(state,payload,principal) {
  if (!plain(payload) || !Array.isArray(payload.devices) || !payload.devices.length || payload.devices.length>100) fail(400,'invalid-input','An upstream batch must contain 1-100 device records.');
  const batchId=payload.batchId??ident('batch'); requireText(batchId,'Batch ID',200);
  if(payload.label!==undefined) requireText(payload.label,'Batch label',200);
  if (state.batches.some(row=>row.id===batchId)) fail(409,'duplicate-record','This batch already exists. Import a distinct batch or correct an existing upstream record.');
  const ids=new Set(state.devices.map(row=>row.id)),devices=[];
  const records=new Set(state.devices.flatMap(row=>row.upstreamHistory.map(item=>item.upstream.recordId)));
  const sessions=new Set(state.devices.flatMap(row=>row.upstreamHistory.map(item=>item.upstream.acquisitionSessionId)));
  for (const record of payload.devices) {
    if (!plain(record) || !plain(record.device)) fail(400,'invalid-input','Every upstream item requires device and upstream objects.');
    const info=record.device;
    if (info.platform!=='iOS' || info.manufacturer!=='Apple') fail(400,'invalid-input','Only Apple iOS phones are supported by this appearance workflow.');
    const id=info.id??ident('phone'); requireText(id,'Device ID',200); requireText(info.model,'Device model',200);
    if (ids.has(id)) fail(409,'duplicate-record','The upstream batch contains an existing or duplicate device ID.'); ids.add(id);
    const upstream=validateUpstream(record.upstream);
    if(upstream.sourceDeviceId!==undefined && upstream.sourceDeviceId!==id) fail(422,'incompatible-upstream','The upstream source identity does not match its containing phone.');
    if(records.has(upstream.recordId) || sessions.has(upstream.acquisitionSessionId)) fail(422,'incompatible-upstream','Each phone requires its own upstream record and acquisition-session identity.');
    records.add(upstream.recordId);sessions.add(upstream.acquisitionSessionId);
    const device={id,batchId,model:info.model,platform:'iOS',manufacturer:'Apple',hardwareParameters:clone(info.hardwareParameters??{}),deviceInput:clone(info),upstream,upstreamHistory:[{id:ident('upstream'),upstream:clone(upstream),actorId:principal.actorId,createdAt:nowIso()}],acquisitionSessionId:upstream.acquisitionSessionId,cycle:0,evidence:[],assessments:[],reviews:[],adjudications:[],approvals:[],reports:[],deliveries:[],history:[]};
    event(device,'importUpstream',principal,{origin:upstream.origin??'supplied-upstream'}); devices.push(device);
  }
  state.batches.push({id:batchId,label:payload.label??batchId,origin:payload.origin??'supplied-upstream',createdAt:nowIso(),actorId:principal.actorId});
  state.devices.push(...devices);
  return {batchId,deviceIds:devices.map(row=>row.id),message:'Imported '+devices.length+' upstream records. No appearance evidence, assessments or human decisions were created.'};
}
function decodeImage(body) {
  requireText(body.bytesBase64,'Original image bytes',12*1024*1024);
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/u.test(body.bytesBase64)) fail(400,'invalid-input','Image bytes must use canonical base64.');
  const bytes=Buffer.from(body.bytesBase64,'base64');
  if (!bytes.length || bytes.length>8*1024*1024 || bytes.toString('base64')!==body.bytesBase64) fail(413,'invalid-input','Each image must contain 1 byte to 8 MiB of original image data.');
  const valid=body.mimeType==='image/png'?bytes.length>=24 && bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) && bytes.toString('ascii',12,16)==='IHDR' && bytes.readUInt32BE(16)>0 && bytes.readUInt32BE(20)>0
    :body.mimeType==='image/jpeg'?bytes.length>=4 && bytes[0]===255 && bytes[1]===216 && bytes[2]===255 && bytes[bytes.length-2]===255 && bytes[bytes.length-1]===217
      :body.mimeType==='image/webp'?bytes.length>=16 && bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP':false;
  if (!valid) fail(400,'invalid-input','Upload an original PNG, JPEG or WebP image matching its declared MIME type.');
  return bytes;
}
function normalizeOpinion(row,original,device,{deferSupport=false}={}) {
  exactKeys(row,['findingId','decision','status','finding','rationale','evidenceIds','visibleBend'],['findingId','decision','rationale']);
  if (!['accept','revise','unknown'].includes(row.decision)) fail(400,'invalid-input','Review decision must be accept, revise or unknown.');
  const status=row.decision==='accept'?original.status:row.decision==='unknown'?'unknown':row.status;
  if (!STATUSES.includes(status)) fail(400,'invalid-input','A revised finding requires pass, fail or unknown.');
  const finding=row.decision==='revise'?requireText(row.finding,'Revised finding'):original.finding;
  const evidenceIds=row.evidenceIds??original.evidenceIds;
  if (!Array.isArray(evidenceIds) || new Set(evidenceIds).size!==evidenceIds.length || evidenceIds.some(id=>!activeEvidence(device).some(item=>item.id===id))) fail(400,'invalid-input','Review evidence must reference current originals from this phone.');
  const normalized={findingId:original.id,decision:row.decision,status,finding,rationale:requireText(row.rationale,'Finding rationale'),evidenceIds:[...evidenceIds],views:[...new Set(activeEvidence(device).filter(item=>evidenceIds.includes(item.id)).map(item=>item.view))]};
  if(original.area==='frame-bend') {normalized.visibleBend=row.visibleBend??original.visibleBend;if(!['yes','no','unknown'].includes(normalized.visibleBend)) fail(400,'invalid-input','The visible-bend observation must be yes, no or unknown.');}
  else if(row.visibleBend!==undefined) fail(400,'invalid-input','visibleBend belongs only to the frame-bend finding.');
  if(!deferSupport) {
    const problem=supportProblem({...original,...normalized},activeEvidence(device),device.upstream,currentAssessment(device)?.findings??[]);
    if(problem) fail(422,'unsupported-finding',problem);
  }
  return normalized;
}
function humanCandidateFindings(originals,opinions) {return originals.map(original=>({...original,...opinions.find(row=>row.findingId===original.id),id:original.id}));}
function requireSupportedCandidates(device,findings) {
  for(const row of [...findings.filter(item=>item.area!=='frame-bend'),...findings.filter(item=>item.area==='frame-bend')]) {
    const problem=supportProblem(row,activeEvidence(device),device.upstream,findings);
    if(problem) fail(422,'unsupported-finding',problem);
  }
}
const BODY_KEYS={
  importUpstream:['action','fixture','payload'],createBatch:['action','label'],addBatchMember:['action','batchId','deviceId'],uploadEvidence:['action','deviceId','view','fileName','mimeType','bytesBase64','note','predecessorId','evidenceKind'],requestEvidence:['action','deviceId','views','findingIds','rationale'],
  validateCarry:['action','deviceId','reviewId','findingIds'],carryOpinion:['action','deviceId','reviewId','findingIds','rationale'],
  assess:['action','deviceId'],submitReview:['action','deviceId','opinions','appearanceSummary','rationale'],adjudicate:['action','deviceId','resolutions','rationale'],
  approve:['action','deviceId','rationale'],createReport:['action','deviceId','rationale'],deliver:['action','deviceId','rationale'],reopen:['action','deviceId','rationale'],replaceUpstream:['action','deviceId','sourceDeviceId','upstream','rationale'],
};
export function createAppearanceService({db,env=process.env,connector}={}) {
  initializeAppearance(db);
  const model=createAppearanceModel({env,connector});
  const historicalSupport=new Map();
  function originalDependencies(device,assessment,finding) {
    if(assessment.findingDependencies?.[finding.id]) return assessment.findingDependencies[finding.id];
    // Existing immutable attempts may predate dependency metadata. Recover only
    // from their exact persisted reservation snapshot; never infer their old basis.
    if(!historicalSupport.has(assessment.id)) {
      let original=null;
      for(const row of db.prepare("SELECT state_json FROM galaxy_appearance_versions WHERE action='assess' ORDER BY revision ASC").all()) {
        const prior=JSON.parse(row.state_json).devices.find(item=>item.id===device.id);
        if(prior && appearanceBasis(prior)===assessment.basisHash && prior.assessments.some(item=>item.id===assessment.id && item.status==='pending' && item.basisHash===assessment.basisHash)) {original=prior;break;}
      }
      historicalSupport.set(assessment.id,original);
    }
    const original=historicalSupport.get(assessment.id);
    return original?findingDependencyBasis(original,finding):null;
  }
  function reviewDependencies(device,review,original,opinion) {
    if(review.findingDependencies?.[opinion.findingId]) return review.findingDependencies[opinion.findingId];
    const key='review:'+review.id;
    if(!historicalSupport.has(key)) {
      let stored=null;
      for(const row of db.prepare("SELECT state_json FROM galaxy_appearance_versions WHERE action='submitReview' ORDER BY revision ASC").all()) {
        const prior=JSON.parse(row.state_json).devices.find(item=>item.id===device.id);
        if(prior && appearanceBasis(prior)===review.basisHash && prior.reviews.some(item=>item.id===review.id && item.basisHash===review.basisHash)) {stored=prior;break;}
      }
      historicalSupport.set(key,stored);
    }
    const stored=historicalSupport.get(key);
    return stored?findingDependencyBasis(stored,{...original,...opinion}):null;
  }
  function carryCandidates(device,principal,body) {
    const source=device.reviews.find(row=>row.id===body.reviewId);
    if(!source || source.actorId!==principal.actorId) fail(403,'forbidden','Only the original author may validate or carry an earlier independent opinion.');
    const assessment=currentAssessment(device),prior=device.assessments.find(row=>row.id===source.assessmentId);
    if(source.assessmentId===assessment.id) fail(409,'action-blocked','The selected review is already attached to the current assessment.');
    if(!Array.isArray(body.findingIds) || !body.findingIds.length || body.findingIds.length>AREAS.length || new Set(body.findingIds).size!==body.findingIds.length || body.findingIds.some(id=>!source.opinions.some(row=>row.findingId===id))) fail(400,'invalid-input','Select distinct finding IDs from your own earlier review.');
    const candidates=body.findingIds.map(findingId=>{
      const opinion=source.opinions.find(row=>row.findingId===findingId),original=prior?.findings.find(row=>row.id===findingId),target=assessment.findings.find(row=>row.id===findingId);
      if(!original || !target || opinion.status==='unknown') return {findingId,eligible:false,reason:'Only a previously supported finding with an exact historical assessment can be carried.'};
      const comparison=compareFindingDependencies(reviewDependencies(device,source,original,opinion),findingDependencyBasis(device,{...target,...opinion}));
      if(!comparison.unchanged) return {findingId,eligible:false,reason:comparison.changes.join(' ')};
      try {
        // Preserve the earlier human conclusion explicitly. Reusing "accept"
        // would silently accept a potentially different new model proposal.
        const normalized=normalizeOpinion({findingId,decision:'revise',status:opinion.status,finding:opinion.finding,rationale:opinion.rationale,evidenceIds:opinion.evidenceIds,...(opinion.visibleBend?{visibleBend:opinion.visibleBend}:{})},target,device,{deferSupport:true});
        return {findingId,eligible:true,reason:'The original author can explicitly revalidate this opinion because its source, photographs and dependent upstream facts are unchanged.',opinion:normalized};
      } catch(error) {return {findingId,eligible:false,reason:error.message};}
    });
    const findings=humanCandidateFindings(assessment.findings,candidates.filter(row=>row.eligible).map(row=>row.opinion));
    for(const finding of [...findings.filter(row=>row.area!=='frame-bend'),...findings.filter(row=>row.area==='frame-bend')]) {
      const candidate=candidates.find(row=>row.findingId===finding.id && row.eligible);
      if(!candidate) continue;
      const problem=supportProblem(finding,activeEvidence(device),device.upstream,findings);
      if(problem) {candidate.eligible=false;candidate.reason=problem;delete candidate.opinion;finding.status='unknown';}
    }
    return candidates;
  }
  function changedBasisProjection(device) {
    const original=[...device.assessments].reverse().find(row=>row.status==='succeeded');
    const current=currentAssessment(device);
    if(!original || current?.id===original.id) return {retainedFindings:[],expiredFindings:[],changedBasis:null};
    const retainedFindings=[],expiredFindings=[],changes=[];
    for(const finding of original.findings) {
      const prior=originalDependencies(device,original,finding),now=findingDependencyBasis(device,finding),comparison=compareFindingDependencies(prior,now);
      const supported=finding.status!=='unknown' && !supportProblem(finding,activeEvidence(device),device.upstream,original.findings);
      const retained=comparison.unchanged && supported;
      const reasons=comparison.unchanged?(supported?['The referenced originals, source clauses and region-specific upstream facts are unchanged.']:['The previous observation was unknown or lacks sufficient current support.']):comparison.changes;
      const row={...clone(finding),current:false,retained,expired:!retained,originalAssessmentId:original.id,originalBasisHash:original.basisHash,originalSupportBasisHash:prior?.hash??null,currentSupportBasisHash:now.hash,reason:reasons.join(' '),changedDependencies:comparison.changes};
      (retained?retainedFindings:expiredFindings).push(row);
      if(!retained) changes.push({findingId:finding.id,area:finding.area,reasons});
    }
    return {retainedFindings,expiredFindings,changedBasis:{originalAssessmentId:original.id,originalBasisHash:original.basisHash,currentBasisHash:appearanceBasis(device),retainedAreas:retainedFindings.map(row=>row.area),expiredAreas:expiredFindings.map(row=>row.area),changes,
      message:'Supported observations remain visible on their original basis. A current complete assessment and new human reviews are required; no previous review, approval or report is automatically carried.'}};
  }
  function projection(principal) {
    enabled(principal); const snapshot=load(db);
    const capabilities=Object.fromEntries(Object.keys(ACTION_ROLES).map(action=>[action,roleAllowed(principal,action)]));
    const devices=snapshot.state.devices.map(device=>{
      const assessment=currentAssessment(device),reviews=currentReviews(device),open=reviews.length===2,settled=resolution(device);
      const evidence=activeEvidence(device),report=currentReport(device),approval=currentApproval(device);
      const permissions=Object.fromEntries(Object.keys(ACTION_ROLES).filter(action=>!['importUpstream','createBatch'].includes(action)).map(action=>[action,!guard(device,action,principal)]));
      const blockers=[...new Set(Object.keys(permissions).filter(action=>capabilities[action] && !permissions[action]).map(action=>guard(device,action,principal)))];
      const publicReviews=reviews.filter(row=>open || row.actorId===principal.actorId).map(clone);
      const operatesEvidence=(!principal.roles.includes(APPEARANCE_ROLES.administrator) && [APPEARANCE_ROLES.inspector,APPEARANCE_ROLES.senior,APPEARANCE_ROLES.reviewer].some(role=>principal.roles.includes(role))) || principal.roles.includes(APPEARANCE_ROLES.inspector) && evidenceAuthors(device).has(principal.actorId);
      const dependencies=changedBasisProjection(device);
      return {id:device.id,batchId:device.batchId,model:device.model,platform:device.platform,manufacturer:device.manufacturer,hardwareParameters:clone(device.hardwareParameters),deviceInput:clone(device.deviceInput),upstream:clone(device.upstream),upstreamHistory:clone(device.upstreamHistory),acquisitionSessionId:device.acquisitionSessionId,
        evidence:device.evidence.map(row=>({...clone(row),evidenceKind:row.evidenceKind??'device-photo',current:evidence.some(item=>item.id===row.id),url:'/api/appearance/evidence/'+encodeURIComponent(row.id)})),
        evidenceRequests:(device.evidenceRequests??[]).map(row=>open || row.actorId===principal.actorId || operatesEvidence?{...clone(row),status:requestStatus(device,row),rationaleDisclosure:'open'}:{id:row.id,requestedAt:row.requestedAt,status:requestStatus(device,row),rationaleDisclosure:'sealed'}),
        missingViews:VIEWS.filter(view=>!evidence.some(row=>row.view===view && (row.evidenceKind??'device-photo')==='device-photo')),assessment:assessment?clone(assessment):null,...dependencies,
        reviews:publicReviews,reviewCount:reviews.length,reviewDisclosure:open?'open':'sealed',adjudications:open?clone(currentAdjudications(device)):[],
        ownReviewHistory:device.reviews.filter(row=>row.actorId===principal.actorId).map(row=>({...clone(row),current:reviews.some(current=>current.id===row.id)})),
        carryValidations:(device.carryValidations??[]).filter(row=>row.actorId===principal.actorId).map(row=>({...clone(row),current:row.targetAssessmentId===assessment?.id && row.targetBasisHash===appearanceBasis(device)})),
        ownOpinionDrafts:(device.opinionDrafts??[]).filter(row=>row.actorId===principal.actorId).map(row=>({...clone(row),current:row.targetAssessmentId===assessment?.id && row.targetBasisHash===appearanceBasis(device)})),
        resolvedFindings:open?clone(settled.findings):[],conflicts:open?[...settled.conflicts]:[],unknownFindings:open?[...settled.unknown]:[],approval:approval?clone(approval):null,
        reports:device.reports.map(row=>{const {content,...metadata}=row;return {...clone(metadata),current:row.id===report?.id,contentAvailable:open,url:open?'/api/appearance/reports/'+encodeURIComponent(row.id):null};}),deliveries:device.deliveries.map(row=>{const {rationale,...metadata}=row;return {...clone(metadata),...(open || row.actorId===principal.actorId?{rationale}:{}),current:row.reportId===report?.id};}),
        status:statusOf(device),permissions,blockers,
        history:device.history.filter(row=>open || !['submitReview','adjudicate','approve','createReport','deliver','requestEvidence','validateCarry','carryOpinion'].includes(row.action) || row.actorId===principal.actorId).map(clone)};
    });
    const batches=snapshot.state.batches.map(row=>{ const phones=devices.filter(device=>device.batchId===row.id); const delivered=phones.filter(device=>device.status==='delivered').length; return {...clone(row),deviceIds:phones.map(device=>device.id),total:phones.length,delivered,pending:phones.length-delivered,status:!phones.length?'empty':delivered===phones.length?'delivered':delivered?'partially_delivered':'pending'}; });
    const visibleIds=new Set([principal.actorId]);
    for (const device of devices) for (const record of [...device.evidence,...device.reviews,...device.adjudications,...device.history,...device.reports,...device.deliveries,...(device.approval?[device.approval]:[])]) if(record.actorId) visibleIds.add(record.actorId);
    const identities={};
    for (const id of visibleIds) { const row=db.prepare('SELECT username FROM aisep_auth_users WHERE user_id=?').get(id);if(row) identities[id]={username:row.username,displayName:row.username}; }
    const username=identities[principal.actorId]?.username??principal.username??principal.actorId;
    return {schema:'galaxy-appearance/1',revision:snapshot.revision,principal:{actorId:principal.actorId,username,roles:[...principal.roles],capabilities},identities,model:{configured:model.identity.configured,providerId:model.identity.providerId,modelId:model.identity.modelId,reasoningEffort:model.identity.reasoningEffort},source:clone(SOURCE),devices,batches};
  }
  function receipt(principal,key) { return db.prepare('SELECT * FROM galaxy_appearance_receipts WHERE actor_id=? AND idempotency_key=?').get(principal.actorId,key); }
  function putReceipt(principal,key,hash,statusCode,body) { db.prepare('INSERT INTO galaxy_appearance_receipts VALUES(?,?,?,?,?) ON CONFLICT(actor_id,idempotency_key) DO UPDATE SET status_code=excluded.status_code,response_json=excluded.response_json').run(principal.actorId,key,hash,statusCode,canonicalJson(body)); }
  async function command(principal,body,{expectedRevision,idempotencyKey,recheck}={}) {
    enabled(principal); if (!plain(body) || !Object.hasOwn(BODY_KEYS,body.action)) fail(400,'invalid-input','An appearance action is required.');
    exactKeys(body,BODY_KEYS[body.action],['importUpstream','createBatch'].includes(body.action)?['action']:['action','deviceId']); requireRole(principal,body.action);
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision<0) fail(400,'invalid-input','If-Match must contain the current appearance revision.');
    requireText(idempotencyKey,'Idempotency-Key',200);
    const payloadHash=sha256(canonicalJson({body,expectedRevision}));
    const result=withinTransaction(db,()=>{
      if(typeof recheck==='function') {
        const authority=recheck();
        if(!authority || authority.actorId!==principal.actorId || canonicalJson([...authority.roles].sort())!==canonicalJson([...principal.roles].sort())) fail(401,'unauthenticated','The authenticated authority changed before the operation could be recorded.');
      }
      const existing=receipt(principal,idempotencyKey);
      if (existing) { if (existing.payload_hash!==payloadHash) fail(409,'idempotency-conflict','This idempotency key has already been used with another request.',load(db).revision); return {statusCode:existing.status_code,body:JSON.parse(existing.response_json),replay:true}; }
      const snapshot=load(db);
      if (snapshot.revision!==expectedRevision) fail(409,'stale-revision','The appearance workspace changed. Refresh and retry.',snapshot.revision);
      let extra={},statusCode=200,pending=null;
      if (body.action==='importUpstream') {
        if (!(body.fixture==='sample' && !Object.hasOwn(body,'payload')) && !(Object.hasOwn(body,'payload') && !Object.hasOwn(body,'fixture'))) fail(400,'invalid-input','Choose the sample fixture or provide one upstream batch payload.');
        const payload=body.fixture==='sample'?JSON.parse(fs.readFileSync(fileURLToPath(new URL('./appearance-fixtures.json',import.meta.url)),'utf8')):body.payload;
        extra=importBatch(snapshot.state,payload,principal);
      } else if(body.action==='createBatch') {
        const batch={id:ident('batch'),label:requireText(body.label,'Batch label',200),origin:'manual',actorId:principal.actorId,createdAt:nowIso()};
        snapshot.state.batches.push(batch);extra={batchId:batch.id,message:'Created an empty intake batch.'};
      } else {
        const device=deviceById(snapshot.state,body.deviceId),problem=guard(device,body.action,principal);
        if (problem) fail(409,'action-blocked',problem,snapshot.revision);
        if(body.action==='addBatchMember') {
          requireText(body.batchId,'Batch ID',200);const batch=snapshot.state.batches.find(row=>row.id===body.batchId);
          if(!batch) fail(404,'not-found','The destination batch was not found.');
          if(device.batchId===batch.id) fail(409,'duplicate-record','This phone already belongs to the selected batch.');
          const previousBatchId=device.batchId;device.batchId=batch.id;extra={batchId:batch.id,previousBatchId};
          event(device,'batchMembershipChanged',principal,{previousBatchId,batchId:batch.id});
        } else if (body.action==='uploadEvidence') {
          if (!VIEWS.includes(body.view)) fail(400,'invalid-input','The appearance view must be front, back, edges or lit.');
          const evidenceKind=body.evidenceKind??'device-photo';if(!EVIDENCE_KINDS.includes(evidenceKind)) fail(400,'invalid-input','Evidence kind must be device-photo, source-standard-illustration or test-placeholder.');
          const bytes=decodeImage(body); requireText(body.fileName,'Original file name',255);
          if (body.note!==undefined && (typeof body.note!=='string' || body.note.length>4000)) fail(400,'invalid-input','The evidence note must be at most 4000 characters.');
          if (body.predecessorId && !activeEvidence(device).some(row=>row.id===body.predecessorId && row.view===body.view)) fail(422,'incompatible-evidence','A predecessor must be the current same-view evidence for this phone.');
          const evidence={id:ident('photo'),view:body.view,evidenceKind,fileName:body.fileName,mimeType:body.mimeType,sha256:sha256(bytes),byteLength:bytes.length,note:body.note??'',actorId:principal.actorId,createdAt:nowIso(),acquisitionSessionId:device.acquisitionSessionId,predecessorId:body.predecessorId??null};
          db.prepare('INSERT INTO galaxy_appearance_evidence VALUES(?,?,?,?,?)').run(evidence.id,device.id,evidence.sha256,evidence.mimeType,bytes);device.evidence.push(evidence); extra={evidenceId:evidence.id};
        } else if(body.action==='requestEvidence') {
          if(!Array.isArray(body.views) || !body.views.length || body.views.length>VIEWS.length || new Set(body.views).size!==body.views.length || body.views.some(view=>!VIEWS.includes(view))) fail(400,'invalid-input','Select one or more distinct appearance views for new original photographs.');
          const assessment=currentAssessment(device),findingIds=body.findingIds??[];
          if(!Array.isArray(findingIds) || new Set(findingIds).size!==findingIds.length || findingIds.some(id=>!assessment?.findings.some(row=>row.id===id))) fail(400,'invalid-input','Requested findings must belong to the current assessment.');
          const request={id:ident('evidence_request'),actorId:principal.actorId,requestedAt:nowIso(),assessmentId:assessment?.id??null,basisHash:appearanceBasis(device),acquisitionSessionId:device.acquisitionSessionId,upstreamHistoryLength:device.upstreamHistory.length,views:[...body.views],findingIds:[...findingIds],existingEvidenceIds:activeEvidence(device).map(row=>row.id),existingEvidenceHashes:[...new Set(activeEvidence(device).map(row=>row.sha256))],rationale:requireText(body.rationale,'Evidence request reason')};
          (device.evidenceRequests??=[]).push(request);extra={requestId:request.id,message:'The original-evidence request was recorded. New photographs still require a current assessment and independent human reviews.'};
        } else if (body.action==='assess') {
          const id=ident('assessment'),basisHash=appearanceBasis(device);
          const assessment={id,status:'pending',basisHash,findings:[],createdAt:nowIso(),actorId:principal.actorId,failure:null};device.assessments.push(assessment);
          const evidence=activeEvidence(device).map(row=>{const stored=db.prepare('SELECT original_bytes FROM galaxy_appearance_evidence WHERE id=?').get(row.id);const bytes=Buffer.from(stored.original_bytes);if(sha256(bytes)!==row.sha256) fail(500,'evidence-integrity','Stored original image integrity verification failed.');return {...clone(row),bytes};});
          assessment.inputEvidenceIds=evidence.slice(-8).map(row=>row.id);
          pending={assessmentId:id,deviceId:device.id,basisHash,device:clone(device),evidence};statusCode=202;extra={assessmentId:id,message:'The appearance assessment is running.'};
        } else if(['validateCarry','carryOpinion'].includes(body.action)) {
          const assessment=currentAssessment(device),findings=carryCandidates(device,principal,body);
          if(body.action==='validateCarry') {
            const validation={id:ident('carry_validation'),actorId:principal.actorId,sourceReviewId:body.reviewId,targetAssessmentId:assessment.id,targetBasisHash:assessment.basisHash,findings:findings.map(({opinion,...row})=>row),createdAt:nowIso()};
            (device.carryValidations??=[]).push(validation);extra={validationId:validation.id,findings:clone(validation.findings)};
          } else {
            if(findings.some(row=>!row.eligible)) fail(422,'unsupported-carry','One or more selected opinions depend on changed or unsupported evidence. Recheck those findings explicitly.');
            const opinions=findings.map(row=>{const {views,...opinion}=row.opinion;return opinion;});
            const draft={id:ident('opinion_draft'),actorId:principal.actorId,sourceReviewId:body.reviewId,targetAssessmentId:assessment.id,targetBasisHash:assessment.basisHash,opinions,rationale:requireText(body.rationale,'Opinion carry rationale'),createdAt:nowIso()};
            (device.opinionDrafts??=[]).push(draft);extra={carryId:draft.id,opinions:clone(opinions),message:'Your earlier supported opinions were copied into a private draft. Submit a complete current review after checking every finding.'};
          }
        } else if (body.action==='submitReview') {
          const assessment=currentAssessment(device);
          if (!Array.isArray(body.opinions) || body.opinions.length!==AREAS.length || new Set(body.opinions.map(row=>row?.findingId)).size!==AREAS.length) fail(400,'invalid-input','Submit one decision and rationale for every current appearance finding.');
          if (body.appearanceSummary!==undefined && (typeof body.appearanceSummary!=='string' || body.appearanceSummary.length>4000)) fail(400,'invalid-input','The appearance summary must be at most 4000 characters.');
          const opinions=assessment.findings.map(original=>{const row=body.opinions.find(item=>item?.findingId===original.id);if(!row) fail(400,'invalid-input','A finding is missing from the independent review.');return normalizeOpinion(row,original,device,{deferSupport:true});});
          requireSupportedCandidates(device,humanCandidateFindings(assessment.findings,opinions));
          const drafts=(device.opinionDrafts??[]).filter(row=>row.actorId===principal.actorId && row.targetAssessmentId===assessment.id && row.targetBasisHash===assessment.basisHash);
          const carriedFrom=opinions.flatMap(opinion=>{
            const original=assessment.findings.find(row=>row.id===opinion.findingId);
            const draft=[...drafts].reverse().find(row=>row.opinions.some(prior=>prior.findingId===opinion.findingId && canonicalJson(normalizeOpinion(prior,original,device,{deferSupport:true}))===canonicalJson(opinion)));
            return draft?[{findingId:opinion.findingId,reviewId:draft.sourceReviewId,carryId:draft.id}]:[];
          });
          device.reviews.push({id:ident('review'),actorId:principal.actorId,assessmentId:assessment.id,basisHash:assessment.basisHash,opinions,carriedFrom,findingDependencies:Object.fromEntries(opinions.map(opinion=>[opinion.findingId,findingDependencyBasis(device,{...assessment.findings.find(row=>row.id===opinion.findingId),...opinion})])),appearanceSummary:body.appearanceSummary??'',rationale:requireText(body.rationale,'Review rationale'),createdAt:nowIso()});
        } else if (body.action==='adjudicate') {
          const assessment=currentAssessment(device),conflicts=resolution(device).conflicts;
          if (!Array.isArray(body.resolutions) || body.resolutions.length!==conflicts.length || new Set(body.resolutions.map(row=>row?.findingId)).size!==conflicts.length) fail(400,'invalid-input','Resolve each current conflicting finding exactly once.');
          const resolutions=body.resolutions.map(row=>{
            exactKeys(row,['findingId','status','finding','rationale','evidenceIds','visibleBend'],['findingId','status','rationale']);
            if (!conflicts.includes(row.findingId) || !STATUSES.includes(row.status)) fail(400,'invalid-input','The adjudication targets an unknown or nonconflicting finding.');
            const original=assessment.findings.find(item=>item.id===row.findingId);
            const normalized=normalizeOpinion({findingId:original.id,decision:'revise',status:row.status,finding:row.finding??original.finding,rationale:row.rationale,evidenceIds:row.evidenceIds??original.evidenceIds,...(row.visibleBend?{visibleBend:row.visibleBend}:{})},original,device,{deferSupport:true});
            return {...normalized,decidedBy:'senior-adjudication'};
          });
          requireSupportedCandidates(device,humanCandidateFindings(resolution(device,{validateSupport:false}).findings,resolutions));
          device.adjudications.push({id:ident('adjudication'),actorId:principal.actorId,assessmentId:assessment.id,basisHash:assessment.basisHash,resolutions,rationale:requireText(body.rationale,'Adjudication rationale'),createdAt:nowIso()});
        } else if (body.action==='approve') {
          const assessment=currentAssessment(device);device.approvals.push({id:ident('approval'),actorId:principal.actorId,assessmentId:assessment.id,basisHash:assessment.basisHash,rationale:requireText(body.rationale,'Human final approval rationale'),createdAt:nowIso()});
        } else if (body.action==='createReport') {
          const approval=currentApproval(device),settled=resolution(device),reviewIds=currentReviews(device).map(row=>row.id);
          const content={schema:'galaxy-appearance-report/1',deviceId:device.id,model:device.model,platform:device.platform,batchId:device.batchId,scope:SOURCE.scope,source:clone(SOURCE),basisHash:appearanceBasis(device),acquisitionSessionId:device.acquisitionSessionId,upstreamRecordId:device.upstream.recordId,upstreamRevision:device.upstream.revision,upstreamSha256:sha256(canonicalJson(device.upstream)),inputOrigin:device.upstream.origin??'supplied-upstream',
            suppliedContext:{hardwareParameters:clone(device.hardwareParameters),upstream:clone(device.upstream),deviceInput:clone(device.deviceInput)},reviews:clone(currentReviews(device)),adjudications:clone(currentAdjudications(device)),
            findings:clone(settled.findings),appearanceSummary:settled.findings.some(row=>row.status==='fail')?'Appearance criteria failed in one or more confirmed findings.':'Recorded findings meet the adopted appearance criteria within the available evidence.',evidence:activeEvidence(device).map(({id,sha256,view,actorId})=>({id,sha256,view,actorId})),reviewIds,adjudicationIds:currentAdjudications(device).map(row=>row.id),approval:clone(approval),createdAt:nowIso()};
          const contentJson=canonicalJson(content),report={id:ident('report'),basisHash:appearanceBasis(device),approvalId:approval.id,actorId:principal.actorId,createdAt:nowIso(),content,contentSha256:sha256(contentJson)};device.reports.push(report);extra={reportId:report.id};
        } else if (body.action==='deliver') {
          const report=currentReport(device);device.deliveries.push({id:ident('delivery'),reportId:report.id,basisHash:report.basisHash,actorId:principal.actorId,createdAt:nowIso(),rationale:requireText(body.rationale,'Delivery rationale')});extra={reportId:report.id};
        } else if (body.action==='reopen') {
          requireText(body.rationale,'Reopen reason');device.cycle++;extra={message:'Reopened this phone. Previous assessments, reviews, approvals, reports and deliveries are retained as history and cannot authorize the new cycle.'};
        } else if (body.action==='replaceUpstream') {
          const upstream=validateUpstream(body.upstream);requireText(body.rationale,'Correction reason');
          if(body.sourceDeviceId!==device.id || upstream.sourceDeviceId!==undefined && upstream.sourceDeviceId!==device.id) fail(422,'incompatible-upstream','The correction must explicitly identify this same phone.');
          if(snapshot.state.devices.some(other=>other.id!==device.id && other.upstreamHistory.some(row=>row.upstream.recordId===upstream.recordId || row.upstream.acquisitionSessionId===upstream.acquisitionSessionId))) fail(422,'incompatible-upstream','This upstream record or acquisition session belongs to another phone.');
          if(upstream.recordId!==device.upstream.recordId && (upstream.previousRecordId!==device.upstream.recordId || upstream.acquisitionSessionId!==device.acquisitionSessionId && upstream.previousAcquisitionSessionId!==device.acquisitionSessionId)) fail(422,'incompatible-upstream','A replacement upstream record must retain this phone\'s previous record and acquisition-session lineage.');
          if (device.upstreamHistory.some(row=>row.upstream.recordId===upstream.recordId && row.upstream.revision===upstream.revision)) fail(409,'duplicate-record','An upstream record revision is immutable. Supply a new revision for the correction.');
          device.upstream=upstream;device.acquisitionSessionId=upstream.acquisitionSessionId;device.upstreamHistory.push({id:ident('upstream'),upstream:clone(upstream),actorId:principal.actorId,createdAt:nowIso()});device.cycle++;
          // A changed acquisition session cannot reuse photographs from the old session.
          if (device.evidence.some(row=>row.acquisitionSessionId!==device.acquisitionSessionId)) device.evidence.forEach(row=>{if(row.acquisitionSessionId!==device.acquisitionSessionId) row.obsoleteSession=true;});
        }
        event(device,body.action,principal,{...(body.rationale?{rationale:body.rationale}:{}),basisHash:appearanceBasis(device)});
      }
      const revision=save(db,snapshot,principal,body.action),response={status:statusCode===202?'pending':'allowed',action:body.action,revision,...(body.deviceId?{deviceId:body.deviceId}:{}),message:'The '+body.action+' operation was recorded.',...extra};
      putReceipt(principal,idempotencyKey,payloadHash,statusCode,response);
      return {statusCode,body:response,pending};
    });
    if (!result.pending) return result;
    const pending=result.pending;
    const observed=await model.observe({device:pending.device,evidence:pending.evidence});
    return withinTransaction(db,()=>{
      const snapshot=load(db),device=deviceById(snapshot.state,pending.deviceId),assessment=device.assessments.find(row=>row.id===pending.assessmentId);
      let authority=null;try{authority=typeof recheck==='function'?recheck():principal;}catch{}
      const sameAuthority=authority?.actorId===principal.actorId && canonicalJson([...(authority?.roles??[])].sort())===canonicalJson([...principal.roles].sort());
      const stale=!sameAuthority || appearanceBasis(device)!==pending.basisHash || currentAssessment(device)?.id!==assessment.id;
      Object.assign(assessment,stale?{status:'stale',findings:[],failure:{code:'STALE_ASSESSMENT',message:'The phone inputs or authenticated authority changed while the model was running.'}}:observed,{completedAt:nowIso()});
      if(!stale && observed.status==='succeeded') assessment.findingDependencies=Object.fromEntries(assessment.findings.map(finding=>[finding.id,findingDependencyBasis(pending.device,finding)]));
      const revision=save(db,snapshot,principal,'assessment-completed');
      const response={status:stale?'stale':observed.status==='succeeded'?'allowed':observed.status,action:'assess',revision,deviceId:device.id,assessmentId:assessment.id,message:stale?'The stale model result was retained without applying findings.':observed.status==='succeeded'?'The appearance proposal is ready for independent review.':observed.failure.message};
      putReceipt(principal,idempotencyKey,payloadHash,200,response);
      return {statusCode:200,body:response};
    });
  }
  function readEvidence(principal,id) {
    enabled(principal);if(![APPEARANCE_ROLES.inspector,APPEARANCE_ROLES.administrator,APPEARANCE_ROLES.senior,APPEARANCE_ROLES.reviewer].some(role=>principal.roles.includes(role))) fail(403,'forbidden','Your role cannot read original appearance photographs.');
    const snapshot=load(db);const device=snapshot.state.devices.find(row=>row.evidence.some(item=>item.id===id));
    if (!device) fail(404,'not-found','The appearance evidence was not found.');
    const metadata=device.evidence.find(row=>row.id===id),stored=db.prepare('SELECT original_bytes FROM galaxy_appearance_evidence WHERE id=?').get(id),bytes=Buffer.from(stored.original_bytes);
    if (sha256(bytes)!==metadata.sha256) fail(500,'evidence-integrity','Stored original image integrity verification failed.');
    return {metadata:clone(metadata),bytes};
  }
  function readReport(principal,id) {
    enabled(principal);const snapshot=load(db);const device=snapshot.state.devices.find(row=>row.reports.some(item=>item.id===id));
    if (!device) fail(404,'not-found','The appearance report was not found.');
    if(currentReviews(device).length!==2) fail(403,'pending-review','Complete both current independent reviews before opening historical report content. Report identity and content hash remain available.');
    const report=device.reports.find(row=>row.id===id),bytes=Buffer.from(canonicalJson(report.content));
    if (sha256(bytes)!==report.contentSha256) fail(500,'report-integrity','Stored report integrity verification failed.');
    return {report:clone(report),bytes,current:currentReport(device)?.id===id};
  }
  return {projection,command,readEvidence,readReport,modelIdentity:model.identity};
}
