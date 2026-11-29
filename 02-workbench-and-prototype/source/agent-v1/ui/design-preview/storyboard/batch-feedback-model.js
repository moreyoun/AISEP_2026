// Authored CR-02 clarification. Local answers do not create a batch candidate.
export const batchFeedback = 'Completed phones should be deliverable even when other phones in the batch are still waiting for evidence or review.';

export const batchQuestions = [
  {
    id: 'delivery-authority', title: 'Who can deliver an approved phone?',
    options: [
      { value: 'senior-reviewer', title: 'Senior reviewer', description: 'The senior reviewer delivers only after explicit human final approval.' },
      { value: 'administrator', title: 'Administrators', description: 'Administrators may deliver after current approval and all evidence and review checks pass.' },
    ],
    proposal: 'Senior reviewer',
    rationale: 'Assign delivery to an explicit existing authority. Delivery remains separate from approval and cannot bypass current evidence, independent reviews or conflict resolution.',
  },
  {
    id: 'delivery-content', title: 'What should staff receive?',
    options: [
      { value: 'report', title: 'Approved report', description: 'A fixed report linked to the current evidence, reviews and final approval.' },
      { value: 'report-and-photos', title: 'Report and original photos', description: 'The same fixed report, with its attributable original photo evidence.' },
    ],
    proposal: 'Approved report',
    rationale: 'A fixed approved report gives staff a stable, traceable handoff. Later evidence changes require new eligibility checks and cannot silently rewrite a delivered report.',
  },
];

export function batchAnswerIsValid(question, state) {
  const choice = state?.answers?.[question.id];
  if (choice === 'ai') return true;
  if (choice === 'other') {
    const text = state?.other?.[question.id];
    return typeof text === 'string' && text.trim().length > 0 && text.length <= 1200;
  }
  return question.options.some(option => option.value === choice);
}

export function restoreBatchFeedbackRound(saved) {
  const state = { answers: {}, other: {}, submitted: false };
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return state;
  for (const question of batchQuestions) {
    const choice = saved.answers?.[question.id];
    if (choice === 'ai' || choice === 'other' || question.options.some(option => option.value === choice)) state.answers[question.id] = choice;
    const text = saved.other?.[question.id];
    if (typeof text === 'string' && text.length <= 1200) state.other[question.id] = text;
  }
  state.submitted = saved.submitted === true && batchQuestions.every(question => batchAnswerIsValid(question, state));
  return state;
}

export function batchFeedbackReceipt(state) {
  if (!batchQuestions.every(question => batchAnswerIsValid(question, state))) throw new TypeError('Complete both delivery answers before recording the round.');
  return {
    origin: 'authored-local-design-review', change: 'CR-02', currentSnapshot: 'S2',
    sourceScope: 'current-storyboard-S2; not claimed equivalent to retained S2B/r10',
    workingDefinitionChanged: false, candidateCreated: false, productionAdoption: false, modelRun: null,
    answers: batchQuestions.map(question => {
      const choice = state.answers[question.id];
      const originalAnswer = choice === 'other' ? state.other[question.id] : choice === 'ai' ? 'Let AI decide' : question.options.find(option => option.value === choice).title;
      return {
        questionId: question.id, question: question.title, choice, originalAnswer,
        proposedChoice: choice === 'ai' ? question.proposal : null,
        rationale: choice === 'ai' ? question.rationale : null,
      };
    }),
  };
}
