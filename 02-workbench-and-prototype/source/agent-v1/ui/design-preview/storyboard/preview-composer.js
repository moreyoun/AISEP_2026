// Shared local composer for independently reviewable storyboard pages.
// It preserves originals; no model or requirement mutation is connected.
export function initPreviewComposer({storageKey, onLocate, getSnapshot = () => 'S1'}) {
  const byId = id => document.getElementById(id);
  const empty = () => ({message:'',files:[],messages:[],reference:null});
  let state = empty();
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey)||'null');
    if(saved && typeof saved==='object') {
      state.message=typeof saved.message==='string'?saved.message:'';
      state.files=Array.isArray(saved.files)?saved.files:[];
      state.messages=Array.isArray(saved.messages)?saved.messages:[];
      state.reference=saved.reference && typeof saved.reference.label==='string'?saved.reference:null;
    }
  } catch {}
  const messageInput=byId('message-input');
  const documentUrls = new Map();
  function documentUrl(file) {
    if (!file.url.startsWith('data:')) return file.url;
    if (!documentUrls.has(file.id)) {
      const bytes = Uint8Array.from(atob(file.url.slice(file.url.indexOf(',') + 1)), value => value.charCodeAt(0));
      documentUrls.set(file.id, URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })));
    }
    return documentUrls.get(file.id);
  }
  addEventListener('pagehide', () => { documentUrls.forEach(url => URL.revokeObjectURL(url)); documentUrls.clear(); });
  addEventListener('pageshow', event => { if (event.persisted) { renderFiles(); renderMessages(); } });
  let saveWarningShown=false;
  function notice(value) {byId('composer-notice').textContent=value;byId('composer-notice').hidden=false;}
  function save() {
    try {localStorage.setItem(storageKey,JSON.stringify(state));return true;}
    catch {
      if(!saveWarningShown){
        const warning=node('p','notice','Browser storage is unavailable. Keep this page open to retain the draft.');
        warning.setAttribute('role','status');
        byId('conversation-form').after(warning);
        saveWarningShown=true;
      }
      return false;
    }
  }
  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.classList.add('icon'); svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', `#icon-${name}`); svg.append(use); return svg;
  }
  // Original files and image circles are separate local values. Nothing is uploaded.
  const draftHost = byId('draft-attachments');
  const fileInput = byId('file-input');
  function sizeLabel(bytes) { return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`; }
  function showFileError(text) { byId('draft-error').textContent = text; byId('draft-error').hidden = !text; }
  function fileCard(file, editable) {
    const card = node('div', 'attachment');
    const open = node(file.kind === 'pdf' ? 'a' : 'button', 'attachment-open');
    open.setAttribute('aria-label', `${file.kind === 'pdf' ? 'Open' : 'Annotate'} ${file.name}`);
    if (file.kind === 'pdf') { open.href = documentUrl(file); open.target = '_blank'; open.rel = 'noopener'; const tile = node('span', 'file-tile'); tile.append(icon('file')); open.append(tile); }
    else {
      open.type = 'button'; const image = node('img', 'image-tile'); image.src = file.url; image.alt = ''; open.append(image);
      open.addEventListener('click', () => openAnnotations(file, editable, open));
    }
    const copy = node('span', 'attachment-text');
    copy.append(node('span', 'attachment-name', file.name), node('span', 'attachment-meta', `${file.kind === 'pdf' ? 'PDF' : 'Image'} · ${sizeLabel(file.size)}${file.annotations?.length ? ` · ${file.annotations.length} ${file.annotations.length === 1 ? 'circle' : 'circles'}` : ''}`));
    open.append(copy); card.append(open);
    if (editable) {
      const remove = node('button', 'icon-button attachment-remove'); remove.type = 'button';
      remove.setAttribute('aria-label', `Remove ${file.name}`); remove.append(icon('close'));
      remove.addEventListener('click', () => { state.files = state.files.filter(item => item.id !== file.id); save(); renderFiles(); byId('attach').focus(); });
      card.append(remove);
    }
    if (file.note) card.append(node('p', 'attachment-note', file.note));
    return card;
  }
  function renderFiles() { draftHost.replaceChildren(...state.files.map(file => fileCard(file, true))); updateSend(); }
  async function addFiles(files) {
    showFileError('');
    for (const file of files) {
      const pdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
      if (!pdf && !/^image\/(png|jpeg|webp|gif)$/i.test(file.type)) { showFileError('Choose a PDF, PNG, JPEG, WebP or GIF file.'); continue; }
      if (file.size > 5 * 1024 * 1024) { showFileError('For this local preview, choose files smaller than 5 MB.'); continue; }
      try {
        const url = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
        state.files.push({ id: `file-${Date.now()}-${Math.random().toString(36).slice(2)}`, name: file.name, size: file.size, kind: pdf ? 'pdf' : 'image', url, annotations: [], note: '' });
      } catch { showFileError('This file could not be read. Your draft is still here.'); }
    }
    fileInput.value = ''; save(); renderFiles();
  }
  byId('attach').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => addFiles([...fileInput.files]));
  const composer = byId('conversation-form');
  let dragDepth = 0;
  composer.addEventListener('dragenter', event => { if (!event.dataTransfer.types.includes('Files')) return; event.preventDefault(); dragDepth++; composer.classList.add('is-dragging'); });
  composer.addEventListener('dragover', event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; } });
  composer.addEventListener('dragleave', event => { event.preventDefault(); dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) composer.classList.remove('is-dragging'); });
  composer.addEventListener('drop', event => { if (!event.dataTransfer.types.includes('Files')) return; event.preventDefault(); dragDepth = 0; composer.classList.remove('is-dragging'); addFiles([...event.dataTransfer.files]); });
  function updateSend() { byId('send-message').disabled = !messageInput.value.trim() && !state.files.length && !state.reference; }
  messageInput.value = state.message;
  messageInput.addEventListener('input', () => { state.message = messageInput.value; save(); updateSend(); });
  messageInput.addEventListener('keydown', event => { if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); composer.requestSubmit(); } });
  let extraMessages = node('div', 'extra-messages');
  byId('conversation-log').append(extraMessages);
  function renderMessages() {
    extraMessages.replaceChildren();
    state.messages.forEach(message => {
      const article = node('article', 'user-turn');
      if (message.reference) {
        const receipt=node('p', 'reference-receipt', `Prototype / ${message.reference.label} · ${message.reference.story || 'S1'}`);
        if(onLocate){const locate=node('button','reference-locate','Locate');locate.type='button';locate.setAttribute('aria-label',`Locate ${message.reference.label}`);locate.addEventListener('click',()=>onLocate(message.reference));receipt.append(locate);}
        article.append(receipt);
      }
      if (message.text) article.append(node('p', 'user-message', message.text));
      (message.files || []).forEach(file => article.append(fileCard(file, false)));
      extraMessages.append(article);
    });
  }
  composer.addEventListener('submit', event => {
    event.preventDefault(); if (!messageInput.value.trim() && !state.files.length && !state.reference) return;
    state.messages.push({ text: messageInput.value, files: state.files, reference: state.reference });
    state.message = ''; state.files = []; state.reference = null; messageInput.value = ''; save(); renderReference(); renderFiles(); renderMessages();
    notice('Message added to this preview. No model is connected.');
    const log = byId('conversation-log');
    log.scrollTop = log.scrollHeight;
  });

  function openAnnotations(file, editable, returnFocus) {
    const dialog = node('dialog', 'annotation-dialog');
    const layout = node('div', 'annotation-layout');
    const header = node('div', 'dialog-heading'); header.append(node('h2', '', file.name));
    const close = node('button', 'icon-button'); close.type = 'button'; close.setAttribute('aria-label', 'Close image'); close.append(icon('close')); close.addEventListener('click', () => dialog.close()); header.append(close);
    const stage = node('div', 'annotation-stage');
    stage.tabIndex = 0; stage.setAttribute('role', 'group'); stage.setAttribute('aria-label', editable ? 'Image annotation canvas' : 'Annotated image');
    const image = node('img'); image.src = file.url; image.alt = file.name; image.draggable = false;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('aria-hidden', 'true');
    const circles = (file.annotations || []).map(circle => ({ ...circle }));
    let pending = null; let pointer = null;
    const count = node('span', 'annotation-count'); count.setAttribute('aria-live', 'polite');
    const refresh = () => {
      const width = image.naturalWidth || 1000, height = image.naturalHeight || 1000;
      svg.setAttribute('viewBox', `0 0 ${width} ${height}`); svg.replaceChildren();
      [...circles, ...(pending ? [pending] : [])].forEach(circle => {
        const mark = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        mark.setAttribute('cx', String(circle.x * width)); mark.setAttribute('cy', String(circle.y * height)); mark.setAttribute('r', String(circle.r * Math.min(width, height))); svg.append(mark);
      });
      count.textContent = `${circles.length} ${circles.length === 1 ? 'circle' : 'circles'}`;
    };
    image.addEventListener('load', refresh); stage.append(image, svg);
    const note = node('textarea', 'annotation-note'); note.placeholder = 'Add an image note…'; note.setAttribute('aria-label', 'Image note'); note.value = file.note || ''; note.readOnly = !editable;
    const tools = node('div', 'annotation-tools');
    const actions = node('div', 'annotation-actions');
    const add = node('button', 'secondary-button', 'Add circle'); add.type = 'button';
    add.addEventListener('click', () => { if (circles.length >= 50) return; circles.push({ x: .5, y: .5, r: .1 }); refresh(); stage.focus(); });
    const undo = node('button', 'secondary-button', 'Undo'); undo.type = 'button'; undo.addEventListener('click', () => { circles.pop(); refresh(); });
    const saveButton = node('button', 'primary-button', 'Save annotations'); saveButton.type = 'button';
    saveButton.addEventListener('click', () => { file.annotations = circles; file.note = note.value; save(); renderFiles(); dialog.close(); });
    if (editable) { tools.append(add, undo, count); actions.append(saveButton); }
    else tools.append(count);
    if (editable) {
      const point = event => { const box = stage.getBoundingClientRect(); return { x: Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)), y: Math.max(0, Math.min(1, (event.clientY - box.top) / box.height)) }; };
      stage.addEventListener('pointerdown', event => { if (event.button !== 0 || circles.length >= 50) return; event.preventDefault(); pointer = event.pointerId; pending = { ...point(event), r: .01 }; stage.setPointerCapture(pointer); stage.focus(); refresh(); });
      stage.addEventListener('pointermove', event => { if (pointer !== event.pointerId || !pending) return; const p = point(event), box = stage.getBoundingClientRect(); pending.r = Math.max(.01, Math.min(.5, Math.hypot((p.x - pending.x) * box.width, (p.y - pending.y) * box.height) / Math.min(box.width, box.height))); refresh(); });
      stage.addEventListener('pointerup', event => { if (pointer !== event.pointerId) return; if (pending) circles.push(pending); pending = null; pointer = null; if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId); refresh(); });
      stage.addEventListener('pointercancel', () => { pending = null; pointer = null; refresh(); });
      stage.addEventListener('keydown', event => {
        if (!circles.length) return; const circle = circles.at(-1);
        if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); circles.pop(); refresh(); return; }
        const move = { ArrowLeft: ['x', -.01], ArrowRight: ['x', .01], ArrowUp: ['y', -.01], ArrowDown: ['y', .01], '+': ['r', .01], '=': ['r', .01], '-': ['r', -.01] }[event.key];
        if (!move) return; event.preventDefault(); circle[move[0]] = Math.max(move[0] === 'r' ? .01 : 0, Math.min(move[0] === 'r' ? .5 : 1, circle[move[0]] + move[1])); refresh();
      });
    }
    layout.append(header, stage, tools, note, actions); dialog.append(layout); document.body.append(dialog);
    dialog.addEventListener('close', () => { dialog.remove(); returnFocus?.focus(); });
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.showModal(); refresh();
  }

  function renderReference() {
    const host=byId('draft-reference');host.replaceChildren();host.hidden=!state.reference;
    if(!state.reference)return;
    const chip=node('span','reference-chip');chip.append(node('span','',state.reference.label),node('span','reference-version',`Prototype · ${state.reference.story || 'S1'}`));
    if (onLocate) {
      const locate=node('button','reference-locate','Locate');locate.type='button';locate.setAttribute('aria-label','Locate selected element');
      locate.addEventListener('click',()=>onLocate(state.reference));chip.append(locate);
    }
    const remove=node('button','icon-button');remove.type='button';remove.setAttribute('aria-label','Remove selected element');remove.append(icon('close'));
    remove.addEventListener('click',()=>{state.reference=null;save();renderReference();updateSend();});
    chip.append(remove);host.append(chip);
  }
  renderReference();renderFiles();renderMessages();
  return {attachReference(reference){state.reference={...reference,story:getSnapshot()};save();renderReference();updateSend();messageInput.focus();}};
}
