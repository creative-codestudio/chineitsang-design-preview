const menu = document.querySelector('.menu');
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target) || event.target.closest('.menu a')) menu.open = false;
});
const tabs = [...document.querySelectorAll('[role="tab"]')];
function selectCourse(tab) {
  const panel = document.querySelector('#feature');
  for (const entry of tabs) {
    entry.setAttribute('aria-selected', String(entry === tab));
    entry.tabIndex = entry === tab ? 0 : -1;
  }
  panel.setAttribute('aria-labelledby', tab.id);
  panel.querySelector('img').src = 'assets/' + tab.dataset.photo;
  panel.querySelector('p').textContent = tab.dataset.desc;
  panel.querySelector('a').href = tab.dataset.url;
}
for (const [index, tab] of tabs.entries()) {
  tab.addEventListener('click', () => selectCourse(tab));
  tab.addEventListener('keydown', event => {
    const next = {ArrowRight:(index + 1) % tabs.length,ArrowDown:(index + 1) % tabs.length,ArrowLeft:(index + tabs.length - 1) % tabs.length,ArrowUp:(index + tabs.length - 1) % tabs.length,Home:0,End:tabs.length - 1}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    tabs[next].focus();
    selectCourse(tabs[next]);
  });
}
