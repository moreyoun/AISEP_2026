'use strict';

// Authored, local design preview. No model, project, DSL or Knowledge service is called.
(() => {
  const questions = [
    {
      id: 'photos', title: 'How will staff add phone photos?',
      options: [
        ['upload', 'Upload saved photos', 'Choose photos already taken for each phone.'],
        ['both', 'Upload or take photos', 'Also allow photos to be taken in the browser.'],
      ],
      proposal: 'Upload saved photos',
      rationale: 'A simple desktop workflow that works with photos from existing capture tools.',
      summary: value => value === 'upload' ? 'Staff upload saved photos for each phone.' : 'Staff can upload photos or take them in the browser.',
    },
    {
      id: 'evidence', title: 'If photos are insufficient, what should happen next?',
      options: [
        ['request', 'Ask for another photo', 'Keep affected findings pending until evidence is added.'],
        ['incomplete', 'Save as incomplete', 'Let staff return later to add the missing evidence.'],
      ],
      proposal: 'Ask for another photo',
      rationale: 'Request the missing evidence. Unsupported findings remain unknown; human approval cannot replace evidence.',
      summary: value => value === 'request' ? 'Request another photo and keep affected findings pending.' : 'Save incomplete inspections so staff can add evidence later.',
    },
    {
      id: 'report', title: 'What should the report include?',
      options: [
        ['appearance', 'Appearance findings and final decision', 'Keep the report focused on this inspection step.'],
        ['context', 'Also include the upstream test summary', 'Show supplied functional results in a separate section.'],
      ],
      proposal: 'Also include the upstream test summary',
      rationale: 'Retain the handoff context while keeping supplied test results separate from new appearance findings.',
      summary: value => value === 'appearance' ? 'Report appearance findings and the human-approved final decision.' : 'Report appearance findings, the final decision and a separate upstream test summary.',
    },
  ];
  const byId = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const storageKey = `aisep.storyboard.clarification.v1.${params.get('draft') || 'default'}`;
  const emptyState = () => ({ answers: {}, other: {}, submitted: false, message: '', files: [], messages: [] });
  let state = emptyState();
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (saved && typeof saved === 'object') {
      state.answers = saved.answers && typeof saved.answers === 'object' ? saved.answers : {};
      state.other = saved.other && typeof saved.other === 'object' ? saved.other : {};
      state.submitted = saved.submitted === true;
      state.message = typeof saved.message === 'string' ? saved.message : '';
      state.files = Array.isArray(saved.files) ? saved.files : [];
      state.messages = Array.isArray(saved.messages) ? saved.messages : [];
    }
  } catch { /* Storage may be unavailable for a local file; retain the in-memory draft. */ }
  let saveWarningShown = false;
  const messageInput = byId('message-input');
  const questionForm = byId('clarification-form');
  const receipt = byId('answer-receipt');
  const choicesHost = byId('confirmed-choices');
  const workspace = document.querySelector('.workspace');
  const workbench = byId('workbench');
  let currentView = 'understanding';
  const viewScroll = {};
  let split = 50;
  const hiddenPanes = { conversation: false, canvas: false };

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
  function notice(text) {
    let host = byId('local-notice');
    if (!host) { host = node('p', 'notice'); host.id = 'local-notice'; host.setAttribute('role', 'status'); byId('after-reply').after(host); }
    host.textContent = text;
  }
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); return true; }
    catch {
      if (!saveWarningShown) { notice('Browser storage is unavailable. Keep this page open to retain the draft.'); saveWarningShown = true; }
      return false;
    }
  }
  function validAnswer(question) {
    const value = state.answers[question.id];
    return value === 'ai' || (value === 'other' && typeof state.other[question.id] === 'string' && state.other[question.id].trim()) || question.options.some(option => option[0] === value);
  }
  function updateCount() {
    const count = questions.filter(validAnswer).length;
    byId('answer-count').textContent = `${count} of ${questions.length} answered`;
    byId('submit-answers').disabled = count !== questions.length;
  }
  function renderQuestions() {
    byId('question-list').replaceChildren();
    questions.forEach((question, index) => {
      const fieldset = node('fieldset', 'question-card');
      const legend = node('legend', 'question-heading');
      legend.append(node('span', 'question-number', String(index + 1)), node('span', '', question.title));
      const options = node('div', 'question-options');
      const otherWrap = node('div', 'other-answer');
      const otherInput = node('input');
      otherInput.type = 'text'; otherInput.maxLength = 1200;
      otherInput.id = `other-${question.id}`; otherInput.placeholder = 'Describe your preference…';
      otherInput.setAttribute('aria-label', `Other answer: ${question.title}`);
      otherInput.value = typeof state.other[question.id] === 'string' ? state.other[question.id] : '';
      otherWrap.append(otherInput);
      otherWrap.hidden = state.answers[question.id] !== 'other';
      const allOptions = [...question.options, ['ai', 'Let AI decide', ''], ['other', 'Other', '']];
      allOptions.forEach(([value, title, description]) => {
        const label = node('label', `choice-option${state.answers[question.id] === value ? ' is-selected' : ''}${value === 'ai' || value === 'other' ? ' is-compact' : ''}`);
        const radio = node('input'); radio.type = 'radio'; radio.name = question.id; radio.value = value;
        radio.checked = state.answers[question.id] === value;
        const copy = node('span', 'choice-content'); copy.append(node('span', 'choice-title', title));
        if (description) copy.append(node('span', 'choice-description', description));
        label.append(radio, copy); options.append(label);
        radio.addEventListener('change', () => {
          state.answers[question.id] = value;
          options.querySelectorAll('.choice-option').forEach(item => item.classList.toggle('is-selected', item.querySelector('input').checked));
          otherWrap.hidden = value !== 'other';
          updateCount(); save();
          if (value === 'other') otherInput.focus();
        });
      });
      otherInput.addEventListener('input', () => { state.other[question.id] = otherInput.value; updateCount(); save(); });
      fieldset.append(legend, options, otherWrap); byId('question-list').append(fieldset);
    });
    updateCount();
  }
  function selectedText(question) {
    const answer = state.answers[question.id];
    if (answer === 'other') return state.other[question.id];
    if (answer === 'ai') return 'Let AI decide';
    return question.options.find(option => option[0] === answer)?.[1] || '';
  }
  function renderReceipt() {
    const submitted = state.submitted && questions.every(validAnswer);
    state.submitted = Boolean(submitted);
    questionForm.hidden = submitted;
    receipt.hidden = !submitted;
    byId('after-reply').hidden = !submitted;
    choicesHost.hidden = !submitted;
    if (!submitted) return;
    byId('receipt-body').replaceChildren();
    choicesHost.replaceChildren(node('h2', '', 'Clarification'));
    const list = node('div', 'clarified-choices');
    questions.forEach(question => {
      const row = node('div', 'receipt-row');
      row.append(node('p', 'receipt-question', question.title), node('p', 'receipt-value', selectedText(question)));
      const choice = node('div', 'clarified-choice');
      const answer = state.answers[question.id];
      if (answer === 'ai') {
        const proposal = node('p', '', question.proposal);
        proposal.append(node('span', 'origin-tag', 'AI-decided'));
        const explanation = node('details', 'decision-rationale');
        explanation.append(node('summary', '', 'Why this choice'), node('p', '', question.rationale), node('p', 'preview-origin', 'Authored proposal for this design preview. No model was called.'));
        choice.append(proposal, explanation);
        row.append(node('p', 'receipt-proposal', `Proposed choice: ${question.proposal}`));
      } else {
        choice.append(node('p', '', answer === 'other' ? state.other[question.id] : question.summary(answer)));
      }
      byId('receipt-body').append(row); list.append(choice);
    });
    choicesHost.append(list);
    byId('after-reply').textContent = 'These choices are ready for the first prototype.';
  }
  questionForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!questions.every(validAnswer)) return;
    state.submitted = true; save(); renderReceipt();
    receipt.open = false; receipt.querySelector('summary').focus();
  });
  byId('edit-answers').addEventListener('click', () => {
    state.submitted = false; save(); renderReceipt(); renderQuestions();
    questionForm.querySelector('input')?.focus();
  });

  // Navigation and split are local display controls, not workflow actions.
  function updatePaneLayout() {
    workbench.classList.toggle('is-conversation-hidden', hiddenPanes.conversation);
    workbench.classList.toggle('is-canvas-hidden', hiddenPanes.canvas);
    ['conversation', 'canvas'].forEach(name => {
      const control = byId(`${name}-toggle`);
      control.setAttribute('aria-expanded', String(!hiddenPanes[name]));
      control.setAttribute('aria-label', `${hiddenPanes[name] ? 'Show' : 'Hide'} ${name === 'canvas' ? 'canvas' : 'conversation'}`);
      control.title = control.getAttribute('aria-label');
    });
  }
  ['conversation', 'canvas'].forEach(name => byId(`${name}-toggle`).addEventListener('click', () => {
    hiddenPanes[name] = !hiddenPanes[name];
    if (hiddenPanes[name]) hiddenPanes[name === 'canvas' ? 'conversation' : 'canvas'] = false;
    updatePaneLayout();
  }));
  byId('sidebar-toggle').addEventListener('click', () => {
    const hidden = workspace.classList.toggle('is-sidebar-hidden');
    const control = byId('sidebar-toggle');
    control.setAttribute('aria-expanded', String(!hidden));
    control.setAttribute('aria-label', hidden ? 'Show projects' : 'Hide projects');
    control.title = control.getAttribute('aria-label');
  });
  function setSplit(value) {
    split = Math.max(25, Math.min(75, value));
    workbench.style.setProperty('--conversation-share', `${split}%`);
    byId('pane-divider').setAttribute('aria-valuenow', String(Math.round(split)));
  }
  const divider = byId('pane-divider');
  divider.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home'].includes(event.key)) return;
    event.preventDefault();
    setSplit(event.key === 'Home' ? 50 : split + (event.key === 'ArrowRight' ? 1 : -1) * (event.shiftKey ? 10 : 5));
  });
  divider.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault(); divider.setPointerCapture(event.pointerId); divider.focus();
    workbench.classList.add('is-resizing');
  });
  divider.addEventListener('pointermove', event => {
    if (!divider.hasPointerCapture(event.pointerId)) return;
    const rect = workbench.getBoundingClientRect();
    setSplit((event.clientX - rect.left) / rect.width * 100);
  });
  const finishResize = event => {
    if (divider.hasPointerCapture(event.pointerId)) divider.releasePointerCapture(event.pointerId);
    workbench.classList.remove('is-resizing');
  };
  divider.addEventListener('pointerup', finishResize); divider.addEventListener('pointercancel', finishResize);
  document.querySelectorAll('[data-view]').forEach(tab => tab.addEventListener('click', () => {
    viewScroll[currentView] = byId('canvas-content').scrollTop;
    currentView = tab.dataset.view;
    document.querySelectorAll('[data-view]').forEach(control => {
      const active = control.dataset.view === currentView;
      control.setAttribute('aria-selected', String(active)); control.tabIndex = active ? 0 : -1;
      byId(`view-${control.dataset.view}`).hidden = !active;
    });
    byId('canvas-content').scrollTop = viewScroll[currentView] || 0;
  }));
  const tablist = document.querySelector('[role="tablist"]');
  tablist.addEventListener('keydown', event => {
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const index = tabs.indexOf(document.activeElement);
    if (index < 0 || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next].click(); tabs[next].focus();
  });
  const knowledgeDialog = byId('knowledge-dialog');
  byId('knowledge').addEventListener('click', () => knowledgeDialog.showModal());
  knowledgeDialog.addEventListener('click', event => { if (event.target === knowledgeDialog) knowledgeDialog.close(); });

  // Original files and image circles are separate local values. Nothing is uploaded.
  const draftHost = byId('draft-attachments');
  const fileInput = byId('file-input');
  function sizeLabel(bytes) { return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`; }
  function showFileError(text) { byId('draft-error').textContent = text; byId('draft-error').hidden = !text; }
  function fileCard(file, editable) {
    const card = node('div', 'attachment');
    const open = node(file.kind === 'pdf' ? 'a' : 'button', 'attachment-open');
    open.setAttribute('aria-label', `${file.kind === 'pdf' ? 'Open' : 'Annotate'} ${file.name}`);
    if (file.kind === 'pdf') { open.href = file.url; open.target = '_blank'; open.rel = 'noopener'; const tile = node('span', 'file-tile'); tile.append(icon('file')); open.append(tile); }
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
  function updateSend() { byId('send-message').disabled = !messageInput.value.trim() && !state.files.length; }
  messageInput.value = state.message;
  messageInput.addEventListener('input', () => { state.message = messageInput.value; save(); updateSend(); });
  messageInput.addEventListener('keydown', event => { if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); composer.requestSubmit(); } });
  let extraMessages = node('div', 'extra-messages');
  byId('conversation-log').append(extraMessages);
  function renderMessages() {
    extraMessages.replaceChildren();
    state.messages.forEach(message => {
      const article = node('article', 'user-turn');
      if (message.text) article.append(node('p', 'user-message', message.text));
      (message.files || []).forEach(file => article.append(fileCard(file, false)));
      extraMessages.append(article);
    });
  }
  composer.addEventListener('submit', event => {
    event.preventDefault(); if (!messageInput.value.trim() && !state.files.length) return;
    state.messages.push({ text: messageInput.value, files: state.files });
    state.message = ''; state.files = []; messageInput.value = ''; save(); renderFiles(); renderMessages();
    notice('Message added to this preview. No model is connected.');
    extraMessages.lastElementChild?.scrollIntoView({ block: 'nearest' });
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
  renderQuestions(); renderReceipt(); renderFiles(); renderMessages(); updatePaneLayout();
})();
