// UV positions are relative to the uncropped desktop and portrait photographs.
// Confine all displacement to the edges of the silk, outside the model's silhouette.
(() => {
  const stage = document.querySelector('.stage');
  const picture = stage.querySelector('.breathe picture');
  const image = picture.querySelector('img');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  if (location.protocol === 'file:' && !image.src.startsWith('data:')) return;
  const gl = canvas.getContext('webgl', { alpha:false, antialias:false });
  if (!gl) return;

  const vertex = `
    attribute vec2 xy;
    varying vec2 uv;
    void main(){
      gl_Position = vec4(xy,0.,1.);
      uv = vec2(.5 + .5*xy.x, .5 - .5*xy.y);
    }`;
  const fragment = `
    precision highp float;
    uniform sampler2D photo;
    uniform float t;
    uniform bool portrait;
    varying vec2 uv;
    void main(){
      float x=uv.x, y=uv.y;
      float silk;
      if(portrait){
        float train=smoothstep(.74,.92,y)*(1.-smoothstep(.23,.45,x));
        float hem=smoothstep(.86,.99,y);
        float plume=smoothstep(.60,.97,x)*(1.-smoothstep(.13,.25,y));
        silk=max(max(train,hem),plume);
      }else{
        float shoulder=smoothstep(.80,.97,x)*(1.-smoothstep(.37,.64,y));
        float train=smoothstep(.83-.25*x,.98-.25*x,y)*(1.-smoothstep(.39,.53,x));
        float hem=smoothstep(.92,.99,y)*smoothstep(.75,.97,x);
        silk=max(max(train,hem),shoulder);
      }
      float swell=sin(9.*x+5.*y-.86*t);
      float ripple=sin(19.*x-11.*y+.7*t);
      vec2 flow=vec2(.013*swell-.004*ripple,.014*ripple+.010*swell);
      vec2 edge=smoothstep(vec2(0.),vec2(.045),min(uv,1.-uv));
      vec3 color=texture2D(photo,uv+silk*edge*flow).rgb;
      gl_FragColor=vec4(color*(1.+.025*silk*sin(8.*x+4.*y-t)),1.);
    }`;
  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn('Silk effect unavailable:', gl.getShaderInfoLog(shader));
      return;
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('Silk effect unavailable:', gl.getProgramInfoLog(program));
    return;
  }
  gl.useProgram(program);
  const position = gl.getAttribLocation(program, 'xy');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  for (const edge of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) {
    gl.texParameteri(gl.TEXTURE_2D, edge, gl.CLAMP_TO_EDGE);
  }
  const time = gl.getUniformLocation(program, 't');
  const portrait = gl.getUniformLocation(program, 'portrait');
  let elapsed = 0;
  let previous = 0;
  let frame;
  let ready = false;
  function paint(now) {
    if (!previous || now - previous >= 32) {
      if (previous) elapsed += Math.min(now - previous, 70) / 1000;
      previous = now;
      gl.uniform1f(time, elapsed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    frame = requestAnimationFrame(paint);
  }
  function reconcile() {
    cancelAnimationFrame(frame);
    previous = 0;
    canvas.hidden = !ready || motion.matches;
    if (!canvas.hidden && !document.hidden && !stage.matches('.offstage,.paused') && picture.closest('.visible')) {
      frame = requestAnimationFrame(paint);
    }
  }
  function loadFrame() {
    if (!image.naturalWidth || gl.isContextLost()) return;
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform1i(portrait, canvas.height > canvas.width ? 1 : 0);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
    ready = true;
    reconcile();
    picture.append(canvas);
  }
  const observer = new MutationObserver(reconcile);
  for (const target of [stage, picture.parentElement]) {
    observer.observe(target,{attributes:true,attributeFilter:['class']});
  }
  canvas.addEventListener('webglcontextlost', () => {ready=false;reconcile()});
  document.addEventListener('visibilitychange',reconcile);
  motion.addEventListener('change',reconcile);
  image.addEventListener('load',loadFrame);
  if (image.complete) loadFrame();
})();
