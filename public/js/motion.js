(() => {
'use strict';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, t) => {
  const x = clamp((t - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};
const fract = x => x - Math.floor(x);
const rand = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
const lerpPoint = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

/* A single focal length in CSS pixels preserves proportions at every aspect ratio.
   Clip in camera space, BEFORE dividing by depth. Both strokes and filled
   polygons use the same near/side planes, so crossing a plane cannot cause a
   giant projected vertex or make a whole rack disappear. */
function makeCamera(w, h, p) {
  const open = smooth(.12, .77, p);
  const portrait = smooth(.5, 1.65, w / h);
  const cx = w * mix(.52, .65, portrait);
  const cy = h * mix(.38, .46, portrait);
  const focal = Math.min(h * .88, w * 1.13);
  const yaw = mix(-.055, .065, open);
  const camX = mix(-.42, .38, open);
  const camY = mix(.1, -.48, open);
  const travel = 9.5 * smooth(0, 1, p);
  const cos = Math.cos(yaw), sin = Math.sin(yaw), near = 2.25;
  const camera = ([x, y, z]) => {
    const dx = x - camX, dz = z - travel;
    return [dx * cos - dz * sin, y - camY, dx * sin + dz * cos];
  };
  // Distances are linear in camera space; visible points satisfy all five.
  const planes = [
    v => v[2] - near,
    v => v[0] + v[2] * cx / focal,
    v => -v[0] + v[2] * (w - cx) / focal,
    v => v[1] + v[2] * cy / focal,
    v => -v[1] + v[2] * (h - cy) / focal,
  ];
  const screen = v => [clamp(cx + focal * v[0] / v[2], 0, w),
    clamp(cy + focal * v[1] / v[2], 0, h)];
  function segment(a, b) {
    a = camera(a); b = camera(b);
    for (const plane of planes) {
      const da = plane(a), db = plane(b);
      if (da < 0 && db < 0) return null;
      if (da < 0) a = lerpPoint(a, b, da / (da - db));
      else if (db < 0) b = lerpPoint(a, b, da / (da - db));
    }
    return [screen(a), screen(b)];
  }
  function polygon(points) {
    let poly = points.map(camera);
    for (const plane of planes) {
      const clipped = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        const da = plane(a), db = plane(b);
        if (da >= 0) clipped.push(a);
        if ((da < 0) !== (db < 0)) clipped.push(lerpPoint(a, b, da / (da - db)));
      }
      poly = clipped;
      if (poly.length < 3) return null;
    }
    return poly.map(screen);
  }
  function point(world) {
    const v = camera(world);
    if (planes.some(plane => plane(v) < 0)) return null;
    return [...screen(v), v[2]];
  }
  return { cx, cy, focal, travel, depth: world => camera(world)[2], segment, polygon, point };
}

function createRacks(camera, p) {
  const spread = mix(2.95, 4.1, smooth(.22, .74, p));
  const dissolve = 1 - smooth(.61, .96, p);
  const racks = [];
  for (let n = 0; n < 20; n++) {
    const z = 7.5 + n * 2.95;
    for (const side of [-1, 1]) {
      const x = side * spread, xa = x - .69, xb = x + .69, zb = z + 2.05;
      const top = -1.8, bottom = 2.55;
      const nearest = Math.min(...[xa, xb].flatMap(px => [z, zb].map(pz => camera.depth([px, 0, pz]))));
      // Fade the rack *before* it becomes an oversized foreground object.
      const alpha = smooth(4.8, 7.5, nearest) * dissolve;
      if (alpha > .001) racks.push({ n, side, xa, xb, z, zb, top, bottom, nearest, alpha,
        depth: camera.depth([x, 0, (z + zb) / 2]) });
    }
  }
  return racks.sort((a, b) => b.depth - a.depth);
}

function renderCinema(ctx, w, h, p, ambient = 0) {
  const camera = makeCamera(w, h, p);
  const { cx, cy, travel } = camera;
  const network = smooth(.54, .96, p);
  const corridor = 1 - .65 * network;
  const floor = 2.7, ceiling = -3;
  function line(a, b, color, width = 1) {
    const pts = camera.segment(a, b);
    if (!pts) return;
    ctx.beginPath(); ctx.moveTo(...pts[0]); ctx.lineTo(...pts[1]);
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  }
  function poly(vertices, color) {
    const pts = camera.polygon(vertices);
    if (!pts) return;
    ctx.beginPath(); ctx.moveTo(...pts[0]);
    pts.slice(1).forEach(v => ctx.lineTo(...v));
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  }
  function beacon(world, color, size = 1) {
    const a = camera.point(world);
    if (!a) return;
    const r = clamp(camera.focal * size / a[2], .6, 5);
    ctx.beginPath(); ctx.arc(a[0], a[1], r, 0, 2 * Math.PI);
    ctx.fillStyle = color; ctx.fill();
  }

  ctx.globalAlpha = 1;
  const light = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * .77);
  light.addColorStop(0, '#58686e'); light.addColorStop(.40, '#303a40'); light.addColorStop(1, '#11171b');
  ctx.fillStyle = light; ctx.fillRect(0, 0, w, h);

  // Stable world-space floor/ceiling tiles, with fine rails and a depth grid.
  ctx.globalAlpha = corridor;
  for (let k = -12; k <= 12; k++) {
    const x = k * .95;
    line([x, floor, 0], [x, floor, 70], 'rgba(166,188,196,.20)', .7);
    line([x, ceiling, 0], [x, ceiling, 70], 'rgba(166,188,196,.12)', .65);
  }
  for (let z = 0; z <= 66; z += 1.5) {
    line([-13, floor, z], [13, floor, z], 'rgba(166,188,196,.18)', .75);
    line([-13, ceiling, z], [13, ceiling, z], 'rgba(166,188,196,.10)', .65);
  }

  // Rack cases, subdivided faceplates, ventilation slots, aisle-side panels and LEDs.
  // Cull offscreen faces and bound detail density by their projected size.
  for (const rack of createRacks(camera, p)) {
    const { n, side, xa, xb, z, zb, top, bottom, alpha } = rack;
    ctx.globalAlpha = alpha;
    const sx = side < 0 ? xb : xa;
    const front = [[xa, top, z], [xb, top, z], [xb, bottom, z], [xa, bottom, z]];
    const aisle = [[sx, top, z], [sx, top, zb], [sx, bottom, zb], [sx, bottom, z]];
    if (!camera.polygon(front) && !camera.polygon(aisle)) continue;
    poly(aisle, '#253036');
    poly(front, side < 0 ? '#3e494f' : '#333d43');
    const unitPixels = camera.focal / rack.depth;
    for (let j = 0; j < 10; j++) {
      const y = top + .13 + j * (bottom - top - .26) / 10;
      const yb = y + .32;
      poly([[xa+.08,y,z],[xb-.08,y,z],[xb-.08,yb,z],[xa+.08,yb,z]], '#20282d');
      line([xa+.12,y+.05,z],[xb-.12,y+.05,z],'#59666d',.8);
      // Fine vents and LEDs fade out when they become subpixel details.
      const detail = smooth(15, 30, unitPixels);
      if (detail > .001) {
        ctx.globalAlpha = alpha * detail;
        for (let k = 0; k < 3; k++) {
          const yy = y + .13 + k * .045;
          line([xa+.19,yy,z],[xb-.36,yy,z],'rgba(154,174,181,.34)',.65);
        }
        const pulse = .45 + .55 * (.5 + .5 * Math.sin(p * 27 + ambient * 3 + n * .73 + j * 1.8));
        beacon([xb-.17,y+.19,z], (j+n)%4 === 0 ? 'rgba(170,233,204,'+pulse+')' : '#87a0ab', .018);
        ctx.globalAlpha = alpha;
      }
      line([sx,y, z+.08],[sx,y,zb-.08],'rgba(159,179,186,.16)',.65);
    }
    for (const [a,b] of [[front[0],front[1]],[front[1],front[2]],[front[2],front[3]],[front[3],front[0]],
      [[sx,top,z],[sx,top,zb]],[[sx,top,zb],[sx,bottom,zb]]]) line(a,b,'rgba(185,207,215,.43)',.85);
    line([sx,top+.10,z+.07],[sx,top+.10,zb-.07],'rgba(200,226,231,.72)',1.35);
    line([sx,bottom-.12,z+.07],[sx,bottom-.12,zb-.07],'rgba(162,203,192,.36)',1);
  }

  // Information travels along fixed aisle rails, not through the rack faces.
  ctx.globalAlpha = corridor;
  for (const side of [-1, 1]) {
    const x = side * 1.25;
    for (const y of [floor-.05, ceiling+.13]) {
      line([x,y,0],[x,y,68],'rgba(172,205,208,.37)',1.25);
      for (let i = 0; i < 12; i++) {
        const z = 3 + fract((i + (side+1)*.25)/12 + p*.53 + ambient*.08) * 64;
        const depth = camera.depth([x,y,z]);
        const strength = smooth(2.5, 6, depth) * (1 - smooth(60, 67, z));
        if (strength <= .001) continue;
        ctx.globalAlpha = corridor * strength;
        line([x,y,z],[x,y,z+.65],'#c3e4dc',2);
        beacon([x,y,z+.65],'#d4f1e6',.045);
        ctx.globalAlpha = corridor;
      }
    }
  }

  // The last chapter opens onto a layered, connected data fabric rather than
  // driving the viewer through the cabinets. Each link joins actual nodes.
  if (network > .001) {
    const base = travel + 8.4;
    const layers = [1.75, 0, -1.75];
    const spacing = mix(1.12, 1.58, smooth(.6,1.5,w/h));
    const point = (layer, col, row) => [(col-2)*spacing+.45, layers[layer], base+row*1.55];
    ctx.globalAlpha = network;
    for (let l = 0; l < layers.length; l++) {
      const y = layers[l];
      const left = .45 - 2*spacing - .38, right = .45 + 2*spacing + .38;
      const surface = [[left,y,base-.48],[right,y,base-.48],[right,y,base+5.12],[left,y,base+5.12]];
      poly(surface,'rgba(107,164,145,.10)');
      for (let i=0; i<surface.length; i++) line(surface[i],surface[(i+1)%surface.length],'rgba(154,196,185,.29)',.9);
      for (let row = 0; row < 4; row++) for (let col = 0; col < 5; col++) {
        const a = point(l,col,row);
        if (col < 4) line(a,point(l,col+1,row),'rgba(166,205,200,.48)',1);
        if (row < 3) line(a,point(l,col,row+1),'rgba(166,205,200,.44)',1);
        if (l < 2 && (col+row)%2===0) {
          const b = point(l+1,col,row);
          line(a,b,'rgba(189,223,210,.54)',1);
          beacon(lerpPoint(a,b,fract(p*2.2+rand(col+row*5+l*20))),'#d6f2e7',.045);
        }
      }
      for (let row = 3; row >= 0; row--) for (let col = 0; col < 5; col++) {
        const a = point(l,col,row), [x,y,z] = a;
        poly([[x-.20,y,z-.20],[x+.20,y,z-.20],[x+.20,y+.085,z-.20],[x-.20,y+.085,z-.20]],'#639487');
        poly([[x-.20,y,z-.20],[x+.20,y,z-.20],[x+.20,y,z+.20],[x-.20,y,z+.20]],'#b3d7c8');
        beacon(a,'#e4f5ee',.025);
      }
    }
  }
  ctx.globalAlpha = 1;
  const vignette = ctx.createRadialGradient(cx,cy,Math.min(w,h)*.19,cx,cy,Math.max(w,h)*.75);
  vignette.addColorStop(0,'rgba(0,0,0,0)'); vignette.addColorStop(1,'rgba(0,0,0,.48)');
  ctx.fillStyle = vignette; ctx.fillRect(0,0,w,h);
}

// Keep the geometry and renderer testable without a DOM or additional bundle.
if (typeof module === 'object' && module.exports) {
  module.exports = { makeCamera, createRacks, renderCinema };
  return;
}

const root = document.documentElement, menu = document.querySelector('.menu-toggle'), nav = document.getElementById('primary-nav');
if (menu && nav) {
  root.classList.add('motion-nav');
  const close = () => { menu.setAttribute('aria-expanded','false'); nav.classList.remove('open'); };
  menu.addEventListener('click', () => {
    if (menu.getAttribute('aria-expanded') === 'true') close();
    else { menu.setAttribute('aria-expanded','true'); nav.classList.add('open'); }
  });
  nav.addEventListener('click', e => { if (e.target.closest('a')) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { close(); menu.focus(); } });
}
document.querySelectorAll('.credential-logo').forEach(img => {
  const hide = () => { img.hidden = true; };
  img.addEventListener('error', hide);
  if (img.complete && !img.naturalWidth) hide();
});
const canvas = document.getElementById('cinema'), stage = document.querySelector('.cinematic-stage'), story = document.getElementById('system-story');
if (!canvas || !stage || !story) return;
const ctx = canvas.getContext('2d', { alpha: false });
if (!ctx) return;
const media = matchMedia('(prefers-reduced-motion: reduce)');
const track = document.querySelector('.cinema-track i');
let w = 0, h = 0, progress = 0, target = 0, frame = 0, visible = true, dirty = true, last = 0;
let introduction = 0; // Finite ambient motion; the camera itself is scroll-driven.

function measure() {
  const r = story.getBoundingClientRect();
  target = clamp(-r.top / Math.max(1, r.height - h), 0, 1);
}
function resize() {
  const rect = stage.getBoundingClientRect();
  w = Math.max(1, rect.width); h = Math.max(1, rect.height);
  const dpr = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(5e6 / (w*h)));
  const bw = Math.max(1, Math.round(w*dpr)), bh = Math.max(1, Math.round(h*dpr));
  if (canvas.width !== bw) canvas.width = bw;
  if (canvas.height !== bh) canvas.height = bh;
  measure();
  // Resize immediately re-frames the same scene instead of replaying a fly-through.
  dirty = true; request();
}
function request() {
  if (!frame && !document.hidden && (dirty || visible)) frame = requestAnimationFrame(tick);
}
function tick(time) {
  frame = 0;
  if ((!visible && !dirty) || document.hidden) return;
  const delta = target - progress;
  const dt = last ? clamp(time-last,0,50) : 16.67;
  last = time;
  progress = media.matches ? .43 : Math.abs(delta) < .0004 ? target : progress + delta*(1-Math.exp(-dt/125));
  if (!media.matches && visible) introduction = Math.min(3200, introduction + dt);
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  renderCinema(ctx,w,h,progress,media.matches ? 0 : smooth(0,3200,introduction));
  if (track) track.style.transform = 'scaleX('+progress.toFixed(4)+')';
  dirty = false;
  if (!media.matches && visible && (Math.abs(target-progress) > .0004 || introduction < 3200)) request();
  else last = 0;
}
addEventListener('scroll', () => { if (!media.matches && visible) { measure(); request(); } }, { passive:true });
addEventListener('resize', resize, { passive:true });
media.addEventListener?.('change', () => { introduction = 3200; resize(); progress = media.matches ? .43 : target; });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { cancelAnimationFrame(frame); frame = 0; last = 0; }
  else if (visible) { measure(); progress = target; dirty = true; request(); }
});
if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage);
if ('IntersectionObserver' in window) {
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible) { measure(); request(); }
    else { cancelAnimationFrame(frame); frame = 0; last = 0; }
  }, { rootMargin:'100px' }).observe(story);
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) {
      if (!media.matches) e.target.setAttribute('data-chapter-entered','');
      io.unobserve(e.target);
    }
  }), { threshold:.25 });
  document.querySelectorAll('.cinema-chapter:not(.cinema-hero) .story-bottom').forEach(el => io.observe(el));
}
resize(); progress = target;
})();
