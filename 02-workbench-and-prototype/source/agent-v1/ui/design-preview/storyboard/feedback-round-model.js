// Authored CR-01 clarification. Answers are local drafts, not adoption authority.
export const reviewFeedback = 'Each phone needs two independent administrator reviews. If their decisions differ, a senior administrator should make the final decision.';
export const reviewFeedbackReference = Object.freeze({
  pageId: 'galaxy-device-detail:GAL-001', elementId: 'review',
  label: 'Senior reviewer area decisions and note', kind: 'review',
});

export const feedbackQuestions = [
  {
    id: 'visibility', title: 'When can administrators see each other’s review?',
    options: [
      { value: 'both-submitted', title: 'After both submit', description: 'Hide the other review, notes and outcome summaries until both reviews are complete.' },
      { value: 'final-approved', title: 'After final approval', description: 'Keep peer reviews private until the phone has a final decision.' },
    ],
    proposal: 'After both submit',
    rationale: 'Both administrators decide independently on the same evidence before seeing the other opinion. Missing evidence still blocks approval.',
  },
  {
    id: 'adjudicator', title: 'Who can settle a disagreement?',
    options: [
      { value: 'separate-senior', title: 'A separate senior administrator', description: 'Must be neither reviewer nor the person who supplied the photos.' },
      { value: 'non-reviewing-senior', title: 'A senior who did not review', description: 'Cannot be either reviewer, but may have supplied the photos.' },
    ],
    proposal: 'A separate senior administrator',
    rationale: 'A third account, separate from both reviewers and the evidence author, avoids deciding a disagreement about its own work.',
  },
];

export function answerIsValid(question, state) {
  const choice = state.answers[question.id];
  if (choice === 'ai') return true;
  if (choice === 'other') return typeof state.other[question.id] === 'string' && state.other[question.id].trim().length > 0 && state.other[question.id].length <= 1200;
  return question.options.some(option => option.value === choice);
}

export function restoreFeedbackRound(saved) {
  const state = { answers: {}, other: {}, submitted: false };
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return state;
  for (const question of feedbackQuestions) {
    const choice = saved.answers?.[question.id];
    if (choice === 'ai' || choice === 'other' || question.options.some(option => option.value === choice)) state.answers[question.id] = choice;
    if (typeof saved.other?.[question.id] === 'string') state.other[question.id] = saved.other[question.id];
  }
  state.submitted = saved.submitted === true && feedbackQuestions.every(question => answerIsValid(question, state));
  return state;
}

export function feedbackReceipt(state) {
  if (!feedbackQuestions.every(question => answerIsValid(question, state))) throw new TypeError('Complete both clarification answers before recording the round.');
  return {
    origin: 'authored-local-design-review', change: 'CR-01', currentSnapshot: 'S1',
    workingDefinitionChanged: false, candidateCreated: false, modelRun: null,
    answers: feedbackQuestions.map(question => {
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
