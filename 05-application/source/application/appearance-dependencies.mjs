// Server-owned dependencies preserve supported observations, never human authorization.
import {canonicalJson,sha256} from './database.mjs';
import {SOURCE} from './appearance-model.mjs';

const DEPENDENCIES=Object.freeze({
  'front-glass':{views:['front'],facts:[]},
  'back-glass':{views:['back'],facts:[]},
  'camera-cover':{views:['back'],facts:[]},
  buttons:{views:['edges'],facts:[]},
  'housing-separation':{views:['edges'],facts:['physicalCheckRecords.simToolCanEnterSeam']},
  'display-appearance':{views:['lit'],facts:['functionalChecks.displayIlluminates','physicalCheckRecords.defectSizeRelativeToPinkyTool']},
  // The source bend exemption consumes power, LCD and both glass conditions.
  // Until the model declares an exemption-free observation, retain the conservative coupling.
  'frame-bend':{views:['front','back','edges','lit'],facts:['functionalChecks.powersOn','functionalChecks.displayIlluminates','physicalCheckRecords.defectSizeRelativeToPinkyTool']},
});
function activeEvidence(device) { return device.evidence.filter(row=>!row.obsoleteSession && row.acquisitionSessionId===device.acquisitionSessionId && !device.evidence.some(other=>other.predecessorId===row.id)); }
function acquisitionEpoch(device) {
  let previous=null,epoch=0;
  for(const row of device.upstreamHistory??[]) { const session=row.upstream?.acquisitionSessionId;if(previous!==null && session!==previous) epoch++;previous=session; }
  return epoch;
}
export function findingDependencyBasis(device,finding) {
  const policy=DEPENDENCIES[finding.area];
  const photos=activeEvidence(device);
  const relevant=photos.filter(row=>policy.views.includes(row.view) || finding.evidenceIds.includes(row.id));
  const facts=Object.fromEntries(policy.facts.map(key=>{const [group,name]=key.split('.');return [key,device.upstream?.[group]?.[name]??null];}));
  const clauses=finding.sourceRefs.map(id=>{const row=SOURCE.clauses.find(item=>item.sourceId===id);return row?{sourceId:id,sha256:row.sha256}:{sourceId:id,sha256:null};}).sort((a,b)=>a.sourceId.localeCompare(b.sourceId));
  const value={deviceId:device.id,platform:device.platform,model:device.model,acquisitionSessionId:device.acquisitionSessionId,acquisitionEpoch:acquisitionEpoch(device),sourcePdfSha256:SOURCE.pdfSha256,clauses,
    views:[...policy.views],facts,evidence:relevant.map(row=>({id:row.id,sha256:row.sha256,view:row.view,acquisitionSessionId:row.acquisitionSessionId})).sort((a,b)=>a.id.localeCompare(b.id)),
    referencedEvidenceIds:[...finding.evidenceIds].sort()};
  return {hash:sha256(canonicalJson(value)),value};
}
export function compareFindingDependencies(previous,current) {
  if(!previous) return {unchanged:false,changes:['No exact historical support snapshot is available.']};
  const changes=[];
  for(const [key,label] of Object.entries({deviceId:'Device identity',platform:'Device platform',model:'Device model',acquisitionSessionId:'Acquisition session',acquisitionEpoch:'Acquisition-session lineage',sourcePdfSha256:'Source PDF',clauses:'Source clauses',evidence:'Appearance photographs'})) {
    if(canonicalJson(previous.value[key])!==canonicalJson(current.value[key])) changes.push(label+' changed.');
  }
  for(const key of new Set([...Object.keys(previous.value.facts??{}),...Object.keys(current.value.facts??{})])) if(canonicalJson(previous.value.facts?.[key]??null)!==canonicalJson(current.value.facts?.[key]??null)) changes.push('Upstream '+key+' changed.');
  return {unchanged:previous.hash===current.hash,changes:changes.length?changes:previous.hash===current.hash?[]:['The recorded observation dependencies changed.']};
}
