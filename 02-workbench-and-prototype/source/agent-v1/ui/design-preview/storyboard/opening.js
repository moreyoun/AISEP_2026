'use strict';

// Local design review only: no model, upload, project or Knowledge API is called.
const documentName = 'ecoATM RPG Triage Grading Standards - LVL grades External Generic.pdf';
const defaultPrompt = 'We already have an agent that collects iPhone hardware information and performs functional tests using the ecoATM standard. We need a web app that receives its results, checks each phone’s appearance from photos, and sends the result for human final approval. The ecoATM standard is attached.';
const form = document.querySelector('#opening-form');
const input = document.querySelector('#requirement');
const attachmentsHost = document.querySelector('#attachments');
const fileInput = document.querySelector('#file-input');
const attachButton = document.querySelector('#attach');
const error = document.querySelector('#file-error');
const notice = document.querySelector('#preview-notice');
const sendButton = document.querySelector('#send');
const imageDialog = document.querySelector('#image-dialog');
const knowledgeDialog = document.querySelector('#knowledge-dialog');
const workspace = document.querySelector('.workspace');
const sidebarToggle = document.querySelector('.sidebar-toggle');
const emptyStart = new URLSearchParams(location.search).get('state') === 'empty';
let attachments = emptyStart ? [] : [{
  id: 'ecoatm-standard', name: documentName, size: 733130, kind: 'pdf',
  url: new URL('assets/ecoatm-standard.pdf', document.baseURI).href, objectUrl: false,
}];
let nextFileId = 1;
let dragDepth = 0;

input.value = emptyStart ? '' : defaultPrompt;

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('icon');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#icon-${name}`);
  svg.append(use);
  return svg;
}

function sizeLabel(size) {
  return size >= 1024 * 1024 ? `${(size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(size / 1024))} KB`;
}

function showError(text) {
  error.textContent = text;
  error.hidden = !text;
}

function hideNotice() {
  notice.hidden = true;
  notice.textContent = '';
}

function updateSend() {
  sendButton.disabled = input.value.trim().length === 0;
}

function openImage(file) {
  document.querySelector('#image-title').textContent = file.name;
  const image = document.querySelector('#image-preview');
  image.src = file.url;
  image.alt = file.name;
  imageDialog.showModal();
}

function renderAttachments() {
  attachmentsHost.replaceChildren();
  for (const file of attachments) {
    const card = document.createElement('div');
    card.className = 'attachment';
    const open = document.createElement(file.kind === 'pdf' ? 'a' : 'button');
    open.className = 'attachment-open';
    open.setAttribute('aria-label', `Open ${file.name}`);
    if (file.kind === 'pdf') {
      open.href = file.url;
      open.target = '_blank';
      open.rel = 'noopener';
    } else {
      open.type = 'button';
      open.addEventListener('click', () => openImage(file));
    }
    if (file.kind === 'pdf') {
      const tile = document.createElement('span');
      tile.className = 'file-tile';
      tile.append(icon('file'));
      open.append(tile);
    } else {
      const image = document.createElement('img');
      image.className = 'image-tile';
      image.src = file.url;
      image.alt = '';
      open.append(image);
    }
    const text = document.createElement('span');
    text.className = 'attachment-text';
    const name = document.createElement('span');
    name.className = 'attachment-name';
    name.textContent = file.name;
    const meta = document.createElement('span');
    meta.className = 'attachment-meta';
    meta.textContent = `${file.kind === 'pdf' ? 'PDF' : 'Image'} · ${sizeLabel(file.size)}`;
    text.append(name, meta);
    open.append(text);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'icon-button attachment-remove';
    remove.setAttribute('aria-label', `Remove ${file.name}`);
    remove.title = 'Remove attachment';
    remove.append(icon('close'));
    remove.addEventListener('click', () => {
      attachments = attachments.filter(item => item.id !== file.id);
      if (file.objectUrl) URL.revokeObjectURL(file.url);
      showError('');
      hideNotice();
      renderAttachments();
      attachButton.focus();
    });
    card.append(open, remove);
    attachmentsHost.append(card);
  }
}

function addFiles(files) {
  const rejected = [];
  for (const file of files) {
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    const isImage = /^(image\/png|image\/jpeg|image\/webp|image\/gif)$/i.test(file.type);
    if (!isPdf && !isImage) { rejected.push(file.name); continue; }
    attachments.push({ id: `local-${nextFileId++}`, name: file.name, size: file.size, kind: isPdf ? 'pdf' : 'image', url: URL.createObjectURL(file), objectUrl: true });
  }
  hideNotice();
  showError(rejected.length ? 'Choose a PDF, PNG, JPEG, WebP or GIF file.' : '');
  renderAttachments();
  fileInput.value = '';
}

attachButton.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => addFiles([...fileInput.files]));
input.addEventListener('input', () => { updateSend(); hideNotice(); });
input.addEventListener('keydown', event => {
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    form.requestSubmit();
  }
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!input.value.trim()) { input.focus(); return; }
  notice.textContent = 'Design preview only. Your draft and attachments stay in this browser; no project has been created.';
  notice.hidden = false;
});
form.addEventListener('dragenter', event => {
  if (!event.dataTransfer.types.includes('Files')) return;
  event.preventDefault();
  dragDepth += 1;
  form.classList.add('is-dragging');
});
form.addEventListener('dragover', event => {
  if (!event.dataTransfer.types.includes('Files')) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'copy';
});
form.addEventListener('dragleave', event => {
  event.preventDefault();
  dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth) form.classList.remove('is-dragging');
});
form.addEventListener('drop', event => {
  if (!event.dataTransfer.types.includes('Files')) return;
  event.preventDefault();
  dragDepth = 0;
  form.classList.remove('is-dragging');
  addFiles([...event.dataTransfer.files]);
});
document.querySelector('#new-project').addEventListener('click', () => {
  for (const file of attachments) if (file.objectUrl) URL.revokeObjectURL(file.url);
  attachments = [];
  input.value = '';
  fileInput.value = '';
  showError('');
  hideNotice();
  updateSend();
  renderAttachments();
  input.focus();
});
sidebarToggle.addEventListener('click', () => {
  const hidden = workspace.classList.toggle('is-sidebar-hidden');
  sidebarToggle.setAttribute('aria-expanded', String(!hidden));
  sidebarToggle.setAttribute('aria-label', hidden ? 'Show projects' : 'Hide projects');
  sidebarToggle.title = hidden ? 'Show projects' : 'Hide projects';
});
document.querySelector('#knowledge').addEventListener('click', () => knowledgeDialog.showModal());
for (const dialog of [imageDialog, knowledgeDialog]) {
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
}
window.addEventListener('pagehide', event => {
  if (event.persisted) return;
  for (const file of attachments) if (file.objectUrl) URL.revokeObjectURL(file.url);
});
renderAttachments();
updateSend();
