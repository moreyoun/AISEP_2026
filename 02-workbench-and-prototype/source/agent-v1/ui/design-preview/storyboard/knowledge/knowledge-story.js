import {knowledgeStory} from './knowledge-source.js';
import {createKnowledgeState, runKnowledgeChecks, editKnowledgeDraft, publishKnowledgeDraft} from './knowledge-model.js';
import {renderLibraryStage, renderSourcePublication} from './knowledge-library-view.js';
import {runSourceChecks, publishSourceEntry} from './knowledge-source-state.js';
import {renderProjectStage} from './knowledge-project-view.js';
import {renderKnowledgeShell} from './knowledge-shell-view.js';
import {domainSourceFiles} from './knowledge-home-view.js';
import {engineeringSeed, sourceSeed, maintenanceKey} from './knowledge-maintenance-data.js';
import {createMaintenanceRecord, saveMaintenanceDraft, checkMaintenanceDraft, publishMaintenanceDraft, archiveMaintenanceRecord} from './knowledge-maintenance-model.js';
import {renderMaintenanceEditor, renderUploadDialog, updateUploadSelection} from './knowledge-maintenance-view.js';
import {saveOriginalPdf, readOriginalPdfs, clearOriginalPdfs} from './knowledge-file-store.js';
import {prepareSuggestedDraft, mergeSuggestedDraft, hasExactSuggestedChanges} from './knowledge-maintenance-flow.js';

const stage = Number(document.body.dataset.stage);
const storageKey = 'aisep-knowledge-story-preview-20261128-v1';
let state = {...createKnowledgeState(), sourceChecks:[], sourceCheckedIdentity:null, sourcePublication:null, selectedEntry:knowledgeStory.catalog[0]?.id, catalogQuery:'', catalogType:'all'};
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) state = {...state,...saved};
} catch {}
const parameters = new URL(location.href).searchParams;
const requestedSection = parameters.get('section');
state.librarySection = ['engineering','sources','projects'].includes(requestedSection) ? requestedSection : 'home';
state.domainSourceId = state.librarySection === 'sources' ? parameters.get('source') : null;
state.sourceView = parameters.get('view') || 'source';
if (parameters.has('entry')) state.selectedEntry = parameters.get('entry');
state.maintenance = state.maintenance && typeof state.maintenance.records === 'object' ? state.maintenance : {records:{}};
state.uploadedSources = Array.isArray(state.uploadedSources) ? state.uploadedSources : [];
state.sourceObjectUrls = {};
let noteDraft = state.draftNote || '';
let noticeTimer;
let editorContext;
let replacingSourceId = null;
let uploading = false;
let resetting = false;

function save() {
  const {sourceObjectUrls,...persisted} = state;
  try { localStorage.setItem(storageKey,JSON.stringify(persisted)); return true; }
  catch { notice('Browser storage is unavailable. Changes remain in this page until you leave.'); return false; }
}
function notice(message) {
  const target = document.getElementById('notice');
  target.textContent = message;
  target.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {target.hidden = true;},6500);
}
function render(resetCatalogScroll = false) {
  const target = document.getElementById('knowledge-content');
  const scroller = document.querySelector('.ks-main');
  const scrollTop = scroller.scrollTop;
  const listScrollTop = target.querySelector('.ks-entry-list')?.scrollTop || 0;
  const focused = document.activeElement?.dataset.action;
  const focusedEntry = document.activeElement?.dataset.id;
  target.innerHTML = stage === 10 ? renderMaintenanceEditor(knowledgeStory,state,editorContext) : stage <= 4 ? renderLibraryStage(stage,knowledgeStory,state) : renderProjectStage(stage,knowledgeStory,state);
  if (stage === 8) target.insertAdjacentHTML('beforeend',renderSourcePublication(knowledgeStory,state));
  scroller.scrollTop = scrollTop;
  const catalogList = target.querySelector('.ks-entry-list');
  if (catalogList) catalogList.scrollTop = resetCatalogScroll ? 0 : listScrollTop;
  if (focused === 'catalog-search' || focused === 'project-search') target.querySelector(`[data-action="${focused}"]`)?.focus({preventScroll:true});
  if (focused === 'select-entry') [...target.querySelectorAll('[data-action="select-entry"]')].find(entry => entry.dataset.id === focusedEntry)?.focus({preventScroll:true});
  if (focused === 'catalog-filter') target.querySelector('[data-action="catalog-filter"]')?.focus({preventScroll:true});
}

function initializeEditor() {
  const kind = parameters.get('kind') === 'source' ? 'source' : 'engineering';
  let id = parameters.get('id');
  const isNew = kind === 'engineering' && parameters.get('new') === '1';
  if (!id && isNew) {
    id = `knowledge.${crypto.randomUUID()}`;
    const url = new URL(location.href); url.searchParams.set('id',id); history.replaceState(null,'',url);
  }
  const entry = (knowledgeStory.globalCatalog || []).find(item => item.id === id);
  const seed = kind === 'source' ? sourceSeed(knowledgeStory,state,id) : entry ? engineeringSeed(entry) : isNew ? engineeringSeed() : null;
  let record = state.maintenance.records[maintenanceKey(kind,id)];
  if (!record && seed) record = createMaintenanceRecord(kind,id,seed,{isNew});
  if (!record) {editorContext={kind,id,record:null};return;}
  const suggestion = parameters.get('suggestion') === 'galaxy' && id === knowledgeStory.candidate.targetKnowledgeId && kind === 'engineering';
  const prepared=suggestion ? prepareSuggestedDraft(record,knowledgeStory.candidate) : {record,deferred:false};
  record=prepared.record;
  state.maintenance.records[maintenanceKey(kind,id)] = record;
  editorContext={kind,id,record,suggestion,suggestionDeferred:prepared.deferred,view:['edit','review','history'].includes(parameters.get('view')) ? parameters.get('view') : suggestion && !prepared.deferred ? 'review' : 'edit',errors:{},inputDraft:structuredClone(record.draft)};
  refreshSuggestionIdentity();
  save();
}
function refreshSuggestionIdentity() {
  if (!editorContext?.record) return;
  editorContext.exactSuggestion = Boolean(editorContext.suggestion && hasExactSuggestedChanges(editorContext.record,knowledgeStory.candidate));
}
function updateEditor(result) {
  editorContext.record=result.record;
  editorContext.errors=result.errors || {};
  if (result.ok) editorContext.inputDraft=structuredClone(result.record.draft);
  state.maintenance.records[maintenanceKey(editorContext.kind,editorContext.id)]=result.record;
  refreshSuggestionIdentity();
  const persisted=save();
  return result.ok && persisted;
}
function captureEditor() {
  if (!editorContext?.record || editorContext.view !== 'edit') return true;
  const content={...editorContext.record.draft,...editorContext.inputDraft};
  const result=saveMaintenanceDraft(editorContext.record,content);
  const saved=updateEditor(result);
  if (!saved) {render();if(!result.ok)notice(result.message);}
  return saved;
}
function switchMaintenanceView(view) {
  if (!captureEditor()) return;
  editorContext.view=view;render();
  document.querySelector('.ks-main').scrollTop=0;
}
function runMaintenanceOperation(operation) {
  if (!captureEditor()) return;
  const result=operation(editorContext.record);const persisted=updateEditor(result);
  if (result.code === 'VERSION_SAVED') editorContext.view='history';
  render();if(persisted || !result.ok)notice(result.message);
}
function archiveEntry(control) {
  const {kind,id}=control.dataset;
  const key=maintenanceKey(kind,id);
  let record=state.maintenance.records[key];
  if (!record) {
    const entry=knowledgeStory.globalCatalog.find(item => item.id === id);
    if (!entry) return;
    record=createMaintenanceRecord(kind,id,engineeringSeed(entry));
  }
  const result=archiveMaintenanceRecord(record,!record.archived);
  state.maintenance.records[key]=result.record;const persisted=save();render();if(persisted)notice(result.message);
}

async function hydratePdfs() {
  try {
    const originals=await readOriginalPdfs();
    if (resetting) return;
    for (const original of originals) {
      if (!original.source || !(original.file instanceof Blob)) continue;
      if (!state.uploadedSources.some(item => item.id === original.id)) state.uploadedSources.push(original.source);
      if (!state.sourceObjectUrls[original.id]) state.sourceObjectUrls[original.id]=URL.createObjectURL(original.file);
    }
    if (originals.length) {
      if (stage === 10 && !editorContext?.record) initializeEditor();
      save();render();
    }
  } catch (error) {
    if (state.uploadedSources.length) notice(error.message);
  }
}
function openUpload(control) {
  replacingSourceId=control.dataset.replacesId || null;
  const dialog=document.getElementById('upload-source-dialog');
  document.getElementById('upload-source-heading').textContent=replacingSourceId ? 'Add source revision' : 'Upload PDF';
  document.getElementById('upload-error').hidden=true;
  dialog.showModal();
}
async function uploadSource(event) {
  event.preventDefault();
  if (uploading) return;
  const form=event.target;
  const file=document.getElementById('upload-pdf').files[0];
  const errorTarget=document.getElementById('upload-error');
  const button=form.querySelector('[type="submit"]');
  const cancel=form.querySelector('[data-action="close-upload"]');
  uploading=true;button.disabled=true;cancel.disabled=true;
  try {
    const pages=Number(form.elements.pages.value);
    const title=form.elements.title.value.trim();
    if (!file || !title || !Number.isInteger(pages) || pages < 1 || pages > 100000) throw new Error('Choose a PDF, enter its title and record the page count.');
    const bytes=await file.arrayBuffer();
    if (!new TextDecoder('ascii').decode(bytes.slice(0,1024)).includes('%PDF-')) throw new Error('Choose a valid PDF file.');
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    const sha256=[...new Uint8Array(digest)].map(value => value.toString(16).padStart(2,'0')).join('');
    const duplicate=[...domainSourceFiles,...state.uploadedSources].find(item => item.sha256 === sha256);
    if (duplicate) throw new Error(`This exact PDF is already retained as ${duplicate.title}. Open the existing source to maintain its interpretation.`);
    const source={id:`source.${crypto.randomUUID()}`,title,fileName:file.name,pages,sha256,uploadedAt:new Date().toISOString().slice(0,10),usage:'Uploaded source',description:replacingSourceId ? 'New source revision. The previous original is retained.' : 'Reference material supplied to Knowledge.',...(replacingSourceId ? {replacesId:replacingSourceId} : {})};
    await saveOriginalPdf(source,file);
    state.uploadedSources.push(source);save();
    location.href=`01-library.html?section=sources&source=${encodeURIComponent(source.id)}`;
  } catch (error) {errorTarget.textContent=error.message;errorTarget.hidden=false;}
  finally {uploading=false;button.disabled=false;cancel.disabled=false;}
}
function transition(result) {
  state = {...state,...result.state};
  save(); render(); notice(result.message);
}
document.addEventListener('click',event => {
  const control = event.target.closest('[data-action]');
  if (!control || control.disabled) return;
  switch(control.dataset.action) {
    case 'select-entry': state.selectedEntry = control.dataset.id; save(); render(); break;
    case 'toggle-archived': state.showArchived=!state.showArchived;save();render();break;
    case 'archive-entry': archiveEntry(control);break;
    case 'maintenance-view': switchMaintenanceView(control.dataset.view);break;
    case 'merge-suggestion': {
      if (!captureEditor()) break;
      const result=mergeSuggestedDraft(editorContext.record,knowledgeStory.candidate);
      const persisted=updateEditor(result);
      if(result.ok){editorContext.suggestionDeferred=false;editorContext.view='edit';}
      render();if(persisted || !result.ok)notice(result.message);break;
    }
    case 'maintenance-edit': switchMaintenanceView('edit');break;
    case 'maintenance-save': if(captureEditor()) notice('Draft saved in this browser.');break;
    case 'maintenance-review': if(captureEditor()) switchMaintenanceView('review');break;
    case 'maintenance-check': runMaintenanceOperation(checkMaintenanceDraft);break;
    case 'maintenance-publish': runMaintenanceOperation(publishMaintenanceDraft);break;
    case 'restore-version': {
      const record=editorContext.record;
      const content=control.dataset.version === '0' ? record.base?.content : record.published.find(snapshot => String(snapshot.version) === control.dataset.version)?.content;
      if (!content) break;
      const result=saveMaintenanceDraft(record,{...content,reason:`Restore ${control.dataset.version === '0' ? 'the original source snapshot' : `local revision ${control.dataset.version}`}.`});
      const persisted=updateEditor(result);editorContext.view='edit';render();if(persisted || !result.ok)notice(result.message);break;
    }
    case 'upload-source': openUpload(control);break;
    case 'close-upload': if (!uploading) document.getElementById('upload-source-dialog').close();break;
    case 'review-source': state.sourceReviewed = true; save(); render(); notice('Local source review recorded. The native source ledger remains unchanged.'); break;
    case 'run-checks': transition(runKnowledgeChecks(state)); break;
    case 'save-note': transition(editKnowledgeDraft(state,noteDraft)); break;
    case 'publish': transition(publishKnowledgeDraft(state)); break;
    case 'run-source-checks': transition(runSourceChecks(state,knowledgeStory.document)); break;
    case 'publish-source': transition(publishSourceEntry(state,knowledgeStory.document)); break;
    case 'provenance': document.getElementById('provenance-dialog').showModal(); break;
    case 'close-provenance': document.getElementById('provenance-dialog').close(); break;
    case 'reset-preview': resetting=true;clearOriginalPdfs().then(() => {localStorage.removeItem(storageKey);location.href='01-library.html';}).catch(error => {resetting=false;notice(error.message);});break;
    case 'toggle-sidebar': {
      const hidden = document.getElementById('workspace').classList.toggle('is-sidebar-hidden');
      control.setAttribute('aria-expanded',String(!hidden)); control.setAttribute('aria-label',hidden ? 'Show projects' : 'Hide projects'); break;
    }
  }
});
document.addEventListener('input',event => {
  if (event.target.dataset.action === 'catalog-search') {state.catalogQuery=event.target.value; save(); render(true);}
  if (event.target.dataset.action === 'project-search') {state.projectQuery=event.target.value;save();render();}
  if (event.target.dataset.action === 'draft-note') noteDraft=event.target.value;
  if (event.target.dataset.maintenanceField && editorContext) editorContext.inputDraft[event.target.dataset.maintenanceField]=event.target.value;
});
document.addEventListener('change',event => {
  if (event.target.dataset.action === 'catalog-filter') {state.catalogType=event.target.value;save();render(true);}
});
document.body.innerHTML = renderKnowledgeShell() + renderUploadDialog();
document.getElementById('upload-source-form').addEventListener('submit',uploadSource);
document.getElementById('upload-source-dialog').addEventListener('cancel',event => {if(uploading)event.preventDefault();});
document.getElementById('upload-pdf').addEventListener('change',event => {
  updateUploadSelection(event.target.files[0],document.getElementById('upload-file-name'),document.getElementById('upload-title'));
});
document.addEventListener('submit',event => {if(event.target.id === 'knowledge-editor-form'){event.preventDefault();if(captureEditor())notice('Draft saved in this browser.');}});
if (stage === 10) initializeEditor();
render();
hydratePdfs();
