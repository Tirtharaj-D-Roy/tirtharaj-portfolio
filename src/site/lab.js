import {$,$$,RM,FINE,buzz,rnd,clamp} from './util.js';
import {nnSurface} from './world.js';
import {play} from './sound.js';

const MUTE=['#e8e6df','#c9a98a','#a4b89c','#b8735a','#d6c47e','#a79bb0','#8d8c86'];
function fit(c){const r=Math.min(devicePixelRatio||1,2),w=c.clientWidth,h=c.clientHeight;if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}const x=c.getContext('2d');x.setTransform(r,0,0,r,0,0);return [x,w,h]}
export const DEMO={nn:'neural net',km:'clustering',ll:'night vision',sq:'moonquake'};
let active='nn',labVis=false;
new IntersectionObserver(es=>labVis=es[0].isIntersecting).observe($('#lab'));
const tabs=$$('.tabs button');
export function showTab(t){active=t;tabs.forEach(b=>{const s=b.dataset.t===t;b.setAttribute('aria-selected',s);b.tabIndex=s?0:-1;$('#p-'+b.dataset.t).hidden=!s})}
tabs.forEach((b,i)=>{b.onclick=()=>showTab(b.dataset.t);b.onkeydown=e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){const n=tabs[(i+d+tabs.length)%tabs.length];showTab(n.dataset.t);n.focus()}}});

/* neural net 2-8-8-1, with every neuron visible */
(()=>{const nc=$('#nn'),nv=$('#nv'),HN=8;let D=[],run=true,steps=0,paint=1,pick=-1,down=false,last=0,tk=0,sc=[1,1,1],w1,b1,w2,b2,w3,b3;
const F32=n=>new Float32Array(n),h1=F32(HN),h2=F32(HN),d1=F32(HN),d2=F32(HN);
const make=k=>{const d=[],n=200;for(let i=0;i<n;i++){let x,y,l;
  if(k==='circle'){const r=i<n/2?Math.random()*.45:.65+Math.random()*.3,a=Math.random()*6.283;x=Math.cos(a)*r;y=Math.sin(a)*r;l=i<n/2?1:0}
  else if(k==='xor'){do{x=Math.random()*2-1;y=Math.random()*2-1}while(Math.abs(x)<.06||Math.abs(y)<.06);l=x*y>0?1:0}
  else if(k==='spiral'){const c=i%2,t=(i>>1)/(n/2)*3.2,r=t/3.4;x=r*Math.cos(t*2.2+c*Math.PI)+rnd()*.03;y=r*Math.sin(t*2.2+c*Math.PI)+rnd()*.03;l=c}
  else{l=i%2;x=(l?.45:-.45)+rnd()*.22;y=(l?.3:-.3)+rnd()*.22}d.push([x,y,l])}return d};
const init=()=>{const g=(n,k)=>Float32Array.from({length:n},()=>rnd()*Math.sqrt(1/k));w1=g(16,2);w2=g(64,8);w3=g(8,8);b1=F32(HN);b2=F32(HN);b3=0;steps=0};
const fwd=(x,y)=>{x*=1.6;y*=1.6;for(let j=0;j<HN;j++)h1[j]=Math.tanh(w1[j*2]*x+w1[j*2+1]*y+b1[j]);let s=b3;for(let j=0;j<HN;j++){let a=b2[j];for(let k=0;k<HN;k++)a+=w2[j*8+k]*h1[k];h2[j]=Math.tanh(a);s+=w3[j]*h2[j]}return 1/(1+Math.exp(-s))};
const train=lr=>{const [px,py,l]=D[Math.random()*D.length|0],e=(fwd(px,py)-l)*lr;for(let j=0;j<HN;j++)d2[j]=e*w3[j]*(1-h2[j]*h2[j]);
  for(let k=0;k<HN;k++){let a=0;for(let j=0;j<HN;j++)a+=w2[j*8+k]*d2[j];d1[k]=a*(1-h1[k]*h1[k])}
  for(let j=0;j<HN;j++){w3[j]-=e*h2[j];for(let k=0;k<HN;k++)w2[j*8+k]-=d2[j]*h1[k];b2[j]-=d2[j];w1[j*2]-=d1[j]*px*1.6;w1[j*2+1]-=d1[j]*py*1.6;b1[j]-=d1[j]}b3-=e};
const GW=72,GH=45,mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},maps=Array.from({length:17},()=>({c:mk(GW,GH),d:new ImageData(GW,GH)}));
const col=(d,q,v)=>{const a=Math.pow(Math.abs(v*2-1),.8),w=v>.5;d[q]=24+a*(w?192:66);d[q+1]=24+a*(w?152:65);d[q+2]=23+a*(w?110:61);d[q+3]=255};
const nodes=(w,h)=>{const L=[];for(let j=0;j<8;j++){L.push([w*.36,h*(.075+j*.1215),j]);L.push([w*.64,h*(.075+j*.1215),8+j])}L.push([w*.91,h*.5,16]);return L};
const val=new Float32Array(GW*GH);let three=null;
const stats=()=>{let ls=0,ok=0;for(const[x,y,l]of D){const v=fwd(x,y);ls-=Math.log((l?v:1-v)+1e-9);if((v>.5)===!!l)ok++}$('#nnep').textContent=steps.toLocaleString('en');$('#nnloss').textContent=(ls/D.length).toFixed(3);$('#nnacc').textContent=Math.round(ok/D.length*100)+'%'};
function draw(){const [x,w,h]=fit(nc),s=Math.min(w,h)/2/1.08;sc=[w,h,s];
  for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const v=fwd((i/(GW-1)*w-w/2)/s,(j/(GH-1)*h-h/2)/s),q=(j*GW+i)*4;for(let k=0;k<8;k++){col(maps[k].d.data,q,(h1[k]+1)/2);col(maps[8+k].d.data,q,(h2[k]+1)/2)}col(maps[16].d.data,q,v);val[j*GW+i]=pick<0?v:((pick<8?h1[pick]:h2[pick-8])+1)/2}
  if(three&&three.on)three.set(val,D.slice(-600).map(([a,b,l])=>{const X=a*s/(w/2),Z=b*s/(h/2);return[X,Z,l,val[Math.round((clamp(Z,-1,1)+1)/2*(GH-1))*GW+Math.round((clamp(X,-1,1)+1)/2*(GW-1))]]}).filter(p=>Math.abs(p[0])<1&&Math.abs(p[1])<1));
  maps.forEach(m=>m.c.getContext('2d').putImageData(m.d,0,0));
  if(three&&three.on){x.fillStyle='#151514';x.fillRect(0,0,w,h)}else{x.imageSmoothingQuality='high';x.drawImage(maps[pick<0?16:pick].c,0,0,w,h);
  for(const[a,b,l]of D){x.beginPath();x.arc(w/2+a*s,h/2+b*s,4.4,0,7);x.fillStyle=l?'#f6e6cf':'#bab8b0';x.fill();x.lineWidth=1.5;x.strokeStyle='#151514';x.stroke()}}
  const [y,W1,H1]=fit(nv);y.fillStyle='#151514';y.fillRect(0,0,W1,H1);const N=nodes(W1,H1),t=H1*.052,inp=[[W1*.09,H1*.34],[W1*.09,H1*.66]];
  const edge=(a,b,v,on)=>{y.strokeStyle=v>0?'#d9b48a':'#8f8d85';y.globalAlpha=on?clamp(.12+Math.abs(v)*.4,0,.95):.05;y.lineWidth=clamp(Math.abs(v)*1.7,.4,4.5);y.beginPath();y.moveTo(...a);y.bezierCurveTo((a[0]+b[0])/2,a[1],(a[0]+b[0])/2,b[1],...b);y.stroke()};
  for(let j=0;j<8;j++){for(let k=0;k<2;k++)edge(inp[k],N[j*2],w1[j*2+k],pick<0||pick===j||pick>7);for(let k=0;k<8;k++)edge(N[k*2],N[j*2+1],w2[j*8+k],pick<0||pick===k||pick===8+j);edge(N[j*2+1],N[16],w3[j],pick<0||pick===8+j||pick<8)}
  y.globalAlpha=1;y.fillStyle='#ecebe7';y.font='600 13px Geist,sans-serif';y.textAlign='center';y.textBaseline='middle';inp.forEach((p,k)=>{y.beginPath();y.arc(...p,H1*.055,0,7);y.fillStyle='#ecebe7';y.fill();y.fillStyle='#151514';y.fillText('xy'[k],p[0],p[1]+.5)});
  for(const[a,b,k]of N){const r=k===16?t*2.1:t;y.save();y.beginPath();y.roundRect(a-r,b-r,r*2,r*2,k===16?8:4);y.clip();y.drawImage(maps[k].c,(GW-GH)/2,0,GH,GH,a-r,b-r,r*2,r*2);y.restore();y.lineWidth=(pick<0?16:pick)===k?2.5:1;y.strokeStyle=(pick<0?16:pick)===k?'#fff':'#5a5a54';y.beginPath();y.roundRect(a-r,b-r,r*2,r*2,k===16?8:4);y.stroke()}}
(function frame(){requestAnimationFrame(frame);if(!labVis||active!=='nn'||!nc.clientWidth||document.hidden)return;tk++;if(run){const lr=+$('#lr').value*.35;for(let i=0;i<160;i++)train(lr);steps+=10}if(tk%2)draw();if(tk%12===1)stats()})();
const choose=e=>{const r=nv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let b=null,m=1e9;for(const n of nodes(r.width,r.height)){const d=Math.hypot(n[0]-x,(n[1]-y));if(d<m){m=d;b=n}}pick=b[2]===16||m>r.height*.14?-1:b[2];$('#nvt').textContent=pick<0?'Showing the final answer.':`Showing what neuron ${pick%8+1} in layer ${pick<8?1:2} responds to.`};
nv.addEventListener('pointerdown',choose);if(FINE){nv.addEventListener('pointermove',choose);nv.addEventListener('pointerleave',()=>{pick=-1;$('#nvt').textContent='Showing the final answer.'})}
const load=k=>{D=make(k);init()};load('circle');
const add=(e,l)=>{const r=nc.getBoundingClientRect();D.push([(e.clientX-r.left-sc[0]/2)/sc[2],(e.clientY-r.top-sc[1]/2)/sc[2],l]);if(D.length>600)D.shift()};let pl=1;
nc.addEventListener('pointerdown',e=>{down=true;pl=e.shiftKey||e.button===2?1-paint:paint;nc.setPointerCapture(e.pointerId);add(e,pl)});
nc.addEventListener('pointermove',e=>{if(down&&performance.now()-last>40){last=performance.now();add(e,pl)}});
['pointerup','pointercancel'].forEach(n=>nc.addEventListener(n,()=>down=false));nc.addEventListener('contextmenu',e=>e.preventDefault());
$('#nnd').onclick=e=>{const b=e.target.closest('button');if(!b)return;$$('#nnd button').forEach(x=>x.classList.toggle('on',x===b));load(b.dataset.d)};
$('#nnc').onclick=e=>{const b=e.target.closest('[data-l]');if(!b)return;paint=+b.dataset.l;$$('#nnc [data-l]').forEach(x=>x.classList.toggle('on',x===b))};
$('#lr').oninput=e=>$('#lrv').textContent=(+e.target.value).toFixed(2);
$('#nnrun').onclick=e=>{run=!run;e.target.textContent=run?'Pause':'Train'};$('#nnreset').onclick=init;
$('#nn3b').onclick=e=>{three=three||nnSurface($('#nn3'),GW,GH);if(!three)return;three.on=!three.on;$('#nn3').hidden=!three.on;e.target.classList.toggle('on',three.on);e.target.textContent=three.on?'Back to flat':'See it in 3D';play('tick')}})();

(()=>{const kc=$('#km');let K=4,data=[],cents=[],asg=[],it=0,run=true,last=0,draw=[];
function newData(){data=[];const g=3+Math.floor(Math.random()*3);for(let i=0;i<g;i++){const cx=.15+Math.random()*.7,cy=.15+Math.random()*.7,s=.04+Math.random()*.06;for(let j=0;j<55;j++)data.push([cx+rnd()*s,cy+rnd()*s*1.2])}initC()}
function initC(){cents=[data[Math.random()*data.length|0].slice()];
 while(cents.length<K){const d=data.map(p=>Math.min(...cents.map(c=>(p[0]-c[0])**2+(p[1]-c[1])**2)));let s=d.reduce((a,b)=>a+b,0)*Math.random(),i=0;while((s-=d[i])>0&&i<d.length-1)i++;cents.push(data[i].slice())}
 it=0;assign();draw=cents.map(c=>c.slice());$('#kit').textContent=0}
function assign(){let inr=0;asg=data.map(p=>{let b=0,bd=1e9;cents.forEach((c,i)=>{const d=(p[0]-c[0])**2+(p[1]-c[1])**2;if(d<bd){bd=d;b=i}});inr+=bd;return b});$('#kin').textContent=(inr*100).toFixed(2)}
function step(){cents=cents.map((c,i)=>{const m=data.filter((_,j)=>asg[j]===i);return m.length?[m.reduce((a,p)=>a+p[0],0)/m.length,m.reduce((a,p)=>a+p[1],0)/m.length]:c});it++;assign();$('#kit').textContent=it}
function kmFrame(t){
 if(labVis&&active==='km'&&kc.clientWidth){const [x,w,h]=fit(kc);x.fillStyle='#151514';x.fillRect(0,0,w,h);
  if(run&&t-last>700){step();last=t}
  draw=draw.map((d,i)=>RM?cents[i].slice():[d[0]+(cents[i][0]-d[0])*.15,d[1]+(cents[i][1]-d[1])*.15]);
  x.globalAlpha=.2;x.lineWidth=1;
  data.forEach((p,j)=>{const c=draw[asg[j]];x.strokeStyle=MUTE[asg[j]];x.beginPath();x.moveTo(p[0]*w,p[1]*h);x.lineTo(c[0]*w,c[1]*h);x.stroke()});
  x.globalAlpha=1;
  data.forEach((p,j)=>{x.fillStyle=MUTE[asg[j]];x.beginPath();x.arc(p[0]*w,p[1]*h,3.4,0,7);x.fill()});
  draw.forEach((c,i)=>{x.strokeStyle='#151514';x.lineWidth=3;x.fillStyle=MUTE[i];x.beginPath();x.arc(c[0]*w,c[1]*h,11,0,7);x.fill();x.stroke()});
  x.fillStyle='rgba(255,255,255,.6)';x.font='13px Geist,sans-serif';x.fillText('Synthetic movies · click to add some',14,h-14);
 }
 requestAnimationFrame(kmFrame)}
newData();requestAnimationFrame(kmFrame);
$('#kk').oninput=e=>{K=+e.target.value;$('#kv').textContent=K;initC()};
$('#kstep').onclick=()=>step();
$('#krun').onclick=e=>{run=!run;e.target.textContent=run?'Pause':'Run'};

$('#knew').onclick=()=>newData();
kc.addEventListener('click',e=>{const r=kc.getBoundingClientRect();const p=[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];for(let i=0;i<8;i++)data.push([p[0]+rnd()*.015,p[1]+rnd()*.015]);assign()});

const lc=$('#ll');let llMode='gamma',split=.5,showBox=false,scene=null,dark=null,enh=null,SW=0,SH=0;
const BOX=[];
function makeScene(w,h){
 const o=document.createElement('canvas');o.width=w;o.height=h;const x=o.getContext('2d');BOX.length=0;
 const g=x.createLinearGradient(0,0,0,h*.6);g.addColorStop(0,'#26262a');g.addColorStop(1,'#57524a');x.fillStyle=g;x.fillRect(0,0,w,h);
 x.fillStyle='#f4f1d0';x.beginPath();x.arc(w*.82,h*.14,h*.05,0,7);x.fill();
 const bl=[[0,.18,.17],[.15,.3,.12],[.25,.1,.16],[.39,.25,.13],[.6,.15,.18],[.76,.3,.12],[.86,.2,.16]];
 bl.forEach(([bx,by,bw],i)=>{x.fillStyle=['#38373a','#434039','#302f30','#4a463f','#39373a','#403e3b','#343331'][i];x.fillRect(bx*w,by*h,bw*w,h*.6-by*h);
  for(let yy=by*h+10;yy<h*.56;yy+=h*.06)for(let xx=bx*w+8;xx<(bx+bw)*w-12;xx+=w*.03){x.fillStyle=Math.random()<.35?'#ffd27a':'#232220';x.fillRect(xx,yy,w*.014,h*.025)}});
 x.fillStyle='#403f3d';x.fillRect(0,h*.6,w,h*.4);
 x.fillStyle='#d9d9cf';for(let xx=0;xx<w;xx+=w*.12)x.fillRect(xx,h*.79,w*.06,h*.012);
 x.fillStyle='#73706a';x.fillRect(0,h*.6,w,h*.04);
 const cx=w*.52,cy=h*.66,cw=w*.24,ch=h*.13;x.fillStyle='#96503a';x.beginPath();x.roundRect(cx,cy+ch*.35,cw,ch*.55,8);x.fill();x.beginPath();x.roundRect(cx+cw*.18,cy,cw*.55,ch*.5,10);x.fill();
 x.fillStyle='#b9b8b0';x.fillRect(cx+cw*.24,cy+ch*.08,cw*.2,ch*.3);x.fillRect(cx+cw*.48,cy+ch*.08,cw*.2,ch*.3);
 x.fillStyle='#111';[.2,.78].forEach(f=>{x.beginPath();x.arc(cx+cw*f,cy+ch*.92,ch*.17,0,7);x.fill()});
 x.fillStyle='#fff6c8';x.fillRect(cx+cw-6,cy+ch*.45,6,ch*.14);BOX.push(['car',cx-4,cy-4,cw+8,ch*1.12]);
 const px=w*.2,py=h*.6;x.fillStyle='#c9a27e';x.beginPath();x.arc(px,py-h*.02,h*.028,0,7);x.fill();x.fillStyle='#6d7f5d';x.fillRect(px-w*.016,py+h*.01,w*.032,h*.11);x.fillStyle='#2b2a29';x.fillRect(px-w*.014,py+h*.12,w*.011,h*.09);x.fillRect(px+w*.003,py+h*.12,w*.011,h*.09);
 BOX.push(['person',px-w*.03,py-h*.06,w*.06,h*.28]);
 x.fillStyle='#5b5953';x.fillRect(w*.9,h*.34,5,h*.3);x.fillStyle='#e8c33a';x.beginPath();x.moveTo(w*.9+2,h*.27);x.lineTo(w*.9+30,h*.34);x.lineTo(w*.9+2,h*.41);x.lineTo(w*.9-26,h*.34);x.fill();
 BOX.push(['sign',w*.9-30,h*.26,60,h*.16]);
 x.fillStyle='#2d6a3f';x.beginPath();x.ellipse(w*.36,h*.71,w*.04,h*.03,0,0,7);x.fill();x.fillStyle='#e0e0e0';x.fillRect(w*.33,h*.72,w*.06,h*.05);
 BOX.push(['dog',w*.32,h*.67,w*.08,h*.11]);
 return x.getImageData(0,0,w,h)}
function llPrep(){const s=Math.min(1,520/lc.clientWidth);SW=Math.max(200,Math.round(lc.clientWidth*s));SH=Math.round(SW*10/16);scene=makeScene(SW,SH);
 dark=new ImageData(SW,SH);const a=scene.data,b=dark.data;for(let i=0;i<a.length;i+=4){const n=(Math.random()-.5)*9;for(let k=0;k<3;k++)b[i+k]=Math.max(0,Math.min(255,a[i+k]*.11+n+3));b[i+3]=255}llCompute()}
function clahe(Y,w,h,clip){const T=8,tw=Math.ceil(w/T),th=Math.ceil(h/T),maps=[];
 for(let ty=0;ty<T;ty++)for(let tx=0;tx<T;tx++){const hist=new Float32Array(256);let n=0;
  for(let y=ty*th;y<Math.min(h,(ty+1)*th);y++)for(let x=tx*tw;x<Math.min(w,(tx+1)*tw);x++){hist[Y[y*w+x]]++;n++}
  const lim=clip*n/256;let ex=0;for(let i=0;i<256;i++)if(hist[i]>lim){ex+=hist[i]-lim;hist[i]=lim}
  const add=ex/256,m=new Uint8Array(256);let c=0;for(let i=0;i<256;i++){c+=hist[i]+add;m[i]=Math.min(255,Math.round(c/n*255))}maps.push(m)}
 const out=new Uint8Array(w*h);
 for(let y=0;y<h;y++){const fy=(y-th/2)/th;let y0=Math.floor(fy),ay=fy-y0;const y1=Math.min(T-1,y0+1);y0=Math.max(0,y0);if(fy<0)ay=0;
  for(let x=0;x<w;x++){const fx=(x-tw/2)/tw;let x0=Math.floor(fx),ax=fx-x0;const x1=Math.min(T-1,x0+1);x0=Math.max(0,x0);if(fx<0)ax=0;
   const v=Y[y*w+x],a=maps[y0*T+x0][v],b=maps[y0*T+x1][v],c=maps[y1*T+x0][v],d=maps[y1*T+x1][v];
   out[y*w+x]=(a*(1-ax)+b*ax)*(1-ay)+(c*(1-ax)+d*ax)*ay}}
 return out}
function llCompute(){if(!dark)return;const g=+$('#gg').value,cl=+$('#cc').value,s=dark.data,N=SW*SH;enh=new ImageData(SW,SH);const o=enh.data;
 const Y=new Uint8Array(N);for(let i=0;i<N;i++)Y[i]=Math.round(.299*s[i*4]+.587*s[i*4+1]+.114*s[i*4+2]);
 const Y2=llMode!=='gamma'?clahe(Y,SW,SH,cl):Y;
 const lut=new Float32Array(256);for(let i=0;i<256;i++)lut[i]=255*Math.pow(i/255,g);
 for(let i=0;i<N;i++){let ny=Y2[i];if(llMode!=='clahe')ny=lut[ny];const f=Math.min(Y[i]?ny/Y[i]:0,12);
  for(let k=0;k<3;k++)o[i*4+k]=Math.min(255,Y[i]?s[i*4+k]*f:ny);o[i*4+3]=255}
 llRender()}
function llRender(){if(!dark||!lc.clientWidth)return;const [x,w,h]=fit(lc);
 const t=document.createElement('canvas');t.width=SW;t.height=SH;t.getContext('2d').putImageData(dark,0,0);
 const t2=document.createElement('canvas');t2.width=SW;t2.height=SH;t2.getContext('2d').putImageData(enh,0,0);
 x.drawImage(t,0,0,w,h);const sx=split*w;
 x.save();x.beginPath();x.rect(sx,0,w-sx,h);x.clip();x.drawImage(t2,0,0,w,h);x.restore();
 if(showBox){const k=w/SW;x.lineWidth=1.5;x.font='600 13px Geist,sans-serif';BOX.forEach(([n,bx,by,bw,bh])=>{x.strokeStyle='#f3f1ea';x.strokeRect(bx*k,by*k,bw*k,bh*k);const tw=x.measureText(n).width+10;x.fillStyle='#f3f1ea';x.fillRect(bx*k,by*k-20,tw,20);x.fillStyle='#151514';x.fillText(n,bx*k+5,by*k-6)})}
 x.fillStyle='#fff';x.fillRect(sx-1,0,2,h);x.beginPath();x.arc(sx,h/2,17,0,7);x.fill();x.fillStyle='#151514';x.font='700 14px sans-serif';x.textAlign='center';x.fillText('⇆',sx,h/2+5);
 x.font='13px Geist,sans-serif';x.fillStyle='rgba(255,255,255,.85)';x.textAlign='left';x.fillText('Raw night frame',12,22);x.fillText('Synthetic scene',12,h-12);x.textAlign='right';x.fillText('Enhanced',w-12,22);x.textAlign='left'}
let drag=false;
const setSplit=e=>{const r=lc.getBoundingClientRect();split=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));llRender()};
lc.addEventListener('pointerdown',e=>{drag=true;lc.setPointerCapture(e.pointerId);setSplit(e)});
lc.addEventListener('pointermove',e=>{if(drag)setSplit(e)});
lc.addEventListener('pointerup',()=>drag=false);
lc.tabIndex=0;lc.setAttribute('aria-label','Before and after slider, use arrow keys');
lc.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){split=Math.max(0,split-.05);llRender()}if(e.key==='ArrowRight'){split=Math.min(1,split+.05);llRender()}});
$('#llm').onclick=e=>{const b=e.target.closest('button');if(!b)return;llMode=b.dataset.m;$$('#llm button').forEach(x=>x.classList.toggle('on',x===b));llCompute()};
$('#gg').oninput=e=>{$('#gv').textContent=(+e.target.value).toFixed(2);llCompute()};
$('#cc').oninput=e=>{$('#cv').textContent=(+e.target.value).toFixed(1);llCompute()};
$('#llbox').onclick=e=>{showBox=!showBox;e.target.classList.toggle('on',showBox);e.target.textContent=showBox?'Hide hidden objects':'Show hidden objects';llRender()};
new ResizeObserver(()=>{if(lc.clientWidth){if(!scene)llPrep();else llRender()}}).observe(lc);

const qc=$('#sq'),N=600,sig=new Float32Array(N),ratio=new Float32Array(N),trig=new Uint8Array(N);
let qt=0,quakes=[],hits=0,falseA=0,inTrig=false,trigEv=false,sta=1e-3,lta=1e-3,qacc=0,qlast=0;
function addQuake(){quakes.push({t:qt,len:90+Math.random()*120,f:.4+Math.random()*.9,a:.5+Math.random()*1.2})}
function sample(){const nz=+$('#nz').value;let v=rnd()*.12*nz,e=0;
 quakes=quakes.filter(q=>{const a=qt-q.t;if(a>q.len)return false;const env=a<8?a/8:Math.exp(-(a-8)/q.len*4);v+=Math.sin(a*q.f)*q.a*env*(.6+Math.random()*.4);e=1;return true});
 if(Math.random()<.0035)addQuake();
 const en=v*v;sta+=(en-sta)/12;lta+=(en-lta)/260;return [v,sta/lta,e]}
function sqFrame(t){
 const dt=Math.min(100,t-qlast||16);qlast=t;
 if(labVis&&active==='sq'){qacc+=dt*.12;while(qacc>=1){qacc--;qt++;const [v,r,e]=sample();sig.copyWithin(0,1);ratio.copyWithin(0,1);trig.copyWithin(0,1);
  const th=+$('#tt').value,on=r>th;sig[N-1]=v;ratio[N-1]=r;
  if(on&&!inTrig){inTrig=true;trigEv=false}
  if(inTrig&&e)trigEv=true;
  if(!on&&inTrig&&r<th*.6){inTrig=false;if(trigEv)hits++;else falseA++;$('#qhit').textContent=hits;$('#qmiss').textContent=falseA}
  trig[N-1]=inTrig?1:0}}
 if(labVis&&active==='sq'&&qc.clientWidth){const [x,w,h]=fit(qc);x.fillStyle='#151514';x.fillRect(0,0,w,h);
  const dx=w/N,mid=h*.36,amp=h*.16;
  x.fillStyle='rgba(236,235,231,.09)';for(let i=0;i<N;i++)if(trig[i])x.fillRect(i*dx,0,dx+1,h*.72);
  x.strokeStyle='rgba(255,255,255,.1)';x.beginPath();x.moveTo(0,mid);x.lineTo(w,mid);x.stroke();
  x.strokeStyle='#ecebe7';x.lineWidth=1.2;x.beginPath();for(let i=0;i<N;i++){const y=mid-Math.max(-2.2,Math.min(2.2,sig[i]))*amp;i?x.lineTo(i*dx,y):x.moveTo(0,y)}x.stroke();
  const base=h*.95,rs=h*.2/6,th=+$('#tt').value;
  x.strokeStyle='#d6c47e';x.setLineDash([6,6]);x.beginPath();x.moveTo(0,base-th*rs);x.lineTo(w,base-th*rs);x.stroke();x.setLineDash([]);
  x.strokeStyle='#9fb0c4';x.lineWidth=2;x.beginPath();for(let i=0;i<N;i++){const y=base-Math.min(6,ratio[i])*rs;i?x.lineTo(i*dx,y):x.moveTo(0,y)}x.stroke();
  x.font='13px Geist,sans-serif';x.fillStyle='rgba(255,255,255,.75)';x.fillText('Synthetic lunar seismogram',12,22);x.fillText('STA/LTA ratio',12,h*.74);x.fillStyle='#d6c47e';x.textAlign='right';x.fillText('threshold',w-12,base-th*rs-6);x.textAlign='left'}
 requestAnimationFrame(sqFrame)}
for(let i=0;i<N;i++){qt++;const [v,r]=sample();sig[i]=v;ratio[i]=r}
requestAnimationFrame(sqFrame);
$('#tt').oninput=e=>$('#tv').textContent=(+e.target.value).toFixed(1);
$('#nz').oninput=e=>$('#nv2').textContent=(+e.target.value).toFixed(1);
$('#qquake').onclick=()=>{addQuake();buzz([30,40,60])};

})();
