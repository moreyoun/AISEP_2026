import './candidate.js';
import { initPreviewQuestionRound } from './preview-question-round.js';
import { batchQuestions, batchAnswerIsValid, restoreBatchFeedbackRound, batchFeedbackReceipt } from './batch-feedback-model.js';

// CR-02 stays a pending request on the existing S2 presentation basis.
// Answering cards does not create S3 or adopt a requirement change.
const draft = new URLSearchParams(location.search).get('draft') || 'default';
initPreviewQuestionRound({
  questions: batchQuestions,
  answerIsValid: batchAnswerIsValid,
  restoreRound: restoreBatchFeedbackRound,
  makeReceipt: batchFeedbackReceipt,
  storageKey: `aisep.storyboard.batch-feedback.round.v1.${draft}`,
  afterReply: 'I have the delivery details. The current system is unchanged; the batch and delivery changes will appear in a separate proposal.',
});
const log = document.getElementById('conversation-log');
log.scrollTop += document.getElementById('batch-feedback-turn').getBoundingClientRect().top - log.getBoundingClientRect().top - 16;
