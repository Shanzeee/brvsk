const root = document.documentElement;
const theme = document.querySelector('.theme');
const menu = document.querySelector('.menu-button');
const navigation = document.getElementById('navigation');

function setTheme(dark) {
  root.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-checked', String(dark));
}
setTheme(root.dataset.theme === 'dark');
theme.addEventListener('click', () => {
  setTheme(root.dataset.theme !== 'dark');
  try { localStorage.setItem('brvsk-theme', root.dataset.theme); } catch {}
});
window.addEventListener('pageshow', () => {
  try {
    const saved = localStorage.getItem('brvsk-theme');
    if (saved) setTheme(saved === 'dark');
  } catch {}
});

function setExpanded(open) {
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => setExpanded(menu.getAttribute('aria-expanded') !== 'true'));
navigation.addEventListener('click', () => setExpanded(false));
document.addEventListener('click', event => {
  if (!menu.contains(event.target) && !navigation.contains(event.target)) setExpanded(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setExpanded(false);
    menu.focus();
  }
});
document.querySelector('.site-header').addEventListener('focusout', event => {
  if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
});
window.matchMedia('(max-width: 700px)').addEventListener('change', () => setExpanded(false));

document.querySelector('[data-year]').textContent = new Date().getFullYear();

const viewer = document.getElementById('screen-viewer');
if (viewer?.showModal) {
  const shot = document.querySelector('#planeta .screenshot');
  shot.setAttribute('aria-haspopup', 'dialog');
  shot.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    viewer.showModal();
    viewer.scrollTop = 0;
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
}
