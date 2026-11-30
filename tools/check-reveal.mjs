import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const context={window:{}};
vm.runInNewContext(fs.readFileSync(new URL('../shape-transition.js',import.meta.url),'utf8'),context);
const {plan,frame,duration}=context.window.ProjectReveal;
const polygons=[[[16,1],[21,11],[31,16],[21,21],[16,31],[11,21],[1,16],[11,11]],
  [[16,2],[30,16],[16,30],[2,16]],[[16,2],[31,29],[1,29]]];
const hole=[[16,10],[10,16],[16,22],[22,16]];
function inside(poly,x,y){let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [ax,ay]=poly[i],[bx,by]=poly[j];if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)hit=!hit;
}return hit;}
function contains(shape,m,x,y){
  const det=m.a*m.d-m.b*m.c,px=x-m.e,py=y-m.f;
  const u=(m.d*px-m.c*py)/det,v=(-m.b*px+m.a*py)/det;
  return shape===3?Math.hypot(u-16,v-16)<14:inside(polygons[shape],u,v)&&!(shape===1&&inside(hole,u,v));
}
assert.equal(duration,2500);
for(const viewport of [{width:390,height:844},{width:1440,height:900},{width:2560,height:1440}]){
  for(let shape=0;shape<4;shape++)for(const angle of [0,12*Math.PI/180]){
    const s=25/32*1.3, matrix={a:Math.cos(angle)*s,b:Math.sin(angle)*s,c:-Math.sin(angle)*s,d:Math.cos(angle)*s,e:viewport.width*.6,f:viewport.height*.5};
    const title={left:viewport.width*.06,top:210,width:Math.min(360,viewport.width*.82),height:64};
    const p=plan(matrix,shape,title,viewport),first=frame(p,0);
    for(const key of ['a','b','c','d','e','f'])assert(Math.abs(first[key]-matrix[key])<1e-9,'Exact starting matrix');
    let previous=0;
    for(let tick=0;tick<=250;tick++){
      const m=frame(p,tick/250),scale=Math.hypot(m.a,m.b);
      assert(scale>=previous-1e-9,'No reverse scaling or bounce');previous=scale;
      assert(Math.abs(Math.atan2(m.b,m.a)-angle)<1e-9,'No added rotation');
    }
    const mid=frame(p,.54);
    for(const x of [title.left,title.left+title.width])for(const y of [title.top,title.top+title.height])
      assert(contains(shape,mid,x,y),'Real title covered at the continuous middle frame');
    const last=frame(p,1);
    for(let y=0;y<=viewport.height;y+=viewport.height/12)for(let x=0;x<=viewport.width;x+=viewport.width/12)
      assert(contains(shape,last,x,y),'No exposed corners or hollow diamond hole at handoff');
  }
}
console.log('PASS: all four original silhouettes; exact initial matrix; continuous monotone scale; fixed orientation; title-first coverage; full viewport coverage including diamond hole at mobile, desktop and ultrawide sizes.');
