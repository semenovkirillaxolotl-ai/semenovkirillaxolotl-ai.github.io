// Interiors. Every room is a list of stops (items): {t,s,b,x,act}, or row() instead of b for a stop with its own buttons. Series rooms get one door per episode, the rest are hand made.
export function createRooms(K){
const {THREE,M,glow,add,box,cyl,ball,fir,shine,burrito,canvasTex,SNOW,DARK,WOOD,STEEL,loader,cam,S,car,dog,cap,paint,calm,doors,streetPose,GAP}=K;
const $=s=>document.querySelector(s),fade=$('#fade'),wait=ms=>new Promise(r=>setTimeout(r,ms));
const V=(x,y,z)=>new THREE.Vector3(x,y,z),low=()=>innerWidth<700||innerWidth<innerHeight*1.15,rand=a=>a[Math.random()*a.length|0];
const api={raw:0,inside:false,flying:false,busy:false,scene:null,dogIn:0};
let work=null,n=0,room=null,hall=null,sel=0,T=0,roll=0,rollTo=0,ep=-1;
const cache=new Map(),ray=new THREE.Raycaster(),look=V(0,0,0),pos=V(0,0,0);

// ---------- camera flights ----------
let tw=null;
const fly=(p0,l0,p1,l1,d)=>new Promise(res=>{tw={p0,l0,p1,l1,d:calm?.01:d,t:0,res};flight(0)});
function flight(dt){if(!tw)return;tw.t=Math.min(1,tw.t+dt/tw.d);const e=tw.t*tw.t*(3-2*tw.t);cam.position.lerpVectors(tw.p0,tw.p1,e);look.lerpVectors(tw.l0,tw.l1,e);cam.lookAt(look);if(tw.t===1){const r=tw.res;tw=null;r()}}
api.flight=flight;
async function shade(on,color){if(color)fade.style.background=color;fade.style.opacity=on?1:0;await wait(calm?0:320)}
async function swing(d,to,s){const from=d.rotation.y,t0=performance.now();if(calm){d.rotation.y=to;return}
 for(;;){const t=Math.min(1,(performance.now()-t0)/s/1000);d.rotation.y=from+(to-from)*(1-(1-t)**3);if(t===1)return;await new Promise(r=>requestAnimationFrame(r))}}

// ---------- sound: everything is synthesised ----------
let ac=null;const audio=()=>{ac??=new (window.AudioContext||window.webkitAudioContext)();ac.resume();return ac};
function tone(f0,f1,len,vol,type='sine',at=0){const a=audio(),t=Math.max(a.currentTime,at),o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(a.destination);o.start(t);o.stop(t+len)}
let nb=null;function noise(len,vol,freq,at=0){const a=audio(),t=Math.max(a.currentTime,at);if(!nb){nb=a.createBuffer(1,a.sampleRate,a.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=nb;f.type='highpass';f.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(f).connect(g).connect(a.destination);s.start(t);s.stop(t+len)}
const SND=[t=>tone(150,42,.3,.7,'sine',t),t=>{noise(.18,.3,1500,t);tone(210,130,.12,.25,'triangle',t)},t=>noise(.05,.16,7500,t),t=>noise(.22,.14,5500,t),
 ...[55,65.4,82.4,98].map(f=>t=>tone(f*2,f*2*.99,.32,.22,'sawtooth',t))];
const bark=()=>{for(const t of[0,.24]){const at=audio().currentTime+t;tone(420,190,.13,.3,'sawtooth',at);noise(.08,.1,900,at)}};

// ---------- shared pieces ----------
const planks=canvasTex(512,512,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=['#8a5a3c','#7c4f34','#946244','#82553a'][i%4];g.fillRect(0,i*64,w,62);g.fillStyle='#5b3825';g.fillRect(0,i*64+62,w,2);g.fillRect((i*197)%512,i*64,2,62)}});
planks.wrapS=planks.wrapT=THREE.RepeatWrapping;planks.repeat.set(5,7);
const label=(text,w,h,bg='#241a4d',fg='#fff6d8')=>new THREE.MeshBasicMaterial({map:canvasTex(512,512*h/w|0,(c,a,b)=>{c.fillStyle=bg;c.fillRect(0,0,a,b);let f=b*.56;c.font=`800 ${f}px Unbounded, Arial`;const m=c.measureText(text).width;if(m>a*.9)f*=a*.9/m;c.font=`800 ${f}px Unbounded, Arial`;c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.fillText(text,a/2,b*.54)})});
const sign=(p,text,w,h,x,y,z,bg,fg)=>add(p,new THREE.PlaneGeometry(w,h),label(text,w,h,bg,fg),x,y,z,false);
function picture(p,src,w,h,x,y,z){const m=new THREE.MeshBasicMaterial({color:0x888888,toneMapped:false});loader.load(src,t=>{t.colorSpace=THREE.SRGBColorSpace;const a=t.image.width/t.image.height,b=w/h;if(a>b){t.repeat.x=b/a;t.offset.x=(1-b/a)/2}else{t.repeat.y=a/b;t.offset.y=(1-a/b)/2}m.map=t;m.color.set(0xffffff);m.needsUpdate=true});return add(p,new THREE.PlaneGeometry(w,h),m,x,y,z,false)}
function shell(c,{dark=.55,floor=null,sky=1}={}){
 const s=new THREE.Scene(),base=new THREE.Color(c),wall=M(base.clone().lerp(new THREE.Color(0x2a2140),1-dark).getHex()),trim=M(base.clone().lerp(new THREE.Color(0xffffff),.35).getHex());
 s.background=base.clone().multiplyScalar(.12);
 add(s,new THREE.PlaneGeometry(18,30).rotateX(-Math.PI/2),floor||new THREE.MeshStandardMaterial({map:planks,roughness:.7}),0,0,9,false);
 add(s,new THREE.BoxGeometry(18,9,.4),wall,0,4.5,-5.2,false);
 for(const x of[-9.1,9.1])add(s,new THREE.BoxGeometry(.4,9,30),wall,x,4.5,9,false);
 add(s,new THREE.BoxGeometry(18,.4,30),wall,0,9.1,9,false);
 box(s,18,.5,.16,trim,0,.25,-4.95,.04);box(s,18,.18,.2,trim,0,8.6,-4.95,.04);
 const hemi=new THREE.HemisphereLight(0xfff0dc,base.clone().lerp(new THREE.Color(0x8a6a9a),.5),2*sky),sun=new THREE.DirectionalLight(0xffe2bd,1.9*sky);
 sun.position.set(-5,11,13);sun.target.position.set(0,0,-2);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-11,right:11,top:10,bottom:-8,near:1,far:34});sun.shadow.normalBias=.05;s.add(hemi,sun,sun.target);
 return Object.assign(s,{hemi,sun});
}
function rug(s,c,w=9,d=4,z=1){box(s,w,.08,d,M(c),0,.04,z,.03);box(s,w-.6,.1,d-.6,M(new THREE.Color(c).lerp(new THREE.Color(0xffffff),.3).getHex()),0,.045,z,.03)}
function hit(s,x,y,z,w,h,d,fn){const m=add(s,new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({visible:false}),x,y,z,false);m.receiveShadow=false;m.userData.fn=fn;s.hits.push(m);return m}
const marker=add(new THREE.Group(),new THREE.ConeGeometry(.24,.44,4).rotateX(Math.PI),new THREE.MeshBasicMaterial({color:0xffd23f,depthTest:false,transparent:true}),0,0,0,false);marker.receiveShadow=false;marker.renderOrder=9;
const finish=(s,items,step=()=>{})=>{s.hits??=[];items.forEach((it,i)=>{hit(s,it.x,it.hy??2.4,it.z??-3.5,it.w??2.4,it.hh??4.8,1.6,()=>i===sel?act():select(i))});return {s,items,step}};

// ---------- corridor: one door per episode ----------
function corridor(w){
 const s=shell(w.c),k=w.eps.length,step=Math.min(3.3,14/k),wood=M(new THREE.Color(w.c).multiplyScalar(.5).getHex());rug(s,w.c,15,3.4,0);
 const items=w.eps.map((e,i)=>{const x=(i-(k-1)/2)*step;
  box(s,2.5,5.5,.3,M(0xf6efe4),x,2.75,-4.95,.06);
  const inner=add(s,new THREE.PlaneGeometry(2.1,5.1),new THREE.MeshBasicMaterial({color:0xffd694}),x,2.6,-4.78,false);inner.receiveShadow=false;
  const d=new THREE.Group();d.position.set(x-1.05,0,-4.7);s.add(d);box(d,2.1,5.1,.16,wood,1.05,2.6,0,.04);
  picture(d,'ep/'+e.f+'.jpg',1.62,2.88,1.05,3.05,.1);box(d,1.3,.5,.06,M(0xffffff),1.05,1,.1,.03);sign(d,w.unit+' '+(i+1),1.2,.4,1.05,1,.14,'#fff6d8','#241a4d');ball(d,.1,STEEL,1.9,2,.16,10);
  ball(s,.24,M(0xffd9a0,{emissive:0xffb45a,emissiveIntensity:.8}),x,6.4,-4.5,14);
  const halo=shine(s,0xffb868,4,x,6.4,-4.3,.2);
  return {t:e.t,s:w.unit+' '+(i+1)+'. '+e.s,b:'Войти и смотреть',x,y:7,z:-4.4,hy:2.7,hh:5.4,w:2.3,door:d,halo,act:()=>watch(i)}});
 for(const x of[-8,8]){cyl(s,.5,.38,.9,M(0xf6efe4),x,.45,-3.8);fir(s,x,-3.8,1).position.y=.6}
 return finish(s,items,dt=>items.forEach((it,i)=>{it.halo.material.opacity+=((i===sel?.75:.16)-it.halo.material.opacity)*Math.min(1,dt*8);if(!api.busy)it.door.rotation.y+=((i===sel?-.22:0)-it.door.rotation.y)*Math.min(1,dt*7)}));
}

// ---------- cinema ----------
const video=Object.assign(document.createElement('video'),{playsInline:true,preload:'auto'});let cine=null;
function cinema(){if(cine)return cine;const s=shell(0x7a1733,{floor:M(0x2a1626),sky:.35}),mat=new THREE.MeshBasicMaterial({color:0x111111,toneMapped:false});
 box(s,4.5,7.7,.3,DARK,0,4.75,-4.8,.1);const scr=add(s,new THREE.PlaneGeometry(4.16,7.4),mat,0,4.75,-4.6,false);
 for(const d of[-1,1])for(let i=0;i<6;i++)cyl(s,.5,.55,8.8,M(i%2?0xb3203f:0x8c1732),d*(3.1+i*.95),4.4,-4.5,12);
 const seat=M(0xe0245e);for(let r=0;r<2;r++)for(let i=0;i<7;i++){const x=(i-3)*1.7,z=.6+r*2.6,y=r*-.05;box(s,1.35,1.5,.35,seat,x,1.25+y,z+.5,.16);box(s,1.35,.35,1.1,seat,x,.75+y,z,.12);for(const q of[-.75,.75])box(s,.16,.8,1.1,DARK,x+q,.75+y,z,.05)}
 const l=new THREE.PointLight(0xcfd8ff,60,26,1.6);l.position.set(0,4.5,-1.5);s.add(l);const pc=cyl(s,.36,.26,.7,M(0xffffff),1.75,1.35,.6,14);for(let i=0;i<14;i++)ball(s,.13,M(0xffe9b0),1.75+Math.cos(i*2.4)*.22,1.76+(i%3)*.07,.6+Math.sin(i*2.4)*.22,8);
 s.hits=[];hit(s,0,4.75,-4.4,4.4,7.6,.4,()=>toggle());
 return cine={s,items:[{x:0,y:-9,z:0}],mat,l,step(dt){l.intensity=video.paused?30:52+Math.sin(T*7)*7+Math.sin(T*3.1)*9}}}
const toggle=()=>video.paused?video.play().catch(()=>{}):video.pause();
function playEpisode(i){ep=i;const e=work.eps[i],c=cine;video.src='ep/'+e.f+'.mp4';c.mat.map?.dispose();c.mat.color.set(0x111111);c.mat.map=null;c.mat.needsUpdate=true;
 video.onloadeddata=()=>{const t=new THREE.VideoTexture(video);t.colorSpace=THREE.SRGBColorSpace;c.mat.map=t;c.mat.color.set(0xffffff);c.mat.needsUpdate=true};
 video.onerror=()=>{if(ep===i)setCard(e.t,'Серия не загрузилась. Проверь интернет и попробуй ещё раз.',[btn('Ещё раз',()=>playEpisode(i),'main'),btn('К дверям',back)])};
 video.onended=()=>i+1<work.eps.length?playEpisode(i+1):back();
 video.onplay=video.onpause=()=>{if(ep===i)epCard()};video.play().catch(()=>epCard());epCard()}
function epCard(){const e=work.eps[ep];setCard(e.t,e.s,[btn(video.paused?'Смотреть':'Пауза',toggle,'main'),btn('К дверям',back)]);setNav(ep,work.eps.length,work.unit.toLowerCase())}
async function watch(i){if(api.busy)return;api.busy=api.flying=true;audio(); // still inside the click, so the sound is allowed to start
 // Safari only lets a video with sound start later if it was started once by a click
 video.src='ep/'+work.eps[i].f+'.mp4';video.play().then(()=>{if(ep<0)video.pause()}).catch(()=>{});
 const it=room.items[i],p=V(it.x,2.7,.6),l=V(it.x,2.6,-5);swing(it.door,-1.9,.7);await fly(cam.position.clone(),look.clone(),p,l,.9);
 const f=fly(p,l,V(it.x,2.6,-3.6),V(it.x,2.6,-9),.4);await shade(true,'#1a0d18');await f;
 it.door.rotation.y=0;hall=room;room=cinema();put(room);playEpisode(i);await arrive()}

// ---------- hand made rooms ----------
const BUILD={
 burrito(w){const cloth=canvasTex(256,256,g=>{g.fillStyle='#fff6ee';g.fillRect(0,0,256,256);g.fillStyle='rgba(224,50,60,.5)';g.fillRect(0,0,128,256);g.fillRect(0,0,256,128)});cloth.wrapS=cloth.wrapT=THREE.RepeatWrapping;cloth.repeat.set(6,10);
  const s=shell(0x4fb7b0,{floor:new THREE.MeshStandardMaterial({map:cloth,roughness:.8}),dark:.85}),K0=1.4,R0=1.29*K0,Z0=-2.9,b=burrito(s,-.3,R0,Z0,K0),red=M(0xd8322f,{roughness:.4});let u=9;
  box(s,4.5,2.6,.2,WOOD,-6.1,5.3,-4.9,.08);picture(s,'media/burrito2.jpg',4.1,2.2,-6.1,5.3,-4.78);cyl(s,.7,.8,2.4,red,-7.9,1.2,-3.6);cyl(s,.16,.62,.8,M(0xffffff),-7.9,2.8,-3.6);
  box(s,3.1,5.3,.12,M(0x1b1f4b),6.1,2.65,-4.92,.05);add(s,new THREE.PlaneGeometry(2.5,4.7),new THREE.MeshBasicMaterial({color:0xffd694}),6.1,2.4,-4.8,false);for(const x of[4.4,7.8])box(s,.5,5.4,.7,M(0x7b3fe4),x,2.7,-4.6,.1);box(s,4.6,1.2,.7,M(0x1b1f4b),6.1,5.9,-4.6,.12);sign(s,'В игру',3.2,.8,6.1,5.9,-4.22,'#1b1f4b','#ffd93d');
  for(let i=0;i<9;i++)ball(s,.1,glow(i%2?0xffd93d:0xff5f8f,1.6),4+i*.525,6.6,-4.3,8);const lamp=ball(s,.3,glow(0xff2a2a,1.2),-.3,7.2,-4.7,16),ring=shine(s,0xff3030,7,-.3,7.2,-4.4,0);
  return finish(s,[{t:'Мега Буррито',s:'Размером с дом, злой и очень круглый. Шнауцер его перепрыгнет, а ты в игре лучше прячься в яму.',b:'Включить сирену',x:-.3,y:4.1,z:Z0,hy:R0,hh:3.6,w:5.6,act(){if(u<4.2||calm)return;u=0;for(let i=0;i<4;i++)tone(i%2?587:740,i%2?580:733,.2,.1,'square',audio().currentTime+i*.22);noise(2.6,.05,60)}},
   {t:'Тридцать зверей',s:'Креветка с диско-хвостом, гусь-роутер и хомяк в пончике. Чем дальше бежишь, тем они реже.',b:'Посмотреть',x:-6.1,y:7,z:-4.4,hy:5.3,hh:3,w:4.4,act:()=>open(w)},
   {t:'Ворота',s:'Игра бесплатная. Пока Roblox пускает только тех, кто подтвердил возраст 16+.',x:6.1,y:7,z:-4.4,hy:2.9,hh:5.6,w:3.6,row:()=>site(w,'b main'),act:()=>$('#card .row a').click()}],
   dt=>{u+=dt;const go=Math.max(0,u-.9)*9.5,back=(u-3.6)/.5,on=u<.9; // siren, then it rolls under the camera, the dog jumps over, a new one drops in
    ring.material.opacity=on?.5+.5*Math.sin(T*28):0;b.position.set(-.3+(on?Math.sin(T*70)*.05:0),back>0?R0+Math.abs(Math.cos(Math.min(1,back)*Math.PI*1.5))*(1-Math.min(1,back))*6:R0,back>0?Z0:Z0+go);b.userData.roll.rotation.x=back>0?0:go/R0;
    const j=(u-1.32)/.5;if(j>-1&&j<1)dog.position.y=4.6*(1-j*j);else dog.position.y=0;if(u>2&&u<3)dog.wag=3;else dog.wag=1})},
 race(w){const s=shell(0x7f86b8,{floor:M(0x5c5c78,{roughness:.5}),dark:.8}),table=cyl(s,2.7,2.8,.3,M(0xe8e4f4),0,.15,-1.2,40);
  cyl(s,2.4,2.4,.32,M(0x2a2140),0,.16,-1.2,40);for(let i=0;i<4;i++)add(s,new THREE.TorusGeometry(.5,.22,10,22).rotateX(Math.PI/2),DARK,-7.4,.25+i*.45,-3.6);
  box(s,3.6,5,.3,M(0xe8472b),5.2,2.5,-4.9,.05);for(let i=0;i<6;i++)box(s,3.4,.7,.1,i%2?M(0xffffff):M(0xffd23f),5.2,.5+i*.8,-4.7,.04);sign(s,'На трассу',2.8,.7,5.2,5.6,-4.7,'#e0245e');
  box(s,3,5.2,.3,DARK,-4.6,2.9,-4.9,.08);picture(s,'media/race.jpg',2.75,4.9,-4.6,2.9,-4.7);box(s,3.4,.25,1,WOOD,.2,4.9,-4.6,.05);[[-1,0xe0245e],[0,0x2767d8],[1,0xffd23f]].forEach(([x,c])=>cyl(s,.3,.3,.6,M(c),x,5.3,-4.6,14));
  const C=[0xe0245e,0x2767d8,0xffb52e,0x1f9e8f,0x7b3fe4,0xf6f3ff];
  return {...finish(s,[{t:'Гараж',s:'Твоя машина. Выбери цвет, и она поедет по улице такой.',b:'Перекрасить',x:0,y:3.6,z:-1.2,hy:1.4,hh:2.6,w:5,act(){const i=C.indexOf(paint.color.getHex());paint.color.setHex(C[(i+1)%C.length]);try{localStorage.setItem('street-car',paint.color.getHex())}catch{}noise(.5,.12,3000)}},
   {t:'Выезд на трассу',s:'Горы, соперники и три круга.',b:'Играть',x:5.2,y:6.6,z:-4.4,hy:2.7,w:3.6,hh:5.6,act:()=>play(w)},
   {t:'Экран механика',s:'Кадры из полной версии игры.',b:'Посмотреть',x:-4.6,y:6.2,z:-4.4,hy:2.9,w:3,hh:5.4,act:()=>open(w)}],
   dt=>{car.position.set(0,.33,-1.2);car.scale.setScalar(1.15);car.rotation.set(0,T*(calm?0:.5)+.5,0)}),enter(){s.add(car)},leave(){car.scale.setScalar(1);car.rotation.set(0,0,0);S.add(car)}}},

 ege(w){const s=shell(0x9cc4e4,{dark:.9}),Q='звонИт тОрты досУг шАрфы столЯр каталОг бАнты квартАл цемЕнт тУфля сирОты жалюзИ партЕр клАла дефИс включИт'.split(' '),W=1024,H=540,chalk='#eef6f0';s.hits=[];
  // the board: the stress trainer from the site, with words from the same list
  let q=0,pick=-1,right=0,all=0,joy=0,L=[];const spec=()=>Q[q%Q.length],at=()=>[...spec()].findIndex(c=>c!==c.toLowerCase()),vowel=c=>'аеиоуыэюя'.includes(c);
  const draw=g=>{const ok=pick===at(),low=[...spec().toLowerCase()],ch=low.map((c,i)=>pick>=0&&i===at()?c.toUpperCase():c);g.fillStyle='#1f4d3b';g.fillRect(0,0,W,H);g.font='600 46px "Golos Text",Arial';g.fillStyle='#bfd6c8';g.textAlign='center';
   g.fillText(pick<0?'Нажми на ударную гласную':ok?'Верно!':'Правильно: '+spec(),W/2,92);if(all)g.fillText(`${right} из ${all}`,W/2,H-46);
   g.font='600 170px "Golos Text",Arial';g.textAlign='left';let x=(W-ch.reduce((a,c)=>a+g.measureText(c).width+8,-8))/2;
   L=ch.map((c,i)=>{const d=g.measureText(c).width,hue=pick<0?chalk:i===at()?'#8dffb5':i===pick?'#ff9c86':chalk;g.fillStyle=hue;g.fillText(c,x,322);if(vowel(low[i])){g.globalAlpha=.5;g.fillRect(x+4,366,d-8,9);g.globalAlpha=1}x+=d+8;return x-d/2-8});
   g.fillStyle='#1f4d3b';for(let i=0;i<2600;i++)g.fillRect(Math.random()*W,Math.random()*H,2,2)};
  const tex=canvasTex(W,H,draw),write=()=>{draw(tex.image.getContext('2d'));tex.needsUpdate=true};
  const answer=i=>{if(pick>=0)return;pick=i;all++;if(i===at()){right++;joy=1.4;tone(660,880,.16,.16,'triangle')}else tone(230,150,.3,.12,'sawtooth');write();card()};
  const next=()=>{if(pick<0)return;q++;pick=-1;write();card()};
  box(s,7.8,4.3,.2,WOOD,-3.7,4.7,-4.9,.05);add(s,new THREE.PlaneGeometry(7.4,3.9),new THREE.MeshBasicMaterial({map:tex}),-3.7,4.7,-4.78,false);box(s,7.8,.12,.5,WOOD,-3.7,2.5,-4.65,.03);[[-6.6,0xffffff],[-6,0xffd23f],[-.8,0xff9c86]].forEach(([x,c])=>{cyl(s,.06,.06,.4,M(c),x,2.62,-4.55,8).rotation.z=Math.PI/2});
  hit(s,-3.7,4.7,-4.7,6.4,2.2,.1,h=>{if(sel!==0)return select(0);if(pick>=0)return next();const x=h.uv.x*6.4/7.4*W+W*.5/7.4,v=[...spec().toLowerCase()].map((c,i)=>vowel(c)?i:-1).filter(i=>i>=0);answer(v.reduce((a,b)=>Math.abs(L[b]-x)<Math.abs(L[a]-x)?b:a))});
  // the desk with a laptop
  box(s,4.6,.18,2.2,M(0xd9a066),2.9,1.9,-2.2,.05);for(const x of[.9,4.9])for(const z of[-3.1,-1.3])cyl(s,.08,.08,1.85,STEEL,x,.93,z,8);box(s,3.5,.1,1.5,STEEL,2.8,2.04,-1.9,.04);box(s,2.9,.02,.7,DARK,2.8,2.1,-1.95,.01);
  const lid=new THREE.Group();lid.position.set(2.8,2.08,-2.65);lid.rotation.x=-.14;s.add(lid);box(lid,3.5,2.1,.1,DARK,0,1.05,0,.05);picture(lid,'media/ege.jpg',3.3,1.86,0,1.06,.06);ball(s,.24,M(0xd8322f,{roughness:.4}),4.85,2.23,-1.7);cyl(s,.03,.03,.18,WOOD,4.86,2.5,-1.7,6);
  // shelf with books and a globe, the clock above it
  for(const y of[.1,1.75,3.4])box(s,3.4,.14,1,WOOD,6.8,y,-4.4,.03);for(const x of[5.1,8.5])box(s,.14,3.4,1,WOOD,x,1.75,-4.4,.03);for(let i=0;i<18;i++){const h=1+i*7%5*.1;box(s,.26,h,.7,M([0x2767d8,0xf2a01e,0xe0245e,0xf6efe4,0x7b3fe4][i*3%5]),5.45+i%9*.33,(i<9?.17:1.82)+h/2,-4.35,.03)}
  const gl=new THREE.Group();gl.position.set(5.9,4.15,-4.3);gl.rotation.z=.35;s.add(gl);ball(gl,.5,M(0x2f8fd0),0,0,0,24);[[.3,.2,.25],[-.32,.1,.22],[.05,-.25,.33],[-.1,.28,-.3],[.2,-.1,-.36]].forEach(p=>ball(gl,.2,M(0x4fae5a),...p,12));cyl(s,.3,.36,.2,WOOD,5.9,3.56,-4.3,18);
  const ck=new THREE.Group();ck.position.set(7.2,5.95,-4.85);ck.scale.setScalar(.92);s.add(ck);cyl(ck,1.4,1.4,.24,M(0xf6efe4),0,0,0,40).rotation.x=Math.PI/2;add(ck,new THREE.CircleGeometry(1.24,40),new THREE.MeshBasicMaterial({map:canvasTex(256,256,g=>{g.fillStyle='#fffdf6';g.fillRect(0,0,256,256);g.fillStyle='#241a4d';g.font='600 38px "Golos Text",Arial';g.textAlign='center';g.textBaseline='middle';for(let i=1;i<13;i++)g.fillText(i,128+Math.sin(i*Math.PI/6)*98,130-Math.cos(i*Math.PI/6)*98)})}),0,0,.13,false);
  const hand=(l,b,c)=>{const h=new THREE.Group();h.position.z=.18;ck.add(h);box(h,b,l,.04,M(c),0,l/2-.1,0,.02);return h},hh=hand(.68,.12,0x241a4d),mh=hand(1.02,.08,0xe0245e);let ride=9;
  const bell=()=>{const t=audio().currentTime;for(let i=0;i<18;i++)tone(i%2?1480:1240,i%2?1450:1215,.08,.06,'square',t+i*.055);bark();joy=2};
  return {...finish(s,[{t:'Ударения',get s(){return pick<0?'Задание 4 из ЕГЭ. На какую гласную падает ударение?':pick===at()?'Верно! Так и надо отвечать на экзамене.':'Правильно: '+spec()+'.'},x:-3.7,y:7.1,z:-4.4,w:7,hy:1.1,hh:2,act:next,
    row:()=>pick>=0?[btn('Следующее слово',next,'main')]:[...spec().toLowerCase()].flatMap((c,i,a)=>vowel(c)?[btn(a.map((o,j)=>j===i?c.toUpperCase():o).join(''),()=>answer(i))]:[])},
   {t:'Ноутбук',s:'Теория, тренажёры и по сто вариантов на каждый предмет. Бесплатно и без регистрации.',x:2.8,y:4.9,z:-2.6,hy:2.1,w:4.4,hh:4,row:()=>site(w,'b main'),act:()=>$('#card .row a').click()},
   {t:'Часы',s:'На вариант по русскому дают три с половиной часа. Здесь они пройдут за три секунды.',b:'Промотать экзамен',x:7.2,y:7.2,z:-4.4,hy:5.6,w:3,hh:4,act(){if(ride>1)ride=calm?.99:0}}],
   dt=>{const was=ride;ride+=dt/3;if(was<1&&ride>=1)bell();joy-=dt;dog.wag=joy>0?3:1;const d=new Date(),k=Math.min(1,ride),m=ride<1.5?600+210*k*k*(3-2*k):d.getHours()*60+d.getMinutes(); // the exam starts at 10:00, the rest of the time the clock is right
    hh.rotation.z=-m/360*Math.PI;mh.rotation.z=-m/30*Math.PI;s.sun.position.x=-5+11*(ride<1?ride:Math.max(0,2.5-ride)/1.5);if(!calm)gl.rotation.y+=dt*.5}),
   dogX:-.5,enter(){dog.sit=true;if(low())dog.position.x=-2.1;(this.cap??=cap(dog.mouth,-12.5,16.5,0,5.5)).visible=true},leave(){this.cap.visible=false}}},

 beats(w){const s=shell(w.c,{sky:.7}),pads=[],col=[0xff3d6e,0xffb52e,0x6fe3ff,0x8dff9a,0xc06bff,0xff7ad9,0x5f8bff,0xfff3cf],L=[-1,1].map(d=>{const l=new THREE.PointLight(d<0?0xff3d9a:0x46c8ff,40,22,1.5);l.position.set(d*5,5.5,1);s.add(l);return l});
  s.hits=[];box(s,6.4,1.5,2.6,DARK,-1.6,.75,-1.6,.15);const desk=new THREE.Group();desk.position.set(-1.6,1.7,-1.4);desk.rotation.x=.5;s.add(desk);box(desk,6,.3,2.8,M(0x3a2f5c),0,0,0,.12);
  col.forEach((c,i)=>{const m=box(desk,1.15,.22,1.05,new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.15}),-2.05+i%4*1.36,.2,-.62+(i/4|0)*1.22,.1);m.userData.fn=()=>{sel===0||select(0);bang(i)};s.hits.push(m);pads.push(m)});
  const bang=(i,at)=>{SND[i](at);pads[i].userData.v=1};
  const cones=[];for(const x of[-7.2,7.4]){box(s,2,5.6,1.6,DARK,x,2.8,-3.8,.15);[[.78,1.6],[.78,3.4],[.4,4.8]].forEach(([r,y])=>{const c=cyl(s,r,r*.7,.2,M(0x9c8fd0),x,y,-2.95);c.rotation.x=Math.PI/2;cones.push(c)})}
  const disco=add(s,new THREE.IcosahedronGeometry(.8,2),new THREE.MeshStandardMaterial({color:0xe8e4ff,metalness:.9,roughness:.2,flatShading:true}),0,7.3,-1.5);
  box(s,2.8,1.4,1.6,WOOD,4,.7,-2.8,.08);box(s,2.7,1.8,.14,DARK,4,2.5,-3,.06);picture(s,'media/beats.jpg',2.5,1.6,4,2.5,-2.92);
  let on=false,next=0,i16=0,kick=0;const G=['x...x...x...x.x.','....x.......x...','x.x.x.x.x.x.x.xx','','x..x....x.......','......x.........','..........x..x..',''];
  const items=[{t:'Пэды',s:'Нажимай на цветные кнопки: каждая звучит по-своему. Или включи готовый бит.',get b(){return on?'Выключить бит':'Включить бит'},x:-1.6,y:4.4,z:-1.6,hy:.4,w:6,hh:.9,act(){on=!on;if(on){next=audio().currentTime+.05;i16=0}card()}},
   {t:'Студия',s:'Настоящая программа: 32 шага и восемь жанров. На сайте трек сохраняется в MP3.',x:4,y:4.4,z:-2.8,hy:1.8,w:3,hh:3.6,row:()=>[btn('Открыть студию',act,'main'),...site(w)],act(){on=false;play(w)}}];
  return {...finish(s,items,dt=>{if(on&&next<ac.currentTime-.1)next=ac.currentTime; // the tab was hidden: go on from now, do not fire every missed note at once
   if(on)while(next<ac.currentTime+.09){G.forEach((g,k)=>{if(g[i16]==='x'){bang(k,next);if(!k)kick=1}});i16=(i16+1)%16;next+=60/104/4}
   kick*=Math.exp(-7*dt);pads.forEach(p=>{const v=p.userData.v=(p.userData.v||0)*Math.exp(-9*dt);p.material.emissiveIntensity=.15+v*1.6;p.position.y=.2-v*.08});cones.forEach(c=>c.scale.set(1+kick*.16,1,1+kick*.16));if(!calm)disco.rotation.y+=dt*(on?1.4:.3);L.forEach((l,k)=>l.intensity=on?25+70*kick*(k===(i16>>2&1)?1:.4):34);
   if(on&&!calm){dog.position.y=kick*.45;dog.rotation.z=Math.sin(T*5.4)*.14}}),leave(){on=false;dog.rotation.z=0}}},

 gt3(w){const s=shell(w.c,{floor:M(0x8f8378),dark:.4}),o=M(0xe57a4b),N=220,lv=new THREE.InstancedMesh(new THREE.PlaneGeometry(.26,.2),new THREE.MeshStandardMaterial({color:0xffffff,side:2}),N),P=[],m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),one=V(1,1,1),col=new THREE.Color();
  for(let i=0;i<N;i++){P.push({p:V((Math.random()-.5)*16,.05,(Math.random()-.5)*10),v:V(0,0,0),r:Math.random()*6});lv.setColorAt(i,col.setHex([0xd8662b,0xf2a01e,0xb5452a,0xe8b84a][i%4]))}lv.frustumCulled=false;s.add(lv);
  [-7.8,8.4,-2.3].forEach((x,i)=>{cyl(s,.2,.32,5,WOOD,x,2.5,-4.2,8);[[0,5.6,1.7],[1,5,1.1],[-1,5,1.2]].forEach(([a,y,r])=>add(s,new THREE.IcosahedronGeometry(r,1),M(i%2?0xc8622b:0xd9822f,{flatShading:true}),x+a,y,-4.2))});
  const fan=new THREE.Group();fan.position.set(-4.4,2.6,-3.4);s.add(fan);add(s,new THREE.TorusGeometry(1.35,.1,10,36),STEEL,-4.4,2.6,-3.3);cyl(s,.12,.16,1.4,DARK,-4.4,.7,-3.4,10);cyl(s,.8,.9,.16,DARK,-4.4,.08,-3.4,24);for(let i=0;i<4;i++){const b=box(fan,.5,1.15,.08,M(0x9fd8ff),0,0,0,.04);b.geometry.translate(0,.65,0);b.rotation.set(0,.4,i*Math.PI/2)}
  cyl(s,1.5,1.6,.35,M(0xe8e4f4),-.4,.18,-1.6,32);const r=new THREE.Group();r.position.set(-.4,.35,-1.6);r.scale.setScalar(1.7);s.add(r);box(r,1.3,1,.9,o,0,.9,0,.14);[-.4,.4].forEach(x=>{box(r,.24,.4,.3,o,x,.25,0);box(r,.13,.34,.06,DARK,x*.7,1,.46,.02)});[-.75,.75].forEach(x=>box(r,.26,.24,.3,o,x,.9,0));
  box(s,3,5.2,.3,DARK,4.8,2.9,-4.6,.08);picture(s,'media/gt3.jpg',2.75,4.9,4.8,2.9,-4.4);let wind=0,j=9;
  return finish(s,[{t:'Большой вентилятор',s:'В осеннем парке не хватает ветра.',b:'Включить ветер',x:-4.4,y:4.8,z:-3.4,hy:2.2,w:3,hh:4.4,act(){wind=1;noise(1.6,.12,500)}},
   {t:'Робот с антикрыла',s:'Это он катался на спорткаре. Сальто умеет.',b:'Сделать сальто',x:-.4,y:4.6,z:-1.6,hy:1.7,w:2.8,hh:3.2,act(){if(j>1){j=0;tone(260,720,.3,.2,'square')}}},
   {t:'Сцена целиком',s:'Спорткар на аллее, 120 кадров в секунду.',b:'Посмотреть',x:4.8,y:6.2,z:-4,hy:2.9,w:3.2,hh:5.4,act:()=>open(w)}],
   dt=>{wind*=Math.exp(-.55*dt);fan.rotation.z-=dt*(.6+wind*26);j+=dt/.9;const t=Math.min(1,j);r.position.y=.35+Math.sin(t*Math.PI)*2.6;r.rotation.x=calm?0:-t*Math.PI*2;
    P.forEach((a,i)=>{if(wind>.05){a.v.x+=(wind*9*(.6+Math.sin(i))-a.v.x)*dt*2;a.v.y+=(Math.sin(T*3+i)*wind*6-a.v.y)*dt*2;a.v.z+=Math.cos(T*2+i)*wind*4*dt}else{a.v.x*=1-dt*2;a.v.z*=1-dt*2;a.v.y=Math.max(-1.2,a.v.y-dt*3)}
     a.p.addScaledVector(a.v,dt);if(a.p.x>8.4)a.p.x=-8.4;if(a.p.y<.05)a.p.y=.05;if(a.p.y>8)a.p.y=8;a.p.z=Math.max(-4.6,Math.min(6,a.p.z));const f=a.p.y>.06?1:0;a.r+=f*dt*4;lv.setMatrixAt(i,m4.compose(a.p,q.setFromEuler(e.set(f?a.r:-1.5,f?a.r*.7:0,a.r)),one))});lv.instanceMatrix.needsUpdate=true})},

 sunline(w){const s=shell(w.c),neon=[];rug(s,0x46c8c0,14,4,.6);const cab=(x,pic,c,name)=>{const m=M(c);box(s,2.7,6,1.7,m,x,3,-3.9,.14);box(s,2.5,.9,.2,DARK,x,5.4,-3,.05);const g=sign(s,name,2.3,.7,x,5.4,-2.88,'#241a4d','#ffd23f');neon.push(shine(s,c,6,x,4.6,-2.7,0));box(s,2.4,1.55,.2,DARK,x,4,-3,.05);picture(s,pic,2.25,1.35,x,4,-2.88);const d=box(s,2.5,.25,1.1,M(0x2a2140),x,2.7,-2.75,.08);d.rotation.x=.2;cyl(s,.05,.05,.4,STEEL,x-.7,3,-2.6,8);ball(s,.14,M(0xe0245e),x-.7,3.24,-2.6,12);[0,.4,.8].forEach((a,i)=>cyl(s,.12,.12,.12,glow([0xffd23f,0x6fe3ff,0xff5f8f][i],.5),x+a,2.88,-2.55,12))};
  cab(-4.4,'media/sunline.jpg',0x4a3a96,'Ночь');cab(0,'media/sunline2.jpg',0xe0245e,'Прыжок');cab(4.4,'media/sunline3.jpg',0xf2a01e,'День');
  for(const x of[-7.5,7.5]){cyl(s,.7,.5,1,M(0xf6efe4),x,.5,-3.4);cyl(s,.12,.2,4,WOOD,x,2.8,-3.4,8);for(let i=0;i<8;i++){const l=add(s,new THREE.ConeGeometry(.28,2,4),M(0x2fa56b),x,4.8,-3.4);l.geometry.translate(0,1,0);l.scale.z=.3;l.rotation.order='YXZ';l.rotation.set(0,i*.8,1.9)}}
  const rp=add(s,new THREE.BoxGeometry(2.4,.14,1.6),M(0xffd23f),-1.7,.52,1.4);rp.rotation.z=.4;const b=new THREE.Group();s.add(b);box(b,1.5,.12,.4,M(0x1f9e8f),0,.32,0,.05);cyl(b,.05,.05,1.2,STEEL,.62,.9,0,8);box(b,.1,.1,.8,DARK,.62,1.5,0,.03);[-.6,.65].forEach(x=>{const c=cyl(b,.2,.2,.12,DARK,x,.2,0,16);c.rotation.x=Math.PI/2});let j=9,lit=1,to=1;
  return {...finish(s,[{t:'Ночной режим',s:'Днём город тёплый, ночью зажигаются фары и вывески.',b:'Выключить свет',x:-4.4,y:6.8,z:-3.4,w:2.8,hy:3,hh:6,act(){to=.16;tone(300,90,.25,.15)}},
   {t:'Трюки',s:'Самокат, трамплин и сальто. За трюки дают очки.',b:'Прыгнуть',x:0,y:6.8,z:-3.4,w:2.8,hy:3,hh:6,act(){if(j>1.2){j=0;tone(110,420,.7,.14,'sawtooth')}}},
   {t:'Солнечный день',s:'Доставляй заказы, копи деньги и бери транспорт получше.',b:'Включить солнце',x:4.4,y:6.8,z:-3.4,w:2.8,hy:3,hh:6,act(){to=1;tone(300,600,.25,.15)}}],
   dt=>{lit+=(to-lit)*Math.min(1,dt*4);s.hemi.intensity=2*lit;s.sun.intensity=1.9*lit;neon.forEach(h=>h.material.opacity=(1-lit)*.75);j+=dt/1.5;const t=Math.min(1,j);const x=-6+t*13;b.position.set(j>1.15?-6:x,t>.27&&t<.75?1+Math.sin((t-.27)/.48*Math.PI)*2.4:t>.2&&t<=.27?(t-.2)*14:0,1.4);b.rotation.z=t>.27&&t<.75&&!calm?(t-.27)/.48*Math.PI*2:0}),dogX:4.8}},

 dog(w){const s=shell(w.c),hearts=[];s.hits=[];rug(s,0xe0245e,8,4,1.2);const roof=M(0xe0245e),hw=M(0xf2dcb8);box(s,3.6,2.8,2.6,hw,-4.8,1.4,-3.2,.08);for(const d of[-1,1]){const r=box(s,2.8,.25,3,roof,-4.8+d*1.02,3.5,-3.2,.06);r.rotation.z=-d*.72}const a=cyl(s,.85,.85,.1,DARK,-4.8,1.5,-1.88,28);a.rotation.x=Math.PI/2;box(s,1.7,1.5,.1,DARK,-4.8,.75,-1.88,.02);
  [['dog',3.3],['dog2',6.3]].forEach(([p,x])=>{box(s,2.7,2.7,.2,WOOD,x,4.8,-4.9,.08);picture(s,'media/'+p+'.jpg',2.35,2.35,x,4.8,-4.76)});cyl(s,.6,.75,.35,M(0x2767d8),2.4,.18,-2.6);cyl(s,.5,.5,.06,WOOD,2.4,.36,-2.6);
  const bl=ball(s,.24,M(0xc8f03c),1.6,.24,1.8,16);for(let i=0;i<10;i++){const h=new THREE.Group();[-.09,.09].forEach(x=>ball(h,.13,glow(0xff3d6e,.6),x,.08,0,10));const c=add(h,new THREE.ConeGeometry(.2,.3,12).rotateX(Math.PI),glow(0xff3d6e,.6),0,-.1,0);h.visible=false;s.add(h);hearts.push({h,t:1})}
  let love=0,st=9;const home=V(-.4,0,1.6),to=V(6.6,.24,.6),from=V(1.6,.24,1.8);
  const pet=()=>{love=1.6;bark();hearts.forEach((h,i)=>{h.t=-i*.09})};hit(s,home.x,1,home.z,2.2,2,1.4,()=>{sel===0||select(0);pet()});
  return {...finish(s,[{t:'Погладить',s:'Цвергшнауцер не против. Совсем не против.',b:'Погладить',x:-.4,y:3,z:1.6,hy:.1,hh:.1,w:.1,act:pet},
   {t:'Мячик',s:'Брось, и шнауцер принесёт обратно.',b:'Бросить мячик',x:1.6,y:1.5,z:1.8,hy:.4,hh:.9,w:.9,act(){if(st>=2){st=0;bark()}}},
   {t:'Портреты',s:'Она же в Blender: там у неё 322 тысячи волосков, а здесь 21 тысяча.',b:'Посмотреть',x:4.8,y:7,z:-4.4,hy:4.8,hh:3,w:6,act:()=>open(w)}],
   dt=>{love-=dt;st+=dt/1.15;hearts.forEach((h,i)=>{h.t+=dt/1.3;h.h.visible=h.t>0&&h.t<1;h.h.position.set(dog.position.x+.6+Math.sin(i*2.4+h.t*3)*.8,1.9+h.t*2.6,dog.position.z+.3);h.h.scale.setScalar(1.2*Math.sin(Math.min(1,Math.max(0,h.t))*Math.PI)+.01)});
    let run=0;if(st<1){const t=st;bl.position.lerpVectors(from,to,Math.min(1,t*1.5));bl.position.y+=Math.abs(Math.sin(Math.min(1,t*1.5)*Math.PI*2))*(1.6-t);dog.position.lerpVectors(home,to,t*t*(3-2*t));dog.position.y=0;dog.rotation.y=.1;run=1}
    else if(st<2){const t=st-1;dog.position.lerpVectors(to,home,t*t*(3-2*t));dog.position.y=0;dog.rotation.y=Math.PI;dog.mouth.getWorldPosition(bl.position);run=1}
    else{bl.position.copy(from);dog.position.copy(home);dog.rotation.y+=(-.7-dog.rotation.y)*Math.min(1,dt*8)}
    dog.wag=love>0?3:1;if(love>0&&!run&&!calm)dog.position.y=Math.abs(Math.sin(T*12))*.16})}},

 rift(w){const s=shell(w.c,{sky:.75}),fl=[];const u={t:{value:0},c:{value:new THREE.Color(0x49e0ff)}};
  const disc=add(s,new THREE.CircleGeometry(2.5,64),new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float t;uniform vec3 c;void main(){float r=length(v),a=atan(v.y,v.x);float s=sin(a*5.+r*14.-t*4.)*.5+.5;float k=sin(a*3.-r*9.+t*2.6)*.5+.5;vec3 q=mix(vec3(.12,.03,.3),c,s*(1.-r*.35));q+=vec3(.9,.7,1.)*pow(k,5.)*.5+smoothstep(.35,0.,r);gl_FragColor=vec4(q,1.);}'}),3.6,3.4,-4.5,false);disc.receiveShadow=false;
  const ring=add(s,new THREE.TorusGeometry(2.6,.2,12,60),glow(0xc06bff,1.4),3.6,3.4,-4.4);shine(s,0x8f6bff,12,3.6,3.4,-4.2,.35);const pl=new THREE.PointLight(0x7fd8ff,60,20,1.5);pl.position.set(3.6,3.4,-2);s.add(pl);
  for(let i=0;i<14;i++){const b=box(s,.6+i%3*.3,.6+i%2*.4,.6,M([0x5f3fd0,0xff8a3a,0x2f8fd0][i%3]),i<9?-8+(i*.618%1)*8.4:6.9+(i*.618%1)*1.6,2+(i*.382%1)*5.6,-4+(i*.27%1)*3.5,.08);b.userData.y=b.position.y;fl.push(b)}
  box(s,1.6,1.1,1.2,DARK,-3.4,.55,-2.6,.1);cyl(s,.08,.08,1,STEEL,-3.4,1.5,-2.6,8);const knob=ball(s,.26,glow(0xff8a3a,1),-3.4,2.05,-2.6,16);
  return {...finish(s,[{t:'Рычаг гравитации',s:'В разломе низ и верх договариваются каждый раз заново.',b:'Перевернуть мир',x:-3.4,y:3.4,z:-2.6,hy:1.4,hh:2.8,w:2.2,act(){rollTo+=Math.PI;tone(90,300,.8,.2)}},
   {t:'Портал',s:'Ведёт в случайный дом на этой улице.',b:'Прыгнуть',x:3.6,y:6.9,z:-4.2,hy:3.4,hh:5.4,w:5.2,act:()=>jump()}],
   dt=>{if(!calm){u.t.value+=dt;ring.rotation.z+=dt;fl.forEach((b,i)=>{b.position.y=b.userData.y+Math.sin(T*.9+i)*.35;b.rotation.x+=dt*.2;b.rotation.y+=dt*.3})}knob.position.y=2.05+Math.sin(T*2)*.05}),leave(){rollTo=roll=0}}},

 orbit(w){const s=shell(0x1a2a5c,{dark:.25,sky:.45,floor:M(0x1c2350,{roughness:.4})}),st=new Float32Array(1500);for(let i=0;i<500;i++)st.set([(Math.random()-.5)*17.6,Math.random()*8.6,-4.9+Math.random()*3],i*3);
  s.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(st,3)),new THREE.PointsMaterial({color:0xffffff,size:.06})));
  const sys=new THREE.Group();sys.position.set(.2,4.6,-1.4);sys.rotation.x=.42;s.add(sys);ball(sys,.95,glow(0xffb52e,1.2),0,0,0,28);shine(sys,0xffb868,6,0,0,0,.6);const pl=new THREE.PointLight(0xffd9a0,50,24,1.4);sys.add(pl);
  const pn=[[1.6,.2,0x8fe9ff,1.5],[2.3,.32,0x6fd07a,1],[3.1,.26,0xff7a5a,.75],[4.1,.5,0xe0b070,.5]].map(([r,z,c,v],i)=>{add(sys,new THREE.TorusGeometry(r,.015,6,80).rotateX(Math.PI/2),glow(0x6f7fd0,.6),0,0,0,false);const g=new THREE.Group();g.rotation.y=i*1.8;sys.add(g);const b=ball(g,z,M(c),r,0,0,20);if(i===3)add(g,new THREE.TorusGeometry(.8,.09,6,36).rotateX(1.3),M(0xf6e2b8),r,0,0);return [g,v]});
  const tl=new THREE.Group();tl.position.set(-4.8,2.3,-2.4);tl.rotation.z=.7;s.add(tl);const tb=cyl(tl,.42,.32,2.8,M(0xf6f3ff),0,0,0);cyl(tl,.46,.46,.3,M(0xe0245e),0,1.4,0);for(let i=0;i<3;i++){const l=cyl(s,.06,.08,2.3,WOOD,-4.8+Math.cos(i*2.1)*.5,1,-2.4+Math.sin(i*2.1)*.5,8);l.rotation.set(Math.sin(i*2.1)*-.3,0,Math.cos(i*2.1)*.3)}
  box(s,2.2,4.6,1.4,M(0x1579a8),5.4,2.3,-3.6,.14);box(s,1.9,2.1,.16,DARK,5.4,3.1,-2.88,.05);picture(s,'media/orbit.jpg',1.7,1.9,5.4,3.1,-2.78);cyl(s,.3,.3,.16,glow(0xff3d6e,1),5.4,1.6,-2.8,20).rotation.x=Math.PI/2;
  const mt=Array.from({length:12},()=>{const m=add(s,new THREE.CylinderGeometry(.01,.05,2.2,6).rotateZ(Math.PI/2+.5),new THREE.MeshBasicMaterial({color:0xfff3cf,transparent:true}),0,0,-4.6,false);m.visible=false;return{m,t:9}});let sp=1;
  return finish(s,[{t:'Планетарий',s:'Четыре планеты вокруг тёплого солнца.',b:'Ускорить планеты',x:.2,y:6.5,z:-1.4,hy:4.4,hh:3.6,w:7,act(){sp=9;tone(200,900,1,.12)}},
   {t:'Телескоп',s:'Говорят, сегодня ночью видно звездопад.',b:'Загадать желание',x:-4.8,y:4.4,z:-2.4,hy:1.9,hh:3.8,w:2.4,act(){mt.forEach((a,i)=>{a.t=-i*.22;a.x=Math.random()*14-3;a.y=6+Math.random()*3});[0,.15,.3,.45].forEach((t,i)=>tone([784,988,1175,1568][i],[784,988,1175,1568][i]*.99,.6,.1,'sine',audio().currentTime+t))}},
   {t:'Автомат «Орбита»',s:'Одна кнопка, бесконечный космос.',b:'Играть',x:5.4,y:5.6,z:-3.4,hy:2.3,hh:4.6,w:2.4,act:()=>play(w)}],
   dt=>{sp+=(1-sp)*Math.min(1,dt*.7);if(!calm)pn.forEach(([g,v])=>g.rotation.y+=dt*v*sp*.6);mt.forEach(a=>{a.t+=dt/.9;a.m.visible=a.t>0&&a.t<1;if(a.m.visible){a.m.position.set(a.x-a.t*9,a.y-a.t*4.9,-4.6);a.m.material.opacity=1-a.t}})})}
};

// ---------- moving between places ----------
const FOV=17*Math.PI/180,TAN=Math.tan(FOV); // half of the camera's angle of view
function pose(){const it=room.items[sel],c=room===cine,l=low(),shift=l?0:c?1.6:work.eps?2:innerHeight<520?3:1,cy=c?4.6:4.2;let D=c?15.5:16.5,ly=c?4.1:3.7;
 if(l){ // phones and square windows: the card covers the bottom, so the room is fitted into the part of the screen above it
  const [yb,zb,yt,zt]=c?[.6,-4.6,8.9,-4.6]:[0,1.9,8,-4.4],a=Math.atan((2*$('#card').offsetTop/innerHeight-1)*TAN),down=()=>Math.atan((cy-yb)/(D-zb));
  for(let k=0;k<4;k++)D*=(down()+Math.atan((yt-cy)/(D-zt)))/(a+FOV);
  ly=cy-(D+2)*Math.tan(down()-a)}
 const half=TAN*cam.aspect*(D+4.5),reach=Math.max(.1,...room.items.map(i=>Math.abs(i.x))), // narrow windows: follow the stop, so that it never leaves the screen
  fx=it.x*(l?1:Math.min(1,Math.max(.22,1-(half-1.6-shift)/reach)))-shift;
 pos.set(fx+K.mouse.x*1.4,cy-K.mouse.y*.7,D);return V(fx,ly,-2)}
function put(r){if(api.scene&&api.scene!==r.s)api.scene.sun.shadow.dispose(); // one shadow map at a time, phones are short of memory
 api.scene=r.s;r.s.add(dog);dog.scale.setScalar(1.35);dog.rotation.set(0,-.7,0);dog.wag=1;dog.sit=r===cine;
 if(r===cine){dog.position.set(0,.8,.3);dog.rotation.y=Math.PI/2}else dog.position.set(r.dogX??2.2,0,.9);
 if(r!==cine)r.s.add(marker.parent);r.enter?.();K.compile(r.s)} // shaders are built behind the fade, not in the middle of the flight
async function arrive(){sel=Math.min(sel,room.items.length-1);const l=pose(),p=pos.clone();const p0=V(p.x*.4,3,p.z*.45),l0=V(l.x*.4,3,-5);const f=fly(p0,l0,p,l,1.1);shade(false);await f;look.copy(l);api.flying=api.busy=false}
function setRoomButtons(on){$('#out').hidden=!on;$('#all-b').hidden=on;$('#hello').classList.toggle('off',on||cur>0)}
function card(){const it=room.items[sel];const f=$('#card').contains(document.activeElement);setCard(it.t,it.s,[...(it.row?.()??[btn(it.b,act,'main')]),btn('О проекте',()=>open(work))]);if(f)$('#card .row>*').focus();setNav(sel,room.items.length,work.eps?work.unit.toLowerCase():'')}
function select(i){if(api.busy)return;if(room===cine){if(work.eps[i]&&i!==ep)playEpisode(i);return}i=Math.max(0,Math.min(room.items.length-1,i));if(i!==sel){sel=i;card()}}
function act(){if(!api.busy&&room!==cine)room.items[sel].act()}
api.select=d=>select((room===cine?ep:sel)+d);api.act=()=>room===cine?toggle():act();

api.enter=async(w,i)=>{if(api.busy||w.end)return;api.busy=api.flying=true;K.pause();work=w;n=i;sel=0;ep=-1;roll=rollTo=0;
 const hx=i*GAP-3.2,d=doors[i],a=streetPose(),p=V(hx,2,6.4),l=V(hx,1.9,0);tone(700,900,.09,.12,'sine');
 api.dogTo=hx;const f=fly(cam.position.clone(),a.look,p,l,1.25);await wait(calm?0:420);swing(d,-1.95,.9);api.dogGo=true;await f;
 const g=fly(p,l,V(hx,1.9,1.1),V(hx,1.9,-4),.55);await wait(calm?0:180);await shade(true,'#ffd694');await g;
 room=cache.get(w.id);if(!room){room=w.eps?corridor(w):BUILD[w.id](w);cache.set(w.id,room)}
 api.inside=true;put(room);setRoomButtons(true);card();await arrive()};

function dogOut(){S.add(dog);dog.scale.setScalar(1);dog.rotation.set(0,0,0);dog.sit=false}
async function toStreet(){room.leave?.();api.busy=api.flying=true;await shade(true,'#ffd694');
 dogOut();api.inside=false;room=null;setRoomButtons(false);refresh();
 const hx=n*GAP-3.2,a=streetPose();shade(false);api.dogGo=false;await fly(V(hx,2,1.6),V(hx+.6,2.2,9),V(hx,2.6,5),V(hx,2.4,0),.01);
 const f=fly(V(hx,2.2,3),V(hx,2.4,-1),a.pos,a.look,1.2);await wait(calm?0:350);swing(doors[n],0,.7);await f;api.busy=api.flying=false}
function back(){if(api.busy)return;
 if(room!==cine)return toStreet();
 return (async()=>{api.busy=api.flying=true;const i=ep;ep=-1;video.pause();await shade(true,'#1a0d18');room=hall;sel=i;put(room);card();await arrive()})()}
api.back=back;api.leave=()=>{if(api.busy)return;if(room===cine){video.pause();ep=-1}toStreet()};
async function jump(){const o=WORKS.map((w,i)=>i).filter(i=>!WORKS[i].end&&i!==n),i=rand(o);if(api.busy)return;room.leave?.();api.busy=api.flying=true;tone(200,1400,.6,.2);
 const f=fly(cam.position.clone(),look.clone(),V(3.6,3.4,-3.6),V(3.6,3.4,-9),.8);await wait(calm?0:450);await shade(true,'#8f6bff');await f;
 dogOut();api.inside=false;K.teleport(i);n=i;setRoomButtons(false);const a=streetPose();cam.position.copy(a.pos);cam.lookAt(a.look);await shade(false);api.busy=false;await api.enter(WORKS[i],i)}
// leave at once, without the walk to the door: used when the list or a link picks another house
api.quit=()=>{if(!api.inside)return;video.pause();ep=-1;room.leave?.();dogOut();api.inside=api.flying=api.busy=api.dogGo=false;tw=null;room=null;doors[n].rotation.y=0;fade.style.opacity=0;setRoomButtons(false);refresh()};

api.click=pt=>{if(api.busy)return;ray.setFromCamera(pt,cam);const h=ray.intersectObjects(room.s.hits)[0];h?.object.userData.fn(h)};
api.hover=pt=>{if(api.busy||!room)return false;ray.setFromCamera(pt,cam);return !!ray.intersectObjects(room.s.hits).length};
api.step=dt=>{T+=dt;if(!room)return;
 if(api.flying)flight(api.raw);else{const l=pose(),e=1-Math.exp(-5*dt);cam.position.lerp(pos,e);look.lerp(l,e);cam.lookAt(look)}
 roll=calm?rollTo:roll+(rollTo-roll)*Math.min(1,dt*3);if(roll)cam.rotateZ(roll);
 const it=room.items[sel];marker.position.set(it.x,it.y+.5+(calm?0:Math.sin(T*4)*.14),it.z??-3.5);marker.rotation.y+=dt*2;
 room.step(dt);
 dog.step(dt,calm)};
api.debug=()=>({room:work?.id,sel,ep,cinema:room===cine&&!!cine,busy:api.busy,video:[video.currentTime,video.paused,video.muted,video.error?.message]});
return api;
}
