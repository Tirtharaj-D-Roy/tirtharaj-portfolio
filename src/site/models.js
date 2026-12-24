/* One solid model per project. Each returns {g, tap, step(dt,T,p), cap}.
   Units: the plinth is 1.6 in radius and its top is y=0. p is the pointer on the stage, {x,y,on}. */
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {clamp,smooth,mix,rnd,buzz} from './util.js';
import {play} from './sound.js';

export const CLIP=new THREE.Plane(new THREE.Vector3(0,1,0),0);
const mat=(color,roughness=.8,metalness=0,o={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,clippingPlanes:[CLIP],...o});
const M={plaster:mat('#c9c5bb',.85),stone:mat('#a5a199',.9),dark:mat('#2d2c2a',.55),black:mat('#171716',.4),steel:mat('#c9c6be',.28,.9),brass:mat('#c2a261',.32,.85),
 clay:mat('#8a4c36',.75),tan:mat('#a88158',.75),sage:mat('#6d7f5d',.75),straw:mat('#b99a4c',.7),paper:mat('#dcd8cd',.95,0,{side:2}),glass:mat('#cfd3cd',.08,.1,{transparent:true,opacity:.22,depthWrite:false})};
const V=(x,y,z)=>new THREE.Vector3(x,y,z),D=new THREE.Object3D(),COL=new THREE.Color();
const mesh=(geo,m,x=0,y=0,z=0,par)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=!m.transparent;par?.add(o);return o};
const box=(w,h,d,m,x,y,z,par,r=.03)=>mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2.1,h/2.1,d/2.1)),m,x,y,z,par);
const cyl=(r1,r2,h,m,x,y,z,par,seg=40)=>mesh(new THREE.CylinderGeometry(r1,r2,h,seg),m,x,y,z,par);
const ball=(r,m,x,y,z,par)=>mesh(new THREE.SphereGeometry(r,28,20),m,x,y,z,par);
const ring=(r,t,m,x,y,z,par,arc=6.2832)=>mesh(new THREE.TorusGeometry(r,t,14,64,arc),m,x,y,z,par);
const group=(par,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);par?.add(g);return g};
const many=(geo,m,n,par)=>{const o=new THREE.InstancedMesh(geo,m,n);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;par.add(o);return o};
const put=(im,i,x,y,z,s=1,rx=0,ry=0,rz=0)=>{D.position.set(x,y,z);D.rotation.set(rx,ry,rz);typeof s==='number'?D.scale.setScalar(s):D.scale.set(...s);D.updateMatrix();im.setMatrixAt(i,D.matrix)};
function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw?.(x,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return{t,x,c}}
const FF='Geist,"Noto Sans Devanagari","Nirmala UI","Kohinoor Devanagari",sans-serif';

const MODELS={
/* a drum recorder, writing a real moving trace */
seis(){const g=group();
 box(2.5,.2,1.5,M.dark,0,.1,0,g,.05);
 [-1.05,1.05].forEach(x=>{box(.12,.86,.34,M.plaster,x,.6,0,g);cyl(.1,.1,.16,M.brass,x*1.03,.9,0,g).rotation.z=Math.PI/2});
 const cw=1536,ch=640,pg=canvas(cw,ch,x=>{x.fillStyle='#efece4';x.fillRect(0,0,cw,ch);x.strokeStyle='#d8d4c9';for(let i=0;i<cw;i+=64){x.beginPath();x.moveTo(i,0);x.lineTo(i,ch);x.stroke()}x.strokeStyle='#3a3936';x.lineWidth=2;for(let v=54;v<ch-40;v+=54){const at=v===216?300:v===432?900:1e9;x.beginPath();for(let i=0;i<=cw;i+=3){const e=i>at?Math.min(1,(i-at)/30)*Math.exp(-(i-at)/260)*44:0;x.lineTo(i,v+rnd()*1.2+Math.sin(i*.7)*e*(.6+.4*Math.sin(i*.13)))}x.stroke()}});
 const L=1.8,hold=group(g,0,.9,0),drum=mesh(new THREE.CylinderGeometry(.56,.56,L,72,1,true),mat('#e2dfd8',.9,0,{map:pg.t}),0,0,0,hold);drum.rotation.z=Math.PI/2;
 [-L/2,L/2].forEach(x=>{const c=cyl(.565,.565,.03,M.steel,x,0,0,hold,60);c.rotation.z=Math.PI/2});
 const rail=cyl(.025,.025,2.1,M.steel,0,1.52,.5,g);rail.rotation.z=Math.PI/2;[-1.05,1.05].forEach(x=>box(.06,.8,.06,M.dark,x,1.15,.5,g));
 const pen=group(g,0,1.52,.5);box(.16,.12,.14,M.brass,0,0,0,pen);const arm=group(pen);const PH=.95,ty=.9+Math.sin(PH)*.57-1.52,tz=Math.cos(PH)*.57-.5,len=Math.hypot(ty,tz),st=cyl(.012,.022,len,M.dark,0,ty/2,tz/2,arm);st.lookAt(0,0,0);st.quaternion.setFromUnitVectors(V(0,1,0),V(0,-ty,-tz).normalize());ball(.03,M.clay,0,ty,tz,arm);
 const pot=group(g,-.7,.2,.55);cyl(.17,.17,.16,M.brass,0,.12,0,pot);cyl(.1,.17,.06,M.brass,0,.23,0,pot);
 let a=0,row=54,lx=null,ly=0,q=-9,amp=0;
 const m={g,cap:'A moonquake recorder. Tap to shake it and watch the pen.',tap(){q=m.T;amp=1;buzz([30,40,60]);play('quake')},step(dt,T){m.T=T;if(q<0)q=T+1.2;const e=T-q;if(e>11){q=T;amp=.6}
  const en=e>0?(1-Math.exp(-e*4))*Math.exp(-e*.34)*amp:0;a+=dt*.62;hold.rotation.x=a;
  const u=(((PH+a)/6.2832)%1+1)%1,cx=u*cw,dy=(Math.sin(T*41)*.5+Math.sin(T*67+1)*.35+Math.sin(T*23)*.3)*en*46+rnd()*1.4,cy=row+dy;const x=pg.x;
  if(lx!=null&&cx>=lx){x.fillStyle='#efece4';x.fillRect(cx+4,row-27,30,54);x.strokeStyle=en>.12?'#a9512f':'#3a3936';x.lineWidth=3;x.beginPath();x.moveTo(lx,ly);x.lineTo(cx,cy);x.stroke()}else if(lx!=null)row=row>ch-100?54:row+54;
  lx=cx;ly=cy;pg.t.needsUpdate=true;pen.position.x=(row/ch-.5)*L;arm.position.x=dy/ch*L;
  const k=e>0&&e<1.6?Math.exp(-e*2.4)*amp*.05:0;g.position.x=rnd()*k*.5;g.position.z=rnd()*k*.5;g.position.y=0}};return m},

/* twin-bell clock on Indian time, under its own weather */
sky(){const g=group(),b=group(g,0,1.02,0);
 const body=cyl(.78,.78,.42,M.plaster,0,0,0,b,72);body.rotation.x=Math.PI/2;ring(.78,.06,M.brass,0,0,.21,b);ring(.78,.05,M.brass,0,0,-.21,b);
 const face=canvas(640,640,x=>{x.fillStyle='#f3f0e8';x.fillRect(0,0,640,640);x.translate(320,320);x.fillStyle=x.strokeStyle='#23221f';for(let i=0;i<60;i++){x.save();x.rotate(i*Math.PI/30);x.fillRect(-(i%5?1.5:4),-292,i%5?3:8,i%5?14:30);x.restore()}x.font='600 58px '+FF;x.textAlign='center';x.textBaseline='middle';for(let i=1;i<=12;i++)x.fillText(i,Math.sin(i*Math.PI/6)*225,-Math.cos(i*Math.PI/6)*225+4);x.font='500 28px '+FF;x.fillText('India',0,88)});
 mesh(new THREE.CircleGeometry(.75,64),mat('#e2dfd8',.6,0,{map:face.t}),0,0,.216,b);
 const hand=(w,l,m,z)=>{const h=group(b,0,0,z);box(w,l,.022,m,0,l/2-.07,0,h,.01);return h};const hh=hand(.055,.42,M.dark,.24),mh=hand(.036,.6,M.dark,.262),sh=hand(.014,.66,M.clay,.284);cyl(.045,.045,.09,M.brass,0,0,.25,b).rotation.x=Math.PI/2;
 [-1,1].forEach(s=>{const k=group(b,s*.42,.8,0);k.rotation.z=-s*.55;mesh(new THREE.SphereGeometry(.27,32,16,0,6.2832,0,Math.PI/2),M.brass,0,0,0,k);ball(.045,M.steel,0,.28,0,k);const l=cyl(.045,.03,.42,M.dark,s*.5,-.8,0,b);l.rotation.z=s*.45});
 const ham=group(b,0,.78,0);cyl(.014,.014,.3,M.steel,0,.14,0,ham);ball(.055,M.dark,0,.3,0,ham);
 const N=150,R=Array.from({length:N},()=>[Math.random()*6.283,.35+Math.sqrt(Math.random())*1.1,Math.random(),Math.random()]);
 const rain=many(new THREE.CylinderGeometry(.006,.006,.17,5),mat('#c5c8c4',.3),N,g),snow=many(new THREE.IcosahedronGeometry(.026,1),mat('#f5f4ef',.9),N,g);
 const sun=group(g,.95,2.35,-.55);const sm=mat('#e8c25d',.5,0,{emissive:'#c8922d',emissiveIntensity:.7});ball(.24,sm,0,0,0,sun);const rays=group(sun);for(let i=0;i<12;i++){const r=group(rays);r.rotation.z=i*Math.PI/6;box(.03,.14,.03,sm,0,.38,0,r)}
 let w=0,at=0,rg=0;const k=[0,0,0];
 const m={g,cap:'It really tells the time in India. Tap to ring it and change the weather.',tap(){w=(w+1)%3;at=m.T;rg=1;buzz([20,30,20,30,20,30]);play('bell')},step(dt,T){m.T=T;if(T-at>8){w=(w+1)%3;at=T}
  const d=new Date(Date.now()+19800000),s=d.getUTCSeconds()+d.getUTCMilliseconds()/1000,mi=d.getUTCMinutes()+s/60,h=d.getUTCHours()+mi/60;sh.rotation.z=-Math.floor(s)*Math.PI/30;mh.rotation.z=-mi*Math.PI/30;hh.rotation.z=-h*Math.PI/6;
  rg*=Math.exp(-dt*1.3);b.rotation.z=Math.sin(T*70)*.05*rg;b.position.y=1.02+Math.abs(Math.sin(T*46))*.05*rg;ham.rotation.z=Math.sin(T*70)*.55*Math.min(1,rg*2);
  for(let i=0;i<3;i++)k[i]+=((i===w?1:0)-k[i])*.06;
  for(let i=0;i<N;i++){const[a,r,p,z]=R[i],x=Math.cos(a)*r,Z=Math.sin(a)*r;put(rain,i,x,(1-((T*(1.3+z*.4)+p*3)%1))*2.9,Z,k[0]);const f=(T*(.16+z*.08)+p*3)%1;put(snow,i,x+Math.sin(T+p*9)*.1,(1-f)*2.9,Z,k[1])}
  rain.visible=k[0]>.02;snow.visible=k[1]>.02;rain.instanceMatrix.needsUpdate=snow.instanceMatrix.needsUpdate=true;sun.scale.setScalar(Math.max(.001,k[2]));rays.rotation.z=T*.4}};return m},

/* a story under the lens, five topics scored at once */
news(){const g=group(),TP=['Politics','Money','Sport','Tech','Health'];
 const ST=[['Budget puts more','money into hospitals',.92,.74,.06,.12,.81],['Chip maker’s shares','jump after launch',.08,.93,.03,.88,.05],['Final decided by a','goal-line camera',.04,.1,.96,.62,.03],['Cheaper vaccine ready','for rural clinics',.31,.57,.02,.22,.95]];
 const easel=group(g,0,1.32,-.42);easel.rotation.x=-.16;box(2.35,1.36,.06,M.dark,0,0,-.05,easel,.03);[-.8,.8].forEach(x=>cyl(.025,.025,1.5,M.brass,x,-.55,-.12,easel));
 const pg=canvas(1024,560),paper=mesh(new THREE.PlaneGeometry(2.2,1.2,24,1),mat('#e2dfd8',.95,0,{map:pg.t}),0,0,.001,easel);
 const sheet=i=>{const x=pg.x;x.fillStyle='#f1eee6';x.fillRect(0,0,1024,560);x.fillStyle='#23221f';x.font='800 88px '+FF;x.fillText(ST[i][0],48,118);x.fillText(ST[i][1],48,214);x.fillStyle='#8f8b81';for(let c=0;c<3;c++)for(let l=0;l<9;l++)x.fillRect(48+c*318,268+l*29,l===8?150:280-((l*37+c*53+i*29)%46),9);pg.t.needsUpdate=true};
 const bars=TP.map((n,i)=>{const x=-1.04+i*.52,l=canvas(256,72,c=>{c.fillStyle='#2d2c2a';c.fillRect(0,0,256,72);c.fillStyle='#ecebe7';c.font='600 40px '+FF;c.textAlign='center';c.fillText(n,128,50)});box(.46,.14,.34,M.dark,x,.07,.72,g,.02);mesh(new THREE.PlaneGeometry(.42,.118),mat('#e2dfd8',.8,0,{map:l.t}),x,.07,.892,g);const mt=mat('#a5a199',.7),b=mesh(new RoundedBoxGeometry(.34,1,.24,2,.025),mt,x,.5,.7,g);return{b,mt,h:0}});
 const lens=group(g,0,1.4,.12);ring(.32,.035,M.brass,0,0,0,lens);mesh(new THREE.CircleGeometry(.31,48),M.glass,0,0,0,lens);const hd=cyl(.035,.045,.52,M.dark,.36,-.42,0,lens);hd.rotation.z=.7;
 let s=0,t0=0;sheet(0);
 const m={g,cap:'Sample headlines, scored on five topics at once. Tap for the next.',tap(){s=(s+1)%4;t0=m.T;sheet(s);play('paper');buzz(10)},step(dt,T,p){m.T=T;const a=T-t0;if(a>7){s=(s+1)%4;t0=T;sheet(s)}
  paper.position.y=(1-smooth(a*2.2))*.5;paper.scale.y=.02+.98*smooth(a*2.2);
  const sw=clamp((a-.5)/2,0,1);lens.position.x+=((p.on?clamp(p.x*1.4,-1,1):-.95+sw*1.9)-lens.position.x)*.12;lens.position.y+=((p.on?clamp(1.3+p.y*.9,.95,1.85):1.52+Math.sin(sw*9)*.05)-lens.position.y)*.12;
  bars.forEach((b,i)=>{const v=ST[s][i+2]*smooth((a-.6-i*.28)*2);b.h+=(v-b.h)*.1;const h=.03+b.h*.72;b.b.scale.y=h;b.b.position.y=.14+h/2;COL.set(b.h>.5?'#b99a4c':'#a5a199');b.mt.color.lerp(COL,.1)})}};return m},

/* a night street: only the torch shows what is there */
night(){const g=group();const nm=(c,r=.9)=>mat(c,r);
 box(2.7,.1,2.1,nm('#6b6963'),0,.05,0,g,.02);box(2.7,.012,.72,nm('#2f2e2c'),0,.106,.5,g,.004);for(let i=0;i<5;i++)box(.26,.008,.04,nm('#e6e2d6'),-1.1+i*.55,.117,.5,g,.002);
 const wins=[];[[-1.02,1.5,.56],[-.42,1.05,.5],[.18,1.85,.56],[.82,1.25,.6]].forEach(([x,h,w],j)=>{const c=canvas(128,256,q=>{q.fillStyle='#000';q.fillRect(0,0,128,256);for(let yy=0;yy<9;yy++)for(let xx=0;xx<4;xx++)if((xx*7+yy*3+j)%5===0){q.fillStyle='#d9b25a';q.fillRect(14+xx*28,14+yy*27,14,15)}});
  const b=box(w,h,.5,mat(['#8a857b','#a39b8c','#77736b','#99917f'][j],.95),x,h/2+.1,-.66,g,.01);const f=mesh(new THREE.PlaneGeometry(w*.92,h*.92),mat('#5c5952',.6,0,{emissiveMap:c.t,emissive:'#ffffff',emissiveIntensity:.5}),x,h/2+.1,-.405,g);wins.push(f)});
 const car=group(g,.42,.1,.5);box(1.02,.2,.42,M.clay,0,.2,0,car,.07);box(.56,.2,.37,M.clay,-.04,.37,0,car,.08);box(.5,.13,.38,M.black,-.04,.375,0,car,.05);[-.32,.32].forEach(x=>[-.2,.2].forEach(z=>{const w=cyl(.1,.1,.07,M.black,x,.1,z,car,28);w.rotation.x=Math.PI/2;cyl(.05,.05,.075,M.steel,x,.1,z,car,20).rotation.x=Math.PI/2}));
 const man=group(g,-.72,.1,.34);cyl(.075,.055,.28,M.tan,0,.36,0,man);[-.032,.032].forEach(x=>cyl(.026,.024,.24,M.dark,x,.12,0,man));ball(.066,M.plaster,0,.57,0,man);
 const dog=group(g,-.36,.1,.42);box(.24,.1,.09,M.straw,0,.15,0,dog,.04);box(.09,.09,.08,M.straw,.14,.22,0,dog,.03);[-.08,.08].forEach(x=>[-.025,.025].forEach(z=>cyl(.013,.013,.11,M.straw,x,.055,z,dog,8)));const tail=cyl(.01,.016,.12,M.straw,-.14,.22,0,dog,8);tail.rotation.z=.7;
 const lamp=group(g,1.12,.1,.04);cyl(.02,.03,1.1,M.dark,0,.55,0,lamp);box(.26,.03,.05,M.dark,-.1,1.1,0,lamp,.01);
 const sp=new THREE.SpotLight('#fff3da',42,9,.3,.55,1.6);sp.position.set(0,2.9,4.6);sp.castShadow=true;sp.shadow.mapSize.set(1024,1024);sp.shadow.bias=-.0008;g.add(sp,sp.target);
 const OB=[[car,1.12,.56,.5,.27],[man,.24,.68,.24,.33],[dog,.42,.34,.18,.15]].map(([o,w,h,d,y])=>{const e=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w,h,d)),new THREE.LineBasicMaterial({color:'#bcd49f',transparent:true,opacity:0}));e.position.copy(o.position);e.position.y+=y;g.add(e);return e});
 const tp=V(0,.4,.4);let hold=0;
 const m={g,dark:1,cap:'Move the torch. The dark was hiding a car, a person and a dog.',tap(p){hold=m.T+3;buzz(10);play('click')},step(dt,T,p){m.T=T;const auto=!p.on;D.position.set(auto?Math.sin(T*.7)*1.05:p.lx,auto?.35+Math.sin(T*1.1)*.12:clamp(p.ly,.1,1.9),.35);tp.lerp(D.position,.12);sp.target.position.copy(tp);sp.position.set(tp.x*.35+(p.cx||0),2.9,4.6);sp.angle=mix(sp.angle,hold>T?.62:.27,.1);
  OB.forEach(e=>{const d=Math.hypot(e.position.x-tp.x,(e.position.y-tp.y)*.8),v=hold>T||d<.62?1:0;e.material.opacity+=(v-e.material.opacity)*.12});tail.rotation.x=Math.sin(T*9)*.5}};return m},

/* K-means, actually running, on film reels */
cine(){const g=group(),K=5,N=110,CC=['#cfcbc0','#8a4c36','#b98d5c','#6d7f5d','#5e5a55'].map(c=>new THREE.Color(c));
 const top=canvas(128,128,x=>{x.fillStyle='#fff';x.fillRect(0,0,128,128);x.fillStyle='#4a4742';for(let i=0;i<5;i++){x.beginPath();x.arc(64+Math.cos(i*1.257)*34,64+Math.sin(i*1.257)*34,13,0,7);x.fill()}x.beginPath();x.arc(64,64,7,0,7);x.fill()});
 const side=mat('#e2dfd8',.6),cap=mat('#e2dfd8',.6,0,{map:top.t}),im=many(new THREE.CylinderGeometry(.088,.088,.045,28),[side,cap,cap],N,g);
 const cs=many(new THREE.IcosahedronGeometry(.1,3),mat('#e2dfd8',.25,.2),K,g),lp=new Float32Array(N*6),lc=new Float32Array(N*6),lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(lp,3));lg.setAttribute('color',new THREE.BufferAttribute(lc,3));const ln=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.5}));ln.frustumCulled=false;g.add(ln);
 let P=[],C=[],A=[],c=[],col=[],ch=0,t0=0,done=0;const from=[];
 const fresh=()=>{const c0=[[-.85,.6,.2],[.85,.62,-.2],[-.45,1.65,-.4],[.65,1.75,.25],[0,1.02,.65]];P=Array.from({length:N},(_,i)=>{const q=c0[i%K];return V(q[0]+rnd()*.17,clamp(q[1]+rnd()*.17,.1,2.4),q[2]+rnd()*.17)});C=[P[Math.random()*N|0].clone()];while(C.length<K)C.push(P.reduce((b,q)=>{const d=Math.min(...C.map(c=>c.distanceToSquared(q)));return d>b[0]?[d,q]:b},[-1])[1].clone());done=0;assign()};
 const assign=()=>{let d=0;P.forEach((p,i)=>{let b=0,m=1e9;C.forEach((q,k)=>{const e=p.distanceToSquared(q);if(e<m){m=e;b=k}});if(A[i]!==b)d++;A[i]=b});return d};
 const move=()=>C.forEach((q,k)=>{const L=P.filter((_,i)=>A[i]===k);if(L.length)q.set(0,0,0),L.forEach(p=>q.add(p)),q.divideScalar(L.length);else q.copy(P[Math.random()*N|0])});
 fresh();P.forEach((p,i)=>{from[i]=p.clone();col[i]=CC[0].clone()});C.forEach((q,k)=>c[k]=q.clone());for(let k=0;k<K;k++)cs.setColorAt(k,CC[k]);
 const m={g,cap:'Real K-means, sorting film reels as you watch. Tap to shuffle.',tap(){fresh();t0=m.T;play('burst');buzz(15)},step(dt,T){m.T=T;if(T-t0>.75){t0=T;if(done>9)fresh();else if(ch^=1)move();else if(!assign())done++}
  for(let i=0;i<N;i++){from[i].lerp(P[i],.06);const p=from[i],k=A[i],q=c[k];put(im,i,p.x,p.y+Math.sin(T+i)*.012,p.z,1,.9+i%7*.2,T*.5+i,.3);col[i].lerp(CC[k],.08);im.setColorAt(i,col[i]);lp.set([p.x,p.y,p.z,q.x,q.y,q.z],i*6);lc.set([col[i].r,col[i].g,col[i].b,col[i].r,col[i].g,col[i].b],i*6)}
  for(let k=0;k<K;k++){c[k].lerp(C[k],.08);put(cs,k,c[k].x,c[k].y,c[k].z,1+Math.sin(T*3)*.04)}im.instanceMatrix.needsUpdate=cs.instanceMatrix.needsUpdate=im.instanceColor.needsUpdate=lg.attributes.position.needsUpdate=lg.attributes.color.needsUpdate=true}};return m},

/* an old television with a mood dial */
mate(){const g=group(),MD=['Cosy','Tense','Dreamy','Happy'];
 [-.62,.62].forEach(x=>[-.3,.3].forEach(z=>{const l=cyl(.035,.022,.42,M.brass,x,.2,z,g,16);l.rotation.z=x*.25;l.rotation.x=-z*.4}));
 box(1.95,1.3,.86,M.tan,0,1.05,0,g,.12);box(1.8,1.15,.06,M.dark,0,1.05,.42,g,.08);
 const sc=canvas(320,240),scr=new THREE.PlaneGeometry(1.18,.9,20,16),pp=scr.attributes.position;for(let i=0;i<pp.count;i++)pp.setZ(i,.09*(1-(pp.getX(i)/.6)**2*.6)*(1-(pp.getY(i)/.46)**2*.6)-.02);scr.computeVertexNormals();
 mesh(scr,mat('#111111',.18,0,{emissiveMap:sc.t,emissive:'#ffffff',emissiveIntensity:1.1}),-.24,1.05,.46,g);
 const kn=group(g,.63,1.32,.47),k1=cyl(.13,.14,.08,M.plaster,0,0,0,kn);k1.rotation.x=Math.PI/2;box(.025,.1,.02,M.clay,0,.06,.05,kn,.005);const k2=cyl(.085,.09,.07,M.plaster,.63,1.04,.47,g);k2.rotation.x=Math.PI/2;for(let i=0;i<5;i++)box(.26,.018,.02,M.brass,.63,.86-i*.055,.455,g,.005);
 [-1,1].forEach(s=>{const a=cyl(.009,.012,.95,M.steel,s*.3,2.1,-.1,g,10);a.rotation.z=-s*.62;ball(.03,M.steel,s*.58,2.49,-.1,g)});
 const bk=group(g,1.12,0,.72);cyl(.2,.145,.42,M.plaster,0,.21,0,bk,24);for(let i=0;i<8;i++){const s=box(.05,.4,.008,M.clay,Math.cos(i*.785)*.175,.21,Math.sin(i*.785)*.175,bk,.002);s.rotation.y=-i*.785+Math.PI/2;s.rotation.x=0}
 const N=60,pop=many(new THREE.IcosahedronGeometry(.045,1),mat('#f2e6bf',.9),N,g),pr=Array.from({length:N},()=>[Math.random()*6.283,Math.sqrt(Math.random())*.17,Math.random()]);
 let md=0,ta=0,kr=0,tp=-9;
 const pic=T=>{const x=sc.x,w=320,h=240;if(T-ta<.35){for(let i=0;i<500;i++){const v=Math.random()*200|0;x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(Math.random()*w,Math.random()*h,14,3)}return}
  if(md===0){x.fillStyle='#2b1a10';x.fillRect(0,0,w,h);for(let i=0;i<26;i++){const p=(T*.6+i*.37)%1,s=46*(1-p);x.fillStyle=`rgba(${230-p*60},${150-p*80},60,${.75-p*.7})`;x.beginPath();x.arc(160+Math.sin(i*2.4+T*2)*58*(1-p*.5),205-p*135,s,0,7);x.fill()}x.fillStyle='#4a2e1c';x.fillRect(80,200,160,16);x.fillRect(100,188,130,14)}
  else if(md===1){x.fillStyle='#14130f';x.fillRect(0,0,w,h);const z=(T*.7)%1;for(let i=6;i>=0;i--){const s=Math.pow(1.9,i+z)*7;x.strokeStyle=i%2?'#d8d4c8':'#6a665c';x.lineWidth=2+i;x.strokeRect(160-s,120-s*.75,s*2,s*1.5)}x.fillStyle='#d8d4c8';x.fillRect(154,104+Math.sin(T*8)*2,12,30);x.beginPath();x.arc(160,98+Math.sin(T*8)*2,7,0,7);x.fill()}
  else if(md===2){x.fillStyle='#3c3a45';x.fillRect(0,0,w,h);x.fillStyle='#efe6c4';x.beginPath();x.arc(235,70,30,0,7);x.fill();for(let i=0;i<4;i++){x.fillStyle=['#565260','#6b6672','#827c84','#9b949a'][i];x.beginPath();x.moveTo(0,h);for(let a=0;a<=w;a+=8)x.lineTo(a,140+i*24+Math.sin(a*.018+T*(.3+i*.15)+i*2)*16);x.lineTo(w,h);x.fill()}}
  else{x.fillStyle='#d6b968';x.fillRect(0,0,w,h);for(let i=0;i<9;i++){x.fillStyle=['#96563e','#f3efe4','#889c77'][i%3];const X=(i*41+T*40)%(w+60)-30;x.beginPath();x.arc(X,200-Math.abs(Math.sin(T*3+i))*130,17,0,7);x.fill()}}
  x.fillStyle='#fff';x.font='700 30px '+FF;x.fillStyle=md===3?'#2d2c2a':'#f5f2ea';x.fillText(MD[md],16,38);x.fillStyle='rgba(0,0,0,.12)';for(let y=0;y<h;y+=4)x.fillRect(0,y,w,1)};
 const m={g,cap:'Tap to turn the mood dial.',tap(){md=(md+1)%4;ta=tp=m.T;kr-=Math.PI/2;buzz([10,20,10]);play('click');setTimeout(()=>play('pop'),250)},step(dt,T){m.T=T;if(T-ta>8){md=(md+1)%4;ta=T;kr-=Math.PI/2}kn.rotation.z+=(kr-kn.rotation.z)*.15;pic(T);sc.t.needsUpdate=true;
  for(let i=0;i<N;i++){const[a,r,z]=pr[i],e=(T-tp-z*.5)*1.6,j=i<26&&e>0&&e<1?Math.sin(e*Math.PI)*(.5+z*.6):0;put(pop,i,1.12+Math.cos(a)*r*(1+j*.8),.42+(1-r/.17)*.1+z*.03+j,.72+Math.sin(a)*r*(1+j*.8),.8+z*.5,a,z*6+j*9)}pop.instanceMatrix.needsUpdate=true}};return m},

/* a turbofan, cut open */
fan(){const g=group(),e=group(g,0,1.2,0);e.rotation.y=.0;
 const blade=(l,w,tw)=>{const b=new THREE.PlaneGeometry(w,l,3,10),p=b.attributes.position;for(let i=0;i<p.count;i++){const v=(p.getY(i)+l/2)/l,a=.35+tw*v,x=p.getX(i)*(1-.15*v),c=(x/w)**2*-.09;p.setXYZ(i,x*Math.cos(a),p.getY(i),x*Math.sin(a)+c)}b.computeVertexNormals();return b};
 const disc=(n,l,w,r0,z,mt,par,tw=.7)=>{const im=many(blade(l,w,tw),mt,n,par);for(let i=0;i<n;i++){const a=i/n*6.2832;put(im,i,-Math.sin(a)*(r0+l/2),Math.cos(a)*(r0+l/2),z,1,0,0,a)}im.instanceMatrix.needsUpdate=true};
 const bl=mat('#c4c0b7',.3,.85,{side:2}),bk=mat('#75726b',.4,.8,{side:2}),hot=mat('#6b5a4e',.5,.6,{side:2,emissive:'#d9803a',emissiveIntensity:.2});
 const spin=group(e);disc(20,.66,.24,.2,.72,bl,spin);mesh(new THREE.LatheGeometry([[0,.36],[.06,.34],[.13,.24],[.19,.1],[.21,0],[.21,-.12]].map(a=>new THREE.Vector2(...a)),40),M.dark,0,0,.68,spin).rotation.x=Math.PI/2;
 const sw=[];for(let i=0;i<30;i++){const u=i/29;sw.push(V(Math.cos(u*7)*(.02+u*.165),Math.sin(u*7)*(.02+u*.165),.68+.355-u*u*.235))}mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sw),60,.009,6),M.paper,0,0,.01,spin);
 const core=group(e);cyl(.09,.09,1.9,M.steel,0,0,-.2,core).rotation.x=Math.PI/2;[.34,.2,.06,-.08].forEach((z,i)=>{const l=.26-i*.035;cyl(.2+i*.03,.2+i*.03,.07,M.dark,0,0,z,core).rotation.x=Math.PI/2;disc(26,l,.075,.2+i*.03,z,i%2?bk:bl,core)});[-.62,-.78].forEach((z,i)=>{cyl(.2,.2,.07,M.dark,0,0,z,core).rotation.x=Math.PI/2;disc(24,.2+i*.05,.08,.2,z,hot,core,-.7)});
 for(let i=0;i<8;i++){const a=i*.785;const c=cyl(.055,.055,.24,hot,Math.cos(a)*.27,Math.sin(a)*.27,-.36,e,18);c.rotation.x=Math.PI/2}
 const lathe=(pts,mt,a,b)=>{const o=mesh(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),72,a,b),mt,0,0,0,e);o.rotation.x=Math.PI/2;return o},PS=mat('#cbc7bd',.6,0,{side:2}),GR=mat('#8f8b82',.55,.4,{side:2});
 const cut=Math.PI*1.36,s0=5.15;lathe([[.9,.95],[.95,1],[1.01,.95],[1.05,.7],[1.04,.2],[.98,-.3],[.92,-.42],[.9,-.3],[.9,.95]],PS,s0,cut);ring(.955,.05,M.steel,0,0,.97,e);lathe([[.5,.38],[.47,-.2],[.42,-.5],[.45,-.8],[.36,-1.12],[.34,-1.1],[.42,-.78],[.39,-.5],[.44,-.2],[.47,.38]],GR,s0,cut);
 mesh(new THREE.ConeGeometry(.2,.5,40),M.dark,0,0,-1.12,e).rotation.x=-Math.PI/2;
 const gl=canvas(128,128,x=>{const r=x.createRadialGradient(64,64,4,64,64,62);r.addColorStop(0,'rgba(255,190,110,1)');r.addColorStop(1,'rgba(220,120,40,0)');x.fillStyle=r;x.fillRect(0,0,128,128)}),glow=new THREE.Sprite(new THREE.SpriteMaterial({map:gl.t,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));glow.position.z=-1.35;glow.scale.setScalar(1.5);e.add(glow);
 box(.2,.5,.9,M.dark,0,.0,-.1,g,.04).position.y=.12;box(.9,.08,1.3,M.dark,0,.04,-.1,g,.03);
 let v=1.6,h=0;const m={g,ry:.72,cap:'A cutaway engine. Tap to throttle up.',tap(){v=17;h=1;buzz([10,30,10,30,10]);play('engine')},step(dt,T){v+=(1.6-v)*.012;h+=((v>5?1:0)-h)*.04;spin.rotation.z-=v*dt;core.rotation.z+=v*1.5*dt;hot.emissiveIntensity=.25+h*2.4;glow.material.opacity=h*.75;e.position.x=rnd()*h*.004;e.position.y=1.2+rnd()*h*.004}};return m},

/* 100 students; the model checks each one */
drop(){const g=group(),N=100,RK=new Uint8Array(N),s=[...Array(N).keys()].sort((a,b)=>(a*37%101)-(b*37%101));s.slice(0,39).forEach((k,j)=>RK[k]=j<35?2:1);
 box(2.5,.1,2.5,M.dark,0,.05,0,g,.03);const im=many(new THREE.LatheGeometry([[0,0],[.085,0],[.085,.025],[.05,.06],[.032,.16],[.05,.185],[.03,.2],[.058,.25],[.045,.3],[0,.32]].map(a=>new THREE.Vector2(...a)),20),mat('#e2dfd8',.55),N,g);
 const sc=group(g,0,.1,0);[-1.22,1.22].forEach(z=>box(.07,.95,.07,M.steel,0,.47,z,sc,.02));box(.12,.1,2.52,M.steel,0,.95,0,sc,.03);const beam=mesh(new THREE.PlaneGeometry(2.4,.86),new THREE.MeshBasicMaterial({color:'#d9c58a',transparent:true,opacity:.16,side:2,depthWrite:false,clippingPlanes:[CLIP]}),0,.46,0,sc);beam.rotation.y=Math.PI/2;
 const col=Array.from({length:N},()=>new THREE.Color('#cfccc3')),up=F(N);function F(n){return new Float32Array(n)}let t0=0;const c=['#c4c0b5','#8f4b33','#7f9668'];
 const m={g,cap:'100 students, 39 at risk. The model finds 35 of them. Tap to check again.',tap(){t0=m.T;buzz(10);play('tick')},step(dt,T,p){m.T=T;const a=T-t0;if(a>10)t0=T;const x=-1.35+smooth(a/3.6)*2.7;sc.position.x=x;
  for(let i=0;i<N;i++){const X=(i%10-4.5)*.235,Z=((i/10|0)-4.5)*.235,seen=X<x-.02&&a<9.4;up[i]+=((seen&&RK[i]===2?1:0)-up[i])*.1;col[i].lerp(COL.set(seen&&RK[i]?c[RK[i]]:c[0]),.12);const hv=p.on?Math.max(0,1-Math.hypot(X-p.fx,Z-p.fz)/.4):0;put(im,i,X,.1+up[i]*.17+hv*.13,Z,[1,1+up[i]*.25,1]);im.setColorAt(i,col[i])}im.instanceMatrix.needsUpdate=im.instanceColor.needsUpdate=true}};return m},

/* photos leave the phone and become one PDF */
pdf(){const g=group();const ph=group(g,0,.1,.0);
 const slab=group(g,-.62,.92,-.15);slab.rotation.set(-.2,.32,0);box(.92,1.74,.09,M.dark,0,0,0,slab,.07);const gal=canvas(256,512,x=>{x.fillStyle='#f1eee6';x.fillRect(0,0,256,512);for(let i=0;i<6;i++){x.fillStyle=['#c7a27a','#889c77','#96563e','#a5a199','#d6b968','#7d7a72'][i];x.fillRect(16+i%2*116,52+(i/2|0)*132,108,120)}x.fillStyle='#2d2c2a';x.beginPath();x.roundRect(60,456,136,36,18);x.fill();x.fillStyle='#fff';x.font='600 18px '+FF;x.textAlign='center';x.fillText('Make PDF',128,480)});
 mesh(new THREE.PlaneGeometry(.82,1.62),mat('#e2dfd8',.35,0,{map:gal.t}),0,0,.048,slab);const st=box(.5,.05,.5,M.stone,-.62,.025,-.2,g,.02);box(.1,.9,.06,M.stone,-.62,.45,-.34,g,.02).rotation.x=-.2;
 const TN=[['#e6dcc4','#889c77','#d6b968'],['#d9cdb8','#96563e','#f0e3c0'],['#cfcabd','#7d7a72','#efece4'],['#e9dfcb','#c7a27a','#96563e'],['#d3d6c6','#6f8163','#e8c25d'],['#c9c0b1','#8a6a55','#f0e8d8']];
 const cards=TN.map(([a,b,c],i)=>{const t=canvas(256,192,x=>{x.fillStyle='#fbf9f4';x.fillRect(0,0,256,192);x.fillStyle=a;x.fillRect(10,10,236,172);x.fillStyle=c;x.beginPath();x.arc(60+i*28,58,20,0,7);x.fill();x.fillStyle=b;x.beginPath();x.moveTo(10,182);x.lineTo(70+i*9,80+i*6);x.lineTo(130,150);x.lineTo(180,96);x.lineTo(246,182);x.fill()}).t,k=group(g);box(.62,.02,.47,M.paper,0,0,0,k,.004);const f=mesh(new THREE.PlaneGeometry(.6,.45),mat('#e2dfd8',.8,0,{map:t}),0,.0112,0,k);f.rotation.x=-Math.PI/2;return k});
 const cv=canvas(300,390,x=>{x.fillStyle='#f6f3eb';x.fillRect(0,0,300,390);x.fillStyle='#8a4c36';x.beginPath();x.roundRect(40,46,150,74,8);x.fill();x.fillStyle='#fff';x.font='800 52px '+FF;x.fillText('PDF',58,102);x.fillStyle='#b5b0a4';for(let i=0;i<7;i++)x.fillRect(40,160+i*28,220-(i*53%70),11)}),doc=group(g,.68,.1,.35);box(.86,.05,1.12,M.paper,0,0,0,doc,.01);const df=mesh(new THREE.PlaneGeometry(.84,1.1),mat('#e2dfd8',.8,0,{map:cv.t}),0,.0262,0,doc);df.rotation.x=-Math.PI/2;
 let k=0,to=1,t0=0;const m={g,cap:'Six photos in, one PDF out. Tap to split it again.',tap(){to=1-to;t0=m.T;play('paper');buzz(10)},step(dt,T){m.T=T;if(T-t0>5){to=1-to;t0=T}k+=clamp((to-k),-dt/2.2,dt/2.2);
  cards.forEach((c,i)=>{const e=smooth(k*2.1-i*.16),f=Math.sin(e*Math.PI),x0=-.35+(i%3)*.62,y0=1.75-(i/3|0)*.62,z0=.35+i*.03;c.position.set(mix(x0,.68,e),mix(y0+Math.sin(T*1.2+i)*.03,.14+i*.024,e)+f*.35,mix(z0,.35,e)+f*.3);c.rotation.set(mix(1.25,0,e),mix((i%3-1)*-.18,0,e)+f*.8,mix((i%2-.5)*.14,0,e))});
  const d=smooth(k*4-3);doc.position.y=mix(1.6,.3,d);doc.scale.setScalar(Math.max(.001,d));doc.rotation.z=(1-d)*1.2}};return m},

/* a book that writes one feeling in three languages */
poem(){const g=group(),bk=group(g,0,.62,.1);bk.rotation.x=.52;box(2.3,.06,1.5,M.clay,0,-.09,0,bk,.02);box(.8,.5,.5,M.dark,0,.25,-.2,g,.05);
 const W=[['joy','English'],['आनंद','Hindi'],['alegría','Spanish']],pw=1.08,ph=1.4,pg=W.map(([w,l],i)=>canvas(432,560,x=>{x.fillStyle='#f3efe5';x.fillRect(0,0,432,560);x.fillStyle=['#8a6a2c','#a0522f','#5d7049'][i];let s=170;do x.font=`700 ${s-=6}px ${FF}`;while(x.measureText(w).width>350);x.textAlign='center';x.fillText(w,216,260);x.fillStyle='#77736a';x.font='500 30px '+FF;x.fillText(l,216,330)}).t),
  lines=canvas(432,560,x=>{x.fillStyle='#f3efe5';x.fillRect(0,0,432,560);x.fillStyle='#bdb8ab';for(let v=0;v<3;v++)for(let l=0;l<4;l++)x.fillRect(60,80+v*150+l*28,190+((v*71+l*97)%130),9)}).t;
 const block=[-1,1].map(s=>box(pw,.1,ph,M.paper,s*pw/2,-.02,0,bk,.01));
 const sheet=(map)=>{const q=new THREE.PlaneGeometry(pw,ph,22,1);q.rotateX(-Math.PI/2);q.translate(pw/2,0,0);const o=mesh(q,mat('#e2dfd8',.92,0,{map,side:2}),0,.035,0,bk);o.userData.b=q.attributes.position.array.slice();return o};
 const curl=(o,a)=>{const p=o.geometry.attributes.position,b=o.userData.b,s=Math.sin(a);for(let i=0;i<p.count;i++){const x=b[i*3],u=x/pw,t=a+Math.sin(u*Math.PI*.9)*s*.55*(a<1.57?1:-1)*-1;p.setXYZ(i,Math.cos(t)*x,Math.sin(t)*x+.03*Math.sin(u*Math.PI),b[i*3+2])}p.needsUpdate=true;o.geometry.computeVertexNormals()};
 const under=sheet(pg[1]),turn=sheet(pg[0]);const lft=mesh(new THREE.PlaneGeometry(pw,ph),mat('#e2dfd8',.92,0,{map:lines}),-pw/2,.034,0,bk);lft.rotation.x=-Math.PI/2;curl(under,.0);
 const N=26,sp=Array.from({length:N},(_,i)=>{const w='joyआनंदalegría',c='joyalegríaहसखप'[i%14],t=canvas(64,64,x=>{x.fillStyle=['#d6b968','#c98a6c','#a3b58f'][i%3];x.font='700 46px '+FF;x.textAlign='center';x.fillText(c,32,48)}).t,s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));g.add(s);return{s,a:Math.random()*6.283,o:i/N,r:.3+Math.random()*.7}});
 let i=0,k=1,t0=0;const m={g,cap:'Joy in English, Hindi and Spanish. Tap to turn the page.',tap(){if(k<1)return;turn.material.map=pg[i];i=(i+1)%3;under.material.map=pg[i];k=0;t0=m.T;play('paper');buzz(10)},step(dt,T){m.T=T;if(k===1&&T-t0>5)m.tap.call(m,0);k=Math.min(1,k+dt/1.3);turn.visible=k<1;if(k<1)curl(turn,smooth(k)*Math.PI);
  sp.forEach(({s,a,o,r})=>{const f=(T*.1+o)%1;s.position.set(Math.cos(a+f*2.4)*r*(1-f*.3),.75+f*1.75,Math.sin(a+f*2.4)*r*.6+.1);s.scale.setScalar(.2*(1-f*.4));s.material.opacity=smooth(f*6)*smooth((1-f)*2.5)})}};const tap=m.tap;m.tap=()=>tap();return m}
};
const made={};
export const model=k=>made[k]||(made[k]=MODELS[k]());
export const CAPS=k=>model(k).cap;

/* the paper plane at the end */
export function plane(){const g=group(),s=group(g);const f=pts=>{const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3));b.computeVertexNormals();return b},P=new THREE.MeshStandardMaterial({color:'#efece4',roughness:.9,side:2,flatShading:true}),Q=new THREE.MeshStandardMaterial({color:'#b9b5aa',roughness:.9,side:2,flatShading:true});
 const n=[0,0,1.15],t=[0,.02,-.8];[[n,[.82,.16,-.95],t],[n,t,[-.82,.16,-.95]]].forEach(a=>mesh(f(a),P,0,0,0,s));[[n,[.07,.03,-.85],[0,-.34,-.85]],[n,[0,-.34,-.85],[-.07,.03,-.85]]].forEach(a=>mesh(f(a),Q,0,0,0,s));
 const L=70,tr=new Float32Array(L*3),tb=new THREE.BufferGeometry();tb.setAttribute('position',new THREE.BufferAttribute(tr,3));const ln=new THREE.Line(tb,new THREE.LineDashedMaterial({color:'#9a988f',dashSize:.09,gapSize:.08,transparent:true,opacity:.7}));ln.frustumCulled=false;
 const pos=V(-1,0,0),vel=V(0,0,0),to=V(0,0,0),q=new THREE.Quaternion(),mx=new THREE.Matrix4();let away=0,init=0,loop=0;s.scale.setScalar(.62);
 return{g,ln,send(){away=1e-6;play('fly')},tap(){loop=1;play('fly');buzz(20)},step(dt,T,p,hw,hh){if(loop>0)loop-=dt/1.6;
  if(away>0){away+=dt;to.set(hw*2.2,hh*1.6,-3);if(away>2.6){away=0;pos.set(-hw*1.4,-hh,0)}}else if(p.on)to.set(p.x*hw,p.y*hh,0);else to.set(Math.sin(T*.62)*hw*.62,Math.sin(T*1.24)*hh*.42,Math.cos(T*.62)*.9);
  if(loop>0){const a=(1-loop)*6.283;to.x=pos.x+Math.cos(a)*1.2;to.y=pos.y+Math.sin(a)*1.2}
  vel.addScaledVector(to.clone().sub(pos),dt*(away?7:5)).multiplyScalar(.95);pos.addScaledVector(vel,dt*1.6);if(vel.length()>.05){const d=vel.clone().normalize();mx.lookAt(d,V(0,0,0),V(-d.y*.5*Math.sign(d.x||1),1,.35));q.setFromRotationMatrix(mx);s.quaternion.slerp(q,.12)}s.position.copy(pos);
  if(!init){init=1;for(let i=0;i<L;i++)pos.toArray(tr,i*3)}tr.copyWithin(3,0,(L-1)*3);const tl=V(0,0,-.5).applyQuaternion(s.quaternion).add(pos);tl.toArray(tr,0);tb.attributes.position.needsUpdate=true;ln.computeLineDistances()}}}

/* capstone: a block of concepts, some of which can be switched off */
export function concepts(){const g=group(),n=6,N=n*n*n,im=many(new THREE.IcosahedronGeometry(.085,2),new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.45}),N,g),P=[],st=new Float32Array(N).fill(1),off=new Uint8Array(N),c1=new THREE.Color('#b9b6ad'),c2=new THREE.Color('#e0c06a'),c3=new THREE.Color('#96563e'),v=V(0,0,0);
 for(let i=0;i<N;i++)P.push(V((i%n-2.5)*.4,((i/n|0)%n-2.5)*.4,((i/n/n|0)-2.5)*.4));const bad=new Set([44,87,121,130,176]);let left=5;
 return{g,left:()=>left,tap(p,cam,hw){let b=-1,m=.03;P.forEach((q,i)=>{v.copy(q).applyMatrix4(g.matrixWorld).project(cam);const d=(v.x-p.x)**2+(v.y-p.y)**2+v.z*.0001;if(bad.has(i)&&d<m){m=d;b=i}});
   if(b>=0){off[b]^=1;left+=off[b]?-1:1;play(off[b]?'click':'tick');buzz(15)}else play('tick');return left},reset(){off.fill(0);left=5},
  step(dt,T){for(let i=0;i<N;i++){const q=P[i],w=Math.sin(T*1.6-(i/n/n|0)*.9+(i*7919%13)*.5)*.5+.5,h=bad.has(i),act=h?(off[i]?0:1):Math.pow(w,5);st[i]+=(act-st[i])*.12;put(im,i,q.x,q.y,q.z,h?(off[i]?.55:1.45+Math.sin(T*4+i)*.12):.42+st[i]*.75);COL.copy(c1).lerp(h?c3:c2,st[i]);im.setColorAt(i,COL)}im.instanceMatrix.needsUpdate=im.instanceColor.needsUpdate=true}}}

/* groundwater: two satellites weighing a block of farmland */
export function water(){const g=group(),n=44,soil=mat('#9a8468',.95,0,{clippingPlanes:[]}),nc=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.9,...o});
 const top=new THREE.PlaneGeometry(2.8,1.7,n,26);top.rotateX(-Math.PI/2);const cv=canvas(560,340,x=>{for(let i=0;i<7;i++)for(let j=0;j<4;j++){x.fillStyle=['#a3a86f','#c9b377','#87955f','#b59a63','#d0c08c'][(i*3+j*5)%5];x.fillRect(i*80,j*85,79,84);x.strokeStyle='rgba(60,50,30,.18)';for(let k=6;k<80;k+=8){x.beginPath();(i+j)%2?(x.moveTo(i*80+k,j*85),x.lineTo(i*80+k,j*85+84)):(x.moveTo(i*80,j*85+k),x.lineTo(i*80+79,j*85+k));x.stroke()}}});
 const land=mesh(top,nc('#ffffff',{map:cv.t}),0,.32,0,g);const b=top.attributes.position.array.slice();
 const layer=(y,h,c,o)=>mesh(new THREE.BoxGeometry(2.8,h,1.7),nc(c,o),0,y,0,g);layer(-.62,.34,'#6d6459');const sat=layer(-.1,.8,'#a08a6b',{transparent:true,opacity:.32,depthWrite:false});sat.castShadow=false;const wt=layer(-.25,1,'#5f7a74',{transparent:true,opacity:.82});wt.castShadow=true;
 const pumps=[[-.9,.35],[.05,-.3],[.95,.3]].map(([x,z])=>{const k=group(g,x,.32,z);cyl(.022,.022,.95,M2.steel,0,-.4,0,k,10);box(.12,.14,.12,M2.clay,0,.09,0,k,.02);return k});
 const S=[0,1].map(()=>{const k=group(g);box(.3,.12,.16,M2.plaster,0,0,0,k,.02);box(.3,.015,.3,M2.dark,0,.07,0,k,.004);return k}),lg=new THREE.BufferGeometry().setFromPoints([V(0,0,0),V(1,0,0)]),ln=new THREE.Line(lg,new THREE.LineBasicMaterial({color:'#d6b968'}));ln.frustumCulled=false;g.add(ln);
 let lv=1,to=1,tt=-9;const m={g,tap(){to=to>.6?.28:1;tt=m.T;play('click');buzz(15);return to},step(dt,T){m.T=T;lv+=(to-lv)*.02;const h=.12+lv*.58;wt.scale.y=h;wt.position.y=-.45+h/2;const p=top.attributes.position;for(let i=0;i<p.count;i++){const x=b[i*3],z=b[i*3+2];p.setY(i,-(1-lv)*.2*Math.exp(-(x*x*1.4+z*z*2))+Math.sin(x*5)*Math.cos(z*6)*.012)}p.needsUpdate=true;top.computeVertexNormals();
  const x=((T*.32)%4.4)-2.2,gap=.62+(1-lv)*.0+Math.exp(-x*x*1.6)*(.05+lv*.24);S[0].position.set(x-gap/2,1.32,0);S[1].position.set(x+gap/2,1.32,0);const f=1-smooth((Math.abs(x)-1.7)*2.4);S.forEach(s=>s.scale.setScalar(Math.max(.001,f)));const q=lg.attributes.position;q.setXYZ(0,x-gap/2+.16*f,1.32,0);q.setXYZ(1,x+gap/2-.16*f,1.32,0);q.needsUpdate=true;ln.visible=f>.3;
  pumps.forEach((k,i)=>k.children[1].position.y=.09+(to<.6?Math.abs(Math.sin(T*6+i))*.05:0))}};return m}
const M2={steel:mat('#c9c6be',.28,.9,{clippingPlanes:[]}),clay:mat('#96563e',.7,0,{clippingPlanes:[]}),plaster:mat('#dcd9d1',.85,0,{clippingPlanes:[]}),dark:mat('#2d2c2a',.55,0,{clippingPlanes:[]})};
