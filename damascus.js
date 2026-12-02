/* Damascus layers: positive material widths, internal breathing, nested eyes. */
(() => {
  const canvas = document.querySelector('#river-canvas');
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => Math.min(1, Math.max(0, n));
  const ease = n => n * n * n * (n * (n * 6 - 15) + 10);
  const mix = (a, b, t) => a + (b - a) * t;
  const gaussian = (x, center, radius) => Math.exp(-(((x - center) / radius) ** 2));
  let target = 0, morphStart = -10000, origin = .5;
  let width = innerWidth, height = innerHeight, clock = 0, last = null, frame = 0;
  let paused = false, visible = true, transition = null, bounds = null;
  const fluid=window.FluidFlow.create();
  const displaced={x:0,y:0};
  let hoverEnabled=true;
  function vertex(x,y,first=false) {
    fluid.map(x,y,displaced);
    if(first)ctx.moveTo(displaced.x,displaced.y);else ctx.lineTo(displaced.x,displaced.y);
  }
  const state = { expansion: 0, dissolve: 0, opacity: 1 };
  const count = 41;
  const palette = ['#161715', '#c3c3c0', '#555653', '#faf9f5', '#b3b4b1', '#171816', '#f5f3ed', '#686966'];
  const mass = [1.9, .4, 1, .35, 2.9, .55, .3, 1.4, .45, 3.5];
  const layerWidths = new Float64Array(count - 1);
  const eyes = [
    {band:9, x:.31, radius:.10, phase:.5},
    {band:19, x:.67, radius:.14, phase:2.1},
    {band:29, x:.79, radius:.08, phase:4.2},
    {band:34, x:.46, radius:.12, phase:5.6}
  ];
  let hitSamples = 0, hitLines = [], currentWeights = null, sourceWeights = null, sourceSamples = 0;
  // Positive widths are accumulated before deformation. A layer can swell
  // locally without ever passing through either neighbour.
  function materialWidths(u, breath) {
    let total = 0;
    for (let i = 0; i < count - 1; i++) {
      const phase = i * 1.91;
      const slow = Math.sin(u * 10.2 + phase + breath * .73);
      const fold = Math.sin(u * 24.5 - i * .83 - breath * .51);
      const ripple = Math.sin(u * 43 + phase + breath * .29);
      const width = mass[i % mass.length] * Math.exp(.78 * slow + .43 * fold + .16 * ripple);
      layerWidths[i] = width; total += width;
    }
    return total;
  }
  function fit() {
    width = innerWidth; height = innerHeight;
    const ratio = Math.min(devicePixelRatio || 1, 1.8);
    canvas.width = width * ratio; canvas.height = height * ratio;
    canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
    ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }
  // Every component is increasing in q. Convex combinations cannot cross,
  // including while the blend varies along x or reverses mid-transition.
  function profile(u, kind) {
    const t = u * 7.5;
    const breath = clock * .00032;
    let center = .055 * Math.sin(t) + .026 * Math.sin(t * 1.73 + .8)
      + .014 * Math.sin(t * 2.3 + breath) + .008 * Math.sin(t * 4.7 - breath * .67);
    let halfWidth = .185 + .018 * Math.sin(t * 1.35 + breath * .43);
    let a = .19 * gaussian(u, .27, .17), b = .18 * gaussian(u, .70, .15);
    let qa = -.16 + .10 * Math.sin(t + breath * .8), qb = .25 + .08 * Math.cos(t * 1.2 - breath), sharp = 4;
    if (kind === 1) {
      center += .035 * Math.sin(t * 2.1 + .7) + .012 * Math.sin(t * 4.3);
      halfWidth += .014 * Math.sin(t * 2.6);
      a = .28 * gaussian(u, .35, .16); b = .25 * gaussian(u, .76, .12);
      qa = .14 * Math.sin(t); qb = -.3; sharp = 5;
    } else if (kind === 2) {
      center += .042 * Math.tanh(Math.sin(t * 2.3) * 1.5);
      halfWidth += .012 * Math.cos(t * 3.1);
      a = .20 * (.5 + .5 * Math.sin(t * 2.3)); b = .12;
      qa = .23 * Math.sin(t * 1.1); qb = -.28; sharp = 3.8;
    } else if (kind === 3) {
      center -= .125 * gaussian(u, .52, .17);
      halfWidth += .025 * gaussian(u, .52, .22);
      a = .30 * gaussian(u, .52, .23); b = .12 * gaussian(u, .78, .16);
      qa = .10; qb = -.3; sharp = 5.5;
    } else if (kind === 4) {
      center *= .8;
      halfWidth += .013 * Math.sin(t * .8);
      a = .30 * gaussian(u, .25, .15) + .25 * gaussian(u, .81, .14);
      b = .28 * gaussian(u, .53, .17); qa = -.2; qb = .22; sharp = 3.4;
    }
    const lowA = Math.tanh((-1 - qa) * sharp), lowB = Math.tanh((-1 - qb) * sharp);
    return {center, halfWidth, a, b, qa, qb, sharp, lowA, lowB,
      rangeA: Math.tanh((1 - qa) * sharp) - lowA, rangeB: Math.tanh((1 - qb) * sharp) - lowB};
  }
  function field(p, q) {
    const spreadA = 2 * (Math.tanh((q - p.qa) * p.sharp) - p.lowA) / p.rangeA - 1;
    const spreadB = 2 * (Math.tanh((q - p.qb) * p.sharp) - p.lowB) / p.rangeB - 1;
    return p.center + p.halfWidth * ((1 - p.a - p.b) * q + p.a * spreadA + p.b * spreadB);
  }
  function sourceWeight(x, k) {
    if (!sourceWeights) return k === 0 ? 1 : 0;
    const position = x * sourceSamples;
    const left = Math.min(sourceSamples, Math.floor(position));
    const right = Math.min(sourceSamples, left + 1);
    return mix(sourceWeights[left * 5 + k], sourceWeights[right * 5 + k], position - left);
  }
  function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    if (!visible) return;
    const base = bounds || {top: height * .36, height: height * .40};
    const expansion = state.expansion;
    const separation = ease(clamp((state.dissolve - .06) / .94));
    const cy = mix(base.top + base.height / 2, height / 2, expansion);
    const baseScale = base.height / .68;
    const scale = mix(baseScale, height * 3.7, expansion);
    // All layers use the same material x coordinate, including during dissolve.
    const drift = clock * .000003 + separation * .22;
    const breath = clock * .00032;
    const morph = reduced.matches ? 1 : clamp((performance.now() - morphStart) / 1700);
    const samples = Math.max(150, Math.ceil(width / 4));
    if (hitSamples !== samples) {
      hitSamples = samples;
      hitLines = Array.from({length: count}, () => ({visible: false, y: new Float32Array(samples + 1)}));
      currentWeights = new Float32Array((samples + 1) * 5);
    }
    const alpha = (1 - ease(clamp((state.dissolve - .18) / .82))) * state.opacity;
    for (let step = 0; step <= samples; step++) {
      const x = step / samples, u = x - drift;
      const distance = x >= origin ? x - origin : (origin - x) * .45;
      const blend = ease(clamp(morph * 1.8 - distance * .8));
      const profiles = [];
      let center = 0;
      for (let k = 0; k < 5; k++) {
        const weight = mix(sourceWeight(x, k), k === target ? 1 : 0, blend);
        currentWeights[step * 5 + k] = weight;
        if (weight > 0) {profiles[k] = profile(u, k); center += field(profiles[k], 0) * weight;}
      }
      const totalWidth = materialWidths(u, breath);
      let q = -1;
      for (let line = 0; line < count; line++) {
        if (line) q += 2 * layerWidths[line - 1] / totalWidth;
        let y = 0;
        for (let k = 0; k < 5; k++) {
          const weight = currentWeights[step * 5 + k];
          if (weight > 0) y += field(profiles[k], q) * weight;
        }
        hitLines[line].y[step] = cy + center * baseScale * (1 - expansion)
          + (y - center) * scale + q * separation * height * .65;
      }
    }
    hitLines.forEach(line => {line.visible = alpha > .005;});
    ctx.globalAlpha = alpha;
    const inset = separation * .47;
    for (let line = 0; line < count - 1 && alpha > .005; line++) {
      const top = hitLines[line].y, bottom = hitLines[line + 1].y;
      ctx.beginPath();
      for (let step = 0; step <= samples; step++) {
        const px = step / samples * width, py = mix(top[step], bottom[step], inset);
        vertex(px,py,!step);
      }
      for (let step = samples; step >= 0; step--) vertex(step / samples * width, mix(top[step], bottom[step], 1 - inset));
      ctx.closePath(); ctx.fillStyle = palette[line % palette.length]; ctx.fill();
    }
    // Nested lens-shaped inclusions stay within their parent material layer.
    // Their widths breathe independently; they share the surrounding layer's flow.
    if (alpha > .005) for (const eye of eyes) {
      const cx = eye.x + .022 * Math.sin(breath * .47 + eye.phase);
      const radius = eye.radius * (1 + .13 * Math.sin(breath * .81 + eye.phase));
      const top = hitLines[eye.band].y, bottom = hitLines[eye.band + 1].y;
      for (const [size, color] of [[.39, '#f5f3ed'], [.25, '#a9aaa7'], [.12, '#252622']]) {
        ctx.beginPath();
        for (let side = 0; side < 2; side++) for (let j = 0; j <= 64; j++) {
          const t = (side ? 64 - j : j) / 64;
          const x = cx + (t * 2 - 1) * radius;
          const s = clamp(x) * samples, left = Math.floor(s), right = Math.min(samples, left + 1);
          const low = mix(top[left], top[right], s - left), high = mix(bottom[left], bottom[right], s - left);
          const swell = Math.pow(Math.sin(Math.PI * t), 1.2);
          const center = .5 + .045 * Math.sin(t * 6 + breath + eye.phase);
          const fraction = .5 + (center - .5 + (side ? 1 : -1) * size * swell) * (1 - inset * 2);
          const y = mix(low, high, fraction);
          vertex(x*width,y,!side&&!j);
        }
        ctx.closePath(); ctx.fillStyle = color; ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    // Symbols read untouched material coordinates, never the hover deformation.
    const points = [.16, .39, .63, .84].map((baseX, i) => {
      const x = baseX + Math.sin(clock * .00025 + i * 2) * .008;
      const s = x * samples, left = Math.floor(s), right = Math.min(samples, left + 1);
      const line = hitLines[Math.round([.43, .63, .39, .55][i] * (count - 1))];
      return {x: x * width, y: mix(line.y[left], line.y[right], s - left) - base.top};
    });
    window.dispatchEvent(new CustomEvent('riverframe', {detail: points}));
  }
  function tick(now) {
    frame = 0;
    const dt = last === null ? 0 : Math.min(40, now - last); last = now;
    if (!paused && !reduced.matches && visible) clock += dt;
    // Entry freezes ambient motion but lets existing hover displacement settle.
    if (!reduced.matches && (!paused || !hoverEnabled)) fluid.update(dt,now);
    const morphing = !reduced.matches && now - morphStart < 1700;
    if (transition) {
      const p = reduced.matches || transition.duration === 0 ? 1 : clamp((now - transition.start) / transition.duration);
      const v = ease(p);
      for (const key in transition.to) state[key] = mix(transition.from[key], transition.to[key], v);
      if (p === 1) {const done = transition.resolve; transition = null; done();}
    }
    draw();
    if (!document.hidden && (transition || morphing || (visible && !reduced.matches && (!paused || (!hoverEnabled && fluid.active))))) frame = requestAnimationFrame(tick);
  }
  function wake() {if (!frame && !document.hidden) {last = null; frame = requestAnimationFrame(tick);}}
  window.river = {
    hitTest(x, y, radius = 10) {
      if (!visible || !ctx || !hitSamples || x < 0 || x > width) return false;
      const original=fluid.inverse(x,y);x=original.x;y=original.y;
      if(x<0 || x>width)return false;
      const dx = width / hitSamples;
      // Filled material is selectable too, including the centre of a broad band.
      const s = x / dx, left = Math.min(hitSamples, Math.floor(s)), right = Math.min(hitSamples, left + 1);
      if (hitLines[0].visible && state.dissolve === 0) {
        const top = mix(hitLines[0].y[left], hitLines[0].y[right], s - left);
        const bottom = mix(hitLines[count - 1].y[left], hitLines[count - 1].y[right], s - left);
        if (y >= top && y <= bottom) return true;
      }
      const first = Math.max(0, Math.floor((x - radius) / dx));
      const last = Math.min(hitSamples - 1, Math.floor((x + radius) / dx));
      return hitLines.some(line => {
        if (!line.visible) return false;
        for (let k = first; k <= last; k++) {
          const dy = line.y[k + 1] - line.y[k];
          const t = clamp(((x - k * dx) * dx + (y - line.y[k]) * dy) / (dx * dx + dy * dy));
          if ((x - (k + t) * dx) ** 2 + (y - line.y[k] - t * dy) ** 2 <= radius * radius) return true;
        }
        return false;
      });
    },
    select(index, x = .5) {
      if (target === index + 1) return;
      // Snapshot the actual spatial blend, not a single global approximation.
      sourceWeights = currentWeights?.slice() || null; sourceSamples = hitSamples;
      target = index + 1; origin = x; morphStart = performance.now(); wake();
    },
    setBounds(rect) {bounds = rect; draw();},
    show(value) {visible = value; if(!value)fluid.clear(); draw(); wake();},
    pause(value) {paused = value; wake();},
    setHoverEnabled(value) {hoverEnabled=value;fluid.setEnabled(value);wake();},
    reset() {Object.assign(state, {expansion: 0, dissolve: 0, opacity: 1}); this.select(-1);},
    tween(to, duration = 1000) {
      if (transition) {transition.resolve(); transition = null;}
      return new Promise(resolve => {transition = {from: {...state}, to, duration, start: performance.now(), resolve}; wake();});
    },
    finish() {if (transition) {Object.assign(state, transition.to); const done = transition.resolve; transition = null; draw(); done();}},
    get reduced() {return reduced.matches;}
  };
  window.addEventListener('pointermove', e => {
    if(!visible || paused || reduced.matches || !hoverEnabled || e.pointerType==='touch')return;
    fluid.move(e.clientX,e.clientY,performance.now());wake();
  }, {passive:true});
  document.addEventListener('pointerleave', () => {fluid.leave();wake();});
  window.addEventListener('blur', () => {fluid.leave();});
  window.addEventListener('resize', fit);
  document.addEventListener('visibilitychange', () => {if (document.hidden) {cancelAnimationFrame(frame); frame = 0;} else wake();});
  reduced.addEventListener('change', () => {if(reduced.matches)fluid.clear();wake();});
  fit(); wake();
})();
