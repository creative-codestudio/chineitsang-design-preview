const get = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stage = get('.stage');
const menuButton = get('.menubtn');
const drawer = get('#drawer');

function setMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  drawer.hidden = !open;
  document.body.classList.toggle('lock', open);
}

menuButton.addEventListener('click', () => setMenu(drawer.hidden));
document.addEventListener('click', event => {
  if (!event.target.closest('header') || event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !drawer.hidden) {
    setMenu(false);
    menuButton.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!drawer.hidden && !event.target.closest('header')) setMenu(false);
});

const slides = all('.scene');
let slideIndex = 0;
function changeSlide(step) {
  const previous = slides[slideIndex];
  slideIndex = (slideIndex + step + slides.length) % slides.length;
  if (!reduced.matches && !stage.classList.contains('paused')) {
    const origin = step > 0 ? '78% 68%' : '22% 40%';
    for (const slide of slides) {
      for (const effect of slide.getAnimations()) effect.cancel();
    }
    previous.animate([{opacity:1}, {opacity:1}, {opacity:0}], {duration:1150});
    slides[slideIndex].animate([
      {clipPath:'circle(0% at ' + origin + ')',opacity:.35},
      {clipPath:'circle(125% at ' + origin + ')',opacity:1}
    ], {duration:1250,easing:'cubic-bezier(.23,.74,.24,1)'});
  }
  slides.forEach((slide, i) => {
    slide.classList.toggle('visible', i === slideIndex);
    slide.inert = i !== slideIndex;
    slide.setAttribute('aria-hidden', String(i !== slideIndex));
  });
  get('.count').textContent = String(slideIndex + 1).padStart(2, '0');
  stage.style.setProperty('--offset', (slideIndex * 100) + '%');
}

get('.controls .prev').addEventListener('click', () => changeSlide(-1));
get('.controls .next').addEventListener('click', () => changeSlide(1));
stage.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    changeSlide(event.key === 'ArrowLeft' ? -1 : 1);
    if (event.target.closest('.scene')) slides[slideIndex].querySelector('a').focus();
  }
});
let startPoint;
stage.addEventListener('touchstart', event => {
  startPoint = event.touches.length === 1 ? event.touches[0] : null;
}, {passive:true});
stage.addEventListener('touchend', event => {
  if (!startPoint) return;
  const dx = event.changedTouches[0].clientX - startPoint.clientX;
  const dy = event.changedTouches[0].clientY - startPoint.clientY;
  if (Math.abs(dx) > Math.max(55, Math.abs(dy) * 1.6)) changeSlide(dx < 0 ? 1 : -1);
  startPoint = null;
}, {passive:true});

const motion = get('.motion');
motion.addEventListener('click', () => {
  const paused = stage.classList.toggle('paused');
  motion.setAttribute('aria-label', paused ? '動きを再開する' : '動きを止める');
});
const petals = all('.petal');
function setWind(x, y) {
  if (reduced.matches || stage.classList.contains('paused')) return;
  petals.forEach((petal, i) => {
    const depth = (i % 3 + 1) * 10;
    petal.style.setProperty('--dx', (depth * x) + 'px');
    petal.style.setProperty('--dy', (depth * y) + 'px');
  });
}
stage.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse') return;
  const bounds = stage.getBoundingClientRect();
  setWind((event.clientX - bounds.left) / bounds.width - .5, (event.clientY - bounds.top) / bounds.height - .5);
});
stage.addEventListener('pointerleave', () => setWind(0, 0));
new IntersectionObserver(([entry]) => stage.classList.toggle('offstage', !entry.isIntersecting)).observe(stage);

const topics = all('.topics li');
let topicIndex = 0;
function showTopic(step) {
  topicIndex = (topicIndex + step + topics.length) % topics.length;
  topics.forEach((topic, index) => topic.hidden = index !== topicIndex);
}
showTopic(0);
get('.topics ul').setAttribute('aria-live', 'polite');
get('.topicnav .prev').addEventListener('click', () => showTopic(-1));
get('.topicnav .next').addEventListener('click', () => showTopic(1));

const courses = all('.course');
const photos = all('.print img');
function showCourse(index) {
  courses.forEach((course, i) => {
    const active = i === index;
    course.querySelector('button').setAttribute('aria-expanded', String(active));
    course.querySelector('.lesson').inert = !active;
    photos[i].classList.toggle('selected', active);
  });
}
courses.forEach((course, i) => {
  const button = course.querySelector('button');
  button.addEventListener('click', () => {
    const top = button.getBoundingClientRect().top;
    const wasOpen = button.getAttribute('aria-expanded') === 'true';
    if (wasOpen) {
      button.setAttribute('aria-expanded', 'false');
      course.querySelector('.lesson').inert = true;
    } else {
      showCourse(i);
      if (matchMedia('(max-width:680px)').matches && top > 0) {
        const keepVisible = () => {
          if (button.getBoundingClientRect().top < 0) button.scrollIntoView({block:'start'});
        };
        if (reduced.matches) keepVisible();
        else course.querySelector('.lesson').addEventListener('transitionend', keepVisible, {once:true});
      }
    }
  });
});
showCourse(0);

if (!reduced.matches) {
  const reveals = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.remove('waiting');
        reveals.unobserve(entry.target);
      }
    }
  }, {rootMargin:'0px 0px 45px'});
  for (const block of all('.reveal')) {
    if (block.getBoundingClientRect().top > innerHeight) {
      block.classList.add('waiting');
      reveals.observe(block);
    }
  }
}
