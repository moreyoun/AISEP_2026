// Shared local question-card behavior for recurring storyboard rounds.
// Business questions, validation and receipt provenance remain owned by each round.
export function initPreviewQuestionRound({ questions, answerIsValid, restoreRound, makeReceipt, storageKey, afterReply }) {
  const byId = id => document.getElementById(id);
  let state = restoreRound(null);
  try { state = restoreRound(JSON.parse(localStorage.getItem(storageKey) || 'null')); }
  catch { storageNotice('The saved answer draft could not be read. Your current answers will stay in this page.'); }
  function storageNotice(text) { byId('feedback-storage-notice').textContent = text; byId('feedback-storage-notice').hidden = false; }
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); }
    catch { storageNotice('Browser storage is unavailable. Keep this page open to retain your answers.'); }
  }
  function node(tag, className, text) {
    const result = document.createElement(tag);
    if (className) result.className = className;
    if (text !== undefined) result.textContent = text;
    return result;
  }
  function countAnswers() {
    const answered = questions.filter(question => answerIsValid(question, state)).length;
    byId('feedback-answer-count').textContent = `${answered} of ${questions.length} answered`;
    byId('feedback-submit').disabled = answered !== questions.length;
  }
  function renderQuestions() {
    const host = byId('feedback-questions'); host.replaceChildren();
    questions.forEach((question, index) => {
      const card = node('fieldset', 'question-card');
      const heading = node('legend', 'question-heading');
      heading.append(node('span', 'question-number', String(index + 1)), node('span', '', question.title));
      const options = node('div', 'question-options');
      const otherWrap = node('div', 'other-answer');
      const other = node('textarea'); other.rows = 2; other.maxLength = 1200;
      other.id = `feedback-other-${question.id}`; other.placeholder = 'Describe your preference…';
      other.setAttribute('aria-label', `Other answer: ${question.title}`); other.value = state.other[question.id] || '';
      otherWrap.append(other); otherWrap.hidden = state.answers[question.id] !== 'other';
      const choices = [...question.options, {value:'ai',title:'Let AI decide'}, {value:'other',title:'Other'}];
      choices.forEach(choice => {
        const label = node('label', `choice-option${['ai', 'other'].includes(choice.value) ? ' is-compact' : ''}`);
        const input = node('input'); input.type = 'radio'; input.name = `feedback-${question.id}`; input.value = choice.value;
        input.checked = state.answers[question.id] === choice.value;
        label.classList.toggle('is-selected', input.checked);
        const copy = node('span', 'choice-content'); copy.append(node('span', 'choice-title', choice.title));
        if (choice.description) copy.append(node('span', 'choice-description', choice.description));
        label.append(input, copy); options.append(label);
        input.addEventListener('change', () => {
          state.answers[question.id] = choice.value;
          options.querySelectorAll('.choice-option').forEach(option => option.classList.toggle('is-selected', option.querySelector('input').checked));
          otherWrap.hidden = choice.value !== 'other'; countAnswers(); save();
          if (choice.value === 'other') other.focus();
        });
      });
      other.addEventListener('input', () => { state.other[question.id] = other.value; countAnswers(); save(); });
      card.append(heading, options, otherWrap); host.append(card);
    });
    countAnswers();
  }
  function renderRound() {
    const submitted = state.submitted && questions.every(question => answerIsValid(question, state));
    byId('feedback-round-form').hidden = submitted;
    byId('feedback-receipt').hidden = !submitted;
    byId('feedback-after-reply').hidden = !submitted;
    if (!submitted) return;
    const receipt = makeReceipt(state);
    const host = byId('feedback-receipt-body'); host.replaceChildren();
    for (const answer of receipt.answers) {
      const row = node('div', 'receipt-row'); row.append(node('h3', '', answer.question), node('p', 'feedback-literal', answer.originalAnswer));
      if (answer.proposedChoice) {
        const proposal = node('p', 'feedback-proposal', answer.proposedChoice);
        proposal.append(node('span', 'origin-tag', 'AI-decided'));
        const rationale = node('details', 'decision-rationale');
        rationale.append(node('summary', '', 'Why this choice'), node('p', '', answer.rationale), node('p', 'preview-origin', 'Authored proposal for this local preview. No model was called.'));
        row.append(proposal, rationale);
      }
      host.append(row);
    }
    byId('feedback-after-reply').replaceChildren(node('p', '', afterReply));
  }
  byId('feedback-round-form').addEventListener('submit', event => {
    event.preventDefault();
    if (!questions.every(question => answerIsValid(question, state))) return;
    state.submitted = true; save(); renderRound();
    byId('feedback-receipt').open = false; byId('feedback-receipt').querySelector('summary').focus();
  });
  byId('feedback-edit').addEventListener('click', () => {
    state.submitted = false; save(); renderRound(); renderQuestions();
    byId('feedback-round-form').querySelector('input')?.focus();
  });
  renderQuestions(); renderRound();
  
}
