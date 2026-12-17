(() => {
'use strict';
const root=document.documentElement, menu=document.querySelector('.menu-toggle'), nav=document.getElementById('primary-nav');
if(menu&&nav){root.classList.add('motion-nav');const close=()=>{menu.setAttribute('aria-expanded','false');nav.classList.remove('open')};menu.addEventListener('click',()=>{if(menu.getAttribute('aria-expanded')==='true')close();else{menu.setAttribute('aria-expanded','true');nav.classList.add('open')}});nav.addEventListener('click',e=>{if(e.target.closest('a'))close()});document.addEventListener('keydown',e=>{if(e.key==='Escape'){close();menu.focus()}});}
document.querySelectorAll('.credential-logo').forEach(img=>{const hide=()=>{img.hidden=true};img.addEventListener('error',hide);if(img.complete&&!img.naturalWidth)hide()});
const canvas=document.getElementById('cinema'),stage=document.querySelector('.cinematic-stage'),story=document.getElementById('system-story');
if(!canvas||!stage||!story)return;
const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)return;
const media=matchMedia('(prefers-reduced-motion: reduce)');
let w=0,h=0,dpr=1,progress=0,target=0,frame=0,visible=true,dirty=true;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,t)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)};
const fract=x=>x-Math.floor(x),rand=n=>fract(Math.sin(n*127.1+311.7)*43758.5453);
const counter=document.querySelector('.cinema-counter'),track=document.querySelector('.cinema-track i');
function measure(){const r=story.getBoundingClientRect();target=clamp(-r.top/Math.max(1,r.height-innerHeight),0,1);}
function resize(){const r=stage.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);dpr=Math.min(devicePixelRatio||1,1.75);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);dirty=true;measure();request();}
function render(p){
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#171b20';ctx.fillRect(0,0,w,h);
 const open=smooth(.25,.8,p),exit=smooth(.68,1,p);
 const cx=w*(w<760?.57:.66),cy=h*(.48-.09*open);
 const focal=Math.min(w,h)*(.87+.08*open),yaw=.12*Math.sin(p*4.1)+.37*open,camX=mix(-1.9,1.1,open),camY=mix(.5,-1.9,open),travel=2+p*18;
 const cos=Math.cos(yaw),sin=Math.sin(yaw);
 function project(x,y,z){let xx=x-camX,zz=z-travel;const X=xx*cos-zz*sin,Z=xx*sin+zz*cos;if(Z<.18)return null;return [cx+focal*X/Z,cy+focal*(y-camY)/Z,Z]}
 function path(pts,color,width=1,fill=false){const a=pts.map(v=>project(...v));if(a.some(v=>!v))return;ctx.beginPath();ctx.moveTo(a[0][0],a[0][1]);a.slice(1).forEach(v=>ctx.lineTo(v[0],v[1]));if(fill){ctx.closePath();ctx.fillStyle=color;ctx.fill()}else{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}}
 const light=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(w,h)*.85);light.addColorStop(0,'#68727a');light.addColorStop(.37,'#343c44');light.addColorStop(1,'#14181c');ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
 const floor=2.65,ceil=-3.2;
 for(let k=-12;k<=12;k++){let x=k*.95;path([[x,floor,travel+.6],[x,floor,travel+60]],'rgba(175,190,202,.18)',.7);path([[x,ceil,travel+.6],[x,ceil,travel+60]],'rgba(190,204,215,.10)',.7)}
 for(let z=Math.ceil(travel);z<travel+55;z+=1.5){path([[-13,floor,z],[13,floor,z]],'rgba(175,190,202,.19)',.7);path([[-13,ceil,z],[13,ceil,z]],'rgba(175,190,202,.10)',.7)}
 // Render architectural rack modules from back to front.
 const items=[];
 for(let n=0;n<27;n++){const z=n*2.25+3;if(z<travel+1.4)continue;for(const side of [-1,1]){const spread=2.55+open*1.2+exit*1.6*Math.sin(n*.55);items.push({x:side*spread,z,side,n})}}
 items.sort((a,b)=>b.z-a.z);
 for(const o of items){const {x,z,n,side}=o;const rw=1.25+open*.4,rd=1.62,top=-1.65+exit*.65*Math.sin(n*.78),bottom=2.48;const xa=x-rw/2,xb=x+rw/2,za=z,zb=z+rd;
  const dist=z-travel,fade=clamp(1-dist/65,.15,1);
  const face=side<0?'#454d54':'#353c43';
  path([[xa,top,za],[xb,top,za],[xb,top,zb],[xa,top,zb]],'#78828b',1,true);
  path([[xa,top,za],[xb,top,za],[xb,bottom,za],[xa,bottom,za]],face,1,true);
  const sx=side<0?xb:xa;
  path([[sx,top,za],[sx,top,zb],[sx,bottom,zb],[sx,bottom,za]],'#20262c',1,true);
  path([[xa,top,za],[xb,top,za],[xb,bottom,za],[xa,bottom,za],[xa,top,za]],'rgba(215,225,232,.36)',.8);
  for(let j=0;j<12;j++){const y=top+.24+j*(bottom-top-.35)/12;path([[xa+.09,y,za-.008],[xb-.09,y,za-.008]],'rgba(195,205,213,.30)',.65);if((n+j)%3!==0){const a=project(xb-.18,y+.045,za-.03);if(a){ctx.fillStyle='rgba(218,235,245,'+(fade*(.45+.45*rand(n*17+j))).toFixed(2)+')';ctx.fillRect(a[0],a[1],Math.max(1,4/dist),Math.max(1,2/dist));}}}
  path([[sx,top+.1,za+.08],[sx,top+.1,zb-.08]],'rgba(217,226,232,.7)',1.2);
 }
 // Light rails and moving information signals use the same camera projection.
 for(const side of [-1,1]){const x=side*(1.2+open*.5);path([[x,ceil+.1,travel+.9],[x,ceil+.1,travel+48]],'rgba(228,237,243,.70)',1.8);path([[x,floor-.015,travel+.9],[x,floor-.015,travel+48]],'rgba(180,206,224,.42)',1.15)}
 for(let i=0;i<54;i++){const z=travel+1.5+fract(rand(i*3+7)+p*(1.2+rand(i)))*45;const x=(i%2?1:-1)*(1.15+rand(i*13)*.65+open*.5),y=mix(floor-.03,ceil+.18,rand(i*11));const a=project(x,y,z),b=project(x,y,z+.42+rand(i)*.9);if(a&&b){ctx.strokeStyle='rgba(229,241,248,'+(.2+.6*rand(i*5)).toFixed(2)+')';ctx.lineWidth=clamp(4/z*travel,.6,2.4);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();}}
 // As the camera moves forward, a second architectural plane opens into a connected network.
 const network=smooth(.48,.91,p);if(network>.001){const nodes=[];for(let i=0;i<35;i++){const row=Math.floor(i/7),col=i%7;const x=(col-3)*1.22,y=(row-2)*.73-.8,z=travel+8+1.3*Math.sin(i*.71)+exit*2;const a=project(x,y,z);if(a)nodes.push({i,a})}
 const lookup=new Map(nodes.map(v=>[v.i,v.a]));ctx.strokeStyle='rgba(225,235,241,'+(.36*network)+')';ctx.lineWidth=.8;for(const {i,a} of nodes){for(const j of [i%7<6?i+1:-1,i+7]){const b=lookup.get(j);if(b){ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}}ctx.fillStyle='rgba(237,243,247,'+(.74*network)+')';const r=1.5+rand(i)*2;ctx.fillRect(a[0]-r/2,a[1]-r/2,r,r)}}
 const vignette=ctx.createRadialGradient(cx,cy,Math.min(w,h)*.23,cx,cy,Math.max(w,h)*.74);vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(1,'rgba(0,0,0,.60)');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
 if(counter)counter.textContent=String(Math.min(3,1+Math.floor(p*3))).padStart(2,'0')+' / 03';if(track)track.style.transform='scaleX('+p.toFixed(4)+')';
}
function request(){if(!frame)frame=requestAnimationFrame(tick)}
function tick(){frame=0;if(!visible&&!dirty)return;const delta=target-progress;progress=media.matches?.45:Math.abs(delta)<.0004?target:progress+delta*.105;render(progress);dirty=false;if(!media.matches&&Math.abs(target-progress)>.0004&&visible)request()}
addEventListener('scroll',()=>{if(!media.matches){measure();request()}},{passive:true});addEventListener('resize',resize,{passive:true});media.addEventListener?.('change',()=>{dirty=true;resize()});
if('IntersectionObserver'in window){new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible){measure();request()}},{rootMargin:'100px'}).observe(story);if(!media.matches){root.classList.add('motion');const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.setAttribute('data-reveal','');io.unobserve(e.target)}}),{threshold:.12});document.querySelectorAll('.section-heading,.lab-panel,.expert-grid,.steps,.contact-inner').forEach(el=>io.observe(el))}}
resize();
})();
