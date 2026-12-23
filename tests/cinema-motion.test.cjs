'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { makeCamera, createRacks, renderCinema } = require('../public/js/motion.js');

const viewports = [[320, 568], [390, 844], [844, 390], [768, 1024], [1440, 900],
  [2048, 1074], [2560, 1080], [3440, 1440], [3840, 2160]];
const epsilon = 1e-7;
function inBounds(pt, w, h) {
  assert(pt.every(Number.isFinite), JSON.stringify(pt));
  assert(pt[0] >= -epsilon && pt[0] <= w+epsilon && pt[1] >= -epsilon && pt[1] <= h+epsilon,
    `Projected point outside ${w}x${h}: ${pt}`);
}

test('camera clips crossing lines and filled polygons instead of discarding visible portions', () => {
  const camera = makeCamera(2048, 1074, .71);
  const z = camera.travel;
  assert.equal(camera.segment([0,0,z-10], [0,0,z-5]), null);
  const partial = camera.segment([0,0,z-5], [0,0,z+10]);
  assert(partial && partial.length === 2);
  partial.forEach(p => inBounds(p,2048,1074));
  const wide = camera.segment([-100,0,z+10], [100,0,z+10]);
  assert(wide);
  assert(Math.abs(wide[0][0]) < epsilon);
  assert(Math.abs(wide[1][0] - 2048) < epsilon);
  const clipped = camera.polygon([[-1,-1,z-1],[1,-1,z-1],[1,1,z+10],[-1,1,z+10]]);
  assert(clipped && clipped.length >= 3);
  clipped.forEach(p => inBounds(p,2048,1074));
});

test('camera uses one focal length at portrait, desktop and ultrawide sizes', () => {
  // At p=0, camera orientation and origin are documented constants. Generate
  // two perpendicular 1-unit vectors in its image plane at identical depth.
  for (const [w,h] of viewports) {
    const c = makeCamera(w,h,0), yaw=-.055;
    const camX=-.42, camY=.1, d=12;
    const world = (x,y) => [camX+x*Math.cos(yaw)+d*Math.sin(yaw),
      camY+y, -x*Math.sin(yaw)+d*Math.cos(yaw)];
    const a = c.point(world(0,0)), b = c.point(world(1,0)), v = c.point(world(0,1));
    assert(a && b && v);
    assert(Math.abs((b[0]-a[0])-(v[1]-a[1])) < epsilon, `${w}x${h}`);
    assert(Math.abs(a[2]-d)<epsilon);
  }
});

test('racks fade before entering dangerous close-range perspective and sort by camera depth', () => {
  for (const [w,h] of viewports) for (let i=0;i<=100;i++) {
    const p=i/100, c=makeCamera(w,h,p), racks=createRacks(c,p);
    for (let j=0;j<racks.length;j++) {
      const r=racks[j];
      assert(r.nearest>4.8 && r.alpha>0 && r.alpha<=1);
      if (j>0) assert(racks[j-1].depth>=r.depth);
      // At full opacity the front cannot exceed the viewport's height.
      if (r.alpha>.99) assert(c.focal*(r.bottom-r.top)/r.nearest < h);
    }
  }
});

test('every rendered frame emits finite, viewport-bounded coordinates', () => {
  let total=0;
  for (const [w,h] of viewports) {
    const mark = (x,y) => { inBounds([x,y],w,h); total++; };
    const ctx = {
      beginPath(){}, closePath(){}, moveTo:mark, lineTo:mark,
      arc(x,y,r){mark(x,y); assert(r>0 && r<=5);},
      stroke(){ assert(this.lineWidth>0 && Number.isFinite(this.lineWidth)); },
      fill(){}, fillRect(x,y,rw,rh){mark(x,y); assert.equal(rw,w);assert.equal(rh,h);},
      createRadialGradient(...v){assert(v.every(Number.isFinite));return {addColorStop(){}};},
      set globalAlpha(v){assert(Number.isFinite(v) && v>=0 && v<=1);}, 
    };
    // 51 stages, including the reported region, and the finite ambient sweep.
    for(let i=0;i<=50;i++) renderCinema(ctx,w,h,i/50,i/50);
    renderCinema(ctx,w,h,.71,.5);
  }
  assert(total>100000);
});
