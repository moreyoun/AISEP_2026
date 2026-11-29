import { initPreviewQuestionRound } from './preview-question-round.js';
import { initPreviewWorkspace } from './preview-workspace.js';
import { initPreviewComposer } from './preview-composer.js';
import { initProposalPrototype } from './proposal-prototype.js';
import { initProposalDsl } from './proposal-dsl.js';
import { feedbackQuestions, reviewFeedbackReference, answerIsValid, restoreFeedbackRound, feedbackReceipt } from './feedback-round-model.js';

const byId = id => document.getElementById(id);
const draft = new URLSearchParams(location.search).get('draft') || 'default';
const roundKey = `aisep.storyboard.feedback.round.v1.${draft}`;
const workspace = initPreviewWorkspace({ initialView: 'prototype' });
let prototype;
function locate(reference) {
  workspace.showCanvas(); byId('tab-prototype').click(); prototype?.locate(reference);
}
const composer = initPreviewComposer({
  storageKey: `aisep.storyboard.feedback.composer.v1.${draft}`, onLocate: locate,
});
prototype = initProposalPrototype(byId('prototype-mount'), {
  initialRole: 'senior',
  onReference(reference) { workspace.showConversation(); composer.attachReference(reference); },
});
initProposalDsl(byId('dsl-mount'));
byId('feedback-locate').addEventListener('click', () => locate(reviewFeedbackReference));

initPreviewQuestionRound({
  questions: feedbackQuestions, answerIsValid, restoreRound: restoreFeedbackRound,
  makeReceipt: feedbackReceipt, storageKey: roundKey,
  afterReply: 'I have the details for the revised review flow. The current system is unchanged.',
});
// Open the same S1 device and the region referenced by the authored feedback.
prototype.locate(reviewFeedbackReference);
const log = byId('conversation-log');
log.scrollTop += byId('feedback-turn').getBoundingClientRect().top - log.getBoundingClientRect().top - 16;
