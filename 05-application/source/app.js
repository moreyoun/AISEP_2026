// Static preview shell only. Business behavior lives in the Galaxy application package.
const primary = document.querySelector('.primary-link');
if (primary) primary.addEventListener('click', () => {
  document.body.dataset.packageNavigation = 'selected';
});
