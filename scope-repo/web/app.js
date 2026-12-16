{
const C=window.SCOPE_CONFIG||{};
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2=n=>String(n).padStart(2,'0');
const ds=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const today=()=>ds(new Date());
const pd=s=>new Date(s+'T00:00');
const diff=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const fmt=s=>s?pd(s).toLocaleDateString(undefined,{day:'numeric',month:'short'}):'';
const ago=t=>{const m=Math.round((Date.now()-new Date(t))/6e4);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
const safe=u=>/^https:\/\//i.test(u||'')?u:'';
const DEADLINE=Date.UTC(2027,0,8,5,59,0);
const ROSTER=['Chris','Ethan','Pranav','Ayush'];
const ROLE={Chris:'Software development',Ethan:'Algorithm development',Pranav:'Data & validation, CAD visuals',Ayush:'Business & brief'};
const PLAN=[['2026-12-16','2026-12-17','Scope freeze','MVP defined, roles confirmed, testing method written down'],['2026-12-18','2026-12-22','Core development','Working software pipeline; test set ready; interviews done'],['2026-12-23','2026-12-25','Prototype completion','Basic dashboard, evaluation system, baseline comparison. Feature freeze 25 Dec'],['2026-12-26','2026-12-28','Validation','Experiments, graphs, failure analysis, results'],['2026-12-29','2027-01-02','Submission production','Brief, website, script, recordings, graphics. Brief to coach by 2 Jan'],['2027-01-03','2027-01-04','Finalisation','Video edited, all materials final'],['2027-01-05','2027-01-06','Buffer','Coach feedback applied, upload by 6 Jan'],['2027-01-07','2027-01-07','Emergency only','Deadline day']];

const S={sb:null,session:null,me:null,tab:location.hash.slice(1)||'mission',D:{profiles:[],tasks:[],files:[],pts:[],refl:[],rem:[],news:[]},loaded:false,err:null,authMode:'in'};
const sb=()=>S.sb;
function toast(m){document.querySelectorAll('.toast').forEach(x=>x.remove());const e=document.createElement('div');e.className='toast';e.textContent=m;document.body.appendChild(e);setTimeout(()=>e.remove(),4500)}
function tick(){const ms=Math.max(0,DEADLINE-Date.now());$('#cd-d').textContent=Math.floor(ms/864e5);$('#cd-h').textContent=Math.floor(ms/36e5)%24;$('#cd-m').textContent=Math.floor(ms/6e4)%60}
tick();setInterval(tick,30000);

/* data */
async function load(){if(!S.session)return;const q=(t,o)=>sb().from(t).select('*').order(o||'created_at',{ascending:true});
 const [pr,tk,fl,bp,rf,rm,nw]=await Promise.all([q('profiles'),q('tasks'),q('task_files'),q('black_points'),q('reflections'),q('reminders'),q('news')]);
 const bad=[pr,tk,fl,bp,rf,rm,nw].find(r=>r.error);S.err=bad?'Could not load data: '+bad.error.message:null;
 S.D={profiles:pr.data||[],tasks:tk.data||[],files:fl.data||[],pts:bp.data||[],refl:rf.data||[],rem:rm.data||[],news:nw.data||[]};
 S.me=S.D.profiles.find(p=>p.id===S.session.user.id)||null;S.loaded=true;render()}
async function run(p,okMsg){const r=await p;if(r&&r.error){toast(r.error.message.includes('row-level security')?'You don\'t have permission to do that':'Error: '+r.error.message);return false}if(okMsg)toast(okMsg);await load();return true}
const nameOf=uid=>(S.D.profiles.find(p=>p.id===uid)||{}).name||'Someone';
const isLead=()=>!!(S.me&&S.me.is_lead);
const late=t=>t.due&&t.status!=='Done'&&t.due<today();
const phaseNow=()=>{const t=today();return PLAN.find(p=>t>=p[0]&&t<=p[1])||(t<PLAN[0][0]?PLAN[0]:null)};

/* views */
const dueTxt=t=>{if(!t.due)return '';const n=diff(today(),t.due);return `<span class="${late(t)?'late':'mut'}" style="white-space:nowrap">${n===0?'today':n===1?'tomorrow':n<0?Math.abs(n)+'d late':fmt(t.due)}</span>`};
function taskRow(t,o={}){const can=isLead()||t.assignee===S.me?.name||t.assignee==='Everyone';
 const files=S.D.files.filter(f=>f.task_id===t.id).map(f=>safe(f.url)?`<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.name||'file')}</a>`:'').join(' · ');
 return `<div class="row" style="align-items:start"><button class="ck${t.status==='Done'?' on':''}" ${can?`data-done="${esc(t.id)}"`:'disabled'} aria-label="Toggle done"></button><div class="t"><div>${esc(t.title)} ${o.who!==false?`<span class="tag bl">${esc(t.assignee)}</span>`:''} ${t.status==='Doing'?'<span class="tag">doing</span>':''}</div>${t.notes?`<div class="mut">${esc(t.notes)}</div>`:''}${files?`<div class="files">${files}</div>`:''}${can&&t.status!=='Done'?`<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn sm" data-up="${esc(t.id)}">Upload work</button><button class="btn sm" data-link="${esc(t.id)}">Add link</button>${t.status!=='Doing'?`<button class="btn sm" data-doing="${esc(t.id)}">Mark doing</button>`:''}${isLead()?`<button class="btn sm bad" data-deltask="${esc(t.id)}">Delete</button>`:''}</div>`:''}</div>${dueTxt(t)}</div>`}

function mission(){const T=today(),ts=S.D.tasks,done=ts.filter(t=>t.status==='Done').length,ph=phaseNow();
 const per=ROSTER.map(n=>{const a=ts.filter(t=>t.assignee===n);return [n,a.filter(t=>t.status==='Done').length,a.length,a.filter(late).length]});
 const next=ts.filter(t=>t.status!=='Done'&&t.due).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,6);
 const feed=[];ts.forEach(t=>{if(t.done_at)feed.push([t.done_at,t.done_by||t.assignee,`finished “${t.title}”`])});S.D.files.forEach(f=>{const t=ts.find(x=>x.id===f.task_id);feed.push([f.created_at,f.by_name,`added ${f.name||'work'}${t?` to “${t.title}”`:''}`])});S.D.refl.forEach(r=>feed.push([r.created_at,nameOf(r.user_id),'wrote a reflection']));S.D.news.forEach(n=>feed.push([n.created_at,'News',`posted: ${n.title}`]));
 feed.sort((a,b)=>new Date(b[0])-new Date(a[0]));
 const news=[...S.D.news].sort((a,b)=>(b.date||'').localeCompare(a.date||''));
 return `<div class="grid">
 <div class="c12"><div class="kpis"><div class="kpi"><span class="mut">Current phase</span><span class="fn" style="font-size:20px">${esc(ph?ph[2]:'Submitted?')}</span><span class="mut">${ph?esc(fmt(ph[0])+' to '+fmt(ph[1])):''}</span></div><div class="kpi"><span class="mut">Team tasks done</span><span class="fn">${done}/${ts.length}</span><div class="bar"><i style="width:${ts.length?Math.round(done/ts.length*100):0}%"></i></div></div><div class="kpi"><span class="mut">Overdue</span><span class="fn ${ts.filter(late).length?'late':''}">${ts.filter(late).length}</span></div><div class="kpi"><span class="mut">Uploads</span><span class="fn">${S.D.files.length}</span></div><div class="kpi"><span class="mut">Reflections this week</span><span class="fn">${S.D.refl.filter(r=>Date.now()-new Date(r.created_at)<7*864e5).length}</span></div></div></div>
 <div class="c7"><section class="pan"><header><h2>Next deadlines</h2></header>${next.length?next.map(t=>taskRow(t)).join(''):'<p class="empty">No open dated tasks.</p>'}</section></div>
 <div class="c5"><section class="pan"><header><h2>Who has done what</h2></header>${per.map(([n,d,a,l])=>`<div class="row" style="display:grid;grid-template-columns:2.2em minmax(0,1fr) auto;gap:10px"><span class="av">${esc(n[0])}</span><div><div>${esc(n)} <span class="mut">${esc(ROLE[n])}</span></div><div class="bar" style="margin-top:4px"><i style="width:${a?Math.round(d/a*100):0}%"></i></div></div><span class="mut" style="white-space:nowrap">${d}/${a}${l?` · <span class="late">${l} late</span>`:''}</span></div>`).join('')}</section></div>
 <div class="c6"><section class="pan z"><header><h2>Plan</h2><span class="mut">today is highlighted</span></header><div class="plan">${PLAN.map(p=>`<div class="ph ${T>=p[0]&&T<=p[1]?'now':T>p[1]?'past':''}"><b>${esc(fmt(p[0]))}${p[1]!==p[0]?'–'+esc(fmt(p[1])):''}</b><div><strong>${esc(p[2])}</strong><div class="mut">${esc(p[3])}</div></div></div>`).join('')}</div></section></div>
 <div class="c6"><section class="pan feed"><header><h2>Recent activity</h2></header>${feed.length?feed.slice(0,10).map(([at,by,txt])=>`<div class="row"><span class="av">${esc((by||'?')[0])}</span><div class="t"><strong>${esc(by)}</strong> ${esc(txt)}<div class="mut">${esc(ago(at))}</div></div></div>`).join(''):'<p class="empty">Finished tasks, uploads and reflections show up here.</p>'}</section></div>
 <div class="c12"><section class="pan"><header><h2>Conrad news</h2>${isLead()?'<button class="btn sm" data-go="admin">Post news</button>':''}</header>${news.length?news.map(n=>`<div class="row" style="align-items:start"><span class="tag bl" style="margin-top:2px">${esc(fmt(n.date))}</span><div class="t"><strong>${esc(n.title)}</strong><div class="mut">${esc(n.body||'')}${safe(n.url)?` · <a href="${esc(n.url)}" target="_blank" rel="noopener">source</a>`:''}</div></div>${isLead()?`<button class="btn sm bad" data-delnews="${esc(n.id)}">Remove</button>`:''}</div>`).join(''):'<p class="empty">No news yet.</p>'}</section></div></div>`}

function pushPanel(){const st=pushState();return `<section class="pan z" style="margin-bottom:14px"><header><h2>Phone notifications</h2></header>${st.html}</section>`}
function pushState(){const ios=/iphone|ipad|ipod/i.test(navigator.userAgent),standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 if(!('serviceWorker' in navigator)||!('PushManager' in window)){return {html:ios&&!standalone?`<p style="margin:0">On iPhone: tap <strong>Share</strong> then <strong>Add to Home Screen</strong>, open SCOPE from your Home Screen, and come back here to turn on notifications.</p>`:`<p class="mut" style="margin:0">This browser can't receive push notifications. Try Chrome, or on iPhone add this site to your Home Screen first.</p>`}}
 if(Notification.permission==='denied')return {html:`<p class="mut" style="margin:0">Notifications are blocked. Turn them on for this site in your phone or browser settings.</p>`};
 return {html:`<p class="mut" style="margin:0 0 8px">Get new tasks, reminders, black points, news and an 8 AM summary on this device.</p><button class="btn pri" id="push-btn">${S.pushOn?'Notifications are on · test again':'Turn on notifications'}</button>`}}

function mine(){const n=S.me.name,ts=S.D.tasks.filter(t=>t.assignee===n||t.assignee==='Everyone'),open=ts.filter(t=>t.status!=='Done').sort((a,b)=>(a.due||'9').localeCompare(b.due||'9')),done=ts.filter(t=>t.status==='Done');
 const rem=S.D.rem.filter(r=>!r.done).sort((a,b)=>a.remind_at.localeCompare(b.remind_at));const due=rem.filter(r=>new Date(r.remind_at)<=new Date());
 const ref=S.D.refl.filter(r=>r.user_id===S.me.id).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));const bp=S.D.pts.filter(p=>p.member===n);
 return `${due.length?`<div class="alert"><strong>Reminder${due.length>1?'s':''}:</strong> ${due.map(r=>esc(r.text)).join(' · ')} ${due.map(r=>`<button class="btn sm" data-remdone="${esc(r.id)}">Done</button>`).join(' ')}</div>`:''}${pushPanel()}
 <div class="grid"><div class="c12"><div class="kpis"><div class="kpi"><span class="mut">Your role</span><span class="fn" style="font-size:18px">${esc(ROLE[n]||'')}</span></div><div class="kpi"><span class="mut">Open tasks</span><span class="fn">${open.length}</span></div><div class="kpi"><span class="mut">Done</span><span class="fn">${done.length}</span></div><div class="kpi"><span class="mut">Overdue</span><span class="fn ${open.filter(late).length?'late':''}">${open.filter(late).length}</span></div><div class="kpi"><span class="mut">Black points</span><span class="fn ${bp.length?'late':''}">${bp.length}</span></div></div></div>
 <div class="c7"><section class="pan"><header><h2>Your tasks</h2></header>${open.length?open.map(t=>taskRow(t,{who:t.assignee==='Everyone'})).join(''):'<p class="empty">Nothing open.</p>'}${done.length?`<details style="margin-top:10px"><summary class="mut">Done · ${done.length}</summary>${done.map(t=>taskRow(t,{who:false})).join('')}</details>`:''}</section></div>
 <div class="c5"><section class="pan"><header><h2>Reminders</h2></header><form class="f" id="remf"><input id="rem-t" placeholder="Remind me to…" required><div class="two"><input id="rem-w" type="datetime-local" required aria-label="When"><button class="btn pri">Add reminder</button></div></form>${rem.map(r=>`<div class="row"><span class="t">${esc(r.text)}<div class="mut">${esc(new Date(r.remind_at).toLocaleString(undefined,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))}${r.sent?' · sent':''}</div></span><button class="btn sm" data-remdone="${esc(r.id)}">Done</button></div>`).join('')}</section>
 ${bp.length?`<section class="pan" style="margin-top:14px"><header><h2>Black points</h2></header>${bp.map(p=>`<div class="row"><span class="t">${esc(p.reason)}</span><span class="mut">${esc(ago(p.created_at))}</span></div>`).join('')}</section>`:''}</div>
 <div class="c12"><section class="pan"><header><h2>Reflection</h2><span class="mut">What did you do, what's blocking you, what's next?</span></header><form class="f" id="reff"><div class="two"><label>What I did<textarea id="rf-did" required></textarea></label><label>Blockers & what's next<textarea id="rf-next"></textarea></label></div><div><button class="btn pri">Save reflection</button></div></form>${ref.slice(0,8).map(r=>`<div class="note" style="margin-top:10px"><span class="mut">${esc(new Date(r.created_at).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'}))}</span>\n${esc(r.did)}${r.next?'\n→ '+esc(r.next):''}</div>`).join('')}</section></div></div>`}

function admin(){const ts=S.D.tasks;
 const rows=ROSTER.map(n=>{const a=ts.filter(t=>t.assignee===n),p=S.D.profiles.find(x=>x.name===n);const rf=S.D.refl.filter(r=>p&&r.user_id===p.id);const times=[...a.map(t=>t.done_at),...S.D.files.filter(f=>f.by_name===n).map(f=>f.created_at),...rf.map(r=>r.created_at)].filter(Boolean).map(t=>+new Date(t));return {n,p,open:a.filter(t=>t.status!=='Done').length,done:a.filter(t=>t.status==='Done').length,late:a.filter(late).length,refl:rf.length,bp:S.D.pts.filter(x=>x.member===n).length,last:times.length?Math.max(...times):0}});
 return `<div class="grid"><div class="c12"><section class="pan"><header><h2>Team overview</h2><span class="mut">Visible to leads only</span></header><div class="scroll"><table class="tbl stack"><thead><tr><th>Member</th><th class="n">Open</th><th class="n">Done</th><th class="n">Late</th><th class="n">Reflections</th><th class="n">Black pts</th><th>Last activity</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr><td data-l="Member"><strong>${esc(r.n)}</strong> ${r.p?(r.p.is_lead?'<span class="tag bl">lead</span>':''):'<span class="tag">not joined</span>'}</td><td class="n" data-l="Open">${r.open}</td><td class="n" data-l="Done">${r.done}</td><td class="n ${r.late?'late':''}" data-l="Late">${r.late}</td><td class="n" data-l="Reflections">${r.refl}</td><td class="n ${r.bp?'late':''}" data-l="Black pts">${r.bp}</td><td data-l="Last activity">${r.last?esc(ago(r.last)):'<span class="mut">none</span>'}</td><td data-l=""><button class="btn sm" data-bp="${esc(r.n)}">+ Black point</button>${r.p&&!r.p.is_lead?` <button class="btn sm" data-lead="${esc(r.p.id)}">Make lead</button>`:''}</td></tr>`).join('')}</tbody></table></div></section></div>
 <div class="c6"><section class="pan"><header><h2>Assign a task</h2></header><form class="f" id="taskf"><input id="tk-t" placeholder="Task" required><div class="two"><select id="tk-w" aria-label="Assign to">${[...ROSTER,'Everyone'].map(n=>`<option>${esc(n)}</option>`).join('')}</select><input id="tk-d" type="date" aria-label="Due date"></div><textarea id="tk-n" placeholder="Details (optional)" style="min-height:60px"></textarea><div><button class="btn pri">Assign</button></div></form></section></div>
 <div class="c6"><section class="pan"><header><h2>Post Conrad news</h2></header><form class="f" id="newsf"><input id="nw-t" placeholder="Headline" required><div class="two"><input id="nw-d" type="date" aria-label="Date"><input id="nw-u" type="url" placeholder="https:// source link"></div><textarea id="nw-b" placeholder="Details" style="min-height:60px"></textarea><div><button class="btn pri">Post</button></div></form></section></div>
 <div class="c6"><section class="pan"><header><h2>Black points log</h2></header>${S.D.pts.length?[...S.D.pts].reverse().map(p=>`<div class="row"><span class="t"><strong>${esc(p.member)}</strong> · ${esc(p.reason)}<div class="mut">by ${esc(nameOf(p.given_by))} · ${esc(ago(p.created_at))}</div></span><button class="btn sm" data-delbp="${esc(p.id)}">Remove</button></div>`).join(''):'<p class="empty">No black points given.</p>'}</section></div>
 <div class="c6"><section class="pan"><header><h2>All reflections</h2></header>${S.D.refl.length?[...S.D.refl].reverse().slice(0,20).map(r=>`<div class="note"><strong>${esc(nameOf(r.user_id))}</strong> <span class="mut">${esc(ago(r.created_at))}</span>\n${esc(r.did)}${r.next?'\n→ '+esc(r.next):''}</div>`).join(''):'<p class="empty">No reflections yet.</p>'}</section></div>
 <div class="c12"><section class="pan"><header><h2>All tasks</h2></header>${ts.length?[...ts].sort((a,b)=>(a.status==='Done')-(b.status==='Done')||(a.due||'9').localeCompare(b.due||'9')).map(t=>taskRow(t)).join(''):'<p class="empty">No tasks.</p>'}</section></div></div>`}

function authView(){const up=S.authMode==='up';return `<section class="pan" style="max-width:440px"><header><h2>${up?'Create your account':'Sign in'}</h2></header><form class="f" id="authf"><label>Email<input id="au-e" type="email" autocomplete="email" required></label><label>Password<input id="au-p" type="password" autocomplete="${up?'new-password':'current-password'}" minlength="8" required></label><button class="btn pri">${up?'Create account':'Sign in'}</button></form><p class="mut">${up?'Already have an account?':'New to the team?'} <button class="btn sm" id="au-sw">${up?'Sign in':'Create an account'}</button></p></section>`}
function joinView(){const taken=new Set(S.D.profiles.map(p=>p.name));return `<section class="pan" style="max-width:520px"><header><h2>Who are you?</h2></header><p class="mut">Pick your name once. Your tasks and reflections are linked to it.</p>${ROSTER.map(n=>`<div class="row"><span class="av">${esc(n[0])}</span><span class="t">${esc(n)} <span class="mut">${esc(ROLE[n])}</span></span>${taken.has(n)?'<span class="mut">taken</span>':`<button class="btn pri" data-join="${esc(n)}">That's me</button>`}</div>`).join('')}</section>`}

function render(){
 const tabs=S.me?[['mission','Mission board'],['mine','My dashboard'],...(isLead()?[['admin','Leads overview']]:[])]:[];
 if(tabs.length&&!tabs.some(t=>t[0]===S.tab))S.tab='mission';
 $('#tabs').innerHTML=tabs.map(([k,l])=>`<button class="tab${S.tab===k?' on':''}" data-go="${k}">${l}</button>`).join('')+(S.session?`<span class="who">${esc(S.me?S.me.name+(isLead()?' · lead':''):S.session.user.email)} <button class="btn sm" id="out-btn">Sign out</button></span>`:'');
 const st=$('#status');st.className=S.err?'status':'';st.textContent=S.err||'';
 const y=window.scrollY;
 $('#app').innerHTML=!S.sb?'<p class="mut">This copy isn\'t connected to a database yet.</p>':!S.session?authView():!S.loaded?'<p class="mut">Loading…</p>':!S.me?joinView():S.tab==='mine'?mine():S.tab==='admin'?admin():mission();
 if(S.keep){window.scrollTo(0,y);S.keep=false}}

/* push */
const b64=s=>{const p='='.repeat((4-s.length%4)%4),r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))};
async function enablePush(){try{const reg=await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;const perm=await Notification.requestPermission();if(perm!=='granted'){toast('Notifications not allowed');render();return}
 let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(C.VAPID_PUBLIC)});const j=sub.toJSON();
 const r=await sb().from('push_subs').upsert({user_id:S.session.user.id,endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth},{onConflict:'endpoint'});if(r.error){toast('Could not save: '+r.error.message);return}
 S.pushOn=true;reg.showNotification('SCOPE notifications are on',{body:'You\'ll get tasks, reminders and an 8 AM summary here.',icon:'icon-192.png'});render()}catch(e){toast('Could not turn on notifications: '+(e.message||e))}}
async function checkPush(){try{if(!('serviceWorker' in navigator))return;const reg=await navigator.serviceWorker.getRegistration();const sub=reg&&await reg.pushManager.getSubscription();S.pushOn=!!sub&&Notification.permission==='granted';render()}catch(e){}}

/* events */
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.go){S.tab=d.go;location.hash=d.go;render();scrollTo(0,0);return}
 if(b.id==='au-sw'){S.authMode=S.authMode==='up'?'in':'up';render();return}
 if(b.id==='out-btn'){await sb().auth.signOut();return}
 if(b.id==='push-btn'){enablePush();return}
 if(d.join){await run(sb().from('profiles').insert({id:S.session.user.id,name:d.join}),'Welcome, '+d.join);return}
 if(d.done){const t=S.D.tasks.find(x=>x.id===d.done);if(!t)return;const on=t.status!=='Done';S.keep=true;await run(sb().from('tasks').update({status:on?'Done':'To do',done_at:on?new Date().toISOString():null,done_by:on?S.me.name:null}).eq('id',t.id));return}
 if(d.doing){S.keep=true;await run(sb().from('tasks').update({status:'Doing'}).eq('id',d.doing));return}
 if(d.deltask){if(b.dataset.sure){await run(sb().from('tasks').delete().eq('id',d.deltask),'Task deleted')}else{b.dataset.sure='1';b.textContent='Tap again to delete'}return}
 if(d.link){b.outerHTML=`<form class="f" data-linkf="${esc(d.link)}" style="display:flex;gap:6px;flex:1 1 100%"><input type="url" placeholder="https:// link to your work" required style="flex:1"><button class="btn sm pri">Save</button></form>`;return}
 if(d.up){const inp=document.createElement('input');inp.type='file';inp.onchange=async()=>{const f=inp.files[0];if(!f)return;if(f.size>50*1024*1024){toast('Max 50 MB. Use a Drive link for bigger files.');return}toast('Uploading '+f.name+'…');const path=`${d.up}/${Date.now()}-${f.name.replace(/[^\w.\-]+/g,'_')}`;const up=await sb().storage.from('work').upload(path,f);if(up.error){toast('Upload failed: '+up.error.message);return}const url=sb().storage.from('work').getPublicUrl(path).data.publicUrl;await run(sb().from('task_files').insert({task_id:d.up,name:f.name,url,by_name:S.me.name}),'Uploaded')};inp.click();return}
 if(d.remdone){S.keep=true;await run(sb().from('reminders').update({done:true}).eq('id',d.remdone));return}
 if(d.bp){const td=b.closest('td');const inp=td.querySelector('input');if(!inp){b.insertAdjacentHTML('beforebegin','<input placeholder="Reason" style="border:1px solid var(--line);border-radius:6px;min-height:30px;padding:0 6px;font-size:16px;width:10em"> ');b.textContent='Give point';td.querySelector('input').focus();return}if(!inp.value.trim()){inp.focus();return}await run(sb().from('black_points').insert({member:d.bp,reason:inp.value.trim()}),'Black point given to '+d.bp);return}
 if(d.lead){await run(sb().from('profiles').update({is_lead:true}).eq('id',d.lead),'Made lead');return}
 if(d.delbp){await run(sb().from('black_points').delete().eq('id',d.delbp));return}
 if(d.delnews){await run(sb().from('news').delete().eq('id',d.delnews));return}});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,v=s=>$(s).value.trim();
 if(f.id==='authf'){const em=v('#au-e'),pw=$('#au-p').value;const r=S.authMode==='up'?await sb().auth.signUp({email:em,password:pw}):await sb().auth.signInWithPassword({email:em,password:pw});if(r.error)toast(r.error.message);else if(S.authMode==='up'&&!r.data.session)toast('Check your email to confirm, then sign in');return}
 if(f.id==='remf'){await run(sb().from('reminders').insert({text:v('#rem-t'),remind_at:new Date($('#rem-w').value).toISOString()}),'Reminder set. You\'ll get a notification when it\'s due.')}
 if(f.id==='reff'){await run(sb().from('reflections').insert({did:v('#rf-did'),next:v('#rf-next')||null}),'Reflection saved')}
 if(f.id==='taskf'){await run(sb().from('tasks').insert({title:v('#tk-t'),assignee:$('#tk-w').value,due:$('#tk-d').value||null,notes:v('#tk-n')||null}),'Task assigned. They\'ll be notified.')}
 if(f.id==='newsf'){await run(sb().from('news').insert({title:v('#nw-t'),date:$('#nw-d').value||today(),url:v('#nw-u')||null,body:v('#nw-b')||null}),'Posted')}
 if(f.dataset.linkf){const u=f.querySelector('input').value.trim();if(!safe(u)){toast('Use an https:// link');return}await run(sb().from('task_files').insert({task_id:f.dataset.linkf,name:'Link',url:u,by_name:S.me.name}),'Link added')}});
window.addEventListener('hashchange',()=>{S.tab=location.hash.slice(1)||'mission';render()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
setInterval(()=>{if(!document.hidden)load()},60000);

/* boot */
if(window.supabase&&C.SUPABASE_URL&&!C.SUPABASE_URL.startsWith('__')){
 S.sb=window.supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY);
 S.sb.auth.onAuthStateChange((_e,session)=>{S.session=session;S.loaded=false;S.me=null;render();if(session){load();checkPush()}});
}
render();
}
