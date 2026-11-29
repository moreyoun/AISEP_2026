// Project grouping for the authored Knowledge preview. No project writes or selection actions.
const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));

export function renderProjectIndex(data, state = {}) {
  const query = String(state.projectQuery || '');
  const project = {
    id:'galaxy-phone-inspection',
    title:'Galaxy Inspection',
    scope:'iPhone appearance inspection',
    sourceCount:data.document?.id ? 1 : 0,
    bindingCount:(data.bindings || []).length,
  };
  const matches = `${project.title} ${project.scope} ecoATM upstream diagnostic agent human final approval`.toLowerCase().includes(query.trim().toLowerCase());
  return `<a class="ks-home-back" href="01-library.html"><span aria-hidden="true">←</span> Knowledge</a>
    <header class="ks-page-heading"><h1>Project adaptations</h1></header>
    <div class="ks-project-index-tools"><label class="ks-search"><span class="visually-hidden">Search projects</span><input type="search" data-action="project-search" placeholder="Search projects" autocomplete="off" value="${esc(query)}"></label><span class="ks-note" role="status">${matches ? '1 project' : '0 projects'}</span></div>
    <div class="ks-project-index">${matches ? `<article class="ks-project-index-row" data-project-id="${esc(project.id)}"><div class="ks-project-index-name"><h2>${esc(project.title)}</h2><p>${esc(project.scope)}</p></div><div class="ks-project-index-meta"><span>${project.sourceCount} ${project.sourceCount === 1 ? 'source' : 'sources'}</span><span>${project.bindingCount} selected entries</span></div><a class="ks-button" href="05-project-adaptation.html">View project <span aria-hidden="true">→</span></a></article>` : '<div class="ks-empty"><h2>No matching projects</h2><p>Try a project name or scope.</p></div>'}</div>`;
}
