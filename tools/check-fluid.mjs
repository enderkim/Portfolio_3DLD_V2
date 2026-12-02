import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const scope={window:{}};
vm.runInNewContext(fs.readFileSync(new URL('../fluid-flow.js',import.meta.url),'utf8'),scope);
const {create}=scope.window.FluidFlow;
function drive(vx,vy){
  const f=create();f.move(300,300,0);
  for(let t=16;t<=320;t+=16){f.move(300+vx*t,300+vy*t,t);f.update(16,t);}
  return f;
}
for(const [vx,vy] of [[1,0],[-1,0],[0,1],[0,-1],[.7,.7]]){
  const f=drive(vx,vy),p={x:300+vx*240,y:300+vy*240},mapped=f.map(p.x,p.y);
  const dx=mapped.x-p.x,dy=mapped.y-p.y;
  assert(dx*vx+dy*vy>2,'Flow follows input direction');
  assert(Math.hypot(dx,dy)<=25,'Bounded vector displacement');
  assert(Math.abs(dx*vy-dy*vx)<1e-9,'No radial attraction or circular wave');
}
const slow=drive(.12,0),fast=drive(.7,0);
const slowShift=slow.map(300+.12*240,300).x-(300+.12*240);
const fastShift=fast.map(300+.7*240,300).x-(300+.7*240);
assert(fastShift>slowShift*1.8,'Fast movement has stronger response');
const f=drive(.7,0),px=300+.7*240;
const initial=f.map(px,300).x-px;
f.leave();f.update(16,336);
assert(f.map(px,300).x-px>initial*.8,'Leaving does not snap back');
f.setEnabled(false);
f.move(0,0,340); // Ignored during project entry.
for(let t=352;t<=1520;t+=16)f.update(16,t);
assert(Math.abs(f.map(px,300).x-px)<2,'Settles after about 1.2 seconds');
for(let t=1536;t<=5000;t+=16)f.update(16,t);
assert(!f.active,'Settled flow releases its animation loop');
const field=drive(.7,.3);
for(let y=0;y<900;y+=13)for(let x=0;x<1400;x+=13){
  const a=field.map(x,y),b=field.map(x+.01,y),c=field.map(x,y+.01);
  assert(Math.hypot(a.x-x,a.y-y)<=25+1e-9);
  const determinant=((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))/.0001;
  assert(determinant>.65,'No folds, intersections or material inversion');
  const inverse=field.inverse(a.x,a.y);
  assert(Math.hypot(inverse.x-x,inverse.y-y)<.001,'Hit testing follows the deformed surface');
}
const far=field.map(1200,850);assert.equal(far.x,1200);assert.equal(far.y,850);
console.log('PASS: directional + speed response, 25px vector cap, inertia, smooth exit/recovery, disabled entry input, compact support, positive deformation Jacobian, and inverse hit testing.');
