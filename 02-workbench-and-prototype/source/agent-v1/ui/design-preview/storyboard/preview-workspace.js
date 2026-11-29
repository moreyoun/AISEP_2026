// Display controls only; workflow progression stays in Conversation.
export function initPreviewWorkspace({initialView='prototype', scrollKey=view=>view, scrollState={}}={}) {
  const byId=id=>document.getElementById(id);
  const workspace=byId('workspace'),workbench=byId('workbench');
  let currentView=initialView,split=50;
  const viewScroll=scrollState,hiddenPanes={conversation:false,canvas:false};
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
    viewScroll[scrollKey(currentView)] = byId('canvas-content').scrollTop;
    currentView = tab.dataset.view;
    document.querySelectorAll('[data-view]').forEach(control => {
      const active = control.dataset.view === currentView;
      control.setAttribute('aria-selected', String(active)); control.tabIndex = active ? 0 : -1;
      byId(`view-${control.dataset.view}`).hidden = !active;
    });
    byId('canvas-content').scrollTop = viewScroll[scrollKey(currentView)] || 0;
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


  updatePaneLayout();
  return {
    showConversation(){hiddenPanes.conversation=false;updatePaneLayout();},
    showCanvas(){hiddenPanes.canvas=false;updatePaneLayout();},
  };
}
