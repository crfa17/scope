/* SCOPE mechanical seven-segment countdown.
   One persistent element. Signed in, it lives in #cdslot and never moves; on the sign-in page it sits in the brand panel. */
{
const DEADLINE=Date.UTC(2027,0,8,5,59,0);
const SEGS='abcdefg',NUM=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
const p2=n=>String(n).padStart(2,'0');
const box=document.createElement('div');
box.className='flipbox';box.setAttribute('role','timer');
const dig=()=>`<div class="mdig">${[...SEGS].map(c=>`<div class="ms ${'adg'.includes(c)?'h':'v'} ${c}"><div class="msh"><div class="mfl"><i></i></div></div></div>`).join('')}</div>`;
let h='<div class="fx-lab"><b>Submission closes in</b><span>7 Jan, 11:59 PM CT · 9:59 AM 8 Jan Dubai</span></div><div class="mech">';
['days','hours','min','sec'].forEach((l,gi)=>{if(gi)h+=`<div class="mcol u-${l}" aria-hidden="true"><i></i><i></i></div>`;h+=`<div class="mg u-${l}"><div class="mmod">${dig()}${dig()}</div><span>${l}</span></div>`});
h+='</div><div class="cdbtns"><button class="snd" type="button" aria-pressed="false"></button><button class="snd thm" type="button"></button></div>';
box.innerHTML=h;
const FL=[...box.querySelectorAll('.mdig')].map(d=>[...d.querySelectorAll('.mfl')]);
let AC=null,SND=false,last=0,shown='';
try{SND=localStorage.getItem('scope-flip-snd')==='1'}catch(e){}
function click(){if(!SND||!AC||AC.state!=='running')return;const t=AC.currentTime;if(t-last<.014)return;last=t;const n=Math.floor(AC.sampleRate*.035),b=AC.createBuffer(1,n,AC.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=(Math.random()*2-1)*Math.pow(1-i/n,7);const s=AC.createBufferSource();s.buffer=b;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=1700+Math.random()*700;f.Q.value=1.2;const g=AC.createGain();g.gain.value=.3;s.connect(f).connect(g).connect(AC.destination);s.start(t)}
box.addEventListener('transitionend',e=>{if(e.propertyName==='transform'&&e.target.classList.contains('mfl'))click()});
const btn=box.querySelector('.snd');
const ICO={on:'<path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18.5 6a8 8 0 0 1 0 12"/>',off:'<path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>'};
function setSnd(){btn.setAttribute('aria-pressed',SND);btn.setAttribute('aria-label',SND?'Mute clicks':'Unmute clicks');btn.title=SND?'Mute':'Unmute';btn.innerHTML=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SND?ICO.on:ICO.off}</svg>`}
btn.addEventListener('click',async()=>{SND=!SND;try{if(SND){AC=AC||new (window.AudioContext||window.webkitAudioContext)();await AC.resume()}localStorage.setItem('scope-flip-snd',SND?'1':'0')}catch(e){}setSnd()});
document.addEventListener('pointerdown',()=>{if(SND&&!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}}},{once:true});
setSnd();
const tb=box.querySelector('.thm');
const TI={sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'};
function setThm(){const dark=document.documentElement.dataset.theme==='dark';tb.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');tb.title=dark?'Light mode':'Dark mode';tb.innerHTML=`<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${dark?TI.sun:TI.moon}</svg>`}
tb.addEventListener('click',()=>{const r=document.documentElement,t=r.dataset.theme==='dark'?'light':'dark';r.classList.add('nt');r.dataset.theme=t;try{localStorage.setItem('scope-theme',t)}catch(e){}document.querySelectorAll('meta[name=theme-color]').forEach(m=>m.content=t==='dark'?'#0b0d12':'#f6f7f9');setThm();requestAnimationFrame(()=>requestAnimationFrame(()=>r.classList.remove('nt')))});
setThm();
const DEF={size:'m',min:true,sec:true};
function getCfg(){try{return {...DEF,...JSON.parse(localStorage.getItem('scope-cd')||'{}')}}catch(e){return {...DEF}}}
function applyCfg(c){box.dataset.size=c.size;box.classList.toggle('nomin',!c.min);box.classList.toggle('nosec',!c.sec||!c.min)}
window.flipSettings={get:getCfg,set(c){try{localStorage.setItem('scope-cd',JSON.stringify(c))}catch(e){}applyCfg(c)}};
applyCfg(getCfg());
function tick(){const s=Math.floor(Math.max(0,DEADLINE-Date.now())/1e3);const str=[Math.min(99,Math.floor(s/86400)),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60].map(p2).join('');if(str===shown)return;
 let k=0;[...str].forEach((ch,i)=>{const on=NUM[+ch];FL[i].forEach((fl,j)=>{const want=on.includes(SEGS[j]);if(fl.classList.contains('x')!==want){fl.style.transitionDelay=(k++*25)+'ms';fl.classList.toggle('x',want)}})});
 if(str.slice(0,6)!==shown.slice(0,6))box.setAttribute('aria-label',`Submission closes in ${+str.slice(0,2)} days ${+str.slice(2,4)} hours ${+str.slice(4,6)} minutes`);shown=str}
window.mountFlip=function(){const slots=[...document.querySelectorAll('[data-flip-slot]')];const slot=slots.find(el=>el.offsetParent!==null||el.getClientRects().length);if(slot&&box.parentNode!==slot)slot.appendChild(box)};
setInterval(tick,250);
requestAnimationFrame(()=>{window.mountFlip();setTimeout(tick,150)});
}
