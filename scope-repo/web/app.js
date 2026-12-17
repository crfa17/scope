{
const C=window.SCOPE_CONFIG||{};
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2=n=>String(n).padStart(2,'0');
const ds=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const today=()=>ds(new Date());
const pd=s=>new Date(s+'T00:00');
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ds(d)};
const diff=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const fmt=s=>s?pd(s).toLocaleDateString(undefined,{day:'numeric',month:'short'}):'';
const ago=t=>{const m=Math.round((Date.now()-new Date(t))/6e4);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
const safe=u=>/^https:\/\//i.test(u||'')?u:'';
const pct=(a,b)=>b?Math.round(a/b*100):0;
const DEADLINE=Date.UTC(2027,0,8,5,59,0);
const ROSTER=['Chris','Ethan','Pranav','Ayush'];
const ROLE={Chris:'Software development, CAD support',Ethan:'Algorithm development',Pranav:'Data & validation, CAD lead',Ayush:'Business & brief'};
const ROLE_SHORT={Chris:'Software',Ethan:'Algorithm',Pranav:'Data & CAD',Ayush:'Business'};
const PLAN=[['2026-12-16','2026-12-17','Scope freeze','MVP, roles and testing method written down'],['2026-12-18','2026-12-22','Core development','Working pipeline, test set ready, interviews done'],['2026-12-23','2026-12-25','Prototype completion','Dashboard, evaluation system, baseline. Feature freeze 25 Dec'],['2026-12-26','2026-12-28','Validation','Experiments, graphs, failure analysis'],['2026-12-29','2027-01-02','Submission production','Brief, website, script, recordings. Brief to coach by 2 Jan'],['2027-01-03','2027-01-04','Finalisation','Video edited, all materials final'],['2027-01-05','2027-01-06','Buffer','Coach feedback applied, upload by 6 Jan'],['2027-01-07','2027-01-07','Deadline day','Emergency only']];
const ICON={chat:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H9l-4.2 3.6c-.3.3-.8 0-.8-.4z"/><path d="M8 8.5h8M8 12h5"/>',today:'<path d="M4 6h16M4 12h10M4 18h7" stroke-linecap="round"/>',team:'<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6M15 14.6c2.4-.3 4.6 1 5.4 4.4" stroke-linecap="round"/>',news:'<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 9h8M8 13h8M8 17h5" stroke-linecap="round"/>',leads:'<path d="M12 3l7 3v5c0 4.4-3 8-7 10-4-2-7-5.6-7-10V6l7-3z" stroke-linejoin="round"/><path d="M9 12l2 2 4-4" stroke-linecap="round" stroke-linejoin="round"/>'};
const ico=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${ICON[k]}</svg>`;

const S={sb:null,session:null,me:null,tab:location.hash.slice(1)||'today',D:{profiles:[],tasks:[],files:[],pts:[],refl:[],rem:[],news:[]},loaded:false,err:null,authMode:'in',fWho:'',fStatus:'open',col:(()=>{try{return JSON.parse(localStorage.getItem('scope-col')||'{}')}catch(e){return {}}})()};
const saveCol=()=>{try{localStorage.setItem('scope-col',JSON.stringify(S.col))}catch(e){}};
const colOpen=(k,def)=>S.col[k]==null?def:!!S.col[k];
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const sb=()=>S.sb;
function toast(m){document.querySelectorAll('.toast').forEach(x=>x.remove());const e=document.createElement('div');e.className='toast';e.setAttribute('role','status');e.textContent=m;document.body.appendChild(e);setTimeout(()=>e.classList.add('out'),4300);setTimeout(()=>e.remove(),4550)}
const left=()=>{const ms=Math.max(0,DEADLINE-Date.now());return {d:Math.floor(ms/864e5),h:Math.floor(ms/36e5)%24,m:Math.floor(ms/6e4)%60}};

/* data */
async function load(){if(!S.session)return;const q=(t)=>sb().from(t).select('*').order('created_at',{ascending:true});
 const res=await Promise.all(['profiles','tasks','task_files','black_points','reflections','reminders','news'].map(q));
 const bad=res.find(r=>r.error);S.err=bad?bad.error.message:null;
 const [pr,tk,fl,bp,rf,rm,nw]=res.map(r=>r.data||[]);
 S.D={profiles:pr,tasks:tk,files:fl,pts:bp,refl:rf,rem:rm,news:nw,web:(S.D&&S.D.web)||[]};
 loadPosts();watchPosts();
 sb().from('web_news').select('*').order('published_at',{ascending:false,nullsFirst:false}).limit(150).then(r=>{if(r.data){S.D.web=r.data;if(S.tab==='news')render()}});
 S.me=pr.find(p=>p.id===S.session.user.id)||null;S.loaded=true;render()}
async function run(p,okMsg){const r=await p;if(r&&r.error){toast(r.error.message.includes('row-level security')?'You don\'t have permission to do that':'Something went wrong: '+r.error.message);return false}if(okMsg)toast(okMsg);S.keep=true;await load();return true}
const nameOf=uid=>(S.D.profiles.find(p=>p.id===uid)||{}).name||'Someone';
const isLead=()=>!!(S.me&&S.me.is_lead);
const late=t=>t.due&&t.status!=='Done'&&t.due<today();
const phaseIdx=()=>{const t=today();const i=PLAN.findIndex(p=>t>=p[0]&&t<=p[1]);return i>=0?i:(t<PLAN[0][0]?0:-1)};
const mineTasks=()=>S.D.tasks.filter(t=>t.assignee===S.me.name||t.assignee==='Everyone');

/* pieces */
function dueTxt(t){if(!t.due)return '';const n=diff(today(),t.due);const s=n===0?'Due today':n===1?'Due tomorrow':n<0?`${Math.abs(n)}d overdue`:`Due ${fmt(t.due)}`;return `<span class="num ${late(t)?'late':''}">${s}</span>`}
function taskRow(t,o={}){const can=canEdit(t);const done=t.status==='Done';
 const nf=S.D.files.filter(f=>f.task_id===t.id).length;
 const meta=[o.who!==false||t.assignee==='Everyone'?`<span class="chip ${t.assignee==='Everyone'?'':'acc'}">${esc(t.assignee)}</span>`:'',t.status==='Doing'?'<span class="chip doing">In progress</span>':'',done?(t.done_by?`Done by ${esc(t.done_by)}`:'Done'):dueTxt(t),nf?`<span>${nf} attachment${nf>1?'s':''}</span>`:''].filter(Boolean).join('');
 return `<div class="task${done?' done':''}${S.just===t.id?' chg':''}"><button class="ck${done?' on':''}" ${can?`data-done="${esc(t.id)}"`:'disabled'} aria-label="${done?'Mark not done':'Mark done'}: ${esc(t.title)}"></button><div class="b"><button class="ti" data-open="${esc(t.id)}">${esc(t.title)}</button>${meta?`<div class="meta">${meta}</div>`:''}</div>${can&&!o.compact?`<button class="kb" data-tmenu="${esc(t.id)}" aria-label="More actions for ${esc(t.title)}" aria-haspopup="menu"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></button>`:''}</div>`}
const canEdit=t=>isLead()||t.assignee===S.me?.name||t.assignee==='Everyone';
const GROUPS=['Overdue','This week','Later','Completed'];
function grouped(list,o,key){key=key||'me';const T=today(),wk=addD(T,7),byDue=(x,y)=>(x.due||'9').localeCompare(y.due||'9')||String(x.created_at).localeCompare(String(y.created_at));
 const open=list.filter(t=>t.status!=='Done').sort(byDue),done=list.filter(t=>t.status==='Done').sort((x,y)=>(x.done_at||'').localeCompare(y.done_at||''));
 const od=open.filter(late),wkL=open.filter(t=>!late(t)&&t.due&&t.due<=wk),lt=open.filter(t=>!t.due||t.due>wk);
 if(!list.length)return '<div class="empty sm">No tasks.</div>';
 const G=[['Overdue',od,true,'bad'],['This week',wkL,true],['Later',lt,!od.length&&!wkL.length],['Completed',done,false]].filter(g=>g[1].length);
 return (open.length?'':'<div class="empty sm">All caught up.</div>')+G.map(([l,a2,def,c])=>{const k=key+':'+l;return `<details class="grpd${c?' '+c:''}" data-ck="${esc(k)}"${colOpen(k,def)?' open':''}><summary><span>${l}</span><span class="cnt num">${a2.length}</span></summary><div class="gb">${a2.map(t=>taskRow(t,o)).join('')}</div></details>`}).join('')}
const kpi=(l,v,d,cls)=>`<div class="kpi ${cls||''}"><div class="l">${l}</div><div class="v num ${typeof v==='string'&&v.length>6?'small':''}">${v}</div>${d?`<div class="d">${d}</div>`:''}</div>`;

/* pages */
function pageToday(){const n=S.me.name,ts=mineTasks(),open=ts.filter(t=>t.status!=='Done'),T=today();
 const rem=S.D.rem.filter(r=>!r.done).sort((a,b)=>a.remind_at.localeCompare(b.remind_at));const due=rem.filter(r=>new Date(r.remind_at)<=new Date());
 const ref=S.D.refl.filter(r=>r.user_id===S.me.id).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));const bp=S.D.pts.filter(p=>p.member===n);
 const wrote=ref[0]&&ref[0].created_at.slice(0,10)===T;
 return `${due.map(r=>`<div class="banner bad"><div class="b"><strong>Reminder</strong> · ${esc(r.text)}</div><button class="btn sm" data-remdone="${esc(r.id)}">Dismiss</button></div>`).join('')}${pushBanner()}
 <div class="kpis">${kpi('Overdue',open.filter(late).length,'',open.filter(late).length?'alert':'')}${kpi('Due this week',open.filter(t=>t.due&&t.due>=T&&t.due<=addD(T,7)).length)}${kpi('Done',`${ts.length-open.length}<span class="mut" style="font-size:15px;font-weight:500"> / ${ts.length}</span>`,`<div class="bar ok" style="margin-top:8px"><i data-k="mine" style="width:${pct(ts.length-open.length,ts.length)}%"></i></div>`)}${kpi('Black points',bp.length,bp.length?esc(bp[bp.length-1].reason):'None. Keep it that way.',bp.length?'alert':'')}</div>
 <div class="grid"><section class="card s7"><header><h2>Your tasks</h2><span class="hint">${esc(ROLE[n]||'')}</span></header>${grouped(ts,{who:false},'me')}</section>
 <div class="s5" style="display:grid;gap:16px;align-content:start">
 <section class="card"><header><h2>Reminders</h2></header><form class="f" id="remf"><input id="rem-t" placeholder="Remind me to…" required aria-label="Reminder"><div class="two"><input id="rem-w" type="datetime-local" required aria-label="When" value="${(()=>{const d=new Date(Date.now()+36e5);d.setMinutes(0,0,0);return ds(d)+'T'+p2(d.getHours())+':00'})()}"><button class="btn">Add reminder</button></div></form>${rem.length?rem.map(r=>`<div class="li"><div class="b">${esc(r.text)}<div class="mut num">${esc(new Date(r.remind_at).toLocaleString(undefined,{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))}${r.sent?' · sent':''}</div></div><button class="btn ghost sm" data-remdone="${esc(r.id)}">Done</button></div>`).join(''):'<div class="empty">No reminders set.</div>'}</section>
 <section class="card"><header><h2>Daily reflection</h2>${wrote?'<span class="chip ok">Done today</span>':''}</header><form class="f" id="reff"><label>What did you do?<textarea id="rf-did" required></textarea></label><label>What's blocking you, and what's next?<textarea id="rf-next" style="min-height:60px"></textarea></label><div><button class="btn pri">Save reflection</button></div></form>${ref.length?`<details class="more"><summary>Your past reflections (${ref.length})</summary>${ref.slice(0,10).map(r=>`<div class="note"><span class="mut">${esc(new Date(r.created_at).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'}))}</span>\n${esc(r.did)}${r.next?'\n→ '+esc(r.next):''}</div>`).join('')}</details>`:''}</section>
 ${bp.length?`<section class="card"><header><h2>Black points</h2></header>${bp.map(p=>`<div class="li"><div class="b">${esc(p.reason)}</div><span class="mut">${esc(ago(p.created_at))}</span></div>`).join('')}</section>`:''}</div></div>`}

function activity(ts){const ev=[];ts.forEach(t=>{if(t.done_at)ev.push({at:t.done_at,by:t.done_by||t.assignee,k:'done',t:t.title})});S.D.files.forEach(f=>ev.push({at:f.created_at,by:f.by_name,k:f.name==='Link'?'link':'file',t:(ts.find(x=>x.id===f.task_id)||{}).title}));S.D.refl.forEach(r=>ev.push({at:r.created_at,by:nameOf(r.user_id),k:'refl'}));
 ev.sort((a,b)=>new Date(b.at)-new Date(a.at));const out=[];
 for(const e of ev){const p=out[out.length-1],day=String(e.at).slice(0,10);if(p&&p.by===e.by&&p.k===e.k&&p.day===day){p.n++;if(e.t&&!p.ts.includes(e.t))p.ts.push(e.t);continue}out.push({...e,day,n:1,ts:e.t?[e.t]:[]})}
 const W={done:['finished','task','tasks'],file:['uploaded','file','files'],link:['added','link','links'],refl:['wrote','reflection','reflections']};
 return out.map(e=>{const [v,one,many]=W[e.k];const txt=e.n>1?`${v} ${e.n} ${many}`:(e.k==='refl'?'wrote a reflection':e.k==='done'?`finished “${e.ts[0]}”`:`${v} a ${one}${e.ts[0]?` to “${e.ts[0]}”`:''}`);const sub=e.n>1&&e.ts.length?e.ts.slice(0,2).join(', ')+(e.ts.length>2?` and ${e.ts.length-2} more`:''):'';return {at:e.at,by:e.by,txt,sub}})}
function pageTeam(){const T=today(),ts=S.D.tasks,done=ts.filter(t=>t.status==='Done').length,pi=phaseIdx(),ph=PLAN[pi];
 const per=ROSTER.map(n=>{const a=ts.filter(t=>t.assignee===n);return {n,d:a.filter(t=>t.status==='Done').length,a:a.length,l:a.filter(late).length,joined:S.D.profiles.some(p=>p.name===n)}});
 const next=ts.filter(t=>t.status!=='Done'&&t.due).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,6);
 const feed=activity(ts);
 const L=left(),overdue=ts.filter(late).length;
 return `<div class="kpis">${kpi('Days to submission',L.d,'Upload by 6 Jan')}${kpi('Current phase',esc(ph?ph[2]:'Submitted'),ph?esc(fmt(ph[0])+(ph[1]!==ph[0]?' to '+fmt(ph[1]):'')):'')}${kpi('Team progress',pct(done,ts.length)+'%',`${done} of ${ts.length} tasks done`)}${kpi('Overdue tasks',overdue,'',overdue?'alert':'')}</div>
 <div class="grid"><div class="s7 col"><section class="card"><header><h2>Who's done what</h2></header><div class="scroll"><table class="tbl stack"><thead><tr><th>Member</th><th>Progress</th><th class="n">Done</th><th class="n">Overdue</th></tr></thead><tbody>${per.map(r=>`<tr><td data-l="Member"><div style="display:flex;gap:10px;align-items:center"><span class="av">${esc(r.n[0])}</span><div><div style="font-weight:500">${esc(r.n)}</div><div class="mut">${r.joined?esc(ROLE[r.n]):'Hasn\'t joined yet'}</div></div></div></td><td data-l="Progress" style="width:30%"><div class="bar"><i data-k="m-${esc(r.n)}" style="width:${pct(r.d,r.a)}%"></i></div></td><td class="n" data-l="Done">${r.d}/${r.a}</td><td class="n ${r.l?'late':''}" data-l="Overdue">${r.l}</td></tr>`).join('')}</tbody></table></div></section>
 <section class="card"><header><h2>Next deadlines</h2></header>${next.length?next.map(t=>taskRow(t)).join(''):'<div class="empty sm">No open dated tasks.</div>'}</section></div>
 <div class="s5 col"><section class="card"><header><h2>Plan</h2></header><div class="plan">${PLAN.map((p,i)=>`<div class="ph ${i===pi?'now':T>p[1]?'past':''}"><span class="dot"></span><strong>${esc(p[2])}</strong><span class="dt num">${esc(fmt(p[0]))}${p[1]!==p[0]?' – '+esc(fmt(p[1])):''}</span>${i===pi?`<div class="desc">${esc(p[3])}</div>`:''}</div>`).join('')}</div></section>
 <section class="card"><header><h2>Recent activity</h2></header>${feed.length?feed.slice(0,7).map(e=>`<div class="li"><span class="av">${esc((e.by||'?')[0])}</span><div class="b"><strong style="font-weight:600">${esc(e.by)}</strong> ${esc(e.txt)}${e.sub?`<div class="mut ell">${esc(e.sub)}</div>`:''}<div class="mut">${esc(ago(e.at))}</div></div></div>`).join(''):'<div class="empty sm">No activity yet.</div>'}</section><section class="card" id="chatcard">${chatCard()}</section></div></div>
 <section class="card" style="margin-top:16px"><header><h2>Everyone's tasks</h2><div class="hbtns"><button class="btn ghost sm" data-xall="1">Expand all</button><button class="btn ghost sm" data-xall="0">Collapse all</button></div></header><div class="people">${[...ROSTER,'Everyone'].map(n=>{const a=ts.filter(t=>t.assignee===n),d=a.filter(t=>t.status==='Done').length;return `<details class="person" data-ck="p:${esc(n)}"${colOpen('p:'+n,true)?' open':''}><summary><span class="av">${esc(n==='Everyone'?'★':n[0])}</span><span class="b"><b>${n==='Everyone'?'Whole team':esc(n)}</b><span class="mut ell">${n==='Everyone'?'Shared tasks':esc(ROLE[n]||'')}</span></span><span class="mut num">${d}/${a.length}</span><span class="bar ok"><i data-k="p-${esc(n)}" style="width:${pct(d,a.length)}%"></i></span></summary>${grouped(a,{who:false,compact:true},'p:'+n)}</details>`}).join('')}</div></section>`}

function thumb(n,cls){return safe(n.image_url)?`<img class="${cls}" src="${esc(n.image_url)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:this.className+' ph'}))">`:`<div class="${cls} ph" aria-hidden="true"></div>`}
const EVENTS=[['2027-01-06','Team upload target','Brief, video and site in'],['2027-01-07','Innovation Stage closes','11:59 PM CT'],['2027-02-26','Finalists announced','Livestream'],['2027-04-21','Innovation Summit','21 to 24 Apr, Space Center Houston']];
function events(){const now=Date.now(),up=EVENTS.filter(e=>new Date(e[0]+'T23:59:59Z')>=now);if(!up.length)return '';
 return `<aside class="card evs"><h2>Upcoming</h2>${up.map(e=>{const d=new Date(e[0]+'T12:00:00Z'),n=Math.ceil((d-now)/864e5);return `<div class="ev"><div class="evd"><b class="num">${d.getUTCDate()}</b><span>${d.toLocaleString('en',{month:'short',timeZone:'UTC'})}</span></div><div><strong>${esc(e[1])}</strong><span>${esc(e[2])}</span></div><em class="num">${n<=0?'Today':n+'d'}</em></div>`}).join('')}</aside>`}
const WEB_T=['All','Drone inspection','Gulf & energy','Competition','Student teams','Tech'];
function wago(t){if(!t)return '';const m=(Date.now()-new Date(t))/6e4;return m<60?Math.max(1,Math.round(m))+'m ago':m<1440?Math.round(m/60)+'h ago':m<2880?'Yesterday':fmt(String(t).slice(0,10))}
const WICO={'Drone inspection':'<path d="M12 10v4M9 12h6"/><circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="m7 8 3 3m4 0 3-3M7 16l3-3m4 0 3 3"/>','Gulf & energy':'<path d="M3 20h18M6 20V9l4-3v14M14 20v-8l4-2v10"/><path d="M10 10h4"/>','Competition':'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>','Student teams':'<circle cx="9" cy="8" r="3"/><path d="M3 19a6 6 0 0 1 12 0M16 5.5a3 3 0 0 1 0 5.5M18 19a6 6 0 0 0-2.5-4.8"/>','Tech':'<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 10h4v4h-4zM9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>'};
const wIcon=t=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${WICO[t]||WICO.Tech}</svg>`;
function wList(){const all=S.D.web||[],f=S.wf||'All',tg=S.wt||'',q=(S.wq||'').trim().toLowerCase(),n=S.wn||12,rel=(S.ws||'rel')==='rel';
 let list=all.filter(x=>(f==='All'||x.topic===f)&&(!tg||(x.tags||[]).includes(tg))&&(!q||[x.title,x.summary,x.source,...(x.tags||[])].join(' ').toLowerCase().includes(q)));
 list=list.slice().sort((x,y)=>(rel?(y.score||0)-(x.score||0):0)||new Date(y.published_at||0)-new Date(x.published_at||0));
 if(!list.length)return `<div class="empty sm">No articles match${q?` “${esc(S.wq)}”`:''}.</div>`;
 return list.slice(0,n).map(x=>`<article class="wrow"><a class="wpic" href="${esc(x.url)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">${safe(x.image_url)?`<img class="wimg" src="${esc(x.image_url)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'wimg ph'}))">`:`<div class="wimg ph">${wIcon(x.topic)}</div>`}</a><div><div class="kick"><span>${esc(x.source||'News')}</span><span>· ${esc(wago(x.published_at))}</span>${(x.score||0)>=16?'<span class="wtop">Top match</span>':''}</div><h3><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a></h3>${x.summary?`<p>${esc(x.summary)}</p>`:''}${(x.tags||[]).length?`<div class="wtags">${x.tags.slice(0,4).map(t=>`<button class="wtag${t===tg?' on':''}" data-wtag="${esc(t)}">${esc(t)}</button>`).join('')}</div>`:''}</div></article>`).join('')
  +(list.length>n?`<button class="btn ghost wmore" data-wmore>Show more (${list.length-n})</button>`:'')}
function webFeed(){const all=S.D.web||[];if(!all.length)return '';const f=S.wf||'All',tg=S.wt||'',rel=(S.ws||'rel')==='rel';
 return `<section class="web"><div class="webh"><h2>From around the web</h2><span class="mut">Updates every 3 hours</span></div>
 <div class="wbar"><label class="wsearch"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="wq" type="search" placeholder="Search articles" value="${esc(S.wq||'')}" aria-label="Search articles" autocomplete="off"></label>
 <div class="wsort" role="group" aria-label="Sort"><button class="${rel?'on':''}" data-ws="rel" aria-pressed="${rel}">Most relevant</button><button class="${rel?'':'on'}" data-ws="new" aria-pressed="${!rel}">Newest</button></div></div>
 <div class="wchips" role="tablist">${WEB_T.map(t=>`<button class="wchip${t===f?' on':''}" role="tab" aria-selected="${t===f}" data-wf="${esc(t)}">${esc(t)}</button>`).join('')}${tg?`<button class="wchip tagon" data-wtag="${esc(tg)}" aria-label="Remove tag filter ${esc(tg)}"># ${esc(tg)} <span aria-hidden="true">×</span></button>`:''}</div>
 <div id="wlist">${wList()}</div></section>`}
function pageNews(){const news=[...S.D.news].sort((a,b)=>(b.date||'').localeCompare(a.date||'')||new Date(b.created_at)-new Date(a.created_at));
 const tools=n=>isLead()?`<button class="kb nkb" data-nmenu="${esc(n.id)}" aria-label="News options">⋯</button>`:'';
 const link=n=>safe(n.url)?`<a class="nlink" href="${esc(n.url)}" target="_blank" rel="noopener">View official announcement <span aria-hidden="true">↗</span></a>`:'';
 if(!news.length)return `${isLead()?'<div class="ntop"><button class="btn pri" data-newnews>Post news</button></div>':''}<div class="card"><div class="empty"><strong>No news yet</strong>Competition updates will appear here.</div></div>${webFeed()}`;
 const [f,...rest]=news;
 return `<div class="feed">${isLead()?'<div class="ntop"><span></span><button class="btn pri" data-newnews>Post news</button></div>':''}
 <div class="ftop"><article class="feat"><div class="fwrap">${thumb(f,'fimg')}${/spacecenter\.org/.test(f.image_url||'')?'<span class="credit">Photo: Space Center Houston</span>':''}</div><div class="fb"><div class="kick"><span class="chip acc">${esc(f.category||'Update')}</span><span>${esc(fmt(f.date))}</span></div><h2>${esc(f.title)}</h2>${f.body?`<p>${esc(f.body)}</p>`:''}${link(f)}${tools(f)}</div></article>${events()}</div>
 ${rest.map(n=>`<article class="nrow">${thumb(n,'nimg')}<div class="nb"><div class="kick"><span>${esc(n.category||'Update')}</span><span>· ${esc(fmt(n.date))}</span></div><h3>${safe(n.url)?`<a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(n.title)}</a>`:esc(n.title)}</h3>${n.body?`<p>${esc(n.body)}</p>`:''}${tools(n)}</div></article>`).join('')}${webFeed()}</div>`}

function pageLeads(){const ts=S.D.tasks;
 const rows=ROSTER.map(n=>{const a=ts.filter(t=>t.assignee===n),p=S.D.profiles.find(x=>x.name===n);const rf=S.D.refl.filter(r=>p&&r.user_id===p.id);const times=[...a.map(t=>t.done_at),...S.D.files.filter(f=>f.by_name===n).map(f=>f.created_at),...rf.map(r=>r.created_at)].filter(Boolean).map(t=>+new Date(t));return {n,p,open:a.filter(t=>t.status!=='Done').length,done:a.filter(t=>t.status==='Done').length,late:a.filter(late).length,refl:rf.length,bp:S.D.pts.filter(x=>x.member===n).length,last:times.length?Math.max(...times):0}});
 let list=[...ts];if(S.fWho)list=list.filter(t=>t.assignee===S.fWho);if(S.fStatus==='open')list=list.filter(t=>t.status!=='Done');if(S.fStatus==='late')list=list.filter(late);
 list.sort((a,b)=>(a.due||'9').localeCompare(b.due||'9'));
 return `<section class="card" style="margin-bottom:16px"><header><h2>Team accountability</h2></header><div class="scroll"><table class="tbl stack"><thead><tr><th>Member</th><th class="n">Open</th><th class="n">Overdue</th><th class="n">Reflections</th><th class="n">Black points</th><th>Last active</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr><td data-l="Member"><div style="display:flex;gap:10px;align-items:center"><span class="av">${esc(r.n[0])}</span><div><div style="font-weight:500">${esc(r.n)} ${r.p&&r.p.is_lead?'<span class="chip acc">Lead</span>':''}</div>${r.p?'':'<div class="mut">Not joined</div>'}</div></div></td><td class="n" data-l="Open">${r.open}</td><td class="n ${r.late?'late':''}" data-l="Overdue">${r.late}</td><td class="n" data-l="Reflections">${r.refl}</td><td class="n ${r.bp?'late':''}" data-l="Black points">${r.bp}</td><td data-l="Last active" class="${r.last&&Date.now()-r.last>3*864e5?'late':''}">${r.last?esc(ago(r.last)):'<span class="mut">Never</span>'}</td><td data-l="" style="text-align:right;white-space:nowrap"><button class="btn sm" data-bp="${esc(r.n)}">Black point</button>${r.p&&!r.p.is_lead?` <button class="btn ghost sm" data-lead="${esc(r.p.id)}">Make lead</button>`:''}</td></tr>`).join('')}</tbody></table></div></section>
 <div class="grid"><section class="card s8"><header><h2>All tasks</h2><div class="filt" style="margin:0"><button class="btn pri sm" data-newtask>New task</button><select data-fwho aria-label="Filter by person"><option value="">Everyone</option>${[...ROSTER,'Everyone'].map(n=>`<option value="${n}"${S.fWho===n?' selected':''}>${n==='Everyone'?'Team tasks':n}</option>`).join('')}</select><select data-fstatus aria-label="Filter by status"><option value="open"${S.fStatus==='open'?' selected':''}>Open</option><option value="late"${S.fStatus==='late'?' selected':''}>Overdue</option><option value="all"${S.fStatus==='all'?' selected':''}>All</option></select></div></header>${list.length?(S.fStatus==='late'?list.map(t=>taskRow(t)).join(''):grouped(list,{},'leads')):`<div class="empty sm">No tasks match. <button class="btn ghost sm" data-freset>Reset filters</button></div>`}</section>
 <div class="s4" style="display:grid;gap:16px;align-content:start"><section class="card"><header><h2>Black points log</h2></header>${S.D.pts.length?[...S.D.pts].reverse().map(p=>`<div class="li"><div class="b"><strong style="font-weight:600">${esc(p.member)}</strong> · ${esc(p.reason)}<div class="mut">by ${esc(nameOf(p.given_by))} · ${esc(ago(p.created_at))}</div></div><button class="btn ghost sm" data-delbp="${esc(p.id)}">Remove</button></div>`).join(''):'<div class="empty">None given.</div>'}</section>
 <section class="card"><header><h2>Latest reflections</h2></header>${S.D.refl.length?[...S.D.refl].reverse().slice(0,12).map(r=>`<div class="note"><strong>${esc(nameOf(r.user_id))}</strong> <span class="mut">${esc(ago(r.created_at))}</span>\n${esc(r.did)}${r.next?'\n→ '+esc(r.next):''}</div>`).join(''):'<div class="empty">No reflections yet.</div>'}</section></div></div>`}

function pushBanner(force){if(!force&&lsGet('scope-push-x')==='1')return '';const X=force?'':'<button class="kb bx" data-pushx aria-label="Dismiss"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 if(S.pushOn)return '';
 if(!('serviceWorker' in navigator)||!('PushManager' in window))return ios&&!standalone?`<div class="banner acc"><div class="b"><strong>Get notifications on this device</strong><div class="mut">Tap Share, then Add to Home Screen. Open SCOPE from your Home Screen and turn notifications on here.</div></div>${X}</div>`:'';
 if(Notification.permission==='denied')return `<div class="banner"><div class="b"><strong>Notifications are blocked</strong><div class="mut">Allow them for this site in your browser or phone settings.</div></div>${X}</div>`;
 return `<div class="banner acc"><div class="b"><strong>Turn on notifications</strong><div class="mut">New tasks, reminders, news and an 8 AM summary, straight to this device.</div></div><button class="btn pri" id="push-btn">Turn on</button>${X}</div>`}

const WM='<svg class="wm" viewBox="0 0 1080 259" role="img" aria-label="SCOPE" shape-rendering="crispEdges"><path fill="currentColor" d="M223 0h193v1h-193zM443 0h194v59h-194zM665 0h194v59h-194zM886 0h194v59h-194zM0 0h194v59h-194zM222 1h194v58h-194zM794 59h65v1h-65zM665 59h65v1h-65zM0 59h65v41h-65zM886 59h65v41h-65zM886 100h193v1h-193zM795 60h64v68h-64zM665 60h64v68h-64zM0 100h194v57h-194zM886 101h194v56h-194zM665 128h194v59h-194zM222 59h65v141h-65zM572 59h65v141h-65zM443 59h64v141h-64zM886 157h65v43h-65zM130 157h64v43h-64zM665 187h64v72h-64zM443 200h194v59h-194zM222 200h194v59h-194zM886 200h194v59h-194zM0 200h194v59h-194z"/></svg>';
function brandPanel(){const L=left();return `<aside class="brand"><div><h1 class="bwm">${WM}</h1><p>The team workspace for our Conrad Challenge entry: tasks, reflections, reminders and progress in one place.</p></div><div class="cdb" data-flip-slot></div><div class="art" aria-hidden="true"></div></aside>`}
function authView(){const up=S.authMode==='up';return `<div class="split">${brandPanel()}<div class="panel"><div class="auth"><div class="seg" role="tablist"><button role="tab" aria-selected="${!up}" class="${up?'':'on'}" data-mode="in">Sign in</button><button role="tab" aria-selected="${up}" class="${up?'on':''}" data-mode="up">Create account</button></div><h2 style="font-size:22px;margin-bottom:6px">${up?'Create your account':'Welcome back'}</h2><p class="mut" style="margin:0 0 18px">${up?'First time here? Use your school or personal email. You\'ll pick your name next.':'Sign in with the email you used to create your account.'}</p><form class="f" id="authf"><label>Email<input id="au-e" type="email" autocomplete="email" required></label><label>Password<input id="au-p" type="password" autocomplete="${up?'new-password':'current-password'}" minlength="8" required></label>${up?'<div class="mut">At least 8 characters.</div>':''}<button class="btn pri" style="min-height:44px;margin-top:4px">${up?'Create account':'Sign in'}</button></form></div></div></div>`}
function joinView(){const taken=new Set(S.D.profiles.map(p=>p.name));return `<div class="split">${brandPanel()}<div class="panel"><div class="auth" style="max-width:440px"><h2 style="font-size:22px;margin-bottom:6px">Which one are you?</h2><p class="mut" style="margin:0 0 14px">Pick once. Your tasks and reflections are linked to it.</p><div class="card" style="padding:4px 16px">${ROSTER.map(n=>`<div class="li"><span class="av">${esc(n[0])}</span><div class="b"><div style="font-weight:500">${esc(n)}</div><div class="mut">${esc(ROLE[n])}</div></div>${taken.has(n)?'<span class="mut">Taken</span>':`<button class="btn pri sm" data-join="${esc(n)}">That's me</button>`}</div>`).join('')}</div><p class="mut" style="margin-top:14px">Wrong account? <button class="btn ghost sm" id="out-btn" style="color:var(--acc)">Sign out</button></p></div></div></div>`}
const PAGES=()=>[['today','Today'],['team','Team'],['chat','Chat'],['news','News'],...(isLead()?[['leads','Leads']]:[])];
const TITLES={today:['Today','Your tasks, reminders and reflection'],team:['Team','Progress, plan and activity'],chat:['Chat','Questions, requests and updates for the team'],news:['News','Conrad Challenge updates'],leads:['Leads','Accountability and task assignment']};
function renderChrome(){const L=left(),pages=PAGES(),overdueMine=mineTasks().filter(late).length,cur=S.tab;
 const link=(k,l)=>`<a href="#${k}" class="${cur===k?'on':''}" data-tip="${l}" ${cur===k?'aria-current="page"':''}>${ico(k)}<span>${l}</span>${k==='today'&&overdueMine?`<span class="badge num">${overdueMine}</span>`:''}${k==='chat'&&k!==cur&&unread()?`<span class="badge num${unreadMention()?'':' soft'}">${unreadMention()?'@':unread()}</span>`:''}</a>`;
 const nc=document.documentElement.classList.contains('navc');
 $('#nav').innerHTML=`<div class="logo"><i aria-hidden="true"></i>${WM}<button class="kb navt" data-navc aria-label="${nc?'Expand':'Collapse'} sidebar" title="${nc?'Expand':'Collapse'} sidebar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M9.5 4.5v15"/></svg></button></div>${pages.map(([k,l])=>link(k,l)).join('')}<div class="foot"><button class="me" data-profile aria-haspopup="menu" data-tip="${esc(S.me.name)}"><span class="av">${esc(S.me.name[0])}</span><span class="t"><b>${esc(S.me.name)}</b><span>${esc(ROLE_SHORT[S.me.name]||'')}${isLead()?' · Lead':''}</span></span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 15 5-5 5 5"/></svg></button></div>`;
 $('#tabbar').innerHTML=pages.map(([k,l])=>link(k,l)).join('');
 const [t,sub]=TITLES[cur]||TITLES.today;
 $('#top').innerHTML=`<button class="mme av" data-profile aria-label="Account" aria-haspopup="menu">${esc(S.me.name[0])}</button><div><h1>${t}</h1><div class="sub">${cur==='today'?esc(new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'})):sub}</div></div>`}
function render(){
 if(!S.sb){$('#top').innerHTML='';$('#app').innerHTML='<div class="auth"><div class="banner bad"><div class="b">This copy isn\'t connected to a database.</div></div></div>';return}
 const bare=!S.session||(S.loaded&&!S.me);document.body.classList.toggle('bare',bare);
 if(bare){$('#app').innerHTML=!S.session?authView():joinView();window.mountFlip&&mountFlip();return}
 if(!S.loaded)return;
 if(!PAGES().some(p=>p[0]===S.tab))S.tab='today';
 renderChrome();
 const y=window.scrollY;
 const err=S.err?`<div class="banner bad"><div class="b"><strong>Couldn't load everything</strong><div class="mut">${esc(S.err)}</div></div><button class="btn sm" id="retry">Try again</button></div>`:'';
 $('#app').innerHTML=err+(S.tab==='team'?pageTeam():S.tab==='chat'?pageChat():S.tab==='news'?pageNews():S.tab==='leads'?pageLeads():pageToday());
 if(S.anim){for(const el of [$('#app'),$('#top')]){el.classList.remove('pg');void el.offsetWidth;el.classList.add('pg')}S.anim=false}
 animBars();if(S.just){const j=S.just;setTimeout(()=>{if(S.just===j)S.just=null},1200)}
 window.mountFlip&&mountFlip();if(S.tab==='chat')afterChat();
 if(S.keep){window.scrollTo(0,y);S.keep=false}}
function animBars(){S.bw=S.bw||{};document.querySelectorAll('.bar i[data-k]').forEach(el=>{const k=el.dataset.k,to=el.style.width,from=S.bw[k];S.bw[k]=to;if(from==null||from===to)return;el.style.transition='none';el.style.width=from;void el.offsetWidth;el.style.transition='';el.style.width=to})}

/* modal and menus */
function modal(title,body,foot){let d=$('#dlg');if(!d){d=document.createElement('dialog');d.id='dlg';d.className='mdl';document.body.appendChild(d);d.addEventListener('cancel',e=>{e.preventDefault();closeModal()});d.addEventListener('click',e=>{if(e.target===d)closeModal()})}
 d.innerHTML=`<header><h2>${title}</h2><button class="kb" data-close aria-label="Close"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header><div class="bd">${body}</div>${foot?`<div class="ft">${foot}</div>`:''}`;
 if(!d.open){d.classList.remove('closing');d.showModal();d.classList.add('open')}const f=d.querySelector('input:not([type=hidden]):not([type=file]),textarea,select');f&&f.focus()}
function closeModal(){const d=$('#dlg');if(!d||!d.open)return;d.classList.add('closing');setTimeout(()=>{d.close();d.classList.remove('open','closing')},140)}
function closePop(){document.querySelectorAll('.pop').forEach(p=>p.remove())}
function pop(anchor,items,up){closePop();const p=document.createElement('div');p.className='pop';p.setAttribute('role','menu');p.innerHTML=items.filter(Boolean).join('');document.body.appendChild(p);const r=anchor.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight;
 p.style.left=Math.max(8,Math.min(innerWidth-w-8,up?r.left:r.right-w))+'px';p.style.top=(up?r.top-h-6:(r.bottom+h+6>innerHeight?r.top-h-6:r.bottom+6))+'px';const b=p.querySelector('button');b&&b.focus()}
function taskModal(id){const t=S.D.tasks.find(x=>x.id===id);if(!t)return;const can=canEdit(t),done=t.status==='Done';
 const files=S.D.files.filter(f=>f.task_id===t.id);
 const body=`<div class="tmeta"><div><span class="mut">Owner</span><b>${esc(t.assignee)}</b></div><div><span class="mut">Due</span><b>${t.due?esc(pd(t.due).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'})):'No date'}</b></div><div><span class="mut">Status</span><b>${done?'Done':t.status==='Doing'?'In progress':'To do'}</b></div></div>
 ${t.notes?`<p style="margin:14px 0 0;white-space:pre-wrap">${esc(t.notes)}</p>`:''}
 <h3 class="sec">Attachments</h3>${files.length?files.map(f=>`<div class="li"><div class="b">${safe(f.url)?`<a href="${esc(f.url)}" target="_blank" rel="noopener" style="color:var(--acc)">${esc(f.name||'File')}</a>`:esc(f.name||'File')}<div class="mut">${esc(f.by_name||'')} · ${esc(ago(f.created_at))}</div></div></div>`).join(''):'<div class="mut">Nothing attached yet.</div>'}
 ${can&&!done?`<form class="f" data-linkf="${esc(t.id)}" style="display:flex;gap:8px;margin-top:12px"><input type="url" placeholder="Paste a link to your work (https://…)" required aria-label="Link to your work" style="flex:1"><button class="btn">Add link</button></form>`:''}`;
 const foot=can?`${isLead()?`<button class="btn ghost bad" data-deltask="${esc(t.id)}" style="margin-right:auto">Delete</button>`:''}${!done?`<button class="btn" data-up="${esc(t.id)}">Upload file</button>`:''}${!done&&t.status!=='Doing'?`<button class="btn" data-doing="${esc(t.id)}">Start</button>`:''}<button class="btn pri" data-done="${esc(t.id)}">${done?'Mark not done':'Mark done'}</button>`:'';
 modal(esc(t.title),body,foot)}
function taskForm(){modal('New task',`<form class="f" id="taskf"><label>Task<input id="tk-t" required></label><div class="two"><label>Assign to<select id="tk-w">${[...ROSTER,'Everyone'].map(n=>`<option>${esc(n)}</option>`).join('')}</select></label><label>Due<input id="tk-d" type="date"></label></div><label>Details<textarea id="tk-n" style="min-height:70px"></textarea></label><div class="ft-in"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn pri">Assign task</button></div></form>`)}
const NEWS_CATS=['Competition update','Competition deadline','Season update','Competition insights','Team news'];
function newsForm(id){const n=id?S.D.news.find(x=>x.id===id)||{}:{};modal(id?'Edit news':'Post news',`<form class="f" id="newsf" data-id="${esc(id||'')}"><label>Headline<input id="nw-t" required value="${esc(n.title||'')}"></label><div class="two"><label>Category<select id="nw-c">${NEWS_CATS.map(c=>`<option${c===(n.category||NEWS_CATS[0])?' selected':''}>${c}</option>`).join('')}</select></label><label>Date<input id="nw-d" type="date" value="${esc(n.date||today())}"></label></div><label>Summary<textarea id="nw-b" style="min-height:80px">${esc(n.body||'')}</textarea></label><label>Official link<input id="nw-u" type="url" placeholder="https://" value="${esc(n.url||'')}"></label><label>Image<input id="nw-i" type="file" accept="image/*"></label><div class="nprev" id="nw-prev">${safe(n.image_url)?`<img src="${esc(n.image_url)}" alt="">`:''}</div><div class="ft-in"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn pri">${id?'Save changes':'Post to the team'}</button></div></form>`)}
function cdForm(){const c=window.flipSettings?flipSettings.get():{size:'m',min:true,sec:true};modal('Countdown',`<form class="f" id="cdf"><label>Size<div class="segc">${[['s','Small'],['m','Medium'],['l','Large']].map(([k,l])=>`<label><input type="radio" name="cds" value="${k}"${c.size===k?' checked':''}><span>${l}</span></label>`).join('')}</div></label><label class="ckl"><input type="checkbox" id="cd-min"${c.min?' checked':''}> Show minutes</label><label class="ckl"><input type="checkbox" id="cd-sec"${c.sec?' checked':''}> Show seconds</label><p class="mut" style="margin:0">Saved on this device only.</p></form>`)}

/* push */
const b64=s=>{const p='='.repeat((4-s.length%4)%4),r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))};
async function enablePush(){try{const reg=await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;const perm=await Notification.requestPermission();if(perm!=='granted'){toast('Notifications weren\'t allowed');render();return}
 let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(C.VAPID_PUBLIC)});const j=sub.toJSON();
 const r=await sb().from('push_subs').upsert({user_id:S.session.user.id,endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth},{onConflict:'endpoint'});if(r.error){toast('Couldn\'t save: '+r.error.message);return}
 S.pushOn=true;reg.showNotification('SCOPE notifications are on',{body:'You\'ll get tasks, reminders and an 8 AM summary here.',icon:'icon-192.png'});render()}catch(e){toast('Couldn\'t turn on notifications: '+(e.message||e))}}
async function checkPush(){try{if(!('serviceWorker' in navigator))return;const reg=await navigator.serviceWorker.getRegistration();const sub=reg&&await reg.pushManager.getSubscription();S.pushOn=!!sub&&Notification.permission==='granted';render()}catch(e){}}

/* events */
document.addEventListener('click',async e=>{if(!e.target.closest('.pop')&&!e.target.closest('[data-tmenu],[data-profile],[data-nmenu],[data-mmenu]'))closePop();const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(b.closest('.pop'))closePop();
 if(d.close!=null){closeModal();return}
 if(d.open){taskModal(d.open);return}
 if(d.tmenu){const t=S.D.tasks.find(x=>x.id===d.tmenu);if(!t)return;if($('.pop')&&$('.pop').dataset.for===d.tmenu){closePop();return}pop(b,[`<button data-open="${esc(t.id)}">Open details</button>`,t.status==='To do'?`<button data-doing="${esc(t.id)}">Start</button>`:'',`<button data-up="${esc(t.id)}">Upload file</button>`,`<button data-open="${esc(t.id)}">Add link</button>`,isLead()?`<hr><button class="bad" data-deltask="${esc(t.id)}">Delete task</button>`:'']);$('.pop').dataset.for=d.tmenu;return}
 if(d.profile!=null){if($('.pop')&&$('.pop').dataset.for==='me'){closePop();return}pop(b,[`<button data-cdset>Countdown settings</button>`,!S.pushOn?`<button data-notif>Notifications</button>`:'',`<hr><button id="out-btn">Sign out</button>`],!!b.closest('.nav'));$('.pop').dataset.for='me';return}
 if(d.cdset!=null){cdForm();return}
 if(d.navc!=null){const on=!document.documentElement.classList.contains('navc');document.documentElement.classList.toggle('navc',on);lsSet('scope-navc',on?'1':'0');renderChrome();return}
 if(d.xall!=null){const v=d.xall==='1';[...ROSTER,'Everyone'].forEach(n=>{S.col['p:'+n]=v;if(v)GROUPS.forEach(g=>S.col['p:'+n+':'+g]=true)});saveCol();S.keep=true;render();return}
 if(d.pushx!=null){lsSet('scope-push-x','1');render();toast('You can turn notifications on from your account menu');return}
 if(d.notif!=null){modal('Notifications',pushBanner(true)||'<p>Notifications are on for this device.</p>','<button class="btn" data-close>Close</button>');return}
 if(d.newtask!=null){taskForm();return}
 if(d.newnews!=null){newsForm();return}
 if(d.chan&&!d.go){S.chanSel=d.chan;S.thread=null;render();return}
 if(d.chan&&d.go){S.chanSel=d.chan;S.thread=null;if(S.tab!=='chat'){location.hash='chat';return}render();return}
 if(d.thread!=null){S.thread=d.thread||null;render();return}
 if(d.mmenu){const p=POSTS().find(x=>x.id===d.mmenu);if(!p)return;if($('.pop')&&$('.pop').dataset.for===d.mmenu){closePop();return}
  pop(b,[...(p.parent_id?[]:[`<button data-thread="${esc(p.id)}">Reply in thread</button>`]),...(p.body?[`<button data-copy="${esc(p.id)}">Copy text</button>`]:[]),...(p.author===S.me?.name||isLead()?[`<hr><button class="bad" data-pdel="${esc(p.id)}">Delete message</button>`]:[])]);$('.pop').dataset.for=d.mmenu;return}
 if(d.copy){closePop();const p=POSTS().find(x=>x.id===d.copy);try{await navigator.clipboard.writeText(p.body);toast('Copied')}catch(err){toast('Couldn\'t copy')}return}
 if(d.pdel){closePop();const p=POSTS().find(x=>x.id===d.pdel);if(!confirm(p&&!p.parent_id&&replies(p.id).length?'Delete this message and its thread?':'Delete this message?'))return;const r=await sb().from('posts').delete().eq('id',d.pdel);if(r.error){toast(r.error.message);return}if(S.thread===d.pdel)S.thread=null;await loadPosts();if(!$('#tmsgs')&&S.thread===null)render();return}
 if(d.attach){const inp=document.createElement('input');inp.type='file';inp.multiple=true;inp.onchange=()=>{S.pend=S.pend||{};S.pend[d.attach]=[...(S.pend[d.attach]||[]),...inp.files].slice(0,6);const f=$('#cmp-'+d.attach);f.querySelector('.cpend').innerHTML=S.pend[d.attach].map((x,i)=>`<span class="pchip">${esc(x.name)}<button type="button" data-unpend="${d.attach}:${i}" aria-label="Remove ${esc(x.name)}">×</button></span>`).join('');f.querySelector('textarea').focus()};inp.click();return}
 if(d.unpend){const [kd,ix]=d.unpend.split(':');S.pend[kd].splice(+ix,1);b.closest('.pchip').remove();$('#cmp-'+kd).querySelectorAll('[data-unpend]').forEach((x,i)=>x.dataset.unpend=kd+':'+i);return}
 if(d.at){const ta=$('#cmp-'+d.at+' textarea');const p=ta.selectionStart,v=ta.value,pre=p&&!/\s/.test(v[p-1])?' @':'@';ta.value=v.slice(0,p)+pre+v.slice(p);ta.setSelectionRange(p+pre.length,p+pre.length);ta.focus();showMentions(ta);return}
 if(d.pick){const ta=b.closest('.cmp').querySelector('textarea');pickMention(ta,d.pick);return}
 if(d.wf){S.wf=d.wf;S.wn=12;render();return}
 if(d.wmore!==undefined){S.wn=(S.wn||12)+12;$('#wlist').innerHTML=wList();return}
 if(d.ws){S.ws=d.ws;S.wn=12;render();return}
 if(d.wtag){S.wt=S.wt===d.wtag?'':d.wtag;S.wn=12;render();return}
 if(d.nmenu){if($('.pop')&&$('.pop').dataset.for===d.nmenu){closePop();return}pop(b,[`<button data-editnews="${esc(d.nmenu)}">Edit</button>`,`<hr><button class="bad" data-delnews="${esc(d.nmenu)}">Remove</button>`]);$('.pop').dataset.for=d.nmenu;return}
 if(d.editnews){closePop();newsForm(d.editnews);return}
 if(d.mode){S.authMode=d.mode;render();$('#au-e')&&$('#au-e').focus();return}
 if(b.id==='out-btn'){await sb().auth.signOut();return}
 if(b.id==='push-btn'){closeModal();enablePush();return}
 if(b.id==='retry'){load();return}
 if(d.freset!=null){S.fWho='';S.fStatus='open';render();return}
 if(d.join){await run(sb().from('profiles').insert({id:S.session.user.id,name:d.join}),'Welcome, '+d.join);return}
 if(d.done){const t=S.D.tasks.find(x=>x.id===d.done);if(!t)return;const on=t.status!=='Done';if(b.closest('dialog'))closeModal();b.classList.toggle('on',on);if(on){b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop')}S.just=t.id;await run(sb().from('tasks').update({status:on?'Done':'To do',done_at:on?new Date().toISOString():null,done_by:on?S.me.name:null}).eq('id',t.id),on?'Nice. Marked done.':null);return}
 if(d.doing){closeModal();S.just=d.doing;await run(sb().from('tasks').update({status:'Doing'}).eq('id',d.doing),'Marked in progress');return}
 if(d.deltask){if(b.dataset.sure){closeModal();await run(sb().from('tasks').delete().eq('id',d.deltask),'Task deleted')}else{b.dataset.sure='1';b.textContent='Delete this task?'}return}

 if(d.up){const inp=document.createElement('input');inp.type='file';inp.onchange=async()=>{const f=inp.files[0];if(!f)return;if(f.size>50*1024*1024){toast('Max 50 MB. Use a Drive link for bigger files.');return}toast('Uploading '+f.name+'…');const path=`${d.up}/${Date.now()}-${f.name.replace(/[^\w.\-]+/g,'_')}`;const up=await sb().storage.from('work').upload(path,f);if(up.error){toast('Upload failed: '+up.error.message);return}const url=sb().storage.from('work').getPublicUrl(path).data.publicUrl;await run(sb().from('task_files').insert({task_id:d.up,name:f.name,url,by_name:S.me.name}),'Uploaded');if($('#dlg')&&$('#dlg').open)taskModal(d.up)};inp.click();return}
 if(d.remdone){await run(sb().from('reminders').update({done:true}).eq('id',d.remdone));return}
 if(d.bp){const td=b.closest('td');const inp=td.querySelector('input');if(!inp){b.insertAdjacentHTML('beforebegin','<input placeholder="Reason" aria-label="Reason" style="border:1px solid var(--line);border-radius:8px;min-height:30px;padding:0 8px;font-size:16px;width:11em;background:var(--surface)"> ');b.textContent='Give';td.querySelector('input').focus();return}if(!inp.value.trim()){inp.focus();return}await run(sb().from('black_points').insert({member:d.bp,reason:inp.value.trim()}),'Black point given to '+d.bp);return}
 if(d.lead){await run(sb().from('profiles').update({is_lead:true}).eq('id',d.lead),'Made lead');return}
 if(d.delbp){await run(sb().from('black_points').delete().eq('id',d.delbp),'Removed');return}
 if(d.delnews){closePop();if(!confirm('Remove this news post?'))return;await run(sb().from('news').delete().eq('id',d.delnews),'Removed');return}});
document.addEventListener('change',e=>{const s=e.target;if(s.closest&&s.closest('#cdf')&&window.flipSettings){flipSettings.set({size:(document.querySelector('[name=cds]:checked')||{}).value||'m',min:$('#cd-min').checked,sec:$('#cd-sec').checked});if(s.id==='cd-min'&&!s.checked)$('#cd-sec').checked=false;if(s.id==='cd-sec'&&s.checked)$('#cd-min').checked=true;return}if(s.id==='nw-i'){const f=s.files[0];$('#nw-prev').innerHTML=f?`<img src="${URL.createObjectURL(f)}" alt="">`:'';return}if(s.dataset.fwho!=null){S.fWho=s.value;S.keep=true;render()}if(s.dataset.fstatus!=null){S.fStatus=s.value;S.keep=true;render()}});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,v=s=>$(s).value.trim();
 if(f.id==='authf'){const em=v('#au-e'),pw=$('#au-p').value;const btn=f.querySelector('button');btn.disabled=true;const r=S.authMode==='up'?await sb().auth.signUp({email:em,password:pw}):await sb().auth.signInWithPassword({email:em,password:pw});btn.disabled=false;if(r.error)toast(/signups? not allowed/i.test(r.error.message)?'New accounts are switched off in Supabase. Ask a lead to turn sign-ups on.':/invalid login/i.test(r.error.message)?'Wrong email or password. New here? Use Create account.':r.error.message);else if(S.authMode==='up'&&!r.data.session)toast('Check your email to confirm, then sign in');return}
 if(f.classList.contains('cmp')){await sendMsg(f);return}
 if(f.id==='remf'){await run(sb().from('reminders').insert({text:v('#rem-t'),remind_at:new Date($('#rem-w').value).toISOString()}),'Reminder set')}
 if(f.id==='reff'){await run(sb().from('reflections').insert({did:v('#rf-did'),next:v('#rf-next')||null}),'Reflection saved')}
 if(f.id==='taskf'){const ok=await run(sb().from('tasks').insert({title:v('#tk-t'),assignee:$('#tk-w').value,due:$('#tk-d').value||null,notes:v('#tk-n')||null}),'Task assigned. They\'ll get a notification.');if(ok)closeModal()}
 if(f.id==='newsf'){const btn=f.querySelector('.btn.pri');btn.disabled=true;let img;const file=$('#nw-i').files[0];if(file){if(file.size>8*1024*1024){toast('Images up to 8 MB');btn.disabled=false;return}const path=`news/${Date.now()}-${file.name.replace(/[^\w.\-]+/g,'_')}`;const up=await sb().storage.from('work').upload(path,file);if(up.error){toast('Image upload failed: '+up.error.message);btn.disabled=false;return}img=sb().storage.from('work').getPublicUrl(path).data.publicUrl}
  const row={title:v('#nw-t'),category:$('#nw-c').value,date:$('#nw-d').value||today(),url:v('#nw-u')||null,body:v('#nw-b')||null};if(img)row.image_url=img;const id=f.dataset.id;
  const ok=await run(id?sb().from('news').update(row).eq('id',id):sb().from('news').insert(row),id?'Saved':'Posted');btn.disabled=false;if(ok)closeModal()}
 if(f.dataset.linkf){const u=f.querySelector('input').value.trim();if(!safe(u)){toast('Use an https:// link');return}const ok=await run(sb().from('task_files').insert({task_id:f.dataset.linkf,name:'Link',url:u,by_name:S.me.name}),'Link added');if(ok)taskModal(f.dataset.linkf)}});
window.addEventListener('hashchange',()=>{S.tab=location.hash.slice(1)||'today';S.anim=true;render();scrollTo(0,0)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
setInterval(()=>{if(!document.hidden)load()},60000);

document.addEventListener('keydown',e=>{const ta=e.target;if(!ta.closest||!ta.closest('.cmp')||ta.tagName!=='TEXTAREA')return;const pop=ta.closest('.cmp').querySelector('.mpop');
 if(!pop.hidden){const items=[...pop.querySelectorAll('button')];let i=+pop.dataset.i||0;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();i=(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;pop.dataset.i=i;items.forEach((x,k)=>x.classList.toggle('on',k===i));return}
  if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();pickMention(ta,items[i].dataset.pick);return}
  if(e.key==='Escape'){pop.hidden=true;return}}
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();ta.form.requestSubmit()}});
document.addEventListener('input',e=>{const t=e.target;if(t.tagName==='TEXTAREA'&&t.closest&&t.closest('.cmp')){const f=t.closest('.cmp');S.draft=S.draft||{};S.draft[f.dataset.kind+(S.chanSel||'general')]=t.value;grow(t);t.closest('.cmp').querySelector('.mpop').dataset.i='';showMentions(t);return}if(e.target.id==='wq'){S.wq=e.target.value;S.wn=12;const l=$('#wlist');if(l)l.innerHTML=wList()}});
document.addEventListener('toggle',e=>{const el=e.target;if(el&&el.dataset&&el.dataset.ck){if(colOpen(el.dataset.ck,null)===el.open)return;S.col[el.dataset.ck]=el.open;saveCol()}},true);

/* chat */
const CHANS=[['general','General','Anything for the whole team'],['software','Software','App, pipeline and dashboard'],['algorithm','Algorithm','Optimisation model and testing'],['cad','CAD','Drone model and hardware'],['business','Business','Brief, research and registration']];
const chName=k=>(CHANS.find(c=>c[0]===k)||CHANS[0])[1];
const POSTS=()=>S.D.posts||[];
const MENTIONABLE=()=>[...ROSTER,'team'];
const seenMap=()=>{try{return JSON.parse(lsGet('scope-chat-seen2')||'{}')}catch(e){return {}}};
const markSeen=c=>{const m=seenMap();m[c]=new Date().toISOString();lsSet('scope-chat-seen2',JSON.stringify(m))};
const mentionsMe=p=>new RegExp('@('+S.me?.name+'|team|everyone)\\b','i').test(p.body||'');
const unreadIn=c=>{const s=seenMap()[c]||'1970';return POSTS().filter(p=>(p.channel||'general')===c&&p.author!==S.me?.name&&p.created_at>s)};
const unread=()=>CHANS.reduce((n,c)=>n+unreadIn(c[0]).length,0);
const unreadMention=()=>CHANS.some(c=>unreadIn(c[0]).some(mentionsMe));
const hm=t=>new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
const dayLabel=t=>{const d=ds(new Date(t)),T=today();return d===T?'Today':d===addD(T,-1)?'Yesterday':new Date(t).toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'})};
function fmtMsg(s){return esc(s).replace(/https:\/\/[^\s<]+/g,u=>`<a href="${u}" target="_blank" rel="noopener">${u}</a>`)
 .replace(/(^|[\s(])@(\w+)/g,(m,pre,n)=>{const ok=MENTIONABLE().find(x=>x.toLowerCase()===n.toLowerCase())||/^everyone$/i.test(n);return ok?`${pre}<span class="mention${/^(team|everyone)$/i.test(n)||n.toLowerCase()===S.me?.name.toLowerCase()?' self':''}">@${esc(ok===true?n:ok)}</span>`:m}).replace(/\n/g,'<br>')}
const fsize=b=>b>1048576?(b/1048576).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB';
function fileHtml(f){const u=safe(f.url);if(!u)return '';return /^image\//.test(f.type||'')?`<a class="mimg" href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="${esc(f.name)}" loading="lazy"></a>`:`<a class="mfile" href="${esc(u)}" target="_blank" rel="noopener"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg><span><b>${esc(f.name)}</b><span class="mut">${f.size?fsize(f.size):'File'}</span></span></a>`}
const RICO='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H9l-4.2 3.6c-.3.3-.8 0-.8-.4z"/></svg>';
const replies=id=>POSTS().filter(p=>p.parent_id===id).sort((x,y)=>x.created_at.localeCompare(y.created_at));
function msgHtml(p,prev,ctx){const cont=prev&&prev.author===p.author&&ds(new Date(prev.created_at))===ds(new Date(p.created_at))&&new Date(p.created_at)-new Date(prev.created_at)<5*6e4;
 const r=ctx==='main'?replies(p.id):[];
 return `<div class="msg${cont?' cont':''}${mentionsMe(p)&&p.author!==S.me?.name?' hit':''}" id="m-${esc(p.id)}">
 <div class="mg">${cont?`<span class="mt">${esc(hm(p.created_at))}</span>`:`<span class="av">${esc(p.author[0])}</span>`}</div>
 <div class="mb">${cont?'':`<div class="mh"><b>${esc(p.author)}</b><span class="mut">${esc(hm(p.created_at))}</span></div>`}
 ${p.body?`<div class="mtext">${fmtMsg(p.body)}</div>`:''}${(p.files||[]).length?`<div class="mfiles">${p.files.map(fileHtml).join('')}</div>`:''}
 ${r.length?`<button class="tlink" data-thread="${esc(p.id)}">${RICO}<b>${r.length} ${r.length===1?'reply':'replies'}</b><span class="mut">Last reply ${esc(ago(r[r.length-1].created_at))}</span></button>`:''}</div>
 <div class="macts">${ctx==='main'?`<button class="kb" data-thread="${esc(p.id)}" aria-label="Reply in thread" title="Reply in thread">${RICO}</button>`:''}<button class="kb" data-mmenu="${esc(p.id)}" aria-label="More actions" title="More">⋯</button></div></div>`}
function msgList(){const c=S.chanSel||'general',L=POSTS().filter(p=>!p.parent_id&&(p.channel||'general')===c).sort((x,y)=>x.created_at.localeCompare(y.created_at));
 if(!L.length)return `<div class="cempty"><span class="chash">#</span><b>This is the start of #${esc(chName(c))}</b><span class="mut">${esc((CHANS.find(x=>x[0]===c)||CHANS[0])[2])}. Type @ to mention someone.</span></div>`;
 let out='',day='';L.forEach((p,i)=>{const d=ds(new Date(p.created_at));if(d!==day){out+=`<div class="dsep"><span>${esc(dayLabel(p.created_at))}</span></div>`;day=d;out+=msgHtml(p,null,'main')}else out+=msgHtml(p,L[i-1],'main')});return out}
function threadList(){const p=POSTS().find(x=>x.id===S.thread);if(!p)return '<div class="cempty"><span class="mut">This message was deleted.</span></div>';const r=replies(p.id);
 return msgHtml(p,null,'thread')+`<div class="tsep"><span>${r.length?r.length+(r.length===1?' reply':' replies'):'No replies yet'}</span></div>`+r.map((x,i)=>msgHtml(x,r[i-1],'thread')).join('')}
function chanList(){const c=S.chanSel||'general';return CHANS.map(([k,l])=>{const u=k===c?[]:unreadIn(k),at=u.some(mentionsMe);return `<button class="chn${k===c?' on':''}${u.length?' un':''}" data-chan="${k}" aria-current="${k===c}"><span class="hash">#</span><span class="cn">${esc(l)}</span>${u.length?`<span class="cdot${at?' at':''} num">${at?'@':u.length}</span>`:''}</button>`}).join('')}
function cmp(kind){const c=S.chanSel||'general';return `<form class="cmp" data-kind="${kind}" id="cmp-${kind}"><div class="mpop" hidden></div><div class="cpend">${(S.pend?.[kind]||[]).map((f,i)=>`<span class="pchip">${esc(f.name)}<button type="button" data-unpend="${kind}:${i}" aria-label="Remove ${esc(f.name)}">×</button></span>`).join('')}</div>
 <textarea rows="1" maxlength="2000" placeholder="${kind==='thread'?'Reply in thread':'Message #'+esc(chName(c))}" aria-label="${kind==='thread'?'Reply in thread':'Message #'+esc(chName(c))}">${esc(S.draft?.[kind+c]||'')}</textarea>
 <div class="cbar"><button type="button" class="kb" data-attach="${kind}" aria-label="Attach files" title="Attach files"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m20 11.5-8.4 8.4a5 5 0 0 1-7.1-7.1l8.4-8.4a3.3 3.3 0 0 1 4.7 4.7l-8.4 8.4a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8"/></svg></button><button type="button" class="kb" data-at="${kind}" aria-label="Mention someone" title="Mention someone"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/></svg></button><span class="hint mut">Enter to send · Shift + Enter for a new line</span><button class="send" aria-label="Send"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg></button></div></form>`}
function pageChat(){const c=S.chanSel||'general';markSeen(c);const meta=CHANS.find(x=>x[0]===c)||CHANS[0];
 return `<div class="chatw${S.thread?' tho':''}" id="chatw"><nav class="chans" id="chans" aria-label="Channels"><div class="chh">Channels</div>${chanList()}</nav>
 <section class="conv"><header class="convh"><span class="chash">#</span><div><b>${esc(meta[1])}</b><span class="mut">${esc(meta[2])}</span></div><span class="mut mem">${ROSTER.length} members</span></header>
 <div class="msgs" id="msgs">${msgList()}</div>${cmp('main')}</section>
 ${S.thread?`<section class="thread" aria-label="Thread"><header class="convh"><div><b>Thread</b><span class="mut">#${esc(meta[1])}</span></div><button class="kb" data-thread="" aria-label="Close thread" title="Close thread"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header><div class="msgs" id="tmsgs">${threadList()}</div>${POSTS().some(x=>x.id===S.thread)?cmp('thread'):''}</section>`:''}</div>`}
function sizeChat(){const w=$('#chatw');if(!w)return;const top=w.getBoundingClientRect().top+scrollY,tb=$('#tabbar'),tbh=tb&&getComputedStyle(tb).display!=='none'?tb.offsetHeight:0;w.style.height=Math.max(360,innerHeight-top-tbh-16)+'px'}
function toBottom(id,force){const el=$('#'+id);if(!el)return;if(force||el.scrollHeight-el.scrollTop-el.clientHeight<160)el.scrollTop=el.scrollHeight}
function afterChat(){sizeChat();toBottom('msgs',true);toBottom('tmsgs',true)}
function chatCard(){const t=POSTS().filter(x=>!x.parent_id).sort((x,y)=>y.created_at.localeCompare(x.created_at)).slice(0,4);
 return `<header><h2>Team chat</h2><a class="btn ghost sm" href="#chat">Open chat</a></header>${t.length?t.map(x=>`<button class="cmini" data-chan="${esc(x.channel||'general')}" data-go="1"><span class="av">${esc(x.author[0])}</span><span><span class="cmh"><b>${esc(x.author)}</b> <span class="mut">in #${esc(chName(x.channel))} · ${esc(ago(x.created_at))}</span></span><span class="ell2">${esc(x.body||'Sent a file')}</span></span></button>`).join(''):'<div class="empty sm">No messages yet. <a href="#chat">Say hello</a>.</div>'}`}
async function loadPosts(){if(!S.sb)return;const r=await sb().from('posts').select('id,author,body,parent_id,channel,files,created_at').order('created_at',{ascending:false}).limit(800);if(r.error||!S.D)return;S.D.posts=r.data||[];refreshChat()}
function refreshChat(){if(!S.me||!S.D)return;renderChrome();
 if(S.tab==='chat'&&$('#chatw')){markSeen(S.chanSel||'general');const m=$('#msgs');if(m){m.innerHTML=msgList();toBottom('msgs')}const t=$('#tmsgs');if(t){t.innerHTML=threadList();toBottom('tmsgs')}const ch=$('#chans');if(ch)ch.innerHTML='<div class="chh">Channels</div>'+chanList();renderChrome()}
 else if(S.tab==='team'){const c=$('#chatcard');if(c)c.innerHTML=chatCard()}}
function watchPosts(){if(S.chan||!S.sb||!sb().channel)return;try{S.chan=sb().channel('posts-feed').on('postgres_changes',{event:'*',schema:'public',table:'posts'},()=>loadPosts()).subscribe()}catch(e){}}
async function sendMsg(form){const kind=form.dataset.kind,c=S.chanSel||'general',ta=form.querySelector('textarea'),body=ta.value.trim(),files=S.pend?.[kind]||[];if(!body&&!files.length)return;
 const btn=form.querySelector('.send');btn.disabled=true;const up=[];
 for(const f of files){if(f.size>25*1024*1024){toast(f.name+' is over 25 MB. Share a Drive link instead.');btn.disabled=false;return}
  const path=`chat/${Date.now()}-${Math.random().toString(36).slice(2,7)}-${f.name.replace(/[^\w.\-]+/g,'_')}`;const r=await sb().storage.from('work').upload(path,f);if(r.error){toast('Upload failed: '+r.error.message);btn.disabled=false;return}
  up.push({name:f.name,type:f.type||'',size:f.size,url:sb().storage.from('work').getPublicUrl(path).data.publicUrl})}
 const row={body,channel:c,files:up};if(kind==='thread')row.parent_id=S.thread;
 const r=await sb().from('posts').insert(row);btn.disabled=false;if(r.error){toast(r.error.message);return}
 ta.value='';ta.style.height='';if(S.draft)delete S.draft[kind+c];if(S.pend)S.pend[kind]=[];form.querySelector('.cpend').innerHTML='';await loadPosts();toBottom(kind==='thread'?'tmsgs':'msgs',true)}
/* @mention suggestions */
function mentionCtx(ta){const v=ta.value.slice(0,ta.selectionStart),m=/(^|\s)@(\w*)$/.exec(v);return m?{q:m[2].toLowerCase(),start:ta.selectionStart-m[2].length-1}:null}
function showMentions(ta){const form=ta.closest('.cmp'),pop=form.querySelector('.mpop'),ctx=mentionCtx(ta);
 const opts=ctx?MENTIONABLE().filter(n=>n.toLowerCase().startsWith(ctx.q)&&n!==S.me?.name):[];
 if(!ctx||!opts.length){pop.hidden=true;pop.dataset.i='';return}
 const i=Math.min(+pop.dataset.i||0,opts.length-1);pop.dataset.i=i;
 pop.innerHTML=opts.map((n,k)=>`<button type="button" class="${k===i?'on':''}" data-pick="${esc(n)}"><span class="av">${n==='team'?'★':esc(n[0])}</span><b>${n==='team'?'team':esc(n)}</b><span class="mut">${n==='team'?'Notify everyone':esc(ROLE_SHORT[n]||'')}</span></button>`).join('');pop.hidden=false}
function pickMention(ta,name){const ctx=mentionCtx(ta);if(!ctx)return;const v=ta.value;ta.value=v.slice(0,ctx.start)+'@'+name+' '+v.slice(ta.selectionStart);const pos=ctx.start+name.length+2;ta.setSelectionRange(pos,pos);ta.focus();ta.closest('.cmp').querySelector('.mpop').hidden=true}
function grow(ta){ta.style.height='auto';ta.style.height=Math.min(ta.scrollHeight,180)+'px'}
addEventListener('resize',()=>{if(S.tab==='chat')sizeChat()});


/* boot */
if(window.supabase&&C.SUPABASE_URL&&!C.SUPABASE_URL.startsWith('__')){
 S.sb=window.supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY);
 S.sb.auth.onAuthStateChange((_e,session)=>{const changed=(session&&session.user.id)!==(S.session&&S.session.user.id);S.session=session;if(changed){S.loaded=false;S.me=null}render();if(session&&changed){load();checkPush()}});
}else render();
}

