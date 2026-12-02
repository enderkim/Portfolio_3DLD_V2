import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const context = vm.createContext({window: {}});
for (const file of ['content.js', 'biography.js', 'outbreak.js']) vm.runInContext(read(file), context);
const documents = [read('index.html'), ...context.window.portfolioProjects.map(p => context.window.renderProjectCase(p))];
const references = new Set();
for (const html of documents) {
  for (const match of html.matchAll(/(?:src|poster|href)=["']([^"']+)["']/g)) {
    if (!/^(?:https?:|mailto:|#)/.test(match[1])) references.add(match[1].split('?')[0]);
  }
  assert(!/\[직접|이미지 삽입 영역|실제 작업 화면으로 교체/.test(html), 'Visible placeholder content');
}
for (const match of read('style.css').matchAll(/url\(['"]?([^)'"\s]+)['"]?\)/g)) references.add(match[1]);
for (const file of references) assert(fs.existsSync(path.join(root, file)), `Missing resource: ${file}`);
assert.equal(fs.readFileSync(path.join(root, 'assets/fonts/PretendardVariable.woff2')).toString('ascii', 0, 4), 'wOF2');

// Run the actual animation controller with a deterministic frame clock.
// This verifies lifecycle behaviour without requiring a browser dependency.
function animationEnvironment(reducedMotion, width = 390, height = 844) {
  let now = 0, frameId = 0;
  const queue = new Map(), listeners = new Map();
  let points = 0;
  let paths = [], activePath = [], symbols=[];
  const ctx = {clearRect() {paths = [];}, setTransform() {}, beginPath() {activePath = [];}, closePath() {},
    fill() {paths.push(activePath); assert(this.globalAlpha >= 0 && this.globalAlpha <= 1);},
    moveTo(x,y) {assert(Number.isFinite(x) && Number.isFinite(y)); activePath.push(y);},
    lineTo(x,y) {assert(Number.isFinite(x) && Number.isFinite(y)); activePath.push(y); points++;}};
  const doc = {hidden:false, querySelector:()=>({getContext:()=>ctx,style:{}}), addEventListener:(name, fn)=>listeners.set(name,fn)};
  const win = {addEventListener:(name,fn)=>listeners.set(name,fn), dispatchEvent(event){if(event.type==='riverframe')symbols=event.detail;}};
  const scope = vm.createContext({Math, window:win, document:doc, innerWidth:width, innerHeight:height, devicePixelRatio:2,
    matchMedia:()=>({matches:reducedMotion,addEventListener(){}}), performance:{now:()=>now},
    requestAnimationFrame:fn=>{queue.set(++frameId,fn);return frameId;}, cancelAnimationFrame:id=>queue.delete(id),
    CustomEvent:class {constructor(type, init) {this.type=type;this.detail=init.detail;}}});
  vm.runInContext(read('fluid-flow.js'), scope);
  vm.runInContext(read('damascus.js'), scope);
  return {river:win.river, doc, listeners, queue, get points(){return points;}, get paths(){return paths;},get symbols(){return symbols;},
    pointer(x,y,time){now=time;listeners.get('pointermove')({clientX:x,clientY:y,pointerType:'mouse'});},
    step(time) {now=time; const callbacks=[...queue.values()];queue.clear();callbacks.forEach(fn=>fn(now));}};
}
const reduced = animationEnvironment(true);
reduced.step(10);
assert.equal(reduced.queue.size, 0, 'Reduced motion must not run an ambient loop');
let complete = false;
reduced.river.tween({expansion:1}, 2000).then(()=>complete=true);
reduced.step(20); await Promise.resolve();
assert(complete, 'Reduced motion should finish transitions immediately');
assert.equal(reduced.queue.size, 0);
const normal = animationEnvironment(false);
normal.step(10); assert.equal(normal.queue.size, 1);
normal.doc.hidden = true; normal.listeners.get('visibilitychange')();
assert.equal(normal.queue.size, 0, 'Hidden documents must stop painting');
normal.doc.hidden = false; normal.listeners.get('visibilitychange')();
assert.equal(normal.queue.size, 1, 'Visible documents should resume');
normal.river.pause(true); normal.step(2000);
assert.equal(normal.queue.size, 0, 'Pause should stop ambient frames');
for (let i=0;i<4;i++) {normal.river.select(i);normal.step(4000+i*2000);}
let skipped = false;
normal.river.tween({dissolve:1}, 2000).then(()=>skipped=true);
normal.river.finish(); await Promise.resolve(); assert(skipped, 'Skip must resolve pending navigation');
assert(normal.points > 0);
const untouched=animationEnvironment(false,800,900),hovered=animationEnvironment(false,800,900);
untouched.step(0);hovered.step(0);
for(let t=16;t<=480;t+=16){hovered.pointer(300+t*.4,500,t);untouched.step(t);hovered.step(t);}
assert.equal(JSON.stringify(hovered.symbols),JSON.stringify(untouched.symbols),'Hover must never displace project symbols');
// Horizontal-only drag moves x; verify vertical drag affects the actual painted y too.
for(let t=496;t<=800;t+=16){hovered.pointer(492,500+(t-480)*.35,t);untouched.step(t);hovered.step(t);}
assert(hovered.paths.some((line,i)=>line.some((y,x)=>Math.abs(y-untouched.paths[i][x])>1)),'Actual river paint responds to directional flow');
assert.equal(JSON.stringify(hovered.symbols),JSON.stringify(untouched.symbols));
hovered.river.setHoverEnabled(false);hovered.river.pause(true);untouched.river.pause(true);
for(let t=816;t<=5800;t+=16){hovered.pointer(0,0,t);hovered.step(t);untouched.step(t);}
continuous(untouched.paths,hovered.paths);
assert.equal(hovered.queue.size,0,'Entry settles hover even with ambient motion paused');
function ordered(env) {
  if (!env.paths.length) return;
  assert.equal(env.paths.length, 52, 'Forty material bands and twelve nested eye surfaces');
  for (let line = 0; line < 40; line++) {
    const band = env.paths[line], samples = band.length / 2;
    for (let x = 0; x < samples; x++) {
      assert(band[x] < band[band.length - 1 - x], `Inverted material at band ${line}, sample ${x}`);
      if (line) {
        const previous = env.paths[line - 1];
        assert(band[x] >= previous[previous.length - 1 - x] - .001, `Overlapping bands at ${line}, sample ${x}`);
      }
    }
  }
  for (let eye = 40; eye < env.paths.length; eye++) {
    const lens = env.paths[eye];
    for (let x = 1; x < lens.length / 2 - 1; x++) {
      assert(lens[x] < lens[lens.length - 1 - x], 'An eye must retain its ordered edges');
    }
  }
}
function continuous(before, after) {
  assert.equal(after.length, before.length);
  for (let line = 0; line < before.length; line++) for (let x = 0; x < before[line].length; x++) {
    assert(Math.abs(before[line][x] - after[line][x]) < .002, 'Interrupted selection must preserve the painted geometry');
  }
}
const breathing = animationEnvironment(false, 800, 900);
breathing.step(0);
const beforeBreath = breathing.paths;
for (let t = 40; t <= 8000; t += 40) breathing.step(t);
ordered(breathing);
const afterBreath = breathing.paths;
// Compare thickness at the same advected material x. Translation alone would
// preserve thickness; this requires independent internal deformation.
let thicknessChange = 0;
for (let band = 0; band < 40; band++) {
  const a = beforeBreath[band], b = afterBreath[band], half = a.length / 2;
  const index = Math.floor(half * .45), shifted = index + 8000 * .000003 * (half - 1);
  const lo = Math.floor(shifted), hi = Math.ceil(shifted), blend = shifted - lo;
  const thickness = j => b[b.length - 1 - j] - b[j];
  thicknessChange = Math.max(thicknessChange, Math.abs(a[a.length - 1 - index] - a[index] - (thickness(lo) * (1 - blend) + thickness(hi) * blend)));
}
assert(thicknessChange > 2, 'Material widths must breathe independently of rightward translation');
const middle = afterBreath[19], sample = Math.floor(middle.length / 4);
assert(breathing.river.hitTest(sample / (middle.length / 2 - 1) * 800, (middle[sample] + middle[middle.length - 1 - sample]) / 2, 0), 'Broad band centres must reset selection');
assert(!breathing.river.hitTest(400, 0), 'Blank page space must not reset selection');
breathing.river.pause(true); breathing.step(8040);
const frozen = breathing.paths; breathing.step(9000); continuous(frozen, breathing.paths);
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const env = animationEnvironment(false, w, h); env.river.pause(true); env.step(0);
  let time = 0;
  for (const project of [0, 1, 2, 3, -1]) {
    const previous = env.paths; env.river.select(project, .39); env.step(time);
    continuous(previous, env.paths);
    for (const t of [170, 510, 850, 1200, 1700]) {env.step(time + t); ordered(env);}
    time += 1800; env.step(time);
  }
  env.river.select(0, .16); env.step(time + 600); time += 600;
  const midway = env.paths;
  env.river.select(3, .84); env.step(time); continuous(midway, env.paths);
  env.step(time + 500); ordered(env); time += 500;
  const reversing = env.paths;
  env.river.select(-1); env.step(time); continuous(reversing, env.paths);
  env.step(time + 1800); time += 1800;
  env.river.tween({expansion:1}, 1000);
  for (const t of [0, 250, 500, 750, 1000]) {env.step(time + t); ordered(env);}
  time += 1000; env.river.tween({dissolve:1}, 1000);
  for (const t of [0, 250, 500, 750, 950, 1000]) {env.step(time + t); ordered(env);}
}
console.log(`PASS: ${documents.length - 1} project renderers, ${references.size} resources, font, motion lifecycle, non-overlapping Damascus bands + eyes, internal breathing independent of drift, broad-band hit testing, and interrupted morph continuity at mobile + desktop sizes.`);
