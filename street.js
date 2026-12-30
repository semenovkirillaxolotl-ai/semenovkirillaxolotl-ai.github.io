import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createRooms} from './rooms.js';
import {schnauzer} from './dog.js';

const GAP=12, calm=matchMedia('(prefers-reduced-motion: reduce)').matches, canvas=document.querySelector('#c');
const END=(WORKS.length-1)*GAP;
const R=new THREE.WebGLRenderer({canvas,antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio,1.75));
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.15;
const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(34,1,.5,400);
S.fog=new THREE.Fog(0xd98fae,40,150);
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

// ---------- helpers ----------
const mats=new Map();
const M=(c,o={})=>{const k=c+JSON.stringify(o);if(!mats.has(k))mats.set(k,new THREE.MeshStandardMaterial({color:c,roughness:.85,...o}));return mats.get(k)};
const glow=(c,e=1.4)=>M(c,{emissive:c,emissiveIntensity:e});
function add(p,geo,mat,x=0,y=0,z=0,cast=true){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;p.add(m);return m}
const box=(p,w,h,d,mat,x,y,z,r=.08)=>add(p,new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.01,h/2.01,d/2.01)),mat,x,y,z);
const cyl=(p,a,b,h,mat,x,y,z,n=20)=>add(p,new THREE.CylinderGeometry(a,b,h,n),mat,x,y,z);
const ball=(p,r,mat,x,y,z,n=20)=>add(p,new THREE.SphereGeometry(r,n,n*.7|0),mat,x,y,z);
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
const SNOW=M(0xeeeaff,{roughness:.95}),WOOD=M(0x6b3f2a),DARK=M(0x2a2140),WARM=glow(0xffb04a,.6),STEEL=M(0x8d88a8,{metalness:.5,roughness:.4});
const halo=canvasTex(128,128,(g)=>{const a=g.createRadialGradient(64,64,0,64,64,64);a.addColorStop(0,'rgba(255,255,255,1)');a.addColorStop(.25,'rgba(255,255,255,.4)');a.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=a;g.fillRect(0,0,128,128)});
function shine(p,c,s,x,y,z,o=.6){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:halo,color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.scale.setScalar(s);m.position.set(x,y,z);p.add(m);return m}

// ---------- sky, light ----------
S.background=canvasTex(8,512,(g,w,h)=>{const a=g.createLinearGradient(0,0,0,h);[[0,'#2f2674'],[.3,'#6a4aa5'],[.5,'#d06f9f'],[.64,'#ff9f8c'],[.75,'#ffc9a8']].forEach(s=>a.addColorStop(...s));g.fillStyle=a;g.fillRect(0,0,w,h)});
S.add(new THREE.HemisphereLight(0xb9a8ff,0xffb7a0,1.5));
const sun=new THREE.DirectionalLight(0xffd2b0,2.3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-30,right:30,top:24,bottom:-14,near:1,far:90});sun.shadow.normalBias=.05;S.add(sun,sun.target);

// ---------- ground ----------
const LEN=END+260,MID=END/2;
add(S,new THREE.PlaneGeometry(LEN,160).rotateX(-Math.PI/2),SNOW,MID,-.12,-50,false);
add(S,new THREE.PlaneGeometry(LEN,60).rotateX(-Math.PI/2),SNOW,MID,-.12,42,false);
add(S,new THREE.BoxGeometry(LEN,.24,3.6),M(0xc9bfe6),MID,-.02,1.9,false);
add(S,new THREE.PlaneGeometry(LEN,6).rotateX(-Math.PI/2),M(0x574c80,{roughness:.6}),MID,-.05,6.8,false);
const dash=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5,.14).rotateX(-Math.PI/2),M(0xf6f3ff),Math.ceil(LEN/4));
const mt=new THREE.Matrix4();for(let i=0;i<dash.count;i++)dash.setMatrixAt(i,mt.makeTranslation(MID-LEN/2+i*4,-.03,6.8));dash.frustumCulled=false;S.add(dash);
for(let i=0;i<70;i++){const x=-40+rnd()*(END+80),m=ball(S,.5+rnd()*.7,SNOW,x,-.1,10.2+rnd()*.7,10);m.scale.y=.45}

// far town: silhouettes with lit windows, instanced
{const n=130,b=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),M(0x8c62a8),n),r=new THREE.InstancedMesh(new THREE.ConeGeometry(.78,1,4).rotateY(Math.PI/4),M(0xe9dcf5),n),
 w=new THREE.InstancedMesh(new THREE.PlaneGeometry(.55,.8),new THREE.MeshBasicMaterial({color:0xffdf9e}),n*4),q=new THREE.Quaternion(),v=new THREE.Vector3(),s=new THREE.Vector3();let k=0;
 for(let i=0;i<n;i++){const x=-60+(END+120)*i/n+rnd()*2,z=-13-rnd()*24,W=3+rnd()*3,H=3.5+rnd()*6;
  b.setMatrixAt(i,mt.compose(v.set(x,H/2,z),q,s.set(W,H,3)));r.setMatrixAt(i,mt.compose(v.set(x,H+1.1,z),q,s.set(W*1.02,2.4,3.3)));
  for(let j=0;j<4;j++)w.setMatrixAt(k++,mt.makeTranslation(x+(j%2?.22:-.22)*W,H*(j<2?.45:.75),z+1.52))}
 [b,r,w].forEach(m=>{m.frustumCulled=false;S.add(m)})}
for(let i=0;i<16;i++){const m=ball(S,16+rnd()*14,M(0xc79ac9),-70+i*(END+140)/15,-7,-62-rnd()*16,24);m.scale.y=.75;m.castShadow=false}
function fir(p,x,z,k=1,lights=false){const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(k);p.add(g);cyl(g,.16,.2,.8,WOOD,0,.4,0,8);
 [[1.3,1.7,1.4],[1,1.5,2.4],[.68,1.3,3.3]].forEach(([r,h,y])=>{add(g,new THREE.ConeGeometry(r,h,9),M(0x1f7a63),0,y,0);add(g,new THREE.ConeGeometry(r*.62,h*.55,9),SNOW,0,y+h*.26,0)});
 if(lights)for(let i=0;i<26;i++){const a=i*2.4,y=.9+i*.115,r=1.25*(1-(y-.7)/3.6)+.08;ball(g,.075,glow([0xffd23f,0xff3d6e,0x6fe3ff][i%3],2),Math.cos(a)*r,y,Math.sin(a)*r,6)}return g}
for(let i=0;i<44;i++)fir(S,-30+i*(END+60)/44+rnd()*2,-7.5-rnd()*4,1+rnd()*.8);

// ---------- rooftop props: each says what the house is ----------
const spin=[],pulse=[];
// graduation cap: a big one on the roof of EGEready and a small one for the dog inside
function cap(p,x,y,z,k){const g=new THREE.Group(),Y=M(0xffd23f);g.position.set(x,y,z);g.scale.setScalar(k);p.add(g);cyl(g,.7,.78,.7,DARK,0,0,0,24);box(g,2.2,.14,2.2,DARK,0,.42,0,.04).rotation.y=Math.PI/4;
 ball(g,.12,Y,0,.52,0,10);const t=box(g,1.5,.05,.07,Y,.7,.52,.25,.02);t.rotation.y=-.35;cyl(g,.05,.12,.7,Y,1.4,.18,.5,8);return g}
// the Mega Burrito from the Roblox game: on the roof of its house and, bigger, inside
function burrito(p,x,y,z,k){const g=new THREE.Group(),b=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(k);p.add(g);g.add(b);g.userData.roll=b;
 const side=(r,l,m,X)=>cyl(b,r,r,l,m,X,0,0,30).rotation.z=Math.PI/2;side(1.2,4.2,M(0xf0d8a2),.3);side(1.29,1.7,M(0xe3e6f2,{metalness:.55,roughness:.35,flatShading:true}),-1.35);
 [[.2,.5,1.05],[1.5,-.7,.95],[1.9,.75,.9],[.9,1.15,.2],[1.6,-1.1,-.4],[.4,-.3,-1.15],[1.8,.3,-1.1]].forEach(([X,Y,Z])=>ball(b,.34,M(0xc27a3c),X,Y*.86,Z*.86,12));
 for(let i=0;i<12;i++)ball(b,.36,M([0x63b83a,0xd8322f,0x7a3f22][i%3]),2.42,Math.sin(i*2.4)*.8*(i%4+1)/4,Math.cos(i*2.4)*.8*(i%4+1)/4,10);
 [-.28,1.12].forEach((X,i)=>{ball(b,.44,M(0xffffff,{roughness:.3}),X,.42,.98,20);ball(b,.2,DARK,X+(i?-.08:.08),.4,1.32,14);box(b,.98,.2,.3,M(0x6b2f1b),X,.9,1.12,.08).rotation.z=i?.42:-.42});
 box(b,1.75,.62,.3,M(0x5a1020),.42,-.42,1.06,.14);for(let i=0;i<5;i++)box(b,.24,.26,.16,M(i===1?0xf2b632:0xffffff),-.18+i*.3,-.24-(i%2)*.36,1.2,.04);return g}
const PROPS={
 burrito(g){spin.push([burrito(g,0,9.95,-1.2,1.15),0,'sway']);const r=M(0xd8322f,{roughness:.4});cyl(g,.42,.5,1.5,r,3.5,.8,2.2);cyl(g,.12,.4,.5,M(0xffffff),3.5,1.8,2.2);cyl(g,.52,.52,.2,r,3.5,.15,2.2)},
 ege(g){cap(g,0,9.4,-1,1.65).rotation.set(.5,0,-.12);[[2,.44,1.5,0x2767d8,.12],[1.8,.36,1.35,0xf2a01e,-.2],[1.6,.42,1.2,0xe0245e,.3]].reduce((y,[w,h,d,c,r])=>{const b=new THREE.Group();b.position.set(3.1,y,2.2);b.rotation.y=r;g.add(b);box(b,w,h,d,M(c),0,h/2,0,.05);box(b,w-.08,h*.68,d,M(0xfff6e3),.08,h/2,.04,.02);return y+h},.1);ball(g,.3,M(0xd8322f,{roughness:.4}),3.1,1.6,2.2);cyl(g,.03,.03,.22,WOOD,3.12,1.96,2.2,6)},
 race(g){for(let i=0;i<3;i++)add(g,new THREE.TorusGeometry(.5,.24,10,22).rotateX(Math.PI/2),DARK,3.1,.25+i*.45,2.2);
  const f=canvasTex(64,48,(c)=>{for(let i=0;i<48;i++){c.fillStyle=(i%8+(i/8|0))%2?'#fff':'#241a4d';c.fillRect(i%8*8,(i/8|0)*8,8,8)}});cyl(g,.06,.06,3,STEEL,2.6,9.6,-.8,8);add(g,new THREE.PlaneGeometry(2,1.4),new THREE.MeshStandardMaterial({map:f,side:2}),3.6,10.3,-.8)},
 beats(g){[-2.6,2.6].forEach(x=>{box(g,1.6,2.6,1.3,DARK,x,9.5,-1.2,.15);[[.52,8.95],[.3,10.1]].forEach(([r,y])=>{const m=cyl(g,r,r*.7,.2,glow(0xff5fa2,.7),x,y,-.5);m.rotation.x=Math.PI/2;pulse.push(m)})})},
 xmas(g){[[2.4,.5,0xe0245e],[3.2,.4,0xffd23f],[2.9,.32,0x3f8cff,1.1]].forEach(([x,s,c,y=0])=>{box(g,s*2,s*2,s*2,M(c),x,.1+s+y,2.2);box(g,s*2.04,s*2.04,.16,M(0xffffff),x,.1+s+y,2.2,.02)});
  const h=add(g,new THREE.ConeGeometry(1.1,2.4,20),M(0xe0245e),0,10,-1);h.rotation.z=-.25;add(g,new THREE.TorusGeometry(1.05,.28,10,24).rotateX(Math.PI/2),SNOW,-.25,8.9,-1);ball(g,.33,SNOW,.32,11.2,-1)},
 town(g){const r=new THREE.Group();r.position.set(3,0,2.2);g.add(r);const o=M(0xe57a4b);box(r,1.3,1,.9,o,0,.9,0,.14);[-.4,.4].forEach(x=>{box(r,.24,.4,.3,o,x,.3,.1);box(r,.13,.34,.06,DARK,x*.7,1,.46,.02)});[-.75,.75].forEach(x=>box(r,.26,.24,.3,o,x,.9,0));
  cyl(g,.9,.9,.5,M(0xf6f3ff),0,9.1,-1);const b=ball(g,.72,glow(0xe0245e,.5),0,9.35,-1);b.scale.y=.75},
 f1(g){box(g,5,1.3,.5,DARK,0,9.3,-.9);for(let i=0;i<5;i++){ball(g,.36,glow(0xff2a2a,1.3),-1.9+i*.95,9.3,-.62,14);shine(g,0xff3030,1.6,-1.9+i*.95,9.3,-.3,.35)}[-2,2].forEach(x=>cyl(g,.09,.09,1,STEEL,x,8.4,-.9,8))},
 gt3(g){[[5.5,-.9],[-4.7,-.6]].forEach(([x,z])=>{cyl(g,.14,.22,3,WOOD,x,1.5,2.4+z,8);[[0,3.7,1],[.6,3.2,.7],[-.6,3.3,.75]].forEach(([a,y,r])=>add(g,new THREE.IcosahedronGeometry(r,1),M(0xc8622b,{flatShading:true}),x+a,y,2.4+z))})},
 sunline(g){[[-2.4,8],[2.5,8.1]].forEach(([x,y])=>{const t=cyl(g,.1,.17,2.6,WOOD,x,y+1.2,-1,8);t.rotation.z=.12;for(let i=0;i<7;i++){const l=add(g,new THREE.ConeGeometry(.24,1.7,4),M(0x2fa56b),x-.15,y+2.5,-1);l.geometry.translate(0,.85,0);l.scale.z=.3;l.rotation.set(0,0,1.9);l.rotation.order='YXZ';l.rotation.y=i*.9}});ball(g,1,glow(0xffb52e,.9),0,9,-1.6)},
 dog(g){const b=new THREE.Group();b.position.set(0,9.5,-.8);b.rotation.z=.2;g.add(b);const w=M(0xfff6e3);const s=cyl(b,.34,.34,2.6,w,0,0,0);s.rotation.z=Math.PI/2;[-1.3,1.3].forEach(x=>[-.32,.32].forEach(y=>ball(b,.44,w,x,y,0)));cyl(g,.6,.75,.35,M(0xe0245e),3.1,.28,2.2);cyl(g,.5,.5,.06,WOOD,3.1,.46,2.2)},
 bug(g){const b=new THREE.Group();b.position.set(0,8.7,-.5);b.rotation.x=.5;g.add(b);const s=ball(b,1.4,M(0xe0245e,{roughness:.35}),0,0,0,28);s.scale.set(1,.72,1.1);ball(b,.62,DARK,0,.05,1.45);[[-.7,.7,.5],[.7,.7,.5],[-.6,.8,-.5],[.6,.8,-.5]].forEach(([x,y,z])=>ball(b,.27,DARK,x,y,z,10));[-.3,.3].forEach(x=>ball(b,.15,M(0xffffff),x,.3,1.95,10))},
 sleep(g){const sh=new THREE.Shape();sh.absarc(0,0,1.4,.6,Math.PI*2-.6,false);sh.absarc(.75,0,1.02,Math.PI*2-.95,.95,true);const m=add(g,new THREE.ExtrudeGeometry(sh,{depth:.35,bevelSize:.06,bevelThickness:.06,curveSegments:28}),glow(0xffe08a,.6),0,9.9,-1);m.rotation.z=-.4;shine(g,0xffd36b,6,0,9.9,-1.4,.35)},
 rift(g){const a=add(g,new THREE.TorusGeometry(1.5,.12,10,40),glow(0x49e0ff,1.6),0,10,-1),b=add(g,new THREE.TorusGeometry(1.15,.1,10,40),glow(0xc06bff,1.6),0,10,-1);spin.push([a,.7,'y'],[b,-1,'x']);shine(g,0x9f7bff,5.5,0,10,-1.2,.45)},
 orbit(g){ball(g,1.05,M(0xffb03a),0,10,-1,28);const r=new THREE.Group();r.position.set(0,10,-1);r.rotation.x=.45;g.add(r);add(r,new THREE.TorusGeometry(1.8,.07,8,48).rotateX(Math.PI/2),glow(0x8fe9ff,1));ball(r,.24,glow(0xffffff,.8),1.8,0,0,12);spin.push([r,1.2,'y'])}
};

// ---------- houses ----------
const doors=[],screens=[],hits=[],loader=new THREE.TextureLoader();
const hex=c=>'#'+c.toString(16).padStart(6,'0');
function house(w,n){
 const g=new THREE.Group();g.position.x=n*GAP;S.add(g);
 const base=new THREE.Color(w.c),wall=M(w.c),dark=M(base.clone().multiplyScalar(.55).getHex()),H=8,W=9.4,tall=!!w.v;
 box(g,W,H,5,wall,0,H/2,-2.6,.16);
 box(g,W+.5,.45,5.5,dark,0,H,-2.6,.12);
 const roof=box(g,W+.6,.42,5.6,SNOW,0,H+.36,-2.6,.2);roof.castShadow=false;
 box(g,W+.1,.6,5.1,dark,0,.3,-2.55,.06);
 for(let i=0;i<9;i++){const h=.25+rnd()*.5;add(g,new THREE.ConeGeometry(.08,h,6).rotateX(Math.PI),M(0xdff4ff,{roughness:.2}),-W/2+.3+i*1.1+rnd()*.4,H-.2-h/2,.2)}
 // sign
 const sw=tall?5.2:8.4,sx=tall?-1.85:0,sy=6.95;
 box(g,sw,1.15,.3,dark,sx,sy,.12,.12);
 add(g,new THREE.PlaneGeometry(sw-.2,.95),new THREE.MeshBasicMaterial({map:canvasTex(1024,1024*.95/(sw-.2)|0,(c,a,b)=>{c.fillStyle='#'+base.clone().multiplyScalar(.32).getHexString();c.fillRect(0,0,a,b);let f=b*.56;c.font='800 '+f+'px Unbounded, Arial';const m=c.measureText(w.sign).width;if(m>a*.92)f*=a*.92/m;c.font='800 '+f+'px Unbounded, Arial';c.fillStyle='#fff6d8';c.textAlign='center';c.textBaseline='middle';c.fillText(w.sign,a/2,b*.54)})}),sx,sy,.29,false);
 // screen
 const sh=tall?6.5:3.3,wd=tall?sh*9/16:sh*16/9,cx=tall?2.6:1.5,cy=tall?3.95:3.6;
 box(g,wd+.4,sh+.4,.3,DARK,cx,cy,.08,.12);
 const mat=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),scr=add(g,new THREE.PlaneGeometry(wd,sh),mat,cx,cy,.25,false);
 const fit=t=>{t.colorSpace=THREE.SRGBColorSpace;const im=t.image,a=(im.videoWidth||im.width)/(im.videoHeight||im.height),b=wd/sh;if(a>b){t.repeat.set(b/a,1);t.offset.set((1-b/a)/2,0)}else{t.repeat.set(1,a/b);t.offset.set(0,(1-a/b)*.6)}return t};
 const sc={w,x:g.position.x,mat,pics:[],video:null};screens.push(sc);
 (w.v?[w.id]:w.i).forEach((p,k)=>loader.load('media/'+p+'.jpg',t=>{sc.pics[k]=fit(t);if(!k&&!sc.live){mat.map=t;mat.needsUpdate=true}}));
 if(w.v)sc.start=()=>{const v=sc.video=Object.assign(document.createElement('video'),{src:'media/'+w.id+'.mp4',muted:true,loop:true,playsInline:true,preload:'auto'});
  v.addEventListener('playing',()=>{sc.live=true;mat.map=fit(new THREE.VideoTexture(v));mat.needsUpdate=true},{once:true})};
 shine(g,w.c,11,cx,cy,.6,.12);
 // door, windows, awning on the free side
 box(g,1.9,3.3,.25,dark,-3.2,1.75,.05);
 add(g,new THREE.PlaneGeometry(1.5,2.9),new THREE.MeshBasicMaterial({color:0xffd694}),-3.2,1.6,.2,false).receiveShadow=false;
 const d=new THREE.Group();d.position.set(-3.95,1.6,.26);g.add(d);doors[n]=d; // hinged on the left, opens towards the street
 box(d,1.5,2.9,.1,WOOD,.75,0,0,.04);box(d,1,1.1,.08,WARM,.75,.6,.05,.03);ball(d,.09,WARM,1.32,-.2,.1,8);add(d,new THREE.TorusGeometry(.33,.11,8,18),M(0x1f7a63),.75,.65,.14);
 if(tall){
  box(g,1.7,2,.2,M(0xf6f3ff),-1.05,2.2,.06);box(g,1.4,1.7,.1,WARM,-1.05,2.2,.14);box(g,.08,1.7,.1,M(0xf6f3ff),-1.05,2.2,.2,.02);box(g,2,.2,.5,SNOW,-1.05,1.15,.25);
  [-3.2,-1.05].forEach(x=>{box(g,1.2,1.05,.15,WARM,x,5.35,.02)});
  for(let i=0;i<8;i++){const m=add(g,new THREE.BoxGeometry(.56,.1,1.3),i%2?M(0xffffff):dark,-4.1+i*.56,3.95,.65);m.rotation.x=.42}
 }else{
  for(let i=0;i<14;i++){const m=add(g,new THREE.BoxGeometry(.6,.1,.9),i%2?M(0xffffff):dark,-3.9+i*.6,6.2,.5);m.rotation.x=.42}
  box(g,1.2,1.05,.15,WARM,-3.2,4.75,.02);
  box(g,wd+.3,.3,.7,SNOW,cx,1.62,.35,.13);
 }
 PROPS[w.id]?.(g);
 // garland to the next house
 for(let i=0;i<=12;i++){const t=i/12,m=ball(g,.1,glow([0xffd23f,0xff5f8f,0x7fe8ff,0xfff3cf][i%4],2),W/2+t*(GAP-W),7.7-Math.sin(t*Math.PI)*.9,.3,8);m.castShadow=false}
 const hit=new THREE.Mesh(new THREE.BoxGeometry(W,H+1,1),new THREE.MeshBasicMaterial({visible:false}));hit.position.set(0,H/2,.2);hit.userData.n=n;g.add(hit);hits.push(hit);
}
function lot(n){ // empty plot: fence, crane, a tree with lights
 const g=new THREE.Group();g.position.x=n*GAP;S.add(g);const Y=M(0xffc21a,{roughness:.5});
 for(let i=0;i<9;i++)if(i<3||i>5){box(g,.85,1.5,.12,i%2?Y:M(0xf6f3ff),-4+i,.85,.3,.04)}
 box(g,.5,11,.5,Y,2.6,5.5,-3);for(let i=0;i<10;i++){const b=box(g,.75,.1,.6,DARK,2.6,1+i*1.05,-3,.02);b.rotation.z=i%2?.7:-.7}
 const j=new THREE.Group();j.position.set(2.6,11,-3);g.add(j);box(j,10,.4,.4,Y,-3,.1,0);box(j,1.2,1,1,DARK,2,-.2,0);box(j,1.1,1.2,1,M(0xe0245e),0,-.7,.2);cyl(j,.03,.03,4,DARK,-6.4,-2,0,6);
 const q=box(j,2.2,2.2,2.2,glow(0xffd23f,.35),-6.4,-5,0,.2);add(q,new THREE.PlaneGeometry(1.7,1.7),new THREE.MeshBasicMaterial({transparent:true,map:canvasTex(256,256,c=>{c.font='800 220px Unbounded, Arial';c.fillStyle='#241a4d';c.textAlign='center';c.textBaseline='middle';c.fillText('?',128,138)})}),0,0,1.12,false);
 spin.push([j,0,'sway']);fir(g,-1,-1.6,1.55,true);shine(g,0xffd98a,9,-1,3.4,-1,.3);
 const s=add(g,new THREE.OctahedronGeometry(.42),glow(0xffd23f,1.6),-1,6.7,-1.6);spin.push([s,1.5,'y']);
}
function lamp(x){cyl(S,.07,.11,4.6,DARK,x,2.3,3.2,10);ball(S,.28,glow(0xffc070,.9),x,4.75,3.2,14);cyl(S,.02,.36,.2,DARK,x,5.05,3.2,14);shine(S,0xffb868,4.2,x,4.7,3.3,.55);
 const p=add(S,new THREE.CircleGeometry(2.6,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:halo,color:0xffb868,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}),x,.12,3.2,false);p.receiveShadow=false}

// ---------- the car and the dog ----------
const car=new THREE.Group(),wheels=[];S.add(car);
const paint=new THREE.MeshStandardMaterial({color:0xe0245e,roughness:.3,metalness:.1});try{const c=+localStorage.getItem('street-car');if(c)paint.color.setHex(c)}catch{}
{const r=paint,gl=M(0x9fd8ff,{roughness:.1,metalness:.2});
 box(car,3.3,.62,1.6,r,0,.72,0,.24);box(car,1.75,.62,1.36,gl,-.15,1.25,0,.24);box(car,1.5,.14,1.36,r,-.15,1.55,0,.07);box(car,.12,.5,1.6,DARK,-1.55,1.25,0,.05);box(car,.5,.08,1.75,r,-1.6,1.5,0,.03);
 box(car,3.32,.12,.4,M(0xffffff),0,.99,0,.04);[-1.02,1.02].forEach(x=>[-.76,.76].forEach(z=>{const w=new THREE.Group();w.position.set(x,.42,z);car.add(w);const t=cyl(w,.42,.42,.34,DARK,0,0,0,20);t.rotation.x=Math.PI/2;for(let i=0;i<3;i++){const s=box(w,.62,.09,.37,STEEL,0,0,0,.02);s.rotation.z=i*Math.PI/3}wheels.push(w)}));
 [-.52,.52].forEach(z=>{ball(car,.16,glow(0xfff0c4,2),1.6,.78,z,10);box(car,.08,.16,.3,glow(0xff2038,1.6),-1.65,.8,z,.03);shine(car,0xffe6b0,1.7,1.75,.78,z,.6)});
 const t=fir(car,-.1,0,.42);t.position.y=1.6;t.rotation.z=Math.PI/2;t.position.x=.75}
const dog=schnauzer();S.add(dog);

// ---------- snow ----------
const N=calm?0:900,sp=new Float32Array(N*3);for(let i=0;i<N;i++)sp.set([(Math.random()-.5)*60,Math.random()*22,Math.random()*34-14],i*3);
const flakes=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(sp,3)),new THREE.PointsMaterial({map:halo,color:0xffffff,size:.24,transparent:true,opacity:.9,depthWrite:false,fog:false}));flakes.frustumCulled=false;S.add(flakes);

// ---------- driving ----------
const CAR=innerWidth<700?0:1.6;
let x=0,vx=0,target=null,face=1,tilt=0,mx=0,my=0,keys={},idle=9,drag=null,dogX=-3,dogV=0,DIST=20;
const clampX=v=>Math.max(-2,Math.min(END+2,v)),busy=()=>!!document.querySelector('dialog[open]');
const goTo=i=>{target=clampX(Math.max(0,Math.min(WORKS.length-1,i))*GAP);if(calm){x=target;vx=0}};
addEventListener('keydown',e=>{if(busy())return;
 if(rooms.inside||rooms.busy){const d={ArrowRight:1,KeyD:1,ArrowLeft:-1,KeyA:-1}[e.code];if(rooms.inside&&!rooms.busy){if(d)rooms.select(d);else if(e.code==='Escape')rooms.back();else if(e.code==='Enter'&&document.activeElement===document.body)rooms.act()}return}
 const k={ArrowRight:1,KeyD:1,ArrowLeft:-1,KeyA:-1}[e.code];if(k){keys[k]=1;target=null;e.preventDefault()}
 if(e.code==='Enter'&&document.activeElement===document.body&&!WORKS[cur].end)rooms.enter(WORKS[cur],cur)});
addEventListener('keyup',e=>{const k={ArrowRight:1,KeyD:1,ArrowLeft:-1,KeyA:-1}[e.code];if(k)keys[k]=0});
addEventListener('blur',()=>keys={});
let wheelAt=0;const roomWheel=e=>{const d=e.deltaY+e.deltaX;if(Math.abs(d)>8&&e.timeStamp-wheelAt>450){wheelAt=e.timeStamp;rooms.select(Math.sign(d))}};
canvas.addEventListener('wheel',e=>{e.preventDefault();if(rooms.inside||rooms.busy){roomWheel(e);return}target=null;idle=0;vx+=Math.max(-120,Math.min(120,e.deltaY+e.deltaX))*.05},{passive:false});
canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,x0:e.clientX,moved:0};canvas.setPointerCapture(e.pointerId);wake()});
const ray=new THREE.Raycaster(),pt=new THREE.Vector2();
const aim=e=>pt.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),pick=e=>{aim(e);ray.setFromCamera(pt,cam);return ray.intersectObjects(hits)[0]?.object.userData.n};
canvas.addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;
 if(drag){const d=e.clientX-drag.x;drag.x=e.clientX;drag.moved=Math.max(drag.moved,Math.abs(e.clientX-drag.x0));if(drag.moved>6&&!rooms.inside&&!rooms.busy){target=null;idle=0;vx-=d*.11*DIST/20}}
 else canvas.classList.toggle('point',rooms.inside?rooms.hover(aim(e)):pick(e)!==undefined)});
canvas.addEventListener('pointerup',e=>{
 if(rooms.inside||rooms.busy){if(drag&&rooms.inside){const d=e.clientX-drag.x0;if(Math.abs(d)>45)rooms.select(-Math.sign(d));else if(drag.moved<=6)rooms.click(aim(e))}drag=null;return}
 if(drag&&drag.moved<=6){const n=pick(e);if(n!==undefined){if(n===cur&&!WORKS[n].end)rooms.enter(WORKS[n],n);else goTo(n)}}drag=null});
canvas.addEventListener('pointercancel',()=>drag=null);
const wake=()=>screens.forEach(s=>{if(s.video&&s.near&&s.video.paused)s.video.play().catch(()=>{})});

function size(){const w=innerWidth,h=innerHeight,a=w/h;R.setSize(w,h,false);cam.aspect=a;DIST=Math.max(25,11.2/(2*Math.tan(17*Math.PI/180)*a));S.fog.near=DIST+22;S.fog.far=DIST+130;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();

// at the first house the camera stands back, so that the greeting has sky behind it
// The card covers the bottom of the screen, so in square windows and on short phones the street moves up until the dog is in sight.
// Height of the gaze, how much it rises and how far the camera steps back at the first house
const view=()=>innerWidth<700?innerHeight<innerWidth*1.9?[1.2,.85,16]:[1.4,2.7,7]:innerWidth<innerHeight*1.15?[2.9,1.4,9]:[3.7,2.6,9];
function streetPose(){const low=innerWidth<700,[gaze,rise,back]=view(),far=Math.max(0,1-Math.max(0,x)/(GAP*.8)),in_=far*far*(3-2*far),side=low?0:-2.4;
 return {pos:new THREE.Vector3(x+side+mx*2.4+vx*.03,4.8-my*1.2+in_*1.2,DIST+in_*back),look:new THREE.Vector3(x+side+vx*.06,gaze+in_*rise,0)}}
const rooms=createRooms({THREE,M,glow,add,box,cyl,ball,fir,shine,burrito,canvasTex,SNOW,DARK,WOOD,STEEL,loader,cam,S,car,dog,cap,paint,calm,doors,streetPose,GAP,compile:s=>R.compile(s,cam),
 mouse:{get x(){return mx},get y(){return my}},pause(){vx=0;target=null;keys={};x=clampX(Math.round(x/GAP)*GAP);screens.forEach(s=>{s.video?.pause();s.near=false})},teleport(i){x=i*GAP;vx=0;target=null;dogX=x+CAR-3.4;show(i)}});
const clock=new THREE.Clock();let T=0,slide=0;
function step(dt){
 T+=dt;const k=(keys[1]||0)-(keys[-1]||0);
 if(k){vx+=k*46*dt;idle=0}else idle+=dt;
 if(target!==null){const d=target-x;vx+=(d*5.5-vx*4.4)*dt;if(Math.abs(d)<.02&&Math.abs(vx)<.05){vx=0;target=null}}
 // coasting ends at the next house in the direction of travel
 else{vx*=Math.exp(-2.3*dt);if(idle>.5&&!drag&&Math.abs(vx)<3)goTo(face>0?Math.ceil(x/GAP-.08):Math.floor(x/GAP+.08))}
 vx=Math.max(-40,Math.min(40,vx));x+=vx*dt;const cx=clampX(x);if(cx!==x){x=cx;vx=0}
 show(Math.round(x/GAP));
 if(Math.abs(vx)>.6)face=Math.sign(vx);
 car.position.set(x+CAR,0,6.2);const want=face>0?0:Math.PI;car.rotation.y+=(want-car.rotation.y)*(1-Math.exp(-7*dt));
 tilt+=(vx*.004-tilt)*Math.min(1,dt*6);car.rotation.z=tilt*face;car.position.y=Math.abs(vx)>1&&!calm?Math.abs(Math.sin(T*22))*.03:0;wheels.forEach(w=>w.rotation.z-=vx*face*dt/.42);
 const dx=x+CAR-face*3.4-dogX,dv=Math.abs(dx)>.4?Math.max(-22,Math.min(22,dx*3)):0;dogV+=(dv-dogV)*Math.min(1,dt*8);dogX+=dogV*dt;
 dog.position.set(dogX,.1,2.75);
 const dw=Math.abs(dogV)>.3?(dogV>0?0:Math.PI):-.9;dog.rotation.y+=(dw-dog.rotation.y)*Math.min(1,dt*7);
 rooms.dogIn+=((rooms.dogGo?1:0)-rooms.dogIn)*Math.min(1,dt*3.2);if(rooms.dogIn>.01){const k=rooms.dogIn;dog.position.x+=(rooms.dogTo-dog.position.x)*Math.min(1,k*1.6);dog.position.z+=(-1.2-dog.position.z)*k;dog.rotation.y=Math.PI/2*Math.min(1,k*3)*(rooms.dogGo?1:-1)}
 dog.step(dt,calm);
 spin.forEach(([m,s,a])=>{if(calm)return;if(a==='sway')m.rotation.y=Math.sin(T*.35)*.22;else m.rotation[a]+=s*dt});
 if(!calm){const b=1+.14*Math.pow(1-(T*2%1),3);pulse.forEach(m=>m.scale.set(b,1,b))}
 for(let i=0;i<N;i++){sp[i*3+1]-=dt*(1+i%5*.25);sp[i*3]+=Math.sin(T+i)*dt*.35;if(sp[i*3+1]<0)sp[i*3+1]=22}
 // wrap the flakes around the camera, so that driving moves through the snow
 if(N){for(let i=0;i<N;i++){const d=sp[i*3]-x;if(d>30)sp[i*3]-=60;else if(d<-30)sp[i*3]+=60}flakes.geometry.attributes.position.needsUpdate=true}
 slide+=dt;
 screens.forEach(s=>{const near=Math.abs(s.x-x)<GAP*1.3&&!busy()&&!rooms.busy;
  if(s.w.v&&!calm){if(near&&!s.near){if(!s.video)s.start();s.video.play().catch(()=>{})}else if(!near&&s.near&&s.video)s.video.pause()}
  else if(s.pics.length>1&&near&&!calm){const p=s.pics[(slide/2.6|0)%s.pics.length];if(p&&s.mat.map!==p){s.mat.map=p;s.mat.needsUpdate=true}}
  s.near=near});
 if(!rooms.flying){const p=streetPose();cam.position.copy(p.pos);cam.lookAt(p.look)}
 sun.position.set(x-18,26,24);sun.target.position.set(x,0,0);
}
function frame(){const raw=Math.min(.2,clock.getDelta()),dt=Math.min(.05,raw);rooms.raw=raw;if(!document.querySelector('#play[open]')){if(rooms.inside)rooms.step(dt);else{step(dt);if(rooms.flying)rooms.flight(raw)}R.render(rooms.inside?rooms.scene:S,cam)}requestAnimationFrame(frame)}

// signs are drawn on canvases, so the font has to be there first
await Promise.race([document.fonts.load('800 40px Unbounded','Улица Web'),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
WORKS.forEach((w,n)=>w.end?lot(n):house(w,n));
for(let i=-1;i<WORKS.length;i++)lamp(i*GAP+GAP/2);
x=Math.max(0,cur)*GAP;dogX=x+CAR-3.4;street.goTo=i=>{if(rooms.busy)return;rooms.quit();goTo(i)};street.nav=d=>rooms.inside?rooms.select(d):rooms.busy||goTo(cur+d);street.enter=i=>rooms.enter(WORKS[i],i);street.leave=()=>rooms.leave();refresh();
window.__street={R,S,step,rooms,dog,get x(){return x}};
frame();
