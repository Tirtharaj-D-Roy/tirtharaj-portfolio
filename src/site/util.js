export const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
export const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,FINE=matchMedia('(pointer:fine)').matches;
export const root=document.documentElement;
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const SITE=/vercel\.app$|^localhost$/.test(location.hostname)?'':'https://tirtharaj-dutta-roy.vercel.app';
export const buzz=n=>{try{navigator.vibrate&&navigator.userActivation?.hasBeenActive&&navigator.vibrate(n)}catch(e){}};
export const rnd=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(6.2832*Math.random());
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t;
export const isLight=()=>root.dataset.theme==='light';
