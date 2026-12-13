(() => {
  const tabs = all('.lunar-tabs button');
  const stage = get('.stage');
  const screen = get('.veil');
  const ink = screen.getContext('2d');
  const photos = all('.print img');
  const controls = get('.pips');
  const range = matchMedia('(max-width:680px)');
  const active = () => !reduced.matches && !stage.matches('.paused,.offstage') && !document.hidden;

  // Keep the same slide state for the phase buttons, arrows, swipe and keyboard.
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => {
      if (i !== slideIndex) changeSlide(i - slideIndex);
    });
  });
  function revealPhoto() {
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === slideIndex)));
    if (!active()) return;
    const halo = get('.petal-halo');
    halo.getAnimations().forEach(animation => animation.cancel());
    halo.animate([
      {transform:'translate(-50%,-50%) rotate(0deg) scale(1)'},
      {transform:'translate(-50%,-50%) rotate(13deg) scale(1.055)',offset:.48},
      {transform:'translate(-50%,-50%) rotate(0deg) scale(1)'}
    ], {duration:1850,easing:'cubic-bezier(.24,.75,.26,1)'});
  }
  new MutationObserver(revealPhoto).observe(get('.count'),{childList:true});
  revealPhoto();

  let lastCourse = 0;
  let angle = 50;
  const courseButtons = courses.map((course, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label',course.querySelector('h3').textContent.trim());
    button.setAttribute('aria-controls','lesson-' + i);
    button.append(photos[i].cloneNode());
    button.addEventListener('click', () => showCourse(i));
    controls.append(button);
    return button;
  });
  function rotatePictures() {
    const current = courses.findIndex(course => !course.querySelector('.lesson').inert);
    if (current !== -1) {
      let step = current - lastCourse;
      if (Math.abs(step) > 2) step -= Math.sign(step) * courses.length;
      angle -= step * 90;
      lastCourse = current;
    }
    courseButtons.forEach((button, i) => {
      button.style.setProperty('--phase',(angle + i * 90) + 'deg');
      button.setAttribute('aria-pressed',String(current === i));
    });
  }
  new MutationObserver(rotatePictures).observe(get('.syllabus'),{
    attributes:true,subtree:true,attributeFilter:['aria-expanded']
  });
  rotatePictures();

  // The moving hem sits below the hands. Every thread follows the same two curves.
  let time = 0;
  let last = 0;
  let frame;
  let width = 0;
  let height = 0;
  let pointer = 0;
  let wind = 0;
  function drawVeil() {
    ink.clearRect(0,0,width,height);
    const mobile = range.matches;
    const depth = mobile ? height * .15 : height * .26;
    const waves = [
      { tone: '217,112,155', left:.42, right:1.65, offset:0 },
      { tone: '194,118,191', left:1.3, right:.84, offset:1.8 },
      { tone: '255,255,255', left:.9, right:1.2, offset:3.9 }
    ];
    for (const wave of waves) {
      const phase = time * .54 + wave.offset;
      const edge = depth * (.075 * Math.sin(phase) + wind * .1);
      const start = height - wave.left * depth + edge;
      const end = height - wave.right * depth - edge;
      const lift = Math.sin(phase*.83) * depth*.22;
      for (let line = 0; line < 48; line++) {
        const progress = line / 47;
        const bend = progress * depth;
        const y1 = start + bend*.97;
        const y2 = end + bend*1.23;
        const strength = Math.pow(1-progress,1.6);
        ink.beginPath();
        ink.moveTo(-2,y1);
        ink.bezierCurveTo(
          width*(.24 + .06*Math.cos(phase)),height + lift - bend*.35,
          width*(.76 + .05*Math.sin(phase)),height - lift + bend*.12,
          width+2,y2
        );
        ink.strokeStyle = 'rgba(' + wave.tone + ',' + (line===0?.35:.16*strength) + ')';
        ink.lineWidth = line===0 ? 1 : depth/31;
        ink.stroke();
      }
    }
  }
  function render(now) {
    const delta = Math.min(80,now-last);
    if (delta > 32) {
      time += delta/1000;
      last = now;
      wind += (pointer-wind) * .055;
      drawVeil();
    }
    frame = requestAnimationFrame(render);
  }
  function resume() {
    cancelAnimationFrame(frame);
    if (active()) frame = requestAnimationFrame(render);
    else if (reduced.matches) drawVeil();
  }
  new ResizeObserver(() => {
    width = stage.clientWidth;
    height = stage.clientHeight;
    const scale = Math.min(devicePixelRatio,1.5);
    screen.width = Math.round(width*scale);
    screen.height = Math.round(height*scale);
    ink.setTransform(scale,0,0,scale,0,0);
    drawVeil();
  }).observe(stage);
  stage.addEventListener('pointermove',event => {
    pointer = (event.clientX - stage.getBoundingClientRect().left) / width - .5;
  });
  stage.addEventListener('pointerleave',()=>{pointer=0});
  new MutationObserver(resume).observe(stage,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',resume);
  reduced.addEventListener('change',resume);
  resume();
})();
