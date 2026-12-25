/* Everything drawn in 3D. One WebGL canvas covers the window; each stage on the page is a scissored view into it. */
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {$,$$,RM,FINE,root,rnd,clamp,smooth,mix,isLight,buzz} from './util.js';
import {EV} from './data.js';
import {model,plane,concepts,water,CLIP} from './models.js';
import {play} from './sound.js';
import moonURL from './assets/moon.webp?url';
import heightURL from './assets/moon-height.webp?url';

const V=(x,y,z)=>new THREE.Vector3(x,y,z),DEG=Math.PI/180,D=new THREE.Object3D(),ZED=V(0,0,1),TMP=V(0,0,0);
let R,env,W=innerWidth,H=innerHeight,T=6,now=0,lastAct=-1e9;
export const touchNow=()=>{lastAct=now};
const ptr={x:-1e4,y:-1e4,touch:false};
const CV={dark:{ink:'#e4e1d9',sh:.5,base:'#282826'},light:{ink:'#383734',sh:.17,base:'#f3f1ec'}};
const theme=()=>CV[isLight()?'light':'dark'];

/* ---------- views ---------- */
const views=[];
function view(el,o){const v={el,rot:0,rx:0,vy:0,drag:null,vis:false,p:{x:0,y:0,on:false,lx:0,ly:0,fx:9,fz:9},...o};views.push(v);
 new IntersectionObserver(e=>v.vis=e[0].isIntersecting,{rootMargin:'60px'}).observe(el);
 let sx=null,sy,mv,timer,held;
 el.addEventListener('pointerdown',e=>{if(e.button||e.target.closest('a,button'))return;try{el.setPointerCapture(e.pointerId)}catch(_){}sx=e.clientX;sy=e.clientY;mv=0;held=false;at(e);lastAct=now;v.drag={x:e.clientX,y:e.clientY};
  if(v.hold)timer=setTimeout(()=>{if(v.hold(1)){held=true;buzz(20)}},240)});
 el.addEventListener('pointermove',e=>{at(e);lastAct=now;if(sx==null)return;mv=Math.max(mv,Math.hypot(e.clientX-sx,e.clientY-sy));if(mv>10&&!held)clearTimeout(timer);
  if(v.drag&&mv>4&&!(v.nodrag&&v.nodrag())){const k=5/Math.max(280,v.w||400);v.vy=(e.clientX-v.drag.x)*k;v.rot+=v.vy;v.rx=clamp(v.rx+(e.clientY-v.drag.y)*k*.6,v.lo??-.25,v.hi??.7);v.drag={x:e.clientX,y:e.clientY}}});
 const end=e=>{clearTimeout(timer);if(sx==null)return;sx=null;v.drag=null;if(held)v.hold(0);else if(mv<8&&e.type==='pointerup'){v.tap&&v.tap(v.p)}if(e.pointerType!=='mouse')setTimeout(()=>{v.p.on=false;ptr.x=ptr.y=-1e4},160)};
 el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('pointerleave',()=>{if(sx==null)v.p.on=false});
 const at=e=>{const r=el.getBoundingClientRect();v.p.x=(e.clientX-r.left)/r.width*2-1;v.p.y=1-(e.clientY-r.top)/r.height*2;v.p.on=true;ptr.x=e.clientX;ptr.y=e.clientY;ptr.touch=e.pointerType!=='mouse'};
 return v}
function lights(s,size=3,map=1024){const k=new THREE.DirectionalLight('#fff6e6',2.5);k.position.set(-3.2,6,4.4);k.castShadow=true;k.shadow.mapSize.set(map,map);const c=k.shadow.camera;c.left=c.bottom=-size;c.right=c.top=size;c.near=.5;c.far=16;k.shadow.bias=-.0006;k.shadow.normalBias=.02;k.shadow.radius=4;
 const r=new THREE.DirectionalLight('#ffffff',.9);r.position.set(4,2.4,-3.5);s.add(k,k.target,r);s.environment=env;s.environmentIntensity=.42;return{k,r}}

/* ---------- hero: the name, in solid blocks, and what it turns into ---------- */
const NB=FINE&&innerWidth>860?5200:2500;
const F=()=>new Float32Array(NB),px=F(),py=F(),pz=F(),vx=F(),vy=F(),vz=F(),sc=F(),q1=F(),q2=F(),q3=F(),n1=F(),n2=F(),n3=F(),kk=F(),tw=F(),nx=F(),ny=F(),lat=new Float32Array(NB*3),alb=F(),cr=new Float32Array(NB*3);
for(let i=0;i<NB;i++){q1[i]=Math.random();q2[i]=Math.random();q3[i]=Math.random();n1[i]=rnd();n2[i]=rnd();n3[i]=rnd();kk[i]=.75+.5*Math.random();px[i]=(q1[i]-.5)*W*1.4;py[i]=(q2[i]-.5)*H*1.4;pz[i]=400*q3[i];
 const y=1-2*(i+.5)/NB,a=i*2.399963,r=Math.sqrt(1-y*y);lat[i*3]=Math.cos(a)*r;lat[i*3+1]=y;lat[i*3+2]=Math.sin(a)*r;alb[i]=.8}
const SH=Uint32Array.from({length:NB},(_,i)=>i);for(let i=NB-1;i>0;i--){const j=Math.random()*(i+1)|0,t=SH[i];SH[i]=SH[j];SH[j]=t}
let cell=5,hero,hs,hcam,sun,blocks,moonG,moonM,moonU,back,inner,marks,nests,stage={x:0,y:0,r:200},heroP=0,pull=false,shape='moon',xr=0,mo=0,pulse=0;
const pin=$('#pin');
function placeName(){const small=W<760,pad=Math.max(small?16:clamp(W*.04,16,40),(W-1240)/2+40),top=small?112:96,bot=$('#s1').offsetHeight+22,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});
 x.font='800 100px Geist,sans-serif';const a=x.measureText('Tirtharaj').width,b=x.measureText('Dutta Roy').width,s=Math.max(30,Math.min((W-pad*2)/Math.max(a,b)*100,(H-top-bot)/1.92));x.font=`800 ${s}px Geist,sans-serif`;x.letterSpacing=-s*.03+'px';
 const y=top+Math.max(0,(H-top-bot-s*1.92)/(small?2:1.15));x.fillText('Tirtharaj',pad-s*.03,y+s*.86);x.fillText('Dutta Roy',pad-s*.03,y+s*1.74);
 const d=x.getImageData(0,0,W,H).data;let ink=0;for(let i=3;i<d.length;i+=4)if(d[i]>128)ink++;let g=Math.sqrt(ink/NB),S;
 for(let t=0;t<9;t++){S=[];for(let yy=g/2;yy<H;yy+=g)for(let xx=g/2;xx<W;xx+=g)if(d[((yy|0)*W+(xx|0))*4+3]>128)S.push(xx-W/2,H/2-yy);if(S.length/2<=NB)break;g*=1.012}
 cell=g;const m=S.length/2;for(let i=0;i<NB;i++){const o=SH[i];if(o<m){nx[i]=S[o*2];ny[i]=S[o*2+1];tw[i]=1}else tw[i]=0}}
function placeStage(){const small=W<760,t=$('#s2 .txt'),top=small?100:72,bot=small?H-t.offsetHeight-40:H-24,free=small?W:t.offsetLeft;stage={x:free/2-W/2,y:H/2-(top+bot)/2,r:small?Math.min(W*.4,(bot-top)*.46):Math.min(free*.41,(bot-top)*.44)}}
const vec=(la,lo)=>V(Math.cos(la*DEG)*Math.sin(lo*DEG),Math.sin(la*DEG),Math.cos(la*DEG)*Math.cos(lo*DEG));
const KIND={s:{c:'#c98a6c',n:'Shallow moonquake'},m:{c:'#e0c06a',n:'Meteoroid impact'},c:{c:'#9db387',n:'Crash'},d:{c:'#d9a566',n:'Deep moonquake nest'}};
const EVV=EV.map(e=>({k:e[0],la:e[1],lo:e[2],x:e[3],d:e[4],v:vec(e[1],e[2]),r:e[0]==='d'?1-(+e[3]||933)/1737:1.004})),SURF=EVV.filter(e=>e.k!=='d'),DEEP=EVV.filter(e=>e.k==='d');
const STN=[['Apollo 12',-3.01,-23.42,'1969-11-19',1],['Apollo 14',-3.65,-17.47,'1971-02-05'],['Apollo 15',26.13,3.63,'1971-07-31'],['Apollo 16',-8.97,15.5,'1972-04-21']].map(s=>({n:s[0],v:vec(s[1],s[2]),d:s[3],l:s[4]}));
$('#stns').innerHTML=STN.map(s=>`<span class="stn${s.l?' l':''}"><i>${s.n}</i></span>`).join('');const stnEl=$$('.stn');
let waves=[],evT=0,evI=0;
const deg=(v,a,b)=>Math.abs(v).toFixed(0)+'°'+(v>=0?a:b),nice=d=>new Date(d+'T12:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
function playEvent(e){waves.unshift({e,t:T});waves.length=Math.min(waves.length,3);
 const up=e.k==='d'?STN:STN.filter(s=>s.d<=e.d);let txt=`<span class="key" style="background:${KIND[e.k].c}"></span><b>`;
 if(e.k==='c')txt+=`${e.x}, crashed on purpose</b>, ${nice(e.d)}. NASA dropped it to give the seismometers a known signal.`;
 else{txt+=KIND[e.k].n+(e.k==='d'?' '+e.d:'')+`</b>${e.k==='d'?(+e.x?`, about ${(+e.x).toLocaleString('en')} km down`:''):', '+nice(e.d)}. ${deg(e.la,'N','S')} ${deg(e.lo,'E','W')}${e.k==='s'?`, magnitude ${e.x}`:''}.`}
 if(e.k!=='c'&&up.length){const b=up.map(s=>[Math.acos(clamp(s.v.dot(e.v),-1,1))*1737,s.n]).sort((a,b)=>a[0]-b[0])[0],k=Math.round(b[0]/10)*10;txt+=` Nearest seismometer: ${b[1]}, ${k>999?k.toLocaleString('en'):k} km away.`}
 $('#shapeC').innerHTML=txt}

function makeHero(){hs=new THREE.Scene();hs.environment=env;hs.environmentIntensity=.35;hcam=new THREE.PerspectiveCamera(26,1,10,9000);
 sun=new THREE.DirectionalLight('#fff7ea',3);sun.castShadow=true;sun.shadow.mapSize.setScalar(FINE?2048:1024);sun.shadow.bias=-.0004;sun.shadow.normalBias=1;sun.shadow.radius=5;hs.add(sun,sun.target);
 blocks=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.55,metalness:.05}),NB);blocks.castShadow=blocks.receiveShadow=true;blocks.frustumCulled=false;blocks.instanceColor=new THREE.InstancedBufferAttribute(cr,3);cr.fill(.7);hs.add(blocks);
 back=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShadowMaterial({opacity:.4}));back.position.z=-24;back.receiveShadow=true;hs.add(back);
 const tl=new THREE.TextureLoader(),map=tl.load(moonURL,sampleMoon);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;const bump=tl.load(heightURL);bump.anisotropy=4;
 moonG=new THREE.Group();hs.add(moonG);
 moonU={uW:{value:[V(0,1,0),V(0,1,0),V(0,1,0)]},uA:{value:[9,9,9]},uC:{value:[new THREE.Color(),new THREE.Color(),new THREE.Color()]},uX:{value:0},uM:{value:0}};
 const mm=new THREE.MeshStandardMaterial({map,bumpMap:bump,bumpScale:3.2,roughness:1,envMapIntensity:.12,transparent:true});
 mm.onBeforeCompile=s=>{Object.assign(s.uniforms,moonU);
  const U='uniform vec3 uW[3];uniform float uA[3];uniform vec3 uC[3];uniform float uX,uM;varying vec3 vD;float wv(vec3 d,int i){float a=acos(clamp(dot(d,uW[i]),-1.,1.)),t=uA[i],g=(a-t*.55)/.075;return exp(-g*g)*cos(g*2.4)*exp(-t*.42)*step(t,6.);}\n';
  s.vertexShader=U+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;vD=normalize(position);for(int i=0;i<3;i++)transformed+=vD*wv(vD,i)*.03;');
  s.fragmentShader=U+s.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
   vec3 d3=normalize(vD);float h=fract(sin(dot(floor(d3*90.),vec3(12.98,78.23,37.71)))*43758.5);if(h>uM)discard;
   for(int i=0;i<3;i++){float k=max(0.,wv(d3,i));gl_FragColor.rgb+=uC[i]*k*.95;float a=acos(clamp(dot(d3,uW[i]),-1.,1.));gl_FragColor.rgb+=uC[i]*smoothstep(.03,.0,a)*exp(-uA[i]*.35)*step(uA[i],6.);}
   float rim=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));gl_FragColor.a=mix(1.,.16+.84*pow(rim,2.2),uX);`)};
 moonM=new THREE.Mesh(new THREE.SphereGeometry(1,160,110),mm);moonM.rotation.y=-Math.PI/2;moonG.add(moonM);
 inner=new THREE.Group();moonG.add(inner);const core=(r,c,o)=>inner.add(new THREE.Mesh(new THREE.SphereGeometry(r,40,28),new THREE.MeshStandardMaterial({color:c,roughness:.35,metalness:.3,transparent:o<1,opacity:o,depthWrite:o===1,emissive:c,emissiveIntensity:.25})));core(240/1737,'#c99a5a',1);core(330/1737,'#c98a5c',.32);core(480/1737,'#b8a68c',.16);
 const sm=(L,r)=>{const im=new THREE.InstancedMesh(new THREE.SphereGeometry(r,12,9),new THREE.MeshBasicMaterial({color:'#ffffff'}),L.length);im.frustumCulled=false;L.forEach((e,i)=>{D.position.copy(e.v).multiplyScalar(e.r);D.quaternion.identity();D.scale.setScalar(1);D.updateMatrix();im.setMatrixAt(i,D.matrix);im.setColorAt(i,new THREE.Color(KIND[e.k].c))});return im};
 marks=sm(SURF,.013);moonG.add(marks);nests=sm(DEEP,.017);inner.add(nests);
 const lp=[];DEEP.forEach(e=>lp.push(...e.v.clone().multiplyScalar(e.r).toArray(),...e.v.toArray()));const lb=new THREE.BufferGeometry();lb.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));inner.add(new THREE.LineSegments(lb,new THREE.LineBasicMaterial({color:'#a89a82',transparent:true,opacity:.28})));
 hero=view(pin,{lo:-1.3,hi:1.3,nodrag:()=>heroP<.3,tap:heroTap,hold(on){if(on){if(heroP>.2)return false;pull=true;return true}pull=false;blast(26);play('burst');buzz(25);return true}})}
function sampleMoon(t){const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(t.image,0,0,256,128);let d;try{d=x.getImageData(0,0,256,128).data}catch(e){return}
 for(let i=0;i<NB;i++){const a=Math.atan2(lat[i*3],lat[i*3+2])/6.28319+.5,b=.5-Math.asin(lat[i*3+1])/Math.PI;alb[i]=d[((Math.min(127,b*128)|0)*256+(Math.min(255,a*256)|0))*4]/210}}
const blast=f=>{const X=ptr.x-W/2,Y=H/2-ptr.y;for(let i=0;i<NB;i++){const dx=px[i]-X,dy=py[i]-Y,d=Math.hypot(dx,dy)||1,k=f*(.4+.9*Math.exp(-d/320));vx[i]+=dx/d*k+rnd()*4;vy[i]+=dy/d*k+rnd()*4;vz[i]+=(Math.random()*.9+.1)*k*1.5}};
export const scatterAll=()=>{lastAct=now;ptr.x=W/2;ptr.y=H/2;blast(80);play('burst')};
const hit=V(0,0,0);
function heroTap(){lastAct=now;if(heroP<.22){blast(34);play('burst');buzz(12);return}
 if(shape==='net'){pulse+=.5;buzz(10);play('tick');return}if(shape==='galaxy'){blast(16);play('burst');return}
 const x=(ptr.x-W/2-stage.x)/stage.r,y=(H/2-ptr.y-stage.y)/stage.r,r=x*x+y*y;if(r>1.08)return;hit.set(x,y,Math.sqrt(Math.max(0,1-r))).applyQuaternion(moonG.quaternion.clone().invert());
 let b=null,m=-2;for(const e of shape==='xray'?EVV:SURF){const d=e.v.dot(hit);if(d>m){m=d;b=e}}evT=now;playEvent(b);play('quake');buzz([20,30,40])}
const NL=[5,8,9,8,4],np=(l,k,o)=>{const n=NL[l],a=k/n*6.283+l*.6,r=n>5?.66:.42;o[0]=-1+l*.5;o[1]=Math.sin(a)*r;o[2]=Math.cos(a)*r},na=[0,0,0],nb=[0,0,0],cA=new THREE.Color(),cB=new THREE.Color(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),E=new THREE.Euler();
const inkC=new THREE.Color(),straw=new THREE.Color('#e0c06a'),tan=new THREE.Color('#b8734f');
function heroStep(dt){const th=theme();inkC.set(th.ink);back.material.opacity=th.sh*(1-smooth((heroP-.05)/.15));
 const moonish=shape==='moon'||shape==='xray',onStage=heroP>.24;mo+=((moonish&&heroP>.33?1:0)-mo)*.07;xr+=((shape==='xray'?1:0)-xr)*.08;
 const live=!RM||now-lastAct<6000;hero.rot+=hero.drag?0:hero.vy;hero.vy*=.94;if(!hero.drag){if(moonish){if(live)hero.rot+=(Math.sin(T*.16)*.35-hero.rot)*.004}else if(live)hero.rot+=(shape==='galaxy'?.3:.16)*dt;hero.rx+=((shape==='galaxy'?.95:shape==='net'?.16:0)-hero.rx)*.03}
 E.set(hero.rx,hero.rot,0);moonG.quaternion.setFromEuler(E);const rq=moonG.quaternion,cx=ptr.x-W/2,cy=H/2-ptr.y,has=ptr.x>-9e3;
 moonG.position.set(stage.x,stage.y,0);moonG.scale.setScalar(stage.r);moonG.visible=mo>.01;moonU.uM.value=mo*1.02;moonU.uX.value=xr;moonM.material.depthWrite=xr<.02;inner.visible=xr>.02;inner.scale.setScalar(smooth(xr));marks.visible=mo>.9;
 for(let i=0;i<3;i++){const w=waves[i];moonU.uA.value[i]=w?T-w.t:9;if(w){moonU.uW.value[i].set(w.e.v.z,w.e.v.y,-w.e.v.x);moonU.uC.value[i].set(KIND[w.e.k].c)}}
 /* sunlight follows the pointer */
 if(onStage){if(shape==='xray')TMP.set(-.35,.4,1);else if(has&&!hero.drag)TMP.set(clamp((cx-stage.x)/stage.r,-1.6,1.6),clamp((cy-stage.y)/stage.r,-1.2,1.2),.62);else if(!hero.drag)TMP.set(-.85,.4,.7);else TMP.copy(sun.userData.d||ZED)}else TMP.set(has?clamp(-cx/W*1.6,-.7,.7)-.2:-.55,has?.75-cy/H*.5:.8,1.05);
 TMP.normalize();const sd=sun.userData.d||(sun.userData.d=TMP.clone());sd.lerp(TMP,.07);sun.target.position.set(onStage?stage.x:0,onStage?stage.y:0,0);sun.position.copy(sd).multiplyScalar(1600).add(sun.target.position);sun.intensity=mix(sun.intensity,onStage&&moonish?4.2:2.9,.08);hs.environmentIntensity=onStage&&moonish?mix(.07,.5,xr):.42;
 const rad=ptr.touch?95:140,r2=rad*rad,m0=clamp((heroP-.05)/.3,0,1),onName=heroP<.2,small=W<760,dep=cell*(small?4.5:5.5),bs=stage.r*Math.sqrt(12.57/NB)*.98;
 for(let i=0;i<NB;i++){const j=i*3,m=smooth((m0-q1[i]*.38)/.62);let fx=lat[j],fy=lat[j+1],fz=lat[j+2],s2=bs,nX=fx,nY=fy,nZ=fz,ct=0,sh=1;
  if(shape==='galaxy'){const g=Math.sqrt(q1[i]);if(i%9===0){fx=n1[i]*.12;fy=(q2[i]-.5)*.2;fz=n2[i]*.12;ct=1}else{const A=g*5.2+(i%2)*Math.PI+n1[i]*(.16+.2*(1-g));fx=Math.cos(A)*g*1.12;fz=Math.sin(A)*g*1.12;fy=n3[i]*.03;ct=i%13===0?2:g<.3?1:0}s2=stage.r*(.012+.016*q3[i]*q3[i]);nX=n1[i];nY=n2[i];nZ=n3[i]}
  else if(shape==='net'){const u=q1[i];if(i%5<2){const l=i%31%5;np(l,(q2[i]*NL[l])|0,na);const A=q3[i]*6.283,B=Math.acos(2*u-1);nX=Math.sin(B)*Math.cos(A);nY=Math.sin(B)*Math.sin(A);nZ=Math.cos(B);fx=na[0]+nX*.055;fy=na[1]+nY*.055;fz=na[2]+nZ*.055;s2=stage.r*.022}
   else{const l=i%29%4;np(l,(q2[i]*NL[l])|0,na);np(l+1,(q3[i]*NL[l+1])|0,nb);fx=na[0]+(nb[0]-na[0])*u;fy=na[1]+(nb[1]-na[1])*u;fz=na[2]+(nb[2]-na[2])*u;s2=stage.r*.0095;sh=.55}
   const w=((T*.42+pulse)%1.5)*2.2-1.4,g=Math.exp(-(((fx-w)/.13)**2));if(g>.3){ct=1;s2*=1+g*.8}}
  TMP.set(fx,fy,fz).applyQuaternion(rq);let tx=stage.x+TMP.x*stage.r,ty=stage.y+TMP.y*stage.r,tz=TMP.z*stage.r;
  const wob=onName?Math.sin(T*1.1+nx[i]*.012+ny[i]*.02)*cell*.5:0;
  if(m<1){const k=1-m,arc=Math.sin(m*Math.PI);tx=mix(nx[i],tx,m)+arc*n1[i]*W*.05;ty=mix(ny[i],ty,m)+arc*(n2[i]*.06+.05)*H;tz=mix(wob,tz,m)+arc*(q2[i]*420)}
  let ax=(tx-px[i])*.075*kk[i],ay=(ty-py[i])*.075*kk[i],az=(tz-pz[i])*.075*kk[i];
  if(has&&!hero.drag||pull){const dx=px[i]-cx,dy=py[i]-cy,d2=dx*dx+dy*dy;
   if(pull){const d=Math.sqrt(d2)+20,f=Math.min(5,700/d);ax-=dx/d*f+dy/d*f*.55;ay-=dy/d*f-dx/d*f*.55;az+=(60-pz[i])*.02}
   else if(onName&&d2<r2){const d=Math.sqrt(d2)||1,f=1-d/rad;ax+=dx/d*f*5.4;ay+=dy/d*f*5.4;az+=f*f*13}
   else if(!onName&&!moonish&&d2<r2*.5){const d=Math.sqrt(d2)||1,f=1-d/(rad*.71);ax+=dx/d*f*3;ay+=dy/d*f*3}}
  vx[i]=(vx[i]+ax)*.84;vy[i]=(vy[i]+ay)*.84;vz[i]=(vz[i]+az)*.84;px[i]+=vx[i];py[i]+=vy[i];pz[i]+=vz[i];
  const off=Math.min(3,(Math.abs(px[i]-tx)+Math.abs(py[i]-ty)+Math.abs(pz[i]-tz))/90);
  TMP.set(nX,nY,nZ).applyQuaternion(rq);TMP.set(TMP.x*m,TMP.y*m,TMP.z*m+(1-m)).normalize();if(TMP.z<-.999)TMP.x=.05;Q.setFromUnitVectors(ZED,TMP.normalize());if(off>.02||m>0&&m<1){E.set(n1[i]*off+Math.sin(m*3.14)*n2[i]*2,n2[i]*off,n3[i]*off*.6);Q.multiply(Q2.setFromEuler(E))}
  const ns=mix(tw[i],moonish?1-mo:1,m);sc[i]+=(ns-sc[i])*.14;const w=mix(cell*.9,s2,m)*sc[i],dz=mix(dep*(1-.35*q2[i]*.25),shape==='net'?s2:s2*1.0,m)*sc[i];
  D.position.set(px[i],py[i],pz[i]);D.quaternion.copy(Q);D.scale.set(w+1e-4,w+1e-4,dz+1e-4);D.updateMatrix();D.matrix.toArray(blocks.instanceMatrix.array,i*16);
  let b=1;if(m>0){if(moonish){cA.setRGB(alb[i]*.8,alb[i]*.79,alb[i]*.76)}else{cA.copy(ct===1?straw:ct===2?tan:inkC);if(sh<1)cA.multiplyScalar(isLight()?1.9:sh)}cB.copy(inkC).lerp(cA,m)}else cB.copy(inkC);if(off>.2&&onName)cB.lerp(straw,Math.min(.75,(off-.2)*.5)*(i%3===0?1:.12));
  cr[j]+=(cB.r-cr[j])*.16;cr[j+1]+=(cB.g-cr[j+1])*.16;cr[j+2]+=(cB.b-cr[j+2])*.16}
 blocks.instanceMatrix.needsUpdate=blocks.instanceColor.needsUpdate=true;blocks.visible=!(moonish&&mo>.985);
 const tiltX=has&&onName?clamp(cx/W,-.5,.5):0,tiltY=has&&onName?clamp(cy/H,-.5,.5):0;hcam.userData.x=(hcam.userData.x||0)+(tiltX-(hcam.userData.x||0))*.05;hcam.userData.y=(hcam.userData.y||0)+(tiltY-(hcam.userData.y||0))*.05;
 const show=moonish&&mo>.8;STN.forEach((s,k)=>{TMP.copy(s.v).applyQuaternion(rq);const e=stnEl[k],r=hero.rect;e.style.opacity=show&&TMP.z>.12?1:0;if(r)e.style.transform=`translate(${W/2+stage.x+TMP.x*stage.r}px,${r.top+H/2-stage.y-TMP.y*stage.r}px)`});
 if(show&&live&&now-evT>7000){evT=now;playEvent(shape==='xray'?EVV[(Math.random()*EVV.length)|0]:SURF[(evI+=11)%SURF.length])}}
function heroCam(){const z=H/2/Math.tan(13*DEG);hcam.aspect=W/H;const u=hcam.userData;hcam.position.set((u.x||0)*z*.2,(u.y||0)*z*.16,z);hcam.lookAt(0,0,0);hcam.updateProjectionMatrix()}
function shadowBox(){const c=sun.shadow.camera,m=Math.max(W,H)*.62;c.left=-m;c.right=m;c.top=m;c.bottom=-m;c.near=10;c.far=3600;c.updateProjectionMatrix();back.scale.set(W*1.4,H*1.4,1)}

/* ---------- the exhibit: one plinth, ten models ---------- */
const wcap=$('#wcap'),stns=$('#stns');
let ex,exS,exCam,exL,plinth,turn,cur=null,nxt=null,rise=0,nm=1,wf='seis';
function makeExhibit(){exS=new THREE.Scene();exL=lights(exS,2.6,FINE?1536:1024);exCam=new THREE.PerspectiveCamera(27,1,.1,40);turn=new THREE.Group();exS.add(turn);
 plinth=new THREE.MeshStandardMaterial({color:theme().base,roughness:.85});const a=new THREE.Mesh(new THREE.LatheGeometry([[0,0],[1.72,0],[1.76,-.03],[1.76,-.2],[1.72,-.23],[1.6,-.24],[1.6,-.3],[0,-.3]].map(p=>new THREE.Vector2(...p)),110),plinth);a.receiveShadow=true;a.position.y=-.004;turn.add(a);
 const notch=new THREE.Mesh(new THREE.BoxGeometry(.02,.012,.16),new THREE.MeshStandardMaterial({color:'#c2a261',metalness:.8,roughness:.35}));for(let i=0;i<24;i++){const n=notch.clone();n.position.set(Math.sin(i*Math.PI/12)*1.67,.001,Math.cos(i*Math.PI/12)*1.67);n.scale.z=i%6?.35:1;n.rotation.y=i*Math.PI/12;turn.add(n)}
 ex=view($('#wstage'),{lo:-.12,hi:.75,tap(p){lastAct=now;cur&&cur.tap&&cur.tap(p)}})}
export function setModel(f){wf=f;if(R&&ex)lastAct=now;$('#wcap').textContent=R?model(f).cap:''}
const ray=new THREE.Raycaster(),PZ=new THREE.Plane(V(0,0,1),-.35),PY=new THREE.Plane(V(0,1,0),-.2),nd=new THREE.Vector2();
function exStep(dt){const want=model(wf);if(cur!==want){rise-=dt*3.4;if(rise<=0){if(cur)turn.remove(cur.g);cur=want;turn.add(cur.g);rise=0;ex.rot=cur.ry??-.38;ex.vy=.02;ex.rx=0;play('tick')}}else if(rise<1)rise=Math.min(1,rise+dt*1.7);
 const e=1-Math.pow(1-clamp(rise,0,1),3);if(!ex.drag){ex.rot+=ex.vy;ex.vy*=.95;ex.rx*=.985;if(!RM&&now-lastAct>4000)ex.rot+=((cur.ry??-.38)+Math.sin(T*.35)*.22-ex.rot)*.012}
 turn.rotation.y=ex.rot;/* fit the model into the part of the stage that is on screen */
 const r=ex.rect,vh=Math.max(ex.h*.5,Math.min(r.bottom,cvH)-Math.max(r.top,64)),y0=r.top<63?r.bottom-vh:r.top;wcap.style.transform=`translateY(${y0+vh-r.bottom}px)`;
 const w=ex.w,h=vh-(W<=860?54:46),as=w/h,p=ex.p;const ds=as<1.02?8.4*1.02/as:mix(8.4,7.7,clamp((as-1.02)/.3,0,1)),lift=.34+ex.rx+(p.on?-p.y*.06:0),sd=p.on?p.x*.12:0;exCam.aspect=as;exCam.position.set(Math.sin(sd)*Math.cos(lift)*ds,1.02+Math.sin(lift)*ds,Math.cos(sd)*Math.cos(lift)*ds);exCam.lookAt(0,.98,0);exCam.updateProjectionMatrix();
 if(p.on){exCam.updateMatrixWorld();ray.setFromCamera(nd.set(p.x,1-((1-p.y)*ex.h+(r.top-y0)*2)/h),exCam);if(ray.ray.intersectPlane(PZ,TMP)){turn.worldToLocal(TMP);p.lx=TMP.x;p.ly=TMP.y}if(ray.ray.intersectPlane(PY,TMP)){turn.worldToLocal(TMP);p.fx=TMP.x;p.fz=TMP.z}else p.fx=9}
 const live=!RM||now-lastAct<6000;cur.step(live?dt:0,T,p);cur.g.position.y=-(1-e)*2.9;const dk=cur.dark&&e>.4?1:0;nm+=(dk-nm)*.07;exL.k.intensity=mix(2.3,.09,nm);exL.r.intensity=mix(1.3,.35,nm);exS.environmentIntensity=mix(.5,.1,nm);plinth.color.lerp(COL.set(theme().base),.12);ex.cut=h;ex.y0=y0}
const COL=new THREE.Color();

/* ---------- small stages ---------- */
let pl,plV,plS,plC,small=[];
function makeRest(){plS=new THREE.Scene();lights(plS,3);plC=new THREE.PerspectiveCamera(30,1,.1,60);pl=plane();plS.add(pl.g,pl.ln);plV=view($('#cstage'),{nodrag:()=>true,tap(){lastAct=now;pl.tap()}});
 const add=(sel,mk,o)=>{const el=$(sel);if(!el)return;const s=new THREE.Scene(),L=lights(s,3),c=new THREE.PerspectiveCamera(27,1,.1,60),k=mk();s.add(k.g);const v=view(el,{...o,rot:o.ry||0,tap(p){lastAct=now;o.on(k.tap(p,c),k)}});small.push({v,s,c,k,o})};
 add('#r-llm',concepts,{ry:.6,d:7.4,y:0,sp:.1,on(n){$('#n-llm').textContent=n===5?'Tap a glowing red concept to switch it off.':n?`${5-n} off, ${n} to go.`:'All five switched off. The rest of the model keeps running.'}});
 add('#r-water',water,{ry:-.45,d:7.6,y:.28,pitch:.3,on(t){$('#n-water').textContent=t<.6?'Pumping. As the water drains, the pull on the satellites weakens.':'Refilling. More water, more pull, and the gap stretches again.'}})}
export const sendPlane=()=>{lastAct=now;pl&&pl.send()};

/* the neural net lab, as a landscape */
let nn=null;
export function nnSurface(el,GW,GH){if(!R)return null;const s=new THREE.Scene(),L=lights(s,2.4),c=new THREE.PerspectiveCamera(27,1,.1,40),g=new THREE.PlaneGeometry(2.88,1.8,GW-1,GH-1);g.rotateX(-Math.PI/2);g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(GW*GH*3),3));
 const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,side:2}));m.castShadow=m.receiveShadow=true;const G=new THREE.Group();G.add(m);const d=new THREE.InstancedMesh(new THREE.SphereGeometry(.026,12,9),new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.4}),600);d.frustumCulled=false;d.castShadow=true;G.add(d);s.add(G);
 const v=view(el,{rot:-.5});nn={v,s,c,G,on:false,set(val,pts){const p=g.attributes.position,k=g.attributes.color;for(let i=0;i<GW*GH;i++){p.setY(i,(val[i]-.5)*.95);const a=Math.pow(Math.abs(val[i]*2-1),.8);val[i]>.5?COL.setRGB(.05+a*.5,.05+a*.3,.04+a*.14):COL.setRGB(.05+a*.09,.05+a*.09,.047+a*.08);k.setXYZ(i,COL.r,COL.g,COL.b)}p.needsUpdate=k.needsUpdate=true;g.computeVertexNormals();
  d.count=pts.length;pts.forEach(([x,z,l,h],i)=>{D.position.set(x*1.44,(h-.5)*.95+.03,z*.9);D.quaternion.identity();D.scale.setScalar(1);D.updateMatrix();d.setMatrixAt(i,D.matrix);d.setColorAt(i,COL.set(l?'#f6e0bd':'#a5a39a'))});d.instanceMatrix.needsUpdate=true;if(d.instanceColor)d.instanceColor.needsUpdate=true}};return nn}

/* ---------- loop ---------- */
function resize(){const w=root.clientWidth,h=pin.clientHeight||innerHeight;W=w;H=h;R.setPixelRatio(Math.min(devicePixelRatio||1,dprCap));R.setSize(W,Math.max(H,innerHeight),false);cvH=Math.max(H,innerHeight);const c=R.domElement;c.style.height=cvH+'px';placeName();placeStage();shadowBox()}
let cvH=innerHeight,dprCap=FINE?1.75:1.8,slow=0,fr=0,last=0,acc=0;
let skip=false;
function draw(v,s,c,cut,top=v.rect.top){if(skip)return;const r=v.rect,w=r.width,h=cut||r.height;R.setViewport(r.left,cvH-top-h,w,h);R.setScissor(r.left,cvH-top-h,w,h);R.render(s,c)}
const on=v=>{if(!v||!v.vis)return false;const r=v.el.getBoundingClientRect();v.rect=r;v.w=r.width;v.h=r.height;return r.width>0&&r.bottom>0&&r.top<cvH};
function frame(t){requestAnimationFrame(frame);if(document.hidden)return;const raw=t-last;last=t;now=t;acc=Math.min(acc+raw,50);if(acc<15)return;const n=acc>30?2:1,dt=1/60;acc=Math.max(0,acc-n*16.67);
 render(n,dt);if(raw<200){slow+=raw;if(++fr===90){if(slow/90>26&&dprCap>1){dprCap=Math.max(1,dprCap-.35);resize()}slow=fr=0}}}
export function render(n=1,dt=1/60){const live=!RM||now-lastAct<6000;if(live)T+=dt*n;
 const h=on(hero),e=on(ex),p=on(plV);stns.style.visibility=h?'':'hidden';R.setScissorTest(false);R.clear();R.setScissorTest(true);
 if(h){for(let i=0;i<n;i++)heroStep(dt);heroCam();draw(hero,hs,hcam)}else stnEl.forEach(s=>s.style.opacity=0);
 if(e){for(let i=0;i<n;i++)exStep(dt);draw(ex,exS,exCam,ex.cut,ex.y0)}
 if(p){const a=plV.w/plV.h,z=8.4;plC.aspect=a;plC.position.set(0,.5,z);plC.lookAt(0,0,0);plC.updateProjectionMatrix();const hh=Math.tan(15*DEG)*z*.82,hw=hh*a;for(let i=0;i<n;i++)pl.step(live?dt:0,T,plV.p,hw,hh);draw(plV,plS,plC)}
 for(const q of small)if(on(q.v)){const v=q.v;if(!v.drag){v.rot+=v.vy;v.vy*=.95;v.rx*=.98;if(live&&q.o.sp)v.rot+=q.o.sp*dt*n}q.k.g.rotation.y=v.rot;const lf=(q.o.pitch??.22)+v.rx,a=v.w/v.h,d=q.o.d/Math.min(1,a/1.25);q.c.aspect=a;q.c.position.set(0,q.o.y+Math.sin(lf)*d,Math.cos(lf)*d);q.c.lookAt(0,q.o.y,0);q.c.updateProjectionMatrix();q.k.step(live?dt*n:0,T);draw(v,q.s,q.c)}
 if(nn&&nn.on&&on(nn.v)){const v=nn.v;if(!v.drag){v.rot+=v.vy;v.vy*=.95}nn.G.rotation.y=v.rot;const lf=.62+v.rx;nn.c.aspect=v.w/v.h;nn.c.position.set(0,Math.sin(lf)*6.2,Math.cos(lf)*6.2);nn.c.lookAt(0,-.05,0);nn.c.updateProjectionMatrix();draw(v,nn.s,nn.c)}}

/* ---------- public ---------- */
const HEAD={moon:['The blocks are now the Moon.','This is the real surface, mapped by NASA’s Lunar Reconnaissance Orbiter. Each ripple is a real event the Apollo seismometers recorded between 1969 and 1977, from the same catalogue behind my SeismicSense project.'],
 xray:['Now see through it.','Most moonquakes start far below the surface, in the same few places, again and again. These are their real published positions, around the Moon’s small core.'],
 net:['Now a neural network.','Signals enter on the left and leave as an answer on the right.'],galaxy:['Now a galaxy.','No data behind this one. I just like it.']};
const NOTE={moon:FINE?'Move your pointer to move the Sun. Click the Moon to replay the nearest event.':'Swipe to turn it. Tap the Moon to replay the nearest event.',
 xray:[['d','deep nests'],['s','shallow quakes'],['m','meteoroid impacts'],['c','Apollo crashes']].map(([k,n])=>`<span class="key" style="background:${KIND[k].c}"></span>${EVV.filter(e=>e.k===k).length} ${n}`).join('<br>'),net:'Tap to send another signal through.',galaxy:'Tap to stir it.'};
export function setShape(s){shape=s;lastAct=now;evT=now+(s==='xray'?4000:-2500);waves=[];$('#shapeT').textContent=HEAD[s][0];$('#shapeP').textContent=HEAD[s][1];$('#shapeC').innerHTML=NOTE[s];$$('#shapes button').forEach(b=>{b.classList.toggle('on',b.dataset.s===s);b.setAttribute('aria-pressed',b.dataset.s===s)});if(R)placeStage()}
export const setHeroP=p=>{heroP=p};
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){ptr.x=e.clientX;ptr.y=e.clientY;ptr.touch=false;lastAct=now}});
document.addEventListener('pointerleave',()=>{ptr.x=ptr.y=-1e4});
addEventListener('scroll',()=>{lastAct=now},{passive:true});
let tg=null;addEventListener('deviceorientation',e=>{if(e.gamma==null)return;if(tg!=null){const d=clamp(e.gamma-tg,-8,8)*DEG*.7;for(const v of views)if(v.vis&&!v.drag&&v!==plV)v.rot+=d}tg=e.gamma});
export function start(){try{R=new THREE.WebGLRenderer({canvas:$('#pts'),alpha:true,antialias:true,powerPreference:'high-performance'})}catch(e){R=null;root.classList.add('nogl');return false}
 R.autoClear=false;R.setClearColor(0,0);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.localClippingEnabled=true;
 const pm=new THREE.PMREMGenerator(R);env=pm.fromScene(new RoomEnvironment(),.04).texture;pm.dispose();
 makeHero();makeExhibit();makeRest();resize();new ResizeObserver(resize).observe(pin);addEventListener('resize',resize);if(!window.__still)requestAnimationFrame(frame);
 let i=0;const ks=['seis','sky','news','night','cine','mate','fan','drop','pdf','poem'],next=()=>{if(i<ks.length){model(ks[i++]);(window.requestIdleCallback||setTimeout)(next)}};setTimeout(next,2500);return true}
export const replaceFonts=()=>{if(R){placeName();placeStage()}};
/* for tests: advance and draw by hand */
export const __test={cost(n){skip=true;const t=performance.now();for(let i=0;i<n;i++){now+=16.67;lastAct=now;render(1)}skip=false;return (performance.now()-t)/n},go(n){for(let i=0;i<n;i++){skip=i<n-1;now+=16.67;lastAct=now;render(1)}},R:()=>R};
