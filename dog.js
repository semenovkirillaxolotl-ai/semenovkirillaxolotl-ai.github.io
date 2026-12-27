import * as THREE from 'three';
// The schnauzer from dog-3d/build.py: `-- web` there writes dog.json with the skin, the strands of fur and the bone weights.
// x is forward, y is up, sizes inside are centimetres of the real dog.
const {sin,cos,atan2,acos,hypot,min,max,abs,sign,exp,PI}=Math,CM=.0315;
const load=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);

// Every strand becomes a tapered ribbon that turns to the camera in the vertex shader
function furGeometry(sets){
 let V=0,I=0;for(const s of sets){s.root=load(s.root,Int16Array);s.n=s.root.length/3;V+=s.n*s.k*2;I+=s.n*(s.k-1)*6}
 const g=new THREE.BufferGeometry(),at=(name,T,w,norm)=>{const a=new T(V*w);g.setAttribute(name,new THREE.BufferAttribute(a,w,norm));return a};
 const pos=at('position',Float32Array,3),nor=at('normal',Float32Array,3),strand=at('strand',Float32Array,3),tuft=at('tuft',Float32Array,2),col=at('color',Float32Array,4),bone=at('skinIndex',Uint8Array,4),wei=at('skinWeight',Uint8Array,4,true),idx=new Uint32Array(I);
 const p=Array.from({length:11},()=>new THREE.Vector3()),t=new THREE.Vector3(),n=new THREE.Vector3(),j=new THREE.Vector3();let v=0,i=0,seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(const s of sets){const step=load(s.step,Int8Array),rn=load(s.normal,Int8Array),open=load(s.open,Uint8Array),grey=load(s.grey,Uint8Array),b=load(s.bone,Uint8Array),w=load(s.weight,Uint8Array),K=s.k;
  for(let a=0;a<s.n;a++){
   p[0].fromArray(s.root,a*3).divideScalar(500);for(let k=1;k<K;k++)p[k].fromArray(step,(a*(K-1)+k-1)*3).divideScalar(40).add(p[k-1]);
   const tone=(grey[a]?.09:.013)*(.5+rnd());j.set(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(.75);
   for(let k=0;k<K;k++){const u=k/(K-1);t.subVectors(p[min(k+1,K-1)],p[max(k-1,0)]).normalize();n.fromArray(rn,a*3).normalize().add(j);n.addScaledVector(t,-n.dot(t)).normalize();
    for(const side of[-1,1]){p[k].toArray(pos,v*3);n.toArray(nor,v*3);t.toArray(strand,v*3);tuft[v*2]=side*s.half*(1-.4*u*u);tuft[v*2+1]=u;
     col.set([tone,tone,tone,(.2+.8*u)*open[a]/255],v*4);bone.set(b.subarray(a*4,a*4+4),v*4);wei.set(w.subarray(a*4,a*4+4),v*4);v++}
    if(k){idx.set([v-4,v-2,v-1,v-4,v-1,v-3],i);i+=6}}}}
 g.setIndex(new THREE.BufferAttribute(idx,1));return g}

const turnToCamera=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 strand;attribute vec2 tuft;varying vec2 vTuft;').replace('#include <project_vertex>',`#include <project_vertex>
 vec3 along=(modelViewMatrix*bindMatrixInverse*(skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW)*bindMatrix*vec4(strand,0.)).xyz;vTuft=vec2(sign(tuft.x),tuft.y);
 mvPosition.xyz+=normalize(cross(along,mvPosition.xyz))*tuft.x*length(along);gl_Position=projectionMatrix*mvPosition;`)};
const furMaterial=()=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,shadowSide:THREE.DoubleSide});
 m.onBeforeCompile=sh=>{turnToCamera(sh);sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vTuft;')
  .replace('#include <clipping_planes_fragment>','if(abs(fract(vTuft.x*1.5+.5)-.5)*2.>1.05-vTuft.y*vTuft.y)discard;') // the ribbon splits into three hairs towards the tip
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.09)); // a bright lamp near the dog must not turn the fur white
 reflectedLight.indirectSpecular+=irradiance*(.012+.07*pow(1.-saturate(dot(normal,geometryViewDir)),2.));`) // black hair is seen by what it reflects
  .replace('#include <opaque_fragment>',`outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.3,.5,.2))),.65)*vColor.a; // black stays black in the pink evening light, roots are darker than tips
 #include <opaque_fragment>`)};return m};
const skinMaterial=()=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide});
 m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=vColor.a;if(vColor.a<.14)totalEmissiveRadiance=diffuseColor.rgb*.8;')
  .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nif(vColor.a>.2)reflectedLight.indirectSpecular+=dot(irradiance,vec3(.33))*max(0.,.6-vColor.a)*.08;')};return m}; // alpha holds the roughness: under .14 is the eye, it keeps its amber colour in any light

export function schnauzer(){
 const dog=new THREE.Group(),rig=new THREE.Group(),last=new THREE.Vector3(),mouth=dog.mouth=new THREE.Object3D();
 rig.scale.setScalar(CM);dog.add(rig);mouth.position.set(31,36,0);rig.add(mouth);dog.step=()=>{};dog.wag=1;
 dog.ready=fetch(new URL('dog.json',import.meta.url)).then(r=>r.json()).then(d=>{
  // ---------- body ----------
  const B=d.bones.map(([,x,y,z])=>Object.assign(new THREE.Bone(),{rest:new THREE.Vector3(x,y,z)})),body=new THREE.Group();
  B.forEach((b,i)=>{const p=B[d.bones[i][0]];(p??body).add(b);b.position.copy(b.rest);if(p)b.position.sub(p.rest)});body.updateMatrixWorld(true);
  const skeleton=new THREE.Skeleton(B),s=d.skin,g=new THREE.BufferGeometry(),F=(a,k)=>Float32Array.from(a,k);
  g.setAttribute('position',new THREE.BufferAttribute(F(load(s.pos,Int16Array),v=>v/500),3));g.setAttribute('normal',new THREE.BufferAttribute(F(load(s.normal,Int8Array),v=>v/127),3));
  g.setAttribute('color',new THREE.BufferAttribute(F(load(s.look,Uint8Array),(v,i)=>i%4===3?v/255:(v/255)**2),4));
  g.setAttribute('skinIndex',new THREE.BufferAttribute(load(s.bone,Uint8Array),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(load(s.weight,Uint8Array),4,true));g.setIndex(new THREE.BufferAttribute(load(s.index,Uint16Array),1));
  const fur=new THREE.SkinnedMesh(furGeometry(d.fur),furMaterial());fur.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});fur.customDepthMaterial.onBeforeCompile=turnToCamera;
  for(const m of[new THREE.SkinnedMesh(g,skinMaterial()),fur]){m.bind(skeleton,new THREE.Matrix4());m.frustumCulled=false;m.castShadow=m.receiveShadow=true;body.add(m)}
  if(innerWidth<700)fur.castShadow=false; // phones: the shadow of the skin alone looks the same and costs half
  rig.add(body);const[trunk,neck,head,tail]=B;head.add(mouth);mouth.position.sub(head.rest);

  // ---------- movement ----------
  const legs=[[4,0,0],[7,.5,.12],[10,.5,.55],[13,0,-.33]].map(([i,trot,gallop],n)=>{const b=B.slice(i,i+3),[h,k,j]=b.map(q=>q.rest),up=atan2(k.y-h.y,k.x-h.x),lo=atan2(j.y-k.y,j.x-k.x);
   return {b,h,j,trot,gallop,up,lo,sit:n<2?[-1.5,0,0]:[6,-6.5,1.45],a:hypot(k.x-h.x,k.y-h.y),c:hypot(j.x-k.x,j.y-k.y),bend:sign((j.x-h.x)*(k.y-h.y)-(j.y-h.y)*(k.x-h.x))}});
  let v=0,spin=0,go=0,phase=0,T=0,yaw=dog.rotation.y;last.copy(dog.position);
  dog.step=(dt,calm)=>{if(!(dt>0))return;T+=dt;
   // the speed comes from the movement itself: the street and the rooms only move the dog. A jump to another place is not a run
   const way=hypot(dog.position.x-last.x,dog.position.z-last.z),k=1-exp(-12*dt);last.copy(dog.position);v+=((way>2?0:way/dt/CM/dog.scale.x)-v)*k;spin+=(min(6,abs(dog.rotation.y-yaw)/dt)-spin)*k;yaw=dog.rotation.y;
   go+=(min(1,v/25+spin/2)-go)*k;const fast=min(1,max(0,(v-150)/200)),rate=min(4.4,max(1.8,v/34)),stride=min(17,v/rate/2);phase=(phase+rate*dt)%1;
   const w=phase*2*PI,sit=dog.sit?1:0,drop=-(1-fast)*stride*(.08+.055*cos(2*w))+go*fast*(-1.2+1.8*sin(w))-sit*9.5,pitch=go*fast*.1*sin(w+1.2)+sit*.7;
   trunk.position.y=trunk.rest.y+drop;trunk.rotation.set(go*(1-fast)*.03*sin(w),calm||dog.wag<2?0:.08*sin(T*15),pitch);
   for(const l of legs){const q=(phase+l.trot+(l.gallop-l.trot)*fast+1)%1,u=q*2-1,air=u>0; // half of the step the paw stands, then it swings forward
    const x=l.j.x+sit*l.sit[0]+stride*(air?u*u*(3-2*u)-.5:-.5-u),y=l.j.y+sit*l.sit[1]+(air?go*(3.4+2*fast)*sin(PI*u):0),curl=sit*l.sit[2]-(air?go*.8*sin(PI*min(1,u*1.2)):0);
    // two bones reach for the paw, seen from the moving body
    const rx=x-trunk.rest.x,ry=y-trunk.rest.y-drop,c=cos(pitch),s=sin(pitch),dx=trunk.rest.x+rx*c+ry*s-l.h.x,dy=trunk.rest.y-rx*s+ry*c-l.h.y;
    const far=min(l.a+l.c-.02,hypot(dx,dy)),to=atan2(dy,dx),up=to+l.bend*acos((l.a*l.a+far*far-l.c*l.c)/(2*l.a*far)),lo=atan2(sin(to)*far-sin(up)*l.a,cos(to)*far-cos(up)*l.a);
    l.b[0].rotation.z=up-l.up;l.b[1].rotation.z=lo-l.lo-up+l.up;l.b[2].rotation.z=curl-pitch-lo+l.lo}
   const idle=calm?0:1-go;neck.rotation.set(0,idle*.35*sin(T*.45),-go*(.1+.05*fast)-pitch*.6);head.rotation.set(idle*.2*sin(T*.8),0,go*.12-sit*.28);tail.rotation.x=calm?0:sin(T*16*dog.wag)*.45};
  dog.step(1e-3,true)});
 return dog}
