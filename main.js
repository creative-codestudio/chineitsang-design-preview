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

const filmButtons = Array.from(document.querySelectorAll('[data-frame]'));
for (const button of filmButtons) {
  button.addEventListener('click', () => {
    for (const candidate of filmButtons) {
      const selected = candidate === button;
      candidate.setAttribute('aria-pressed', String(selected));
      document.getElementById(candidate.getAttribute('aria-controls')).hidden = !selected;
    }
  });
}
const specimenPhoto = document.querySelector('.specimen-photo img');
for (const entry of document.querySelectorAll('[data-specimen]')) {
  function displaySpecimen() {
    specimenPhoto.src = 'assets/' + entry.dataset.specimen + '.jpg';
  }
  entry.addEventListener('pointerenter', displaySpecimen);
  entry.addEventListener('focus', displaySpecimen);
}
