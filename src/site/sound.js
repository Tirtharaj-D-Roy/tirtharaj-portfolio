/* small synthesised sounds, off until the visitor turns them on */
let ac=null,on=false,noise;
export const soundOn=()=>on;
export function toggleSound(){on=!on;if(on){ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume();
 if(!noise){noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}play('tick')}return on}
function tone(f,f2,len,vol,type='sine',at=0){const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+len);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len)}
function hiss(freq,len,vol,type='lowpass',to=freq){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;s.buffer=noise;s.loop=true;f.type=type;f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(to,t+len);
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(f).connect(g).connect(ac.destination);s.start(t);s.stop(t+len)}
const S={tick:()=>tone(900,600,.05,.08,'triangle'),quake:()=>{hiss(110,3.2,.7);tone(46,30,2.4,.3)},burst:()=>{hiss(1800,.5,.12,'bandpass',300);for(let i=0;i<7;i++)tone(500+Math.random()*900,300,.06,.03,'triangle',Math.random()*.3)},
 bell:()=>{for(let i=0;i<9;i++)tone(i%2?1760:2093,1700,.16,.05,'triangle',i*.07)},click:()=>hiss(2600,.06,.25,'bandpass'),paper:()=>hiss(3200,.28,.1,'highpass',1400),engine:()=>{hiss(240,2.4,.35,'bandpass',1500);tone(90,340,1.8,.06,'sawtooth')},pop:()=>{for(let i=0;i<5;i++)tone(300,900,.05,.07,'sine',i*.09)},chime:()=>[523,659,784].forEach((f,i)=>tone(f,f,.7,.05,'sine',i*.09)),fly:()=>hiss(500,1.3,.16,'bandpass',2400)};
export const play=n=>{if(on)S[n]()};
