const get = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stage = get('.firmament');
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
const satelliteStrip = get('.satellites');
const buttons = courses.map((course, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', course.querySelector('h3').textContent.trim());
  button.setAttribute('aria-controls', 'lesson-' + index);
  button.append(photos[index].cloneNode());
  satelliteStrip.append(button);
  return button;
});

let currentCourse = 0;
let orbitAngle = 0;
function showCourse(index) {
  let distance = index - currentCourse;
  if (Math.abs(distance) > 2) distance -= Math.sign(distance) * courses.length;
  orbitAngle -= distance * 90;
  currentCourse = index;
  courses.forEach((course, i) => {
    const active = i === index;
    course.querySelector('button').setAttribute('aria-expanded', String(active));
    course.querySelector('.lesson').inert = !active;
    photos[i].classList.toggle('selected', active);
    buttons[i].setAttribute('aria-pressed', String(active));
    buttons[i].style.setProperty('--a', (i * 90 + orbitAngle + 54) + 'deg');
  });
}
courses.forEach((course, index) => {
  const heading = course.querySelector('button');
  heading.addEventListener('click', () => {
    if (heading.getAttribute('aria-expanded') === 'true') {
      heading.setAttribute('aria-expanded','false');
      course.querySelector('.lesson').inert = true;
      buttons[index].setAttribute('aria-pressed','false');
    } else {
      showCourse(index);
    }
  });
  buttons[index].addEventListener('click', () => showCourse(index));
});
showCourse(0);

const phaseButtons = all('.phases button');
const moon = get('.touch-moon');
const shadow = get('.shade').getContext('2d');
const starCanvas = get('.dust');
const sky = starCanvas.getContext('2d');
const pause = get('.motion');
let selectedPhase = 2;
let phase = reduced.matches ? 2 : .08;
let start = phase;
let target = 2;
let transitionTime = 0;
let duration = 1900;
let elapsed = 0;
let lastFrame = 0;
let loop = 0;
let visible = true;
let paused = false;
let drag = null;
let shimmerStart = -5000;
let shimmerX = .5;
let shimmerY = .45;
let width = 0, height = 0;

// Sweep the terminator along an ellipse. The sunlit limb stays on the photograph's edge.
function paintPhase(position) {
  const radius = shadow.canvas.width / 2;
  const amount = Math.min(1,Math.abs(position - 2)/2);
  shadow.clearRect(0,0,radius*2,radius*2);
  if (amount > .001) {
    shadow.save();
    shadow.translate(radius,radius);
    if (position > 2) shadow.scale(-1,1);
    const terminator = -Math.cos(amount * Math.PI * .765);
    shadow.beginPath();
    shadow.arc(0,0,radius,Math.PI*.5,Math.PI*1.5);
    shadow.ellipse(0,0,Math.abs(terminator)*radius,radius,0,-Math.PI*.5,Math.PI*.5,terminator<0);
    shadow.closePath();
    const shade = shadow.createLinearGradient(-radius,0,Math.max(-.85,terminator)*radius,0);
    shade.addColorStop(0,'rgba(59,39,112,.82)');
    shade.addColorStop(.75,'rgba(79,52,127,.72)');
    shade.addColorStop(1,'rgba(115,84,157,.56)');
    shadow.fillStyle = shade;
    shadow.fill();
    shadow.restore();
  }
  stage.style.setProperty('--night',amount);
  stage.style.setProperty('--glow',1-amount*.88);
}
function setPhase(index, speed=950) {
  selectedPhase = index;
  if (!paused && !reduced.matches) {
    const disk = moon.getBoundingClientRect();
    const scene = stage.getBoundingClientRect();
    shimmerX = (disk.left + disk.width / 2 - scene.left) / scene.width;
    shimmerY = (disk.top + disk.height / 2 - scene.top) / scene.height;
    shimmerStart = elapsed;
  }
  phaseButtons.forEach((button, i) => button.setAttribute('aria-pressed',String(i===index)));
  start = phase;
  target = index;
  transitionTime = 0;
  duration = speed;
  if (reduced.matches || paused) {
    phase = index;
    paintPhase(index);
  }
  schedule();
}
phaseButtons.forEach((button,i) => button.addEventListener('click',()=>setPhase(i)));
function phaseKey(event) {
  if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
  event.preventDefault();
  const next = {ArrowLeft:(selectedPhase+4)%5,ArrowRight:(selectedPhase+1)%5,Home:0,End:4};
  setPhase(next[event.key]);
  if (event.currentTarget !== moon) phaseButtons[selectedPhase].focus();
}
get('.phases').addEventListener('keydown',phaseKey);
moon.addEventListener('keydown',phaseKey);
moon.addEventListener('pointerdown',event=>{
  if (!event.isPrimary || event.button!==0) return;
  drag={startX:event.clientX,origin:phase,id:event.pointerId,moved:false};
  moon.setPointerCapture(event.pointerId);
});
moon.addEventListener('pointermove',event=>{
  if (!drag || drag.id!==event.pointerId) return;
  const dx=event.clientX-drag.startX;
  if (Math.abs(dx)>4) drag.moved=true;
  if (!drag.moved) return;
  phase=Math.max(0,Math.min(4,drag.origin + 4*dx/moon.offsetWidth));
  paintPhase(phase);
});
moon.addEventListener('pointerup',event=>{
  if (drag?.id!==event.pointerId) return;
  const next=drag.moved?Math.round(phase):(selectedPhase+1)%5;
  drag=null;
  setPhase(next);
});
moon.addEventListener('pointercancel',()=>{drag=null;setPhase(selectedPhase)});
moon.addEventListener('click',event=>{
  if (event.detail===0) setPhase((selectedPhase+1)%5);
});

const stars = Array.from({length:115},(_,i)=>({
  x:Math.random(), y:Math.random(), r:i%16===0?3+Math.random()*4:.4+Math.random()*1.4,
  offset:Math.random()*Math.PI*2, period:.45+Math.random()*1.1
}));
const pointer = {x:.5,y:.5};
stage.addEventListener('pointermove',event=>{
  const bounds=stage.getBoundingClientRect();
  pointer.x=(event.clientX-bounds.left)/bounds.width;
  pointer.y=(event.clientY-bounds.top)/bounds.height;
});
function paintStars() {
  sky.clearRect(0,0,width,height);
  const time=elapsed/1000;
  // A brief wave of light travels out from the moon after a change of phase.
  const wave = (elapsed - shimmerStart) / 1700;
  if (wave < 1 && !reduced.matches) {
    const radius = moon.offsetWidth * (.48 + .33 * (1 - (1-wave)**2));
    sky.save();
    sky.translate(width*shimmerX,height*shimmerY);
    sky.globalAlpha = .68*(1-wave)**2;
    sky.strokeStyle = '#fff9ee';
    sky.lineWidth = 1;
    sky.beginPath();
    sky.arc(0,0,radius,0,Math.PI*2);
    sky.stroke();
    for(let i=0;i<44;i++){
      const theta=i*2.39996 + wave*.12;
      const distance = radius*(1 + Math.sin(i*53)*.16*wave);
      sky.beginPath();
      sky.arc(Math.cos(theta)*distance,Math.sin(theta)*distance,1+(i%4)*.55,0,Math.PI*2);
      sky.fillStyle='#fffbee';
      sky.fill();
    }
    sky.restore();
  }
  for (const star of stars) {
    const x=star.x*width+Math.sin(time*.18+star.offset)*9;
    const y=star.y*height+Math.cos(time*.23+star.offset)*11;
    const influence = reduced.matches ? 0 : Math.max(0,1-Math.hypot(x-pointer.x*width,y-pointer.y*height)/140);
    const sparkle=.45+.33*Math.sin(time*star.period+star.offset);
    const r=star.r*(.8+.33*sparkle+influence*.85);
    sky.globalAlpha=Math.min(.96,sparkle+influence*.5);
    sky.fillStyle='#fffdf5';
    sky.beginPath();
    if (star.r>3) {
      sky.moveTo(x,y-r*1.55);
      sky.quadraticCurveTo(x,y,x+r,y);
      sky.quadraticCurveTo(x,y,x,y+r*1.55);
      sky.quadraticCurveTo(x,y,x-r,y);
      sky.quadraticCurveTo(x,y,x,y-r*1.55);
    } else sky.arc(x,y,r,0,Math.PI*2);
    sky.fill();
  }
}
function sizeCanvas() {
  const density=Math.min(devicePixelRatio,2);
  width=stage.clientWidth;
  height=stage.clientHeight;
  starCanvas.width=Math.round(width*density);
  starCanvas.height=Math.round(height*density);
  sky.setTransform(density,0,0,density,0,0);
  paintStars();
}
function render(now) {
  const dt=lastFrame?Math.min(now-lastFrame,80):0;
  if (!lastFrame || dt>=30) {
    lastFrame=now;
    elapsed+=dt;
    if(!drag && phase!==target){
      transitionTime+=dt;
      const t=Math.min(1,transitionTime/duration);
      phase=t===1?target:start+(target-start)*(1-Math.cos(t*Math.PI))*.5;
      paintPhase(phase);
    }
    paintStars();
  }
  loop=requestAnimationFrame(render);
}
function schedule() {
  cancelAnimationFrame(loop);
  lastFrame=0;
  const stop=paused || reduced.matches || !visible || document.hidden;
  stage.classList.toggle('offstage',stop);
  if(!stop) loop=requestAnimationFrame(render);
}
pause.addEventListener('click',()=>{
  paused=!paused;
  stage.classList.toggle('paused',paused);
  pause.setAttribute('aria-label',paused?'動きを再開する':'動きを止める');
  schedule();
});
reduced.addEventListener('change',()=>{
  if(reduced.matches) {phase=target;paintPhase(phase);paintStars()}
  schedule();
});
document.addEventListener('visibilitychange',schedule);
new ResizeObserver(sizeCanvas).observe(stage);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(stage);
paintPhase(phase);
sizeCanvas();
schedule();

const reveal = new IntersectionObserver(entries=>{
  for(const entry of entries) {
    if(entry.isIntersecting) {
      entry.target.classList.remove('waiting');
      reveal.unobserve(entry.target);
    }
  }
},{rootMargin:'0px 0px 50px'});
if (!reduced.matches) {
  for (const section of all('.reveal')) {
    if(section.getBoundingClientRect().top>innerHeight) {
      section.classList.add('waiting');
      reveal.observe(section);
    }
  }
}
