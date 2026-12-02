/* Bounded, directional deformation of existing material; no new wave geometry. */
(() => {
  const defaults = Object.freeze({radius:180,maxDisplacement:25,trackingMs:120,inertiaMs:400,restoreMs:1200,speedScale:.65});
  function create(options={}) {
    const settings={...defaults,...options};
    let enabled=true,hasPointer=false,lastMove=-Infinity,lastX=0,lastY=0;
    let x=0,y=0,targetX=0,targetY=0,vx=0,vy=0,dx=0,dy=0;
    // max |gradient falloff| < 1.72 / radius. This cap keeps the shared
    // deformation injective even if tuning values are changed later.
    const limit=()=>Math.min(settings.maxDisplacement,settings.radius*.2);
    function move(px,py,now) {
      if(!enabled || !Number.isFinite(px+py+now))return;
      if(!hasPointer){hasPointer=true;lastX=px;lastY=py;lastMove=now;targetX=px;targetY=py;
        if(Math.hypot(dx,dy)<.01){x=px;y=py;}return;}
      const dt=Math.max(8,now-lastMove),deltaX=px-lastX,deltaY=py-lastY;
      // A new pointer sample replaces the force, not the visible displacement.
      const speed=Math.hypot(deltaX,deltaY)/dt;
      const strength=limit()*(1-Math.exp(-speed/settings.speedScale));
      const distance=Math.hypot(deltaX,deltaY);
      vx=distance?deltaX/distance*strength:0;vy=distance?deltaY/distance*strength:0;
      targetX=px;targetY=py;lastX=px;lastY=py;lastMove=now;
    }
    function update(dt,now) {
      if(dt<=0)return;
      const age=Math.max(0,now-lastMove);
      const follow=1-Math.exp(-dt/settings.trackingMs);
      x+=(targetX-x)*follow;y+=(targetY-y)*follow;
      const inertia=Math.exp(-Math.max(0,age-32)/(settings.inertiaMs/2.5));
      const restoring=age>48 || !enabled || !hasPointer;
      const response=1-Math.exp(-dt/(restoring?settings.restoreMs/3:settings.trackingMs));
      dx+=(vx*inertia-dx)*response;dy+=(vy*inertia-dy)*response;
      if(inertia<.0001 && Math.hypot(dx,dy)<.005){dx=0;dy=0;vx=0;vy=0;}
    }
    function weight(px,py) {
      const r2=((px-x)**2+(py-y)**2)/settings.radius**2;
      return r2>=1?0:(1-r2)**3;
    }
    function map(px,py,out={}) {
      const f=weight(px,py);out.x=px+dx*f;out.y=py+dy*f;return out;
    }
    function inverse(px,py,out={}) {
      let ax=px,ay=py;
      for(let i=0;i<7;i++){const f=weight(ax,ay);ax=px-dx*f;ay=py-dy*f;}
      out.x=ax;out.y=ay;return out;
    }
    return {settings,move,update,map,inverse,
      leave(){hasPointer=false;},
      setEnabled(value){enabled=value;hasPointer=false;},
      clear(){hasPointer=false;vx=vy=dx=dy=0;lastMove=-Infinity;},
      get active(){return Math.hypot(dx,dy)>.005 || Math.hypot(vx,vy)>.005;}
    };
  }
  window.FluidFlow={create,defaults};
})();
