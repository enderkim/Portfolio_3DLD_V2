/* Reveal the real, stationary project page through its existing SVG path. */
(() => {
  'use strict';
  const duration = 2500, split = .54;
  const clamp = n => Math.max(0, Math.min(1, n));
  const smooth = n => n * n * (3 - 2 * n);
  const mix = (a, b, t) => a + (b - a) * t;
  // A disk strictly inside each original silhouette guarantees full coverage,
  // including the hollow diamond: its solid upper arm is the reveal anchor.
  const interiors = [{x:16,y:16,r:5.5}, {x:16,y:6,r:2.6}, {x:16,y:19,r:8}, {x:16,y:16,r:13.8}];
  function plan(matrix, index, title, viewport) {
    const anchor = interiors[index];
    const scale = Math.hypot(matrix.a, matrix.b);
    const start = {x:matrix.a * anchor.x + matrix.c * anchor.y + matrix.e,
      y:matrix.b * anchor.x + matrix.d * anchor.y + matrix.f};
    const target = {x:title.left + title.width / 2, y:title.top + title.height / 2};
    const titleRadius = Math.hypot(title.width / 2, title.height / 2) + 8;
    const farthest = Math.max(...[[0,0],[viewport.width,0],[0,viewport.height],[viewport.width,viewport.height]]
      .map(([x,y]) => Math.hypot(x-target.x,y-target.y)));
    return {matrix,anchor,start,target,scale,
      middle:Math.max(scale * 2, titleRadius / anchor.r),
      end:Math.max(scale * 3, (farthest + 12) / anchor.r)};
  }
  function frame(plan, progress) {
    const p = clamp(progress), travel = smooth(clamp(p / split));
    const {matrix:m, anchor, scale:s0, middle:sm, end:sf} = plan;
    // Monotone cubic Hermite curves share a nonzero scale velocity at the join.
    const slope = Math.min((sm-s0)/split, (sf-sm)/(1-split)) * 1.4;
    const hermite = (a,b,va,vb,t,dt) => (2*t*t*t-3*t*t+1)*a + (t*t*t-2*t*t+t)*va*dt
      + (-2*t*t*t+3*t*t)*b + (t*t*t-t*t)*vb*dt;
    const scale = p < split ? hermite(s0,sm,0,slope,p/split,split)
      : hermite(sm,sf,slope,0,(p-split)/(1-split),1-split);
    const ratio = scale / s0;
    const a=m.a*ratio,b=m.b*ratio,c=m.c*ratio,d=m.d*ratio;
    const x=mix(plan.start.x,plan.target.x,travel),y=mix(plan.start.y,plan.target.y,travel);
    return {a,b,c,d,e:x-a*anchor.x-c*anchor.y,f:y-b*anchor.x-d*anchor.y};
  }
  function start({path, index, layer, title, onResize}) {
    const ns='http://www.w3.org/2000/svg';
    const originalParent=path.parentNode, originalNext=path.nextSibling;
    const originalTransform=path.getAttribute('transform');
    const screen=path.getScreenCTM();
    const matrix={a:screen.a,b:screen.b,c:screen.c,d:screen.d,e:screen.e,f:screen.f};
    const defsSvg=document.createElementNS(ns,'svg');
    defsSvg.setAttribute('width','0');defsSvg.setAttribute('height','0');
    defsSvg.setAttribute('aria-hidden','true');defsSvg.style.position='absolute';
    const defs=document.createElementNS(ns,'defs'),clip=document.createElementNS(ns,'clipPath');
    clip.id='project-entry-silhouette';clip.setAttribute('clipPathUnits','userSpaceOnUse');
    path.setAttribute('clip-rule','evenodd');
    // Move the selected path, rather than drawing a second symbol at its origin.
    clip.append(path);defs.append(clip);defsSvg.append(defs);document.body.append(defsSvg);
    layer.style.clipPath='url(#project-entry-silhouette)';
    let geometry, raf=0, ended=false, started=performance.now(), resolve;
    const promise=new Promise(done=>{resolve=done;});
    function measure() {
      onResize();
      const range=document.createRange();range.selectNodeContents(title);
      const rect=range.getBoundingClientRect();
      geometry=plan(matrix,index,rect,{width:layer.clientWidth,height:innerHeight});
    }
    function paint(progress) {
      const m=frame(geometry,progress);
      path.setAttribute('transform',`matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`);
    }
    function cleanup(completed) {
      if(ended)return;ended=true;cancelAnimationFrame(raf);
      window.removeEventListener('resize',resize);
      // Completion paints a covering frame before the synchronous layout handoff.
      if(completed)paint(1);
      resolve({completed,release(){
        layer.style.removeProperty('clip-path');
        if(originalTransform===null)path.removeAttribute('transform');else path.setAttribute('transform',originalTransform);
        path.removeAttribute('clip-rule');originalParent.insertBefore(path,originalNext);defsSvg.remove();
      }});
    }
    function tick(now) {const p=clamp((now-started)/duration);paint(p);if(p===1)cleanup(true);else raf=requestAnimationFrame(tick);}
    function resize() {measure();paint(clamp((performance.now()-started)/duration));}
    measure();paint(0);raf=requestAnimationFrame(tick);
    window.addEventListener('resize',resize);
    return {promise,finish:()=>cleanup(true),cancel:()=>cleanup(false)};
  }
  window.ProjectReveal={start,plan,frame,interiors,duration};
})();
