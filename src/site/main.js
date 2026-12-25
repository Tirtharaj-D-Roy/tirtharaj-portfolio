import {$,$$,RM,FINE,root,esc,SITE,buzz,clamp,isLight} from './util.js';
import {P,R,TL,AW,ST,CE} from './data.js';
import {start,setShape,setModel,setHeroP,sendPlane,scatterAll,replaceFonts,__test} from './world.js';
import {DEMO,showTab} from './lab.js';
import {toggleSound} from './sound.js';

const GH='https://github.com/Tirtharaj-D-Roy',LI='https://www.linkedin.com/in/tirtharaj-d-roy-8972a2278/',MAIL='tirtharajdroy@gmail.com';
$$('[data-site]').forEach(a=>a.href=SITE+a.dataset.site);
const thumb=f=>import.meta.env.BASE_URL+'thumb-'+f.replace(/\.\w+$/,'.webp'),shot=k=>import.meta.env.BASE_URL+'shot-'+k+'.webp';

/* image viewer */
const lb=$('#lb'),lbi=$('#lbi');
function view(thumb,full,cap){lbi.onerror=()=>{lbi.onerror=null;lbi.src=thumb};lbi.src=full||thumb;lbi.alt=cap;$('#lbt').textContent=cap;lb.showModal()}
lb.addEventListener('click',e=>{if(e.target===lb||e.target.tagName==='FORM')lb.close()});
const viewCert=i=>view(thumb(CE[i][0]),SITE+'/certs/'+CE[i][0],CE[i][1]+'. '+CE[i][2]);

/* lists */
const pid=n=>'p-'+n.replace(/\W+/g,'-').toLowerCase();
let filt='all',tech='',q='';
$('#filters').innerHTML=[['all','Everything'],['ml','Machine learning'],['apps','Apps and web']].map(([k,l])=>`<button data-f="${k}">${l}</button>`).join('')+'<input id="pf" type="search" placeholder="Search, e.g. YOLOv8" aria-label="Search projects" autocomplete="off"><span id="tch" style="display:contents"></span>';
$('#pf').addEventListener('input',e=>{q=e.target.value.trim().toLowerCase();drawProjects()});
const has=(p,t)=>p.st.some(s=>s.toLowerCase()===t.toLowerCase());
function drawProjects(){
 $$('#filters [data-f]').forEach(b=>{b.classList.toggle('on',b.dataset.f===filt);b.setAttribute('aria-pressed',b.dataset.f===filt)});
 if(document.activeElement!==$('#pf'))$('#pf').value=q;
 $('#tch').innerHTML=tech?`<button id="tchx" class="on">Using ${esc(tech)} &#215;</button>`:'';
 const L=P.map((p,i)=>[p,i]).filter(([p])=>(filt==='all'||p.t===filt)&&(!tech||has(p,tech))&&(!q||(p.n+' '+p.w+' '+p.st.join(' ')+' '+p.pts.join(' ')).toLowerCase().includes(q)));
 $('#plist').innerHTML=L.map(([p,i])=>`<details class="proj" id="${pid(p.n)}" data-i="${i}">
  <summary><h3>${esc(p.n)}</h3><span class="yr">${p.y}</span><p class="what">${esc(p.w)}</p></summary>
  <div class="pbody">${p.nums?`<div class="nums">${p.nums.map(([a,b])=>`<div><b>${a}</b><span>${esc(b)}</span></div>`).join('')}</div>`:''}
  <ul>${p.pts.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
  ${p.shots?`<div class="shots">${p.shots.map(([k,c])=>`<button data-shot="${k}" aria-label="Enlarge: ${esc(c)}"><img loading="lazy" src="${shot(k)}" alt="${esc(c)}"></button>`).join('')}</div>`:''}
  <div class="chips">${p.st.map(x=>`<span>${esc(x)}</span>`).join('')}</div>
  ${p.demo||p.link?`<div class="row">${p.link?`<a class="btn solid" href="${p.link[1]}" target="_blank" rel="noopener">${esc(p.link[0])}</a>`:''}${p.demo?`<button data-demo="${p.demo}">Try the ${DEMO[p.demo]} demo</button>`:''}</div>`:''}</div></details>`).join('')
  ||`<p class="lede" style="padding:24px 0">No project here lists ${esc(tech||q)} yet. <button id="clr">Show everything</button></p>`;
 pickRow();
}
const jump=(el,o={})=>el.scrollIntoView({behavior:RM?'auto':'smooth',...o});
$('#filters').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='tchx')tech='';else filt=b.dataset.f;drawProjects()});
$('#plist').addEventListener('click',e=>{
 if(e.target.id==='clr'){tech=q='';filt='all';drawProjects();return}
 const s=e.target.closest('[data-shot]');if(s){view(shot(s.dataset.shot),'',s.firstChild.alt);return}
 const b=e.target.closest('[data-demo]');if(b){showTab(b.dataset.demo);jump($('#lab'))}});
function openProject(p){filt='all';tech=q='';drawProjects();const d=$('#'+pid(p.n));d.open=true;jump(d,{block:'center'})}
$('#rgrid').innerHTML=R.map(r=>`<article class="${r.lead?'lead':''}"><span class="k">${esc(r.k)}</span><h3>${esc(r.n)}</h3><p>${esc(r.d)}</p>${r.v?`<div class="r3 touch" id="r-${r.v}"></div><p class="note" id="n-${r.v}" aria-live="polite">${esc(r.t)}</p>`:''}</article>`).join('');
const li=t=>`<li><span class="d">${esc(t.d)}</span><b>${t.c>=0?`<button data-cert="${t.c}">${esc(t.b)}</button>`:esc(t.b)}</b><span class="s">${esc(t.s)}</span></li>`;
$('#tl').innerHTML=TL.map(li).join('');$('#awards').innerHTML=AW.map(li).join('');
$('#awards').onclick=e=>{const b=e.target.closest('[data-cert]');if(b)viewCert(+b.dataset.cert)};
$('#stack').innerHTML=ST.map(([k,v])=>`<div><dt>${k}</dt><dd>${v.map(x=>`<button class="chipbtn${P.some(p=>has(p,x))?'':' none'}" data-tech="${x}">${x}</button>`).join('')}</dd></div>`).join('');
$('#stack').onclick=e=>{const b=e.target.closest('[data-tech]');if(!b)return;tech=b.dataset.tech;q='';filt='all';drawProjects();jump($('#work'))};
$('#shelf').innerHTML=CE.map((c,i)=>`<button class="cert" data-cert="${i}"><span class="im"><img src="${thumb(c[0])}" alt="" loading="lazy" draggable="false"></span><b>${esc(c[1])}</b><span>${esc(c[2])}</span></button>`).join('');
const shelf=$('#shelf'),slide=d=>shelf.scrollBy({left:d*shelf.clientWidth*.8,behavior:RM?'auto':'smooth'});
$('#sl').onclick=()=>slide(-1);$('#sr2').onclick=()=>slide(1);
let sd=null;
shelf.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')sd={x:e.clientX,s:shelf.scrollLeft,m:0}});
addEventListener('pointermove',e=>{if(!sd)return;sd.m=Math.max(sd.m,Math.abs(e.clientX-sd.x));if(sd.m>4){shelf.style.scrollSnapType='none';shelf.scrollLeft=sd.s-(e.clientX-sd.x)}});
addEventListener('pointerup',()=>{if(sd){shelf.style.scrollSnapType='';setTimeout(()=>sd=null)}});
shelf.addEventListener('click',e=>{if(sd&&sd.m>6)return;const b=e.target.closest('[data-cert]');if(b)viewCert(+b.dataset.cert)});

/* cursor and card light */
if(FINE){const cur=$('#cur'),ring=$('#ring');let cx=0,cy=0,rx=0,ry=0,seen=false;
 addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;cx=e.clientX;cy=e.clientY;if(!seen){seen=true;rx=cx;ry=cy;root.classList.add('cur')}
  const txt=e.target.closest?.('input,textarea,dialog');cur.style.opacity=ring.style.opacity=txt?0:1;
  ring.classList.toggle('big',!!e.target.closest?.('a,button,summary,canvas,.touch'))});
 (function loop(){rx+=(cx-rx)*.2;ry+=(cy-ry)*.2;cur.style.transform=`translate(${cx}px,${cy}px)`;ring.style.transform=`translate(${rx}px,${ry}px)`;requestAnimationFrame(loop)})();
 $$('#research article:not(.lead)').forEach(a=>{a.addEventListener('pointermove',e=>{const r=a.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;a.style.setProperty('--gx',x*100+'%');a.style.setProperty('--gy',y*100+'%');a.style.transform=`rotateX(${(.5-y)*5}deg) rotateY(${(x-.5)*6}deg)`});a.addEventListener('pointerleave',()=>a.style.transform='')})}

let wf='';
/* which project the stage is showing */
const hero=$('#top'),s1=$('#s1'),s2=$('#s2'),hint=$('#hint');
const toShape=s=>{setShape(s);scrollTo({top:(hero.offsetHeight-innerHeight)*.86,behavior:RM?'auto':'smooth'})};
$('#shapes').onclick=e=>{const b=e.target.closest('button');if(b){setShape(b.dataset.s);buzz(10);tilt()}};
let asked=false;function tilt(){if(asked||FINE)return;asked=true;try{DeviceOrientationEvent.requestPermission?.().catch(()=>{})}catch(e){}}
let hoverRow=false;
function setRow(d){if(!d)return;const f=P[d.dataset.i].f;$$('.proj').forEach(x=>x.classList.toggle('cur-p',x===d));if(f!==wf){wf=f;setModel(f)}}
function pickRow(){if(hoverRow)return;const L=$$('.proj');if(!L.length)return;const small=innerWidth<=860,y=small?innerHeight*.42+64+(innerHeight*.58-64)*.33:innerHeight*.42;let b=null,m=1e9;for(const d of L){const r=d.getBoundingClientRect(),q=r.top>y?r.top-y:r.bottom<y?y-r.bottom:0;if(q<m){m=q;b=d}}setRow(b)}
if(FINE){$('#plist').addEventListener('pointerover',e=>{const d=e.target.closest('.proj');if(d){hoverRow=true;setRow(d)}});$('#plist').addEventListener('pointerleave',()=>hoverRow=false)}
$('#plist').addEventListener('toggle',e=>{if(e.target.open)setRow(e.target)},true);
$('#plist').addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))setRow(e.target.closest('.proj'))});

/* --- scroll --- */
const nav=$('#nav'),bar=$('#bar');
function onScroll(){bar.style.transform=`scaleX(${scrollY/(root.scrollHeight-innerHeight)})`;
 const heroP=clamp(scrollY/(hero.offsetHeight-innerHeight),0,1)*.65;setHeroP(heroP);nav.classList.toggle('s',scrollY>hero.offsetHeight-90);
 const a=clamp(heroP*5,0,1);s1.style.opacity=1-a;s1.style.transform=`translateY(${-a*40}px)`;s1.style.visibility=a>.95?'hidden':'';
 const b=clamp((heroP-.3)*7,0,1);s2.style.opacity=b;s2.style.transform=`translateY(${(1-b)*40}px)`;s2.style.visibility=b>.05?'visible':'hidden';
 hint.textContent=heroP>.3?(FINE?'Drag to turn it. Click to use it.':'Swipe sideways to turn it. Tap to use it.'):(FINE?'Run your cursor through it. Click to blow it apart. Hold to pull it in.':'Swipe across it. Tap to blow it apart. Hold to pull it in.');
 ['#tl','#awards'].forEach(l=>{const e=$(l),r=e.getBoundingClientRect(),y=innerHeight*.62;e.style.setProperty('--f',clamp((y-r.top-8)/(r.height-16),0,1));for(const c of e.children)c.classList.toggle('lit',c.getBoundingClientRect().top+7<y)});
 if(!FINE)hoverRow=false;pickRow()}
addEventListener('scroll',onScroll,{passive:true});
const spyIO=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){$$('#dock a,nav .links a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id));$('#dock').classList.toggle('hide',e.target.id==='top')}}),{rootMargin:'-45% 0px -50% 0px'});
['top','lab','work','research','path','proof','contact'].forEach(id=>spyIO.observe(document.getElementById(id)));

/* --- small things --- */
const snd=()=>{const o=toggleSound();$$('.snd').forEach(b=>{b.textContent=o?'Sound on':'Sound off';b.classList.toggle('on',o);b.setAttribute('aria-pressed',o)})};$$('.snd').forEach(b=>b.onclick=snd);
const tick=()=>$('#clock').textContent=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit',weekday:'short'}).format(new Date())+' IST';tick();setInterval(tick,20000);
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(MAIL);$('#copied').textContent='Email copied.'}catch(e){$('#copied').textContent='Copying is blocked here. Select the address above instead.'}};
const thb=$('#thbtn'),thl=()=>{thb.textContent=isLight()?'Dark mode':'Light mode';$('meta[name=theme-color]').content=isLight()?'#eeeeeb':'#151514'};thl();
thb.onclick=()=>{const go=()=>{root.dataset.theme=isLight()?'dark':'light';try{localStorage.setItem('theme',root.dataset.theme)}catch(e){}thl()};
 if(!document.startViewTransition||RM)return go();const r=thb.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
 document.startViewTransition(go).ready.then(()=>root.animate({clipPath:[`circle(0 at ${x}px ${y}px)`,`circle(${Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))}px at ${x}px ${y}px)`]},{duration:650,easing:'ease-in-out',pseudoElement:'::view-transition-new(root)'})).catch(()=>{})};
$('#compose').onsubmit=e=>{e.preventDefault();const n=$('#cn').value.trim(),m=$('#cm').value.trim();if(!m){$('#cmn').textContent='Add a message first.';$('#cm').focus();return}
 sendPlane();$('#cmn').textContent='Your email app should open now. If it does not, copy the address instead.';
 setTimeout(()=>location.href='mailto:'+MAIL+'?subject='+encodeURIComponent('Hello from '+(n||'your portfolio'))+'&body='+encodeURIComponent(m+(n?'\n\n'+n:'')),RM?0:700)};


/* ================= terminal and palette ================= */
const pal=$('#pal'),term=$('#term'),pq=$('#pq'),pl=$('#pl'),tout=$('#tout'),tin=$('#tin');let sel=0,shown=[],prevFocus=null;
const openOv=o=>{[pal,term].forEach(x=>x.classList.remove('open'));prevFocus=document.activeElement;o.classList.add('open');if(o===pal){pq.value='';sel=0;renderPal();pq.focus()}else tin.focus()};
const closeOv=o=>{o.classList.remove('open');prevFocus?.focus?.({preventScroll:true})};
const say=(s,c)=>{const d=document.createElement('div');if(c)d.className='c';d.textContent=s;tout.append(d);tout.scrollTop=1e9};
const ext=u=>open(u,'_blank','noopener');
const TC={
 help:()=>say('whoami, projects, open <project>, research, skills, now, contact\nlab <nn|km|ll|sq>, shape <moon|xray|network|galaxy>, quake, theme, sound\nresume, github, linkedin, clear, exit'),
 whoami:()=>say('Tirtharaj Dutta Roy. Final-year B.Tech CSE (AI and ML) at Lovely Professional University, minor in economics.\nRobotics Project Guide at Moonpreneur since December 2026.'),
 projects:()=>say(P.map(p=>p.n+'  ('+p.y+')').join('\n')),
 research:()=>say(R.map(r=>'- '+r.n+'  ['+r.k+']').join('\n')),
 skills:()=>say(ST.map(([k,v])=>k+': '+v.join(', ')).join('\n')),
 contact:()=>say('Email: '+MAIL),
 now:()=>say('Working as a Robotics Project Guide at Moonpreneur, finishing my B.Tech, and building the capstone on LLM hallucination.'),
 resume:()=>{say('Opening resume...');ext(SITE+'/resume.pdf')},github:()=>{say('Opening GitHub...');ext(GH)},linkedin:()=>{say('Opening LinkedIn...');ext(LI)},
 shape:a=>{const s={moon:'moon',xray:'xray',network:'net',net:'net',galaxy:'galaxy'}[a[0]];if(!s)return say('Use shape moon, xray, network or galaxy.');closeOv(term);toShape(s)},
 quake:()=>{closeOv(term);toShape('moon')},
 theme:()=>{thb.click();say('Theme switched.')},sound:()=>{snd();say('Sound switched.')},clear:()=>tout.textContent='',exit:()=>closeOv(term),
 sudo:a=>say(a.join(' ').includes('hire')?'Permission granted. Email '+MAIL+' to finish the install.':'Nice try.'),
 open:a=>{const s=a.join(' ').toLowerCase(),p=s&&P.find(p=>p.n.toLowerCase().includes(s));if(!p)return say('No project matches "'+s+'". Type projects to see them all.');closeOv(term);openProject(p)},
 lab:a=>{if(!DEMO[a[0]])return say('Use lab nn, lab km, lab ll or lab sq.');closeOv(term);showTab(a[0]);jump($('#lab'))}
};
const hist=[];let hi=0;
$('#tform').onsubmit=e=>{e.preventDefault();const v=tin.value.trim();tin.value='';if(!v)return;hist.push(v);hi=hist.length;say('$ '+v,1);const [c,...a]=v.split(/\s+/),k=c.toLowerCase();Object.hasOwn(TC,k)?TC[k](a):say('Command not found: '+c+'. Type help.')};
tin.addEventListener('keydown',e=>{if(e.key==='ArrowUp'&&hi>0){tin.value=hist[--hi];e.preventDefault()}if(e.key==='ArrowDown'){hi=Math.min(hist.length,hi+1);tin.value=hist[hi]||''}});
say('Welcome. Type help to see what this terminal can do.',1);
const sec=(n,id)=>[n,'Section',()=>jump($(id))],lab=(n,k)=>['Lab: '+n,'Demo',()=>{showTab(k);jump($('#lab'))}];
const CMD=[lab('train a neural net','nn'),lab('cluster movies','km'),lab('see in the dark','ll'),lab('catch moonquakes','sq'),
 ...P.map(p=>[p.n,'Project',()=>openProject(p)]),
 ['Replay real moonquakes','Points',()=>toShape('moon')],['See inside the Moon','Points',()=>toShape('xray')],['Shape: network','Points',()=>toShape('net')],['Shape: galaxy','Points',()=>toShape('galaxy')],
 sec('Research and inventions','#research'),sec('Experience and education','#path'),sec('Certificates','#proof'),sec('Contact','#contact'),sec('Back to top','#top'),
 ['Open the terminal','Action',()=>openOv(term)],['Copy email address','Action',()=>{jump($('#contact'));$('#copy').click()}],['Switch light or dark mode','Action',()=>thb.click()],['Switch sound on or off','Action',snd],
 ['Open resume','Link',()=>ext(SITE+'/resume.pdf')],['Open GitHub','Link',()=>ext(GH)],['Open LinkedIn','Link',()=>ext(LI)]];
const score=(q,s)=>{q=q.toLowerCase();s=s.toLowerCase();if(!q)return 1;if(s.includes(q))return 2;let i=0;for(const c of s)if(c===q[i])i++;return i===q.length?1:0};
function renderPal(){const v=pq.value.trim();shown=CMD.map(c=>[score(v,c[0]+' '+c[1]),c]).filter(a=>a[0]).sort((a,b)=>b[0]-a[0]).map(a=>a[1]);sel=clamp(sel,0,Math.max(0,shown.length-1));
 pl.innerHTML=shown.map((c,i)=>`<li role="option" data-i="${i}" aria-selected="${i===sel}">${esc(c[0])}<small>${c[1]}</small></li>`).join('')||'<li>No match. Try “lab”, “contact” or a project name.</li>';
 pl.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'})}
const runSel=()=>{const c=shown[sel];if(c){closeOv(pal);c[2]()}};
$('#kbtn').onclick=()=>openOv(pal);$('#tbtn').onclick=()=>openOv(term);
const KON='ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a'.split(' ');let kp=0;
addEventListener('keydown',e=>{const typing=/INPUT|TEXTAREA/.test(document.activeElement.tagName),ov=[pal,term].find(o=>o.classList.contains('open'));
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();ov===pal?closeOv(pal):openOv(pal)}
 else if(ov&&e.key==='Escape')closeOv(ov);
 else if(ov&&e.key==='Tab')e.preventDefault();
 else if(!typing&&e.key==='/'){e.preventDefault();openOv(pal)}
 else if(!typing&&(e.key==='`'||e.key==='~')){e.preventDefault();openOv(term)}
 kp=e.key===KON[kp]?kp+1:0;if(kp===KON.length){kp=0;{scrollTo({top:0});scatterAll()}}});
pq.addEventListener('input',()=>{sel=0;renderPal()});
pq.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){sel++;renderPal();e.preventDefault()}else if(e.key==='ArrowUp'){sel--;renderPal();e.preventDefault()}else if(e.key==='Enter'){e.preventDefault();runSel()}});
pl.addEventListener('click',e=>{const l=e.target.closest('li[data-i]');if(l){sel=+l.dataset.i;runSel()}});
[pal,term].forEach(o=>o.addEventListener('click',e=>{if(e.target===o)closeOv(o)}));

/* ================= start ================= */
setShape('moon');
Promise.race([document.fonts.load('800 100px Geist'),new Promise(r=>setTimeout(r,1500))]).catch(()=>{}).then(()=>{start();onScroll();wf='';drawProjects();document.fonts.ready.then(replaceFonts)});
if(window.__still)window.__t=__test;
