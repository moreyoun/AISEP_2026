import { initPreviewWorkspace } from './preview-workspace.js';
import { initPreviewComposer } from './preview-composer.js';
import { initProposalPrototype } from './proposal-prototype.js';
import { initProposalDsl } from './proposal-dsl.js';

const workspace = initPreviewWorkspace({ initialView: 'prototype' });
const draft = new URLSearchParams(location.search).get('draft') || 'default';
let prototype;
const composer = initPreviewComposer({
  storageKey: `aisep.storyboard.proposal.v1.${draft}`,
  onLocate(reference) {
    workspace.showCanvas();
    document.getElementById('tab-prototype').click();
    prototype?.locate(reference);
  },
});

prototype = initProposalPrototype(document.getElementById('prototype-mount'), {
  onReference(reference) {
    workspace.showConversation();
    composer.attachReference(reference);
  },
});
initProposalDsl(document.getElementById('dsl-mount'));

document.getElementById('confirm-requirements').addEventListener('click', () => {
  const notice = document.getElementById('confirmation-notice');
  notice.textContent = 'This is a local design preview. Requirements confirmation and generation are not connected.';
  notice.hidden = false;
});
