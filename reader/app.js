'use strict';
const $=id=>document.getElementById(id);
const library=JSON.parse($('book').textContent);
const {tools}=library;
let lang='zh';
const tr=(cn,en)=>lang==='en'?en:cn;
let {plan,units,questions,pages,methods}=library.zh;
const route=id=>'#'+lang+'/'+id;
const lastLang=()=>{try{return localStorage.getItem('obs.lang')||'';}catch{return '';}};
const deviceLang=()=>['en','zh'].includes(lastLang())?lastLang():/^zh/i.test(navigator.language)?'zh':'en';

let core=plan;
const number=i=>String(i).padStart(2,'0');
const sequence=['start'];
for(let i=1;i<=36;i++){
 sequence.push(number(i));
 if(i%4===0)sequence.push('r'+(i/4));
 if(i===12)sequence.push('midterm');
}
sequence.push('exam');
const allowed=['rounds','round1','round2','round3','round4','round5','round6','pair1','pair2','pair3','pair4','pair5','pair6','retry','home','pricing','opening','paths','currency','huddle','tools','review','map','journal','methods',...sequence];
const storeKey='obs.bilingual.36.v1';
const routes=[
 ['price',['01','05','22'],['给 AI 服务报价','Price an AI service'],['算清一份合同能包多少活，再写出重做怎么算钱。','Decide how much work a flat fee covers and who pays for revisions.']],
 ['sales',['03','18','26','27'],['弄明白客户为什么买','Find out why you won or lost a sale'],['分配试用时间，问问流失的买家，找出谁能否决订单。','Decide who gets a trial. Ask buyers why they walked away. Find out who can veto a deal.']],
 ['lead',['10','11','29','31'],['第一次带团队','Take over a team'],['先把增员申请写清楚，再主持一场有人反对的会。','Make the case for a hire and chair a meeting where people disagree.']],
 ['trust',['07','23','33','35'],['决定 AI 能做主到哪一步','Decide what to delegate to AI'],['从一条缺失的记录，走到谁有权发出客户的照片。','Investigate a missing record and decide who can release a customer’s photo.']]
];
const clean=()=>({edition:2,done:[],notes:{},picks:{},last:'01',started:false,path:'',labs:{},track:'',votes:{},history:{},trackAt:'',anchor:null,recent:0,pending:{},preview:{takes:null,waive:null,lead:-1,draft:'',edit:false}});
let current='home',state=clean(),stored=true,timer;
function validate(s){
  if(!s||s.edition!==2||!Array.isArray(s.done)||!s.notes||!s.picks||!sequence.includes(s.last)) throw Error(tr('版本或格式不符','Unknown version'));
  const r=clean();r.last=s.last;
  r.started=s.started===true||r.last!=='01';
  r.path=routes.find(([code,ids])=>s.path===code&&ids.includes(s.last))?.[0]||'';
  for(const [k,pair] of Object.entries(s.labs||{})){
    if(!core.some(c=>c.id===k)||!Array.isArray(pair)||pair.length!==2||!pair.every(Number.isFinite))throw Error(tr('试算记录无效','Invalid inputs'));
    r.labs[k]=pair;
  }
  for(const id of s.done){
    if(!sequence.includes(id)) throw Error(tr('未知课次','Unknown lesson'));
    if(!r.done.includes(id)) r.done.push(id);
  }
  for(const [id,notes] of Object.entries(s.notes)){
    if(!sequence.includes(id)||!Array.isArray(notes)||notes.length!==2||notes.some(n=>typeof n!=='string'||n.length>6000))throw Error(tr('手记内容不符','Invalid notes'));
    r.notes[id]=notes;
  }
  for(const [id,answer] of Object.entries(s.picks)){
    if(!core.some(c=>c.id===id)||![0,1,2].includes(answer))throw Error(tr('答题记录无效','Invalid response'));
    r.picks[id]=answer;
  }
  r.track=routes.find(([code])=>s.track===code)?.[0]||r.path;
  function invalid(){throw Error('Invalid practice data')}
  for(const key of ['votes','history','preview','pending'])if(key in s&&(!s[key]||typeof s[key]!=='object'||Array.isArray(s[key])))invalid();
  for(const [n,value] of Object.entries(s.votes||{})){
   if(!/^[1-6]$/.test(n)||!Array.isArray(value)||value.length!==2||!value.every(v=>[0,1,2].includes(v)))invalid();
   r.votes[n]=value.slice();
  }
  for(const [n,day] of Object.entries(s.history||{})){
   if(!Object.hasOwn(r.picks,n)||!Number.isInteger(day)||day<0||day>4000000)invalid();
   r.history[n]=day;
  }
  if(s.preview){
   const {takes,waive,lead,draft,edit}=s.preview;
   if(!(takes===null||(Number.isInteger(takes)&&takes>=180&&takes<=300))||![0,30,null].includes(waive)||![-1,0,1,2].includes(lead)||typeof draft!=='string'||draft.length>350||typeof edit!=='boolean')invalid();
   r.preview={takes,waive,lead,draft,edit};
  }
  if(s.anchor!=null&&(!Number.isInteger(s.anchor)||s.anchor<0||s.anchor>400000))invalid();
  r.anchor=s.anchor??null;
  if(s.recent!=null&&(!Number.isInteger(s.recent)||s.recent<0||s.recent>6))invalid();
  r.recent=r.votes[s.recent]?s.recent:(+Object.keys(r.votes).at(-1)||0);
  for(const [n,choice] of Object.entries(s.pending||{})){
   if(!/^[1-6]$/.test(n)||![0,1,2].includes(choice))invalid();
   r.pending[n]=choice;
  }
  r.trackAt=routes.some(([code,list])=>code===r.track&&list.includes(s.trackAt))?s.trackAt:r.path?r.last:'';
  return r;
}
try{const raw=localStorage.getItem(storeKey);if(raw)state=validate(JSON.parse(raw));}catch{stored=false;}
function save(){
  if(state.anchor==null&&(state.started||state.preview.edit||state.preview.lead!==-1||state.preview.takes!=null||state.preview.waive!=null||state.recent||Object.keys(state.pending).length))state.anchor=dayKey();
  try{localStorage.setItem(storeKey,JSON.stringify(state));stored=true;}catch{stored=false;}
  document.querySelectorAll('.status').forEach(el=>el.textContent=storageInfo());
}
function storageInfo(){return stored?tr('练习暂存在本浏览器。换设备、移动文件或清除数据前，请导出备份。','Your work stays in this browser. Back it up before moving the file, switching devices or clearing browser data.'):tr('当前仅保留在本页。关闭前请导出手记备份。','Your work will disappear when you close this page. Download a backup now.');}
function msg(text){$('msg').textContent=text;$('msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('msg').hidden=true,3900);}
const esc=str=>str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const done=k=>state.done.includes(k);
const link=(id,text,cls='btn')=>`<a class="${cls}" href="#${id}">${text}</a>`;
const range=(i,n=4)=>plan.slice(i*n,i*n+n);
const intro=(key,title,body)=>`<div class="intro"><div class="label">${key}</div><h1>${title}</h1><p>${body}</p></div>`;
const titleOf=id=>pages[id]?.title||tr('课程首页','All lessons');
const readName=id=>core.find(c=>c.id===id)?.short||({start:tr('课前导读','Before you start'),...Object.fromEntries(units.map((u,i)=>['r'+(i+1),tr('经营会 ','Meeting ')+(i+1)])),midterm:tr('基础结业考','Midterm'),exam:tr('毕业考','Final')})[id];
function progress(){
  const n=core.filter(x=>done(x.id)).length;
  $('progress').textContent=tr(`已完成 ${n} / 36`,`${n} / 36 done`);
  $('fill').style.width=(100*n/36)+'%';
}
const companyNames=()=>[tr('候场制作社','Standby Productions'),tr('小满花房','Mayflower Studio'),tr('耳边工坊','Earshot Studio'),tr('慢拍照相馆','Slow Shutter Studios')];
const places=[0,0,0,1,1,2,2,3,3];
const bookOf=i=>companyNames()[places[i]];
const reviewKeys=sequence.filter(x=>x.startsWith('r')||['midterm','exam'].includes(x));
const boundary=i=>i===2||i===8?'<div class="separator">'+link(i===2?'midterm':'exam',i===2?tr('基础结业考　·　烘焙门店的培训片　→','Midterm · Training day at the bakery →'):tr('独立毕业考　·　南窗洗衣店　→','Final · South Window Laundry →'),'')+'</div>':'';
let takes=240, tried=false;
function sample(){
 const bars=Array.from({length:121},(_,i)=>{
   const h=Math.round(2+Math.sin(i*.115+.32)**2*(14+21*Math.abs(Math.sin(i*6.7)*Math.cos(i*2.071)))+5*Math.sin(i)**2);
   return `M${2+4*i} ${42-h}v${2*h}`;
 }).join(' ');
 return `<div class="meter">
  <div class="meterhead"><label for="takes">${tr('合成次数','Takes generated')}</label><div class="counter"><button data-step="-1" aria-label="${tr('少一次','One fewer take')}">−</button><strong id="reading"></strong><button data-step="1" aria-label="${tr('多一次','One more take')}">+</button></div></div>
  <div class="wave">
   <svg viewBox="0 0 484 84" aria-hidden="true" preserveAspectRatio="none"><defs><path id="sound" d="${bars}" stroke-width="2.4" stroke-linecap="round"/><clipPath id="played"><rect id="mask" width="242" height="84"/></clipPath></defs>
    <use href="#sound" stroke="#668594"/><use href="#sound" stroke="#ffa273" clip-path="url(#played)"/><path stroke="#fff5db" stroke-dasharray="2 3" d="M242 0v84"/></svg>
   <input type="range" id="takes" step="1" min="180" max="300" value="${takes}">
  </div>
  <div class="stops">${[180,240,241,300].map(i=>`<button data-count="${i}">${i}</button>`).join('')}</div>
  <div class="measure"><div>${tr('直接成本','Direct costs')}<strong id="spent"></strong></div><div>${tr('扣除直接成本后','Left after direct costs')}<strong id="left" aria-live="polite"></strong></div></div>
  <p id="implication"></p>
 </div>`;
}
function quote(){
 const v=2400-takes*10;
 const money=x=>(x<0?'−':'')+tr('¥','CNY ')+Math.abs(x).toLocaleString('en-US');
 $('takes').value=takes;
 $('reading').textContent=String(takes);
 $('mask').setAttribute('width',4*(takes-180)+4);
 $('spent').textContent=money(4800-v);
 $('left').textContent=money(v);
 document.querySelectorAll('[data-count]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.count===takes)));
 document.querySelectorAll('[data-step]').forEach(b=>b.disabled=(b.dataset.step==='1'?takes===300:takes===180));
 $('implication').textContent=v>0?tr('还能合成 '+v/10+' 次，就用完这笔钱。房租等开支还没扣。','You have '+v/10+(v===10?' take':' takes')+' left before the fee runs out. Rent still has to come out of this.'):v===0?tr('这笔钱刚好用完。点一下「+」，再试一遍。','The fee just covers direct costs. Tap + for one more take.'):tr('多花的这笔钱由谁承担？展开下方剪辑记录再判断。','Who should pay? Compare the approved sample with the edit log below.');
}
const packButton=()=>`<button class="pack" data-pack>↓ ${tr('打包下载 9 张表','Get all 9 workbooks')} <span>ZIP</span></button>`;

const fontKey='obs.reading';
let viewSize=0,plain=false;
try{
 const pref=localStorage.getItem(fontKey)||'';
 plain=pref.startsWith('sans');
 viewSize=Number(pref.split('/')[1])||0;
 if(![-1,0,1,2].includes(viewSize))viewSize=0;
}catch{}
function typeControl(){
 return `<div class="typegroup" role="group" aria-label="${tr('正文显示','Reading preferences')}">
  <button data-size="-1" aria-label="${tr('减小字号','Smaller text')}">A−</button>
  <button data-size="1" aria-label="${tr('增大字号','Larger text')}">A+</button>
  <button data-font></button></div>`;
}
function setType(){
 $('content').style.setProperty('--adjust',viewSize*.125+'rem');
 $('content').classList.toggle('plainbody',plain);
 const b=document.querySelector('[data-font]');
 if(b){
  b.textContent=plain?tr('换宋体','Use serif'):tr('换黑体','Use sans');
  document.querySelector('[data-size="-1"]').disabled=viewSize<=-1;
  document.querySelector('[data-size="1"]').disabled=viewSize>=2;
 }
}
$('content').addEventListener('click',async event=>{
 const act=event.target.closest('button');
 if(!act)return;
 if(act.hasAttribute('data-brief')){
   const n=Number(act.dataset.brief);
   document.querySelectorAll('[data-brief]').forEach(b=>b.setAttribute('aria-pressed',String(b===act)));
   $('margin').textContent='300,000 − 30,000 − '+n+' × 800 = '+money(270000-n*800);
 }
 if(act.matches('[data-size],[data-font]')){
  if(act.hasAttribute('data-font'))plain=!plain;
  else viewSize=Math.min(2,Math.max(-1,viewSize+Number(act.dataset.size)));
  setType();
  try{localStorage.setItem(fontKey,(plain?'sans':'serif')+'/'+viewSize);}catch{}
 }
 if(act.matches('[data-count],[data-step]')){
   tried=true; takes=Number(act.dataset.count)||takes+Number(act.dataset.step);state.preview.takes=takes;save();quote();
 }
 if(act.dataset.do==='share'){
   const text=tr('第 241 次合成，谁买单？\n','Who pays for take 241?\n')+
    Array.from(document.querySelectorAll('.hero .text p'),p=>p.textContent).join(' ') +
    tr('\n已经合成了 240 次。你会重新合成吗？做决定前，你想查哪份记录？\n开源商学院 · 第 22 课（虚构案例）','\nYou’ve made 240 takes. Would you record one more? What would you check first?\nOpen Business School · Lesson 22 (fictional case)')+
    (projectSite()?'\n'+projectSite().site+'#'+lang+'/pricing':'');
   try{await navigator.clipboard.writeText(text);msg(tr('题目已复制，不含答案和手记。','Case copied. Answers and notes stay here.'));}
   catch{download(tr('第241次合成.md','take-241.md'),text);}
 }
});
$('content').addEventListener('input',e=>{if(e.target.id==='takes'){tried=true;takes=Number(e.target.value);state.preview.takes=takes;save();quote();}});


function host(){
 const guide=library[lang].huddle;
 return `<div class="journal huddle"><div class="line meta"><span class="label">${tr('15 分钟团队小会　/　虚构案例','15-minute team meeting　/　Fictional case')}</span>${typeControl()}</div>
 <div class="participant"><div><b>${tr('主持人专用','Host copy')}</b><br>${tr('只把学员页发给大家。打印本页也只会打印练习题。','Share only the participant sheet. Printing this page also gives you the exercise without the answers.')}</div><button class="primary" data-handout>↓ ${tr('学员页 · PDF','Participant sheet · PDF')}</button></div>
 <div class="kitcard"><button data-kit>↓ ${tr('双语教师包 · ZIP','Teaching kit · ZIP')}</button><p>${tr('教师包里有答案。先让学员投票，再发未修改的原表。首次打开，对照 C22 与 D22。','The kit contains answers. Share only the one-page handout before the vote. Then use a fresh spreadsheet and compare C22 with D22.')}</p></div>
 ${classCard()}
 <section class="paperonly"><h1>${library[lang].participant.title}</h1>${library[lang].participant.body}</section>
 <article class="article"><h1>${guide.title}</h1>${guide.body}</article>
 <div class="controls">${link('22',tr('回看第 22 课','Read Lesson 22'),'btn primary')}${fileLink(tools[0])}${link('r6',tr('下一场经营会','Next team meeting'),'small')}${link('pricing',tr('试算成本 ↗','Run the numbers ↗'),'small')}</div>${roundInvite(1)}${saveCase()}</div>`;
}
// Show links only on a standard GitHub project site. Keep local files self-contained.
function projectSite(){
 if(location.protocol!=='https:')return null;
 const host=location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
 const path=location.pathname.match(/^\/([A-Za-z0-9_-][A-Za-z0-9_.-]*)\/(?:index\.html)?$/);
 if(!host||!path)return null;
 return {site:location.origin+'/'+path[1]+'/',repo:'https://github.com/'+host[1]+'/'+path[1]};
}
function saveCase(){
 const p=projectSite();
 if(!p)return '<p class="file-return">'+tr('离线版 · 保存整个解压文件夹。GitHub 项目名为 ai-business-decisions。','Offline copy · Keep the unzipped folder. To find updates on GitHub, look for ai-business-decisions.')+'</p>';
 const label=tr('在 GitHub 打开项目 ↗','View on GitHub ↗');
 return '<div class="return-card"><a class="project-link" href="'+p.repo+'">'+label+'</a><span>'+tr('想下次再用？在仓库点 Star，或直接用浏览器收藏本页。','To come back, star the repository or bookmark this page in your browser.')+'</span></div>';
}
const sampleClause=()=>tr('与审定样片不符的部分由工坊免费纠正，不占用修改次数。两轮修改用完后，新增要求须经馆方指定编辑确认范围、费用和交期，工坊才开始制作。','We’ll fix any differences from the approved sample at no charge. Those fixes don’t count toward the two rounds of revisions. After both rounds, we’ll wait for the museum’s designated editor to confirm the scope, fee and deadline for any new requests.');
function pricing(){
 return `<section class="hero case-price">
   <div class="text">
    <div class="kicker">${tr('第 22 课试做　/　虚构案例','Case 22　/　Two-minute exercise　/　Fictional')}</div>
    <h1>${tr('第 <em>241</em> 次合成，<span>谁买单？</span>','Who pays for <span>take <em>241</em>?</span>')}</h1>
    <p>${tr('老师希望语音导览多停一秒。假设要重新合成一次。展馆已经用完两轮修改，工坊承诺免费纠正自己的差错。','A teacher wants a longer pause in an audio guide. Assume it takes a new recording. The museum has used both rounds of revisions. Your studio fixes its own mistakes for free.')}</p>
    <p class="price-facts">${tr('馆方付 4,800 元买 60 条成品。开工 600 元，每条剪辑 30 元，每合成一次 10 元，废稿也算。','The museum pays CNY 4,800 for 60 tracks. Setup costs 600, editing costs 30 per track and each AI take costs 10, including rejects.')}</p>
   </div>
   ${sample()}
   <div class="decision-block">
   <details id="edit-log"><summary>${tr('翻开剪辑记录 · 该谁付钱？','Open the edit log. Who pays?')}</summary>
    <div><p><strong>${tr('样片里有停顿。','The approved sample had a pause.')}</strong> ${tr('是工坊在剪辑时把它缩短了。按约补做，馆方不加钱。第 241 次让工坊多花 10 元，直接成本合计 4,810 元。','Your editor cut it short. Make the correction at no extra charge. Take 241 brings direct costs to CNY 4,810. Your studio absorbs the extra 10.')}</p>
    <p><b>${tr('如果成品和样片一致呢？','What if the track matched the sample?')}</b> ${tr('先请馆方指定编辑确认新要求、费用和交期。预算不能增加，就商量删减其他工作。','Ask the museum’s designated editor to approve the change, fee and deadline first. If the budget is fixed, agree on what to drop.')}</p>
    <p id="clause">${sampleClause()}</p><button id="copy-clause">${tr('复制这段报价条款','Copy this clause')}</button>${roundInvite(1)}</div>
   </details>
   </div>
   <div class="offers controls">
    <button class="primary" data-tool="0">↓ ${tr('定价表','Pricing sheet')} <span>XLSX</span></button>
    ${link('22',tr('两种报价怎么算 →','Compare quotes →'),'btn sub')}
    ${link('huddle',tr('带一堂 15 分钟的课','Teach this in 15 minutes'),'call')}
    <button class="plain" data-do="share">${tr('复制题目','Copy the question')}</button>
   </div>
  </section>
  <section class="after-price"><div>
   <h2>${tr('定价表里先看这两个格子','Open the sheet before you edit it')}</h2>
   <p>${tr('打开 01-ai-pricing.xlsx，选“中文”。先比较 C22 和 D22，240 次还剩 0 元，241 次亏 10 元。两列按验收计费，馆方都付 4,800 元。','Open 01-ai-pricing.xlsx. Compare C22 with D22 on one tab. At 240 takes you have nothing left. At 241 you’re CNY 10 short. The museum pays the same CNY 4,800 in both columns.')}</p>
   <p>${tr('再另存一份，试试已经合成的 180 次里有 30 次免单时，按次数报价会怎样。','Save a second copy. What happens if you waive the fee on 30 of the 180 takes you’ve already made?')}</p>
   <div class="controls">${link('tools',tr('试算免单 · 选经营表','Test the waiver · Browse tools'),'btn')}${link('currency',tr('用加元重算','Try a Canadian example'),'small')}</div></div>
   <div>${roundInvite(1)}${saveCase()}<p class="more-links">${link('opening',tr('下一题 · 亏钱的合同还续吗？','Next case · Would you renew a contract that lost money?'),'')}${link('home',tr('全部 36 课','All 36 cases'),'')}</p></div>
  </section>`;
}
let waived=0;
function waiver(){
 return `<section class="waiver">
 <h2>${tr('180 次已经做完，免收 30 次会怎样？','You’ve made 180 takes. What if you waive the fee on 30?')}</h2>
 <p>${tr('馆方预算 4,800 元。甲的准备费 900 元，另收每次 22 元。乙按验收计费，60 条共付 4,800 元。','The museum has CNY 4,800. Quote A is CNY 900 plus 22 per billable take. Quote B is CNY 4,800 for 60 approved tracks.')}</p>
 <div class="controls">${[0,30].map(n=>`<button data-waive="${n}" aria-pressed="${n===waived}">${tr(n?'30 次免单':'全部收费',n?'Bill only 150':'Bill all 180')}</button>`).join('')}</div>
 <div id="waiver-output" aria-live="polite"></div>
 <p class="sheet-note">${tr('另存一份 01 定价表。把“中文”页 D7 设为 180，D8 从 0 改为 30。看 D17 的成本和 D18、D21 两种账单。','In a copy of workbook 01, set D7 to 180 and change D8 from 0 to 30. Check D17 for costs and D18 and D21 for the invoices.')}</p></section>`;
}
function feeResult(){
 const cost=600+60*30+180*10,a=900+(180-waived)*22,b=4800;
 const row=(cn,en,n)=>'<div><span>'+tr(cn,en)+'</span><b>'+money(n)+'</b></div>';
 $('waiver-output').innerHTML='<div class="margins">'+row('直接成本','Direct costs',cost)+row('甲 · 按次','A · By take',a)+row('乙 · 按验收','B · By track',b)+'</div><p>'+tr(waived?'甲少收 660 元，只够支付直接成本。乙仍剩 600 元。':'甲超过馆方预算 60 元。现在试试免收其中 30 次。',waived?'A falls by CNY 660 and just covers direct costs. B still leaves CNY 600 before overhead.':'A exceeds the museum’s budget by CNY 60. Now waive the fee on 30 takes.')+'</p>';
 document.querySelectorAll('[data-waive]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.waive===waived)));
}
$('content').addEventListener('click',async e=>{
 const btn=e.target.closest('button');
 if(!btn)return;
 if(btn.id==='copy-clause'){
  try{await navigator.clipboard.writeText(sampleClause());msg(tr('已复制条款。','Clause copied.'))}
  catch{download(tr('修改条款.md','revision-clause.md'),sampleClause())}
 }
 if(btn.hasAttribute('data-waive')){waived=+btn.dataset.waive;state.preview.waive=waived;save();feeResult();$('waiver-output').scrollIntoView({block:'nearest'})}
});

let activeRoute=null,lead=-1,draft='';
function openerNote(){
 if(state.notes['01']?.[0])return `<p class="saved">${tr('第 1 课已有手记。原文会保留。','You already have a note in Lesson 1. It will stay as you left it.')}</p>`;
 return `<label for="firstReply">${tr('试写一句回信（选填）','Your first line (optional)')}</label>
 <textarea id="firstReply" maxlength="350" rows="2" placeholder="${tr('关于今年的续约，我想先确认……','Before we renew, could you confirm…')}">${esc(draft)}</textarea>
 <small>${tr('只写虚构内容。点下方按钮后，草稿会放入第 1 课手记。','Use fictional details only. Continue to move your draft to Lesson 1.')}</small><small class=status>${storageInfo()}</small>`;
}
$('content').addEventListener('input',e=>{if(e.target.id==='firstReply'){draft=e.target.value;rememberTrial()}});
$('content').addEventListener('click',e=>{
 const a=e.target.closest('#evidence a');
 if(!a||!$('firstReply')||!draft.trim()||state.notes['01']?.[0]||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 state.notes['01']=[draft.trim(),state.notes['01']?.[1]||''];
 draft='';rememberTrial();
});
function caseLead(c,p){
 if(c.id!=='01'||lead<0)return p.lead;
 return tr([
 '合同没给简报份数设上限。你准备答应客户之前，先看去年交了多少份，每份又花了多少钱。',
 '你刚查到，剧团去年拿了 480 份简报。把这笔年费摊开算算，做到第几份，年费就不够了？',
 '你刚看过两份简报。先算算每份都请舞台顾问复核的成本，再决定哪些变动可以只发一条提醒。'
 ][lead],[
 'The client can request unlimited briefs. Before you agree to another year, check how many went out and what each one cost.',
 'The team delivered 480 briefs. With a fixed annual fee, how far through that stack can you get before the money runs out?',
 'Think back to the two briefs. Work out what it costs to have a consultant check every brief. Which changes could you cover with a simple alert?'
 ][lead]);
}
function previewEvidence(){
 if(lead<0)return '';
 const options=[
  tr('合同按账号收费。20 个账号一年共 30 万元，简报不限份数。客户每多要一份，你们又得做一份。','The client pays 300,000 yuan a year for 20 accounts and unlimited briefs. Each extra brief takes time to prepare.'),
  tr('去年按 240 份排的班，实际交了 480 份。先是舞美组，后来票务和场务也来要。账号数没变。','You planned for 240 briefs. Then the box office and the house crew started requesting their own. With the same 20 accounts, you delivered 480.'),
  tr('每份简报都要顾问看半小时。一次改的是侧门收货时间，另一次改的是舞台宽度。两份都得请顾问签字吗？','A consultant spends half an hour on each brief. One brief flagged a change in delivery time. The other flagged a narrower stage. Do both changes need the same review?')
 ];
 return `<div class="finding"><b>${tr(['续约合同','交付记录','顾问的两份样本'][lead],['The contract','The delivery log','Two briefs from the consultant'][lead])}</b><p>${options[lead]}</p></div>
 <div class="nextcase"><p>${tr('愿意按原价续吗？先想好怎么回，再去第一课核对成本。','Would you renew at the same price? See if your answer holds up when you run the numbers.')}</p>
 ${openerNote()}${link('01',tr('进第 1 课算这笔账 →','Work it out in Lesson 1 →'),'btn primary')}</div>`;
}
function firstCase(){
 return `<section id="welcome" tabindex="-1" aria-labelledby="first-title">
  <div class="setup">
   <div class="kicker">${tr('第一幕　·　巡演前的一个电话','Your first case　/　Backstage')}</div>
   <h2 id="first-title">${tr('老客户想再签一年','“Can we renew at last year’s price?”')}</h2>
   <p>${tr('你刚接手一家为巡演剧团做简报的制作社。剧场一改安排，AI 就把变化找出来，再由舞台顾问告诉剧组该怎么办。','You’ve just taken over a small studio that helps theater companies on tour. AI spots changes in each venue’s plans. A stage consultant checks the details and tells the crew what to do.')}</p>
   <p>${tr('老客户想按原价续约，下午四点等你答复。你把好消息告诉负责签字的顾问。电话那头静了一会儿。','A regular client wants an answer by four. You call the consultant to share the good news. There’s a pause.')}</p>
   <blockquote>${tr('“那我下半年还要每周六来吗？”','“Does that mean I’m working Saturdays for another six months?”')}</blockquote>
  </div>
  <div class="ask">
   <h3>${tr('回信之前，你想先查什么？','What would you check first?')}</h3>
   <p>${tr('选一项就能写回信，三份材料都可以查。','Pick a record to reveal the reply box. You can check all three.')}</p>
   <div class="leads">${tr(['合同里答应了客户什么？','去年到底做了多少份？','顾问的时间花在哪儿？'],['What did we promise?','How much work did we deliver?','What took the consultant’s time?']).map((v,i)=>`<button data-lead="${i}" aria-pressed="${lead===i}" aria-controls="evidence"><span>${v}</span><i aria-hidden="true">↘</i></button>`).join('')}</div>
   <div id="evidence" aria-live="polite">${previewEvidence()}</div>
   <a class="skipcase" href="#01">${tr('直接读第 1 课 →','Go straight to Lesson 1 →')}</a>
   ${current==='opening'?`<div class="opening-extras">
    <details class="opening-calc"><summary>${tr('核算 337、338 和 480 份','Check 337, 338 and 480 briefs')}</summary>${renewal()}</details>
    <div class="controls"><button data-renewal>↓ ${tr('第 1 课续约表 · XLSX','Case 1 worksheet · XLSX')}</button></div>
    <small>${tr('本题用 first-case.xlsx。九表包中的 06 计算客户留存，另有用途。','Use first-case.xlsx here. Workbook 06 in the nine-sheet pack measures customer retention.')}</small>${roundInvite(2)}${saveCase()}</div>`:''}
  </div>
 </section>`;
}
function routesView(){
 return `<section class="pathways" id="paths" tabindex="-1">
   <div class="kicker">${tr('选课指南','Choose your path')}</div>
   <h2>${tr('带着手头的问题来学','What are you working on?')}</h2>
   <p>${tr('每课约 35–50 分钟。只学你用得上的几课，或每周四课，九周学完。先写决定，再展开讲评。','Allow 35–50 minutes per case. Pick a few or work through four a week for nine weeks. Write your decision before you open the discussion.')}</p>
   <div class="routes">${routes.map(([code,ids,t,d])=>`<section><h3>${tr(...t)}</h3><p>${tr(...d)}</p><div>${ids.map(k=>link(code+'/'+k,`${done(k)?'✓ ':''}${k} · ${readName(k)}`,'')).join('<span aria-hidden="true"> / </span>')}</div></section>`).join('')}</div>
   <div class="options"><strong>${tr('只想先试一试？','Short on time?')}</strong>${link('rounds',tr('三分钟做一题','Try a three-minute case'),'')}${link('pricing',tr('试算一次 AI 报价','Try the AI pricing calculator'),'')}${link('huddle',tr('主持一场 15 分钟的小会','Run a 15-minute team meeting'),'')}${link('currency',tr('用本地货币试算','Work in your own currency'),'')}</div>
 </section>`;
}
function routeCue(k,end=false){
 if(!activeRoute)return '';
 const [code,ids,t]=activeRoute,i=ids.indexOf(k),last=i===ids.length-1;
 if(i<0)return '';
 if(end)return `<div class="trailfinish">${link(last?'paths':code+'/'+ids[i+1],last?tr('这条路线学完了，回去选课 →','End of this path · Choose another →'):tr('沿这条路线继续到 ','Next on this path · ')+ids[i+1]+' '+readName(ids[i+1])+' →','btn primary')}</div>`;
 return `<div class="trail"><span>${tr(...t)}　·　${i+1} / ${ids.length}</span>${ids.map(id=>link(code+'/'+id,id,id===k?'here':'')).join('')}${link('paths',tr('换路线','Paths'),'back')}</div>`;
}
function unitGuide(){
 const guide=library[lang].moneyGuide;
 return `<div class="journal huddle localunits"><div class="line meta"><div class="label">${tr('本币练习 · 虚构案例','Local pricing · Fictional example')}</div>${typeControl()}</div>
 <article class="article"><h1>${guide.title}</h1><button data-cad class="primary">↓ ${tr('下载加元定价示例','Get the CAD example')} · XLSX</button>${guide.body}</article>
 <div class="controls">${link('pricing',tr('试算原题 →','Try the original case →'),'btn primary')}${link('tools',tr('全部工作簿','All workbooks'))}</div></div>`;
}
$('content').addEventListener('click',e=>{
 const btn=e.target.closest('[data-lead]');if(!btn)return;
 lead=Number(btn.dataset.lead);rememberTrial();
 document.querySelectorAll('[data-lead]').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.lead===lead)));
 $('evidence').innerHTML=previewEvidence();
 document.querySelector('#evidence a').href=route('01');
 if($('evidence').getBoundingClientRect().bottom>innerHeight)$('evidence').scrollIntoView({block:'nearest'});
});
function home(){
 const {key:choice,to:resume}=courseSpot();
 const returning=state.started||state.done.length||Object.keys(state.notes).length||Object.keys(state.picks).length;
 const button=resume==='paths'?tr('选下一条路线','Pick another path'):resume==='journal'?tr('回看手记','Review notes'):tr('继续 · ','Resume · ')+(/^\d\d$/.test(choice)?choice+' ':'')+readName(choice);
 return `<section class="welcome">
   <div class="invitation">
    <div class="kicker">${tr('给创业者和管理者的免费案例课','A free course for founders and managers')}</div>
    <h1>${tr('怎么把 <em>AI</em><br>做成一门生意？','The business<br>side of <em>AI</em>')}</h1>
    <p>${tr('从一家巡演制作社开始，轮流接手四门生意。你来给服务报价、决定该不该招人，也要想清楚，哪些事可以交给 AI。','Take charge of four small businesses, one at a time. Price a service, decide when to hire and work out which decisions you can leave to AI.')}</p>
    <div class="controls">${returning?link(resume,button+' →','btn primary resume-course'):''}${link('opening',tr('试上 2 分钟 →','Try a 2-minute case →'),returning?'btn':'btn primary first-button')}${link('paths',tr('按问题选课','Pick a path'),'bare')}</div>
    <div class="fine">${tr('36 课 · 9 个经营工具 · 无需编程或 AI 账号','36 cases · 9 workbooks · No coding or AI account needed')}</div>
    <div class="quicklinks">${link('pricing',tr('报个价','Price a job'),'')}${link('lead/10',tr('要不要招人','Decide whether to hire'),'')}${link('huddle',tr('带一堂课','Teach a class'),'')}${link('currency',tr('换成本币','Use local prices'),'')}${link('rounds',tr('六道短练习','Quick cases'),'')}</div>
   </div>
   <figure><a href="#opening" aria-label="${tr('进入巡演案例','Try the theater case')}">${$('art').innerHTML}</a>
    <figcaption><span>${tr('第一站　/　候场制作社','First stop　/　Standby Productions')}</span><span>01 — 12</span></figcaption></figure>
 </section>
 ${firstCase()}
 <div class="shelf"><div><strong>${tr('带走练习工具','Take the workbooks with you')}</strong><p>${tr('英文和中文随时可切换。练习保存在本机。','English and Chinese. Your notes stay on this device.')}</p></div>
 <div class="controls">${link('start',tr('学习指南','Study guide'),'pick')}${link('tools',tr('挑一张表','Browse workbooks'),'pick')}${packButton()}${location.protocol.startsWith('http')?'<a class="btn" download href="books/reader.zip">↓ '+tr('离线课程','Offline course')+'</a>':''}</div></div>
 ${routesView()}

 <div class="band">
   <div class="line sectiontitle"><h2>${tr('四门生意，九次经营会','Four businesses, nine meetings')}</h2><div class="controls">${link('start',tr('课前导读','How to start'),'small')}${link('methods',tr('查阅 36 种方法 ↗','Field guide ↗'),'small')}</div></div>
   <div class="jumps">${[0,3,5,7].map((i,k)=>`<button data-unit="${i}"><span>${['01–12','13–20','21–28','29–36'][k]}</span>${companyNames()[k]} ↓</button>`).join('')}</div>
   ${units.map(([no,title,desc],i)=>`<section id="group-${i}" class="group"><div class="brief"><div class="label">${no}　/　${bookOf(i)}</div><h3>${title}</h3><p>${desc}</p>
      <div class="tail">${link('r'+(i+1),tr('经营会 ','Meeting ')+(i+1)+'　↗','small')}</div></div><div>${range(i).map(c=>link(c.id,
        `<span class="num">${c.id}</span><b>${c.title}</b><span class="weak small">${c.short}</span><span class="arrow ${done(c.id)?'done':''}">${done(c.id)?'✓':'→'}</span>`,'row')).join('')}</div></section>${boundary(i)}`).join('')}
    <div class="tail line">${link('map',tr('按问题找课','Find a case'))}${link('journal',tr('查看手记　→','My notes →'),'btn primary')}</div></div>`;
}
function curriculum(){
  return intro(tr('CURRICULUM　/　课程地图','Course map'),tr('你眼下要做哪一个决定？','What do you need to decide?'),tr('按课题、作业或关键词找课。也可以从一家小店开始，跟着它上完一组。','Search for a topic or assignment, or follow one team through a full set of cases.'))+
    `<div class="searchrow"><input type="search" id="find" placeholder="${tr('试试「报价」「招人」「现金」','Try pricing, hiring or cash')}" aria-label="${tr('查找课程','Search lessons')}"/><span id="hits" role="status"></span>${link('methods',tr('方法速查　↗','Field guide ↗'))}</div>`+
    units.map(([no,t,d],i)=>`<section class="mapchapter"><div class="maphead"><span class="label">${no}　/　${bookOf(i)}</span><h2>${t}</h2><p>${d}</p></div>
      <div class="mapgrid">${range(i).map(c=>`<a href="#${c.id}" data-map="${c.id}" class="sheet">
        <div class="label">${c.id}　${c.short} ↗</div><h3>${c.title}</h3><p>${c.goal}</p>
        <p><b>${tr('作业　','Assignment · ')}</b>${c.task}</p><p class="weak"><b>${tr('自查　','Check · ')}</b>${c.check}</p></a>`).join('')}</div></section>`).join('');
}
function filterMap(){
 const word=$('find').value.trim().toLowerCase();
 let n=0;
 document.querySelectorAll('[data-map]').forEach(el=>{
  const i=Number(el.dataset.map)-1,j=Math.floor(i/4);
  el.hidden=!([bookOf(j),units[j][1],...Object.values(core[i])].join(' ').toLowerCase().includes(word));
  if(!el.hidden)n++;
 });
 document.querySelectorAll('.mapchapter').forEach(el=>el.hidden=!el.querySelector('[data-map]:not([hidden])'));
 $('hits').textContent=n?tr(`${n} 课`,`${n} found`):tr('没有找到，换个说法试试','No matches. Try a different term.');
}
$('content').addEventListener('click',e=>{
 const btn=e.target.closest('button[data-unit]');
 if(btn)$('group-'+btn.dataset.unit).scrollIntoView();
});
$('content').addEventListener('input',e=>{if(e.target.id==='find')filterMap();});
function review(){
 return intro(tr('STUDIO　/　经营会与考试','Team meetings & exams'),tr('把四次决定放到一张纸上','Four decisions, one meeting'),tr('遇到新材料，允许改口。请在改过的那一行旁边，写下让你改变主意的那句话或那个数字。','New information may change your mind. Beside each revision, jot down the number or remark that did it.'))+
  link('huddle',tr('试开一场 15 分钟的定价会 →','Host a 15-minute pricing meeting →'),'btn primary')+
  reviewKeys.map(id=>{
    const i=Number(id.slice(1))-1;
    const line=id==='exam'?tr('毕业考　/　60 分钟','Final · 60 min'):id==='midterm'?tr('基础结业考　/　35 分钟','Midterm · 35 min'):bookOf(i)+'　/　'+number(4*i+1)+' — '+number(4*i+4)+tr(' 课',' ');
    return `<section class="panel"><div class="label">${line}</div><h3>${titleOf(id)}</h3><p>${id==='midterm'?tr('一家烘焙连锁想赶在周五拿到培训片。','Eight bakeries need training videos by Friday.'):id==='exam'?tr('经理说有六家店要换洗衣服务。师傅看了看已经装上车的布袋。','Six hotels may switch laundries. The driver counts the bags already on the truck.'):units[i][2]}</p><div class="controls">${link(id,done(id)?tr('查看答卷','Review your work'):tr('进入练习　→','Open case →'),'btn primary')}</div></section>`;
 }).join('')+link('journal',tr('查看所有手记　→','See all notes →'));
}
function rail(){
 const unit=current==='midterm'?2:['exam','midterm'].includes(current)?8:current==='start'?0:current.startsWith('r')?Number(current.slice(1))-1:Math.floor((Number(current)-1)/4);
 return `<aside class="rail">${link('start',tr('开学导读','How to study'),'extra')}${units.map((u,i)=>`<details ${unit===i?'open':''}><summary>${number(i*4+1)}　${u[1]}</summary>${range(i).map(c=>link(c.id,'<span>'+c.id+'</span>'+c.short+(done(c.id)?' ✓':''),'')).join('')}${link('r'+(i+1),tr('经营会 ','Meeting ')+(i+1)+tr('　·　合并作业',' · Group exercise'),'extra')}</details>${i===2?link('midterm',tr('基础结业考　↗','Midterm ↗'),'extra'):''}`).join('')}${link('exam',tr('毕业考　↗','Final ↗'),'extra')}${link('methods',tr('方法速查　↗','Field guide ↗'),'extra')}</aside>`;
}

function methodsPage(){
 const introText=methods.body.split('<h2>')[0];
 const list=methods.body.split('<h2>').slice(1).map((s,i)=>{
   const [headline,content]=s.split('</h2>');
   return `<details><summary>${headline}</summary><div class="answer">${content}<p>${link(core[i].id,tr('回到第 ','Go to Lesson ')+core[i].id+tr(' 课　→',' →'),'small')}</p></div></details>`;
 }).join('');
 return `<div class="journal"><div class="intro"><div class="label">${tr('FIELD GUIDE　/　方法速查','Field guide')}</div><h1>${methods.title}</h1>${introText}</div><div class="controls"><button data-do="all">${tr('展开全部解析','Show answers')}</button>${link('map',tr('完整课程地图','All lessons'))}</div><article class="article">${list}</article></div>`;
}
const journalBtns=()=>`<div class="controls"><button data-do="export">${tr('导出手记 Markdown','Export notes · Markdown')}</button><button data-do="backup">${tr('备份进度 JSON','Back up progress · JSON')}</button><button data-do="restore">${tr('导入进度','Restore')}</button></div>`;
let notePosition=null;
function lookBack(k){
 if(k!=='12'&&k!=='exam')return '';
 const earlier=(k==='12'?['start','01']:['start','01','12']).filter(id=>state.notes[id]?.some(line=>line.trim()));
 const ask=k==='12'?tr('客户自己能写简报了。现在你会把电话打给谁，想看哪一张图？','The client can write the brief now. Who would you call, and which drawing would you ask to see?'):tr('把给剧团的回信和交给洗衣店的安排放在一起。明天换个人来做，哪几件事他可以自己决定，不必打电话问你？','Compare your reply to the theater with your instructions to the laundry team. If somebody took over tomorrow, what could they do without calling you back?');
 return `<section class="lookback"><h3>${tr('回看第一通电话','Back to that first phone call')}</h3><p>${ask}</p>
 ${earlier.length?`<details><summary>${tr('翻看我当时的原话','Read my earlier notes')}</summary>${earlier.map(id=>`<h4>${readName(id)}</h4><p>${esc(state.notes[id].filter(Boolean).join('\n'))}</p>`).join('')}</details>`:`<p>${tr('当初剧团想按原价续一年，舞台顾问只问了句，“那我下半年还要每周六来吗？”','A touring company wanted to renew at last year’s price. The consultant asked, “Does that mean I’m working Saturdays for another six months?”')}</p>`}
 </section>`;
}
function notes(values){
 return `<section class="write" id="notes"><div class="label">${tr('DECISION LOG　/　经营手记','Decision log')}</div><h3>${tr('记下这次决定','Record your call')}</h3><p class="hint">${current==='start'?tr('写下你准备打给谁，以及只够问一句时，你想问什么。第 12 课可以翻出原话。','Who gets your one phone call? Write the question you’d ask. You can look back at it in Lesson 12.'):core.find(c=>c.id===current)?.worksheet||tr('先写给当事人，听完异议再回到这里补第二行。','Write a reply. Then add a second line after hearing the objections.')}</p>
 ${values.map((s,i)=>`<label for="n${i}">${i===0?tr('我的初判和依据','First call and supporting evidence'):tr('改判或坚持的理由、下一步','What changed? What happens next?')} </label><textarea maxlength="6000" id="n${i}" data-note="${i}" placeholder="${i===0?tr('我会先做……  我依据的是……','I’d start with… Here’s why…'):tr('如果……我就改选……  由谁在何时核对……','I’d change course if… Who will check, and when?')}">${esc(s)}</textarea>`).join('')}
 <p class="weak small status">${storageInfo()}</p><div class="controls"><button data-do="toggle" class="primary" id="toggle">${done(current)?tr('✓ 已完成，点击撤回','✓ Done · Undo'):tr('标记完成','Mark complete')}</button>${link('journal',tr('查看手记','My notes'))}<button data-do="single">${tr('导出本课 · MD','Save this note · MD')}</button><button data-do="backup">${tr('备份全部 · JSON','Back up progress · JSON')}</button><button data-do="return">${tr('返回案例 ↑','Back to the case ↑')}</button></div></section>`;
}
function quiz(c){
 const [question,options,answer,why]=questions[Number(c.id)-1],v=state.picks[c.id],answered=v!==undefined;
 return `<div class="label">${tr('SELF CHECK　/　变式自测','Quick check')}</div><h3>${tr('只改一个条件','Change one assumption')}</h3><div>${question}</div>
 <div class="opts">${options.map((o,i)=>`<button class="${v===i&&i===answer?'correct':''}" data-pick="${i}" aria-pressed="${v===i}">${o}</button>`).join('')}</div>
 <div class="answertext" role="status">${answered?((v===answer?tr('答对了。','Correct. '):tr('再想一下。','Try again. '))+why):tr('选一项，查看计算过程。','Choose an answer to see the reasoning.')}</div>`;
}
const chineseLabs={ 
 '14':['下月不再接布置，店里会多出钱吗？',['真的能少交的租金（元）',0,9000,0,100],['腾出时间另赚（元）',0,7000,0,100],'停业会少掉布置业务的 5,100 元贡献。假设合同允许调整房租，替补收入已经扣除新增开销，搬迁等其他支出为零。',(a,b)=>{
  const v=a+b-5100;
  return [v===0?'两边一样':(v<0?'比照旧少 ':'比照旧多 ')+Math.abs(v).toLocaleString()+' 元',`少付的租金 ${a} 加上替补贡献 ${b}，再扣原来能拿回来付房租的 5,100 元。换一张分摊表，房东一分钱也不会退。`];}],
 '17':['一条新路线，第一年能收到多少服务费？',['每批新开店铺',1,6,3,1],['每周最多能跑几家',10,60,32,1],'从一月到十月每月谈十家，次月起每月每店 1,200 元，每周去一趟。试算不含老店加点。假定全都按期支付，满了就不再接单。',(a,b)=>{
  let n=0,m=0;
  for(let month=1;month<=12;month++){if(month>1&&month<=11)n=Math.min(n+a,b);m+=n;}
  return [(m*1200).toLocaleString()+' 元',`年底在送 ${n} 家，年内合计服务 ${m} 个店月。未能开通 ${a*10-n} 家。十二月的送花单乘十二，算进了年初还没来的店。`];}],
 '22':['同样的 60 条成品，要试多少遍？',['实际合成次数',60,300,180,1],['每条验收价（元）',45,90,65,1],'固定交接成本 600 元，剪辑核对每条 30 元，每次合成 10 元。按验收报价另收 900 元准备费。仍按馆方预算 4,800 元检查。',(a,b)=>{
  const cost=2400+a*10,price=900+60*b;
  return ['工坊余额 '+(price-cost).toLocaleString()+' 元',`馆方支付 ${price.toLocaleString()} 元，${price>4800?'超过':'没有超过'}预算。工坊花 ${cost.toLocaleString()} 元。按这个单价，总共能负担 ${Math.floor((price-2400)/10)} 次合成。`];}],
 '26':['接洽四家，交给谁去谈？',['最后签约并收齐款的家数',0,4,2,1],['每单制作支出（元）',3000,4500,3600,50],'每份实收 4,800 元。四家都直接谈，洽谈共花 1,200 元。都交给伙伴，工坊接洽共花 300 元，另付实收的 15%。假设两种安排签下一样多的展馆。',(a,b)=>{
  const own=a*(4800-b)-1200,partner=a*(4080-b)-300;
  return [`直销 ${own.toLocaleString()} 元　合作 ${partner.toLocaleString()} 元`,`两者相差 ${Math.abs(own-partner)} 元。${a===4?"四家都已签约，不能再多算一家。":`若合作能多签一家，扣掉分成和制作成本后，这单贡献 ${4080-b} 元。`}`];}],
 '30':['预约本上的开拍时间还能往后挪吗？',['开拍时间',15,19,16.5,.25],['回店路上多用几分钟',0,60,0,5],'拍摄 45 分钟，核名单 15 分钟，回店导入 45 分钟，核片和交样 60 分钟。老师最早 18:30 开始核片。先按能换一位 20:00 前可接收的领队试排，再看原领队 19:30 发车有什么影响。',(a,b)=>{
  const t=Math.max(1110,Math.round(a*60)+105+b)+60,m=1200-t;
  return [`最早 ${Math.floor(t/60)}:${number(t%60)} 交样`,(m===0?'正好赶上八点，没留一分钟周转。':(m>0?'离晚上八点还有 ':'比晚上八点晚 ')+Math.abs(m)+' 分钟。')+(t===1170?'刚好压在原领队上车的时刻。':'赶不上原领队的大巴。')];}],
 '34':['值班员省下来的时间，抵得上月费吗？',['每月需要排班的场次',20,100,40,20],['每月固定维护（分钟）',0,120,40,5],'沿用本课样本比例，每 20 场有 2 场修改、3 场重新手排。每分钟按 2 元折算。月费 300 元，折算的时间价值不等于收到的现金。',(a,b)=>{
  const m=15*a-(b+4*a+10*a/10+15*3*a/20);
  return ['扣月费后 '+(m*2-300).toLocaleString()+' 元',`比全手工少用 ${m} 分钟。要抵掉月费，至少得省出 150 分钟，还得能把这些时间用在别处。`];}],


 '02':['两项费用，共用一个上限',['需核对的变更数',80,200,120,1],['补看次数',0,50,27,1],'年费 36 万，保留两成，固定服务、专家简报和送达合计 23.4 万元。',(a,b)=>{
   const v=54000-a*300-b*500;
   return [v>=0?'可余 '+v.toLocaleString()+' 元':'超出 '+(-v).toLocaleString()+' 元',`300 × ${a} ＋ 500 × ${b} ＝ ${(54000-v).toLocaleString()} 元。补看次数不变时，最多承担 ${Math.floor((54000-b*500)/300)} 个独立变更。`];}],
 '06':['人时够，交期也够吗？',['每周专家可用小时',24,50,50,1],['每单追加专家小时',0,6,0,.5],'四周长度相同，不跨周交付。其他人力和付费需求均充足，原每单用专家 9.5 小时。',(a,b)=>{
  const v=Math.floor(a/(9.5+b))*4;
  return [`逐周排，四周最多 ${v} 单`,`月表容得下 ${Math.floor(4*a/(9.5+b))} 单。按周每周只能放下 ${v/4} 单，余下 ${(a-v/4*(9.5+b)).toFixed(1)} 小时不能存到下周。`];}],
 '09':['先别看月底余额',['4 月首款增加额（元）',0,20000,0,1000],['额外支出（元）',0,10000,0,200],'原定进度款整笔推迟到 5 月。首款增加的部分从后款中等额扣回。额外支出在 24 日之前支付。',(a,b)=>{
  const v=-5200+a-b;
  return [`24 日余额 ${v.toLocaleString()} 元`,v>=10000?'付完当日款项还能留足 1 万元。':'若要保留 1 万元，还需提前安排 '+(10000-v).toLocaleString()+' 元。'];}]
};
let labs=chineseLabs;
const money=x=>'CNY '+x.toLocaleString('en-US');
const labText={
 '02':['How many changes can you afford to check?','Distinct changes to check','Extra consultant reviews','The annual fee is CNY 360,000. Set aside 20% and allow 234,000 for service, briefs and delivery.',(a,b)=>{
   const v=54000-300*a-500*b;
   return [money(Math.abs(v))+(v<0?' over budget':' left'),`Checks and reviews cost ${money(54000-v)}. With that many reviews, you can afford to check ${Math.floor((54000-500*b)/300)} distinct changes.`];}],
 '06':['Will the jobs fit this week?','Expert hours available per week','Extra expert hours per order','Each order already takes 9.5 expert hours. Assume four identical weeks, enough buyers and no other constraint. Finish each job in the week it starts.',(a,b)=>{
   const n=Math.floor(a/(9.5+b));return [4*n+' orders in four weeks',`Pooling the hours gives ${Math.floor(4*a/(9.5+b))}. In practice you can fit ${n} orders per week. Unused time each week (${(a-n*(9.5+b)).toFixed(1)} hours) can’t carry over.`];}],
 '09':['Look at April 24 first','Increase in April deposit (CNY)','Extra bills before April 24 (CNY)','The milestone payment moves to May. A larger deposit reduces the final payment by the same amount.',(a,b)=>{
   const v=-5200+a-b;return [money(v)+' on April 24',v>=10000?'The reserve is intact.':'Arrange another '+money(10000-v)+' to keep a 10,000 reserve.'];}],
 '14':['What happens if we stop doing installations?','Rent we can actually avoid (CNY)','Other work, net of costs (CNY)','If you stop doing installations, you give up CNY 5,100. Assume the lease can change and there are no moving costs.',(a,b)=>{
   const v=a+b-5100;return [v?money(Math.abs(v))+(v>0?' better off':' worse off'):'No difference',`Rent saved (${a}) plus replacement work (${b}), less 5,100. Changing the way you divide up rent won’t change the landlord’s bill.`];}],
 '17':['What will a new route bring in this year?','New shops each month','Weekly delivery capacity','Meet ten buyers a month from January through October. Service starts the next month at CNY 1,200 per shop per month. One visit a week. Exclude expansions. Assume full payment.',(a,b)=>{
   let n=0,m=0;
   for(let i=1;i<=12;i++){if(i>1&&i<=11)n=Math.min(n+a,b);m+=n;}
   return [money(m*1200),`${n} shops at year-end, ${m} shop-months billed, ${10*a-n} shops turned away. Multiplying December by twelve counts customers who hadn’t yet joined.`];}],
 '22':['How many takes for 60 approved tracks?','All takes, including retakes','Price per approved track (CNY)','Setup costs CNY 600. Each approved track costs 30 to edit and check. Each take costs 10. The setup fee is 900 and the museum has 4,800.',(a,b)=>{
   const cost=2400+a*10,price=900+60*b;
   return [money(price-cost)+' after direct costs',`The museum pays ${money(price)}, ${price>4800?'over':'within'} budget. You spend ${money(cost)}. This quote covers at most ${Math.floor((price-2400)/10)} takes.`];}],
 '26':['Who should speak to the four museums?','Deals paid in full','Cost per job (CNY)','Each sale brings in CNY 4,800. Pursuing all four prospects costs 1,200 directly or 300 plus a 15% commission on cash collected through a partner. Assume you win the same number of deals either way.',(a,b)=>{
   const d=a*(4800-b)-1200,p=a*(4080-b)-300;return [`Direct ${money(d)} · Partner ${money(p)}`,`The gap is ${money(Math.abs(d-p))}. ${a===4?'All four have paid. There are no other buyers in this group.':`One extra deal through the partner would contribute ${money(4080-b)} after fees and production.`}`];}],
 '30':['How late can the shoot start?','Start time','Extra travel time (minutes)','Allow 45 minutes to shoot, 15 for names, 45 to return and import, then 60 to review and send. Review starts no earlier than 18:30. The first leader leaves at 19:30. A substitute can receive until 20:00.',(a,b)=>{
   const t=Math.max(1110,Math.round(a*60)+105+b)+60,m=1200-t;
   return [`Earliest delivery ${Math.floor(t/60)}:${number(t%60)}`,(m===0?'Right at 20:00.':Math.abs(m)+' minutes '+(m>0?'before':'after')+' 20:00.')+(t===1170?' The first leader is boarding right then.':' The first leader has already left.')];}],
 '34':['Does the time saved cover the fee?','Jobs per month','Monthly upkeep (minutes)','For every 20 jobs, two need edits and three have to be redone. Time is valued at CNY 2 a minute. The monthly fee is 300. Saved minutes may have no cash value.',(a,b)=>{
   const m=15*a-(b+4*a+a+15*3*a/20);return [money(m*2-300)+' after the fee',`You save ${m} minutes. To cover the fee, you need to put at least 150 of those minutes to productive use.`];}]
};
const englishLabs=Object.fromEntries(Object.entries(labText).map(([k,[title,x,y,hint,calc]])=>[k,[title,[x,...chineseLabs[k][1].slice(1)],[y,...chineseLabs[k][2].slice(1)],hint,calc]]));

function lab(id){
 const [title,a,b,hint]=labs[id];
 return `<div class="lab"><span class="label">${tr('动手试算　/　只改两个数','Try it · Change two numbers')}</span><h3>${title}</h3><div class="sliders">
 ${[a,b].map(([label,min,max,value,step],i)=>`<label>${label}　<b id="v${i}"></b><input id="s${i}" data-slide type="range" step="${step}" min="${min}" max="${max}" value="${value}"></label>`).join('')}</div><div class="summary" aria-live="polite" id="ls"></div><div class="hint">${hint}</div><button class="resetlab" data-do="resetLab">${tr('恢复题目原值','Reset to case figures')}</button></div>`;
}
function updateLab(){
 const nums=[0,1].map(i=>{const n=$('s'+i).valueAsNumber;$('v'+i).textContent=current==='30'&&i===0?Math.floor(n)+':'+number(Math.round(60*(n%1))):n.toLocaleString();return n;});
 const [v,why]=labs[current][4](...nums);$('ls').innerHTML='<div class="val">'+v+'</div><p>'+why+'</p>';
}
function renewal(){
 return `<section class="renewal"><b>${tr('年费 30 万元，年度服务 3 万元，每份简报 800 元。','The client pays CNY 300,000 a year. Service costs 30,000 plus 800 per brief.')}</b>
 <div class="controls">${[240,337,338,480].map(n=>`<button data-brief="${n}" aria-pressed="${n===337}">${n}${tr(' 份',' briefs')}</button>`).join('')}</div>
 <output id="margin">300,000 − 30,000 − 337 × 800 = ${money(400)}</output>
 <p>${tr('含当年的服务成本，未扣其他开支。也可以在续约表的“中文”页改 D6，看 D10。','This covers the year’s service costs, before overhead. In the renewal sheet, edit D6 and check D10.')}</p>
 ${current==='opening'?'':`<button data-renewal>↓ ${tr('续约表 · XLSX','Renewal sheet · XLSX')}</button>`}</section>`;
}
function openPage(k){
  const p=pages[k], c=core.find(x=>x.id===k);
  const idx=sequence.indexOf(k), prev=sequence[idx-1]||'home', next=sequence[idx+1]||'journal';
  let body=p.body;
  if(k==='01')body=body.replace('</div></details>',renewal()+'</div></details>');
  if(c){
    const split=tr('<h2>交到下一场会上的东西</h2>','<h2>Bring this to the next meeting</h2>');
    if(labs[k])body=body.includes(split)?body.replace(split,lab(k)+split):lab(k)+body;
  }
  return `<div class="readgrid">${rail()}<div style="min-width:0">
   <div class="mobile"><select aria-label="${tr('切换讲义','Jump to a case')}" id="switch">${sequence.map(id=>`<option value="${id}" ${k===id?'selected':''}>${done(id)?'✓ ':''}${core.some(x=>x.id===id)?id+'　':''}${readName(id)}</option>`).join('')}</select></div>
   <div class="line meta"><span class="label">${c?'LESSON '+k+'　/　'+c.short:readName(k)}　·　${tr('虚构教学','Fictional case')}</span>
   <div class="controls">${typeControl()}${p.count?`<button class="fold" data-do="all">${tr('展开全部解析','Show answers')}</button>`:''}<a href="#notes" class="small" data-do="tonotes">${tr('写手记 ↓','Notes ↓')}</a></div></div>
   ${routeCue(k)}<article class="article"><h1>${p.title}</h1>${c?`<p class="lead">${caseLead(c,p)}</p>${k==='01'&&state.notes['01']?.[0]?'<a class="noteref" data-do="tonotes" href="#notes">' +tr('查看我给客户的回信 ↓','Revisit my first reply ↓')+'</a>':''}`:''}${c?tr('<div class="task"><b>本课交付　</b>','<div class="task"><b>Your assignment　</b>')+c.task+'</div>':''}
   ${body}${c?tr('<button data-do="copy" class="tailcopy">复制陪练指令</button>','<button data-do="copy" class="tailcopy">Copy practice prompt</button>'):''}</article>
   ${c?'<section class="quiz" id="quiz">'+quiz(c)+tr('</section><div class="checkline"><strong>看一眼交卷标准　</strong>','</section><div class="checkline"><strong>Before you finish　</strong>')+c.check+tr('。',' ')+link('methods',tr('查方法 ↗','Field guide ↗'),'small')+'</div>':''}
   ${k==='22'||k==='r6'?link('huddle',tr('带团队练习第 241 次合成 · 15 分钟 →','Run the 15-minute team meeting →'),'btn session'):''}
   ${c?toolLinks(k):''}
   ${lookBack(k)}${notes(state.notes[k]||['',''])}
   ${c?`<div class="review-tip">${link('retry',tr('重做错题与七天前的自测','Review missed and week-old questions'),'')}　${link('rounds',tr('请同事一起做短练习','Try a quick case with a colleague'),'')}</div>`:''}
   ${activeRoute?routeCue(k,true):`<div class="next line">${link(prev,'← '+(readName(prev)||tr('课程首页','All lessons')),'small')}${link(next,(readName(next)||tr('我的手记','My notes'))+'　→','btn primary')}</div>`}</div></div>`;
}
const recorded=k=>done(k)||state.picks[k]!==undefined||state.notes[k]?.some(v=>v.trim());
function journal(){
 const score=core.filter((c,i)=>state.picks[c.id]===questions[i][2]).length;
 return `<div class="journal">${intro(tr('FIELD NOTES　/　练习记录','Decision log'),tr('我的手记','My notes'),storageInfo())}${journalBtns()}
 <section class="short-note"><div class="controls">${link('rounds',tr('短练习 · ','Quick cases · ')+(6-shortLeft().length)+' / 6')}${link('retry',tr('待复习 · ','Review · ')+queueKeys().length)}</div>
 ${Object.keys(state.pending).length?`<p>${tr('尚未揭晓 · ','Awaiting reveal · ')}${Object.keys(state.pending).map(i=>link('pair'+i,number(+i),'prompt-link')).join('　')}</p>`:''}${draft?`<details><summary>${tr('续约回信草稿','Renewal reply draft')}</summary><p>${esc(draft)}</p>${link('opening',tr('回到续约题','Return to the case'))}</details>`:''}</section>
 <p class="weak tail">${tr('只记录虚构练习。备份包含草稿、手记、路线、试算输入、进度、短练习选择和未揭晓的个人选择、自测作答和日期。导入前请先备份现有记录。共回答 ','Use fictional examples only. Backups include drafts, notes, study path, quiz dates, saved picks, calculator inputs and answers to the quick cases and lesson quizzes. Save one before importing. Answered ')}${Object.keys(state.picks).length}${tr(' 道自测，当前答对 ',' · Correct ')}${score}.</p>
 ${sequence.some(recorded)?'':`<p>${tr('写下决定、回答自测或标记完成后，练习会出现在这里。','Write a note, try a quiz or mark a case complete to see it here.')} ${link('home',tr('去选课','Choose a case'),'small')}</p>`}
 ${sequence.filter(recorded).map(k=>`<section class="panel"><div class="line"><div class="label">${done(k)?tr('✓ 已完成','✓ Done'):tr('待完成','Open')}　/　${readName(k)}</div>${link(routes.some(r=>r[0]===state.path&&r[1].includes(k))?state.path+'/'+k:k,tr('进入练习 →','Open →'),'small')}</div>
 <h3>${titleOf(k)}</h3>${(state.notes[k]||[]).map((v,i)=>v?`<p class="weak">${i?tr('再想一次','Second thoughts'):tr('最初判断','First call')}</p><pre>${esc(v)}</pre>`:'').join('')}</section>`).join('')}
 <button data-do="clear">${tr('清除本版练习记录','Clear this edition’s notes and progress')}</button></div>`;
}
function paint(){
 const path=location.hash.slice(1).split('/');
 const key=path.at(-1);
 const prevLang=lang;
 if(key!==current){revealed=0;reviewKey='';reviewPick=null;reviewBatch=null;peerPick=null}
 lang=path.length>1&&['zh','en'].includes(path[0])?path[0]:deviceLang();
 try{localStorage.setItem('obs.lang',lang);}catch{}
 ({plan,units,questions,pages,methods}=library[lang]);core=plan;
 labs=tr(chineseLabs,englishLabs);
 const keep=prevLang!==lang && current===key;
 const pos=keep?[...document.querySelectorAll('article details')].map(x=>x.open):[];
 const anchorList=()=>[...document.querySelectorAll('article h2,.lab,.quiz,.write')];
 const mark=keep?anchorList().filter(el=>el.getBoundingClientRect().top<innerHeight*.36).length-1:-1;
 const offset=mark>=0?anchorList()[mark].getBoundingClientRect().top:0;
 const sliders=keep?[...document.querySelectorAll('[data-slide]')].map(x=>x.value):[];
 activeRoute=path.length===3?routes.find(([code,ids])=>path[1]===code && ids.includes(key)):null;
 navigation(key);
 current=allowed.includes(key)?key:'home';
 const paged=sequence.includes(current);
 notePosition=null;
 if(paged){state.last=current;state.started=true;state.path=activeRoute?.[0]||'';if(state.path){state.track=state.path;state.trackAt=current}save();}
 const view={rounds:practiceHub,round1:roundPage,round2:roundPage,round3:roundPage,round4:roundPage,round5:roundPage,round6:roundPage,pair1:roundPage,pair2:roundPage,pair3:roundPage,pair4:roundPage,pair5:roundPage,pair6:roundPage,retry:reviewPage,home,opening:home,paths:home,pricing,currency:unitGuide,huddle:host,tools:toolbox,review,map:curriculum,journal,methods:methodsPage};
 $('content').innerHTML=paged?openPage(current):view[current]();
 if(['home','pricing','tools','huddle'].includes(current)||(paged&&(done(current)||queueKeys().length||state.track&&!activeRoute)))$('content').insertAdjacentHTML('afterbegin',savedStrip());
 if(current==='opening')$('welcome').querySelector('.setup').insertAdjacentHTML('afterbegin',savedStrip());
 document.title=(pages[current]?.title||(/^(?:round|pair)[1-6]$/.test(current)?words(+current.at(-1)).title:'')||{rounds:tr('六道短练习','Quick cases'),retry:tr('复习','Review'),opening:tr('第一次接手','Your first case'),paths:tr('按问题选课','Study paths'),currency:library[lang].moneyGuide.title,pricing:tr('定价试算','AI pricing'),huddle:library[lang].huddle.title,tools:tr('经营工具','Toolkit'),home:tr('经营决策三十六课','36 Business Decisions'),review:tr('经营会与考试','Team sessions'),map:tr('课程地图','Find a case'),journal:tr('我的手记','My notes'),methods:tr('方法速查','Field guide')}[current])+tr(' · 开源商学院',' · Open Business School');
 const active=['opening','paths','rounds','retry','round1','round2','round3','round4','round5','round6','pair1','pair2','pair3','pair4','pair5','pair6'].includes(current)?'home':['pricing','currency'].includes(current)?'tools':current==='huddle'?'review':current==='methods'?'map':paged?(current.startsWith('r')||['exam','midterm'].includes(current)?'review':'home'):current;
 document.querySelectorAll('#nav a,.rail a').forEach(a=>{
  const selected=a.hash.split('/').at(-1)===(a.closest('nav')?active:current);
  if(selected)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 });
 document.querySelectorAll('main a[href^="#"]:not([data-do]),nav a').forEach(a=>a.setAttribute('href',route(a.hash.slice(1))));
 if(keep){
   document.querySelectorAll('article details').forEach((e,i)=>e.open=!!pos[i]);
   document.querySelectorAll('[data-slide]').forEach((e,i)=>e.value=sliders[i]);
   const b=document.querySelector('[data-do="all"]');
   if(b&&pos.length&&pos.every(Boolean))b.textContent=tr('收起全部解析','Hide answers');
 }
 if(!keep && labs[current]){
   const inputs=[...document.querySelectorAll('[data-slide]')];
   if(current==='22'&&tried){
     $('s0').value=String(takes);tried=false;
     state.labs[current]=inputs.map(x=>x.valueAsNumber);save();
   }else if(state.labs[current])inputs.forEach((x,i)=>x.value=state.labs[current][i]);
 }
 if(labs[current])updateLab();if(current==='map')filterMap();
 setType();
 if(current==='pricing')quote();
 if(current==='tools')feeResult();
 progress();scrollTo(0,0);
 if(mark>=0 && anchorList()[mark])scrollBy(0,anchorList()[mark].getBoundingClientRect().top-offset);
 const target=current==='opening'?$('welcome'):current==='paths'?$('paths'):null;
 if(target)target.scrollIntoView({block:'start'});
 (target||$('content')).focus({preventScroll:true});
}
function download(name,text){
 const el=document.createElement('a');el.href=URL.createObjectURL(new Blob([text],{type:name.endsWith('json')?'application/json':'text/markdown;charset=utf-8'}));el.download=name;el.click();setTimeout(()=>URL.revokeObjectURL(el.href),2500);
}
function exportNotes(one=false){
 const sections=[tr('# 开源商学院 · 经营手记','# Open Business School · Decision log'),tr('私人练习记录，请自行保管。','Personal notes. Keep this file private.')];
 for(const key of one?[current]:sequence.filter(recorded)) {
   const [a,b]=state.notes[key]||['',''];
   const q=state.picks[key], options=questions[Number(key)-1];
   sections.push('## '+(options?key+'　':'')+titleOf(key),done(key)?tr('已完成','Done'):tr('待完成','Open'),tr('最初判断\n\n','First call\n\n')+(a||'____'),tr('修订及下一步\n\n','Revision and next step\n\n')+(b||'____'));
   if(q!==undefined)sections.push(tr('变式题　','Question  ·  ')+options[0]+tr('\n\n作答　','\n\nAnswer  ·  ')+options[1][q]+tr('\n\n解析　','\n\nExplanation  ·  ')+options[3]);
 }
 if(!one){
  if(draft)sections.push(tr('续约回信草稿','Renewal reply draft')+'\n'+draft);
  for(const n of ids)if(state.votes[n]){
   const t=words(n),v=state.votes[n];
   sections.push(t.title+'\n'+tr('初选 ','First choice ')+t.choices[v[0]]+'\n'+tr('最近一次 ','Last choice ')+t.choices[v[1]]+'\n'+t.line);
  }
 }
 download(one?tr('开源商学院-手记-','business-school-note-')+current+'.md':tr('开源商学院-我的手记-36课.md','business-school-notes.md'),sections.join('\n\n')+'\n');
}
function setAll(flag){document.querySelectorAll('article details').forEach(n=>n.open=flag);}
let printState=[];
addEventListener('beforeprint',()=>{if(current==='huddle')return;printState=[...document.querySelectorAll('article details')].map(el=>el.open);setAll(true);});
addEventListener('afterprint',()=>current!=='huddle'&&document.querySelectorAll('article details').forEach((el,i)=>el.open=printState[i]));
$('content').addEventListener('click',async e=>{
 const btn=e.target.closest('[data-do],[data-pick]');if(!btn)return;
 e.preventDefault();
 if(btn.hasAttribute('data-pick')){
   state.picks[current]=Number(btn.dataset.pick);state.history[current]=dayKey();$('quiz').innerHTML=quiz(plan[Number(current)-1]);save();return;
 }
 switch(btn.dataset.do){
  case 'resetLab':{
   delete state.labs[current];document.querySelectorAll('[data-slide]').forEach(x=>x.value=x.defaultValue);
   save();updateLab();break;
  }
  case 'return':scrollTo(0,notePosition||0);$('content').focus({preventScroll:true});break;
  case 'tonotes':notePosition=scrollY;$('notes').scrollIntoView();$('n0').focus({preventScroll:true});break;
  case 'all':{const open=!!document.querySelector('article details:not([open])');setAll(open);btn.textContent=open?tr('收起全部解析','Hide answers'):tr('展开全部解析','Show answers');break;}
  case 'toggle':{
   if(done(current))state.done=state.done.filter(id=>id!==current);else state.done.push(current);
   btn.textContent=done(current)?tr('✓ 已完成，点击撤回','✓ Done · Undo'):tr('标记完成','Mark complete');
   const nav=document.querySelector('.rail [aria-current]');
   if(nav&&core.some(x=>x.id===current))nav.innerHTML='<span>'+current+'</span>'+readName(current)+(done(current)?' ✓':'');
   const option=$('switch').selectedOptions[0];
   option.textContent=(done(current)?'✓ ':'')+option.textContent.replace(/^✓ /,'');
   save();progress();msg(done(current)?tr('已标记完成','Marked complete'):tr('已撤回完成标记','Marked incomplete'));break;
  }
  case 'copy':{
    const src=btn.previousElementSibling;
    try{await navigator.clipboard.writeText(src.innerText);msg(tr('已复制，可交给你选用的 AI 陪练','Copied. Paste it into the AI tool of your choice.'));}
    catch{const range=document.createRange();range.selectNodeContents(src);getSelection().removeAllRanges();getSelection().addRange(range);msg(tr('已选中指令，请手动复制','Prompt selected. Use Copy on your device.'));}break;
  }
  case 'backup':download(tr('开源商学院-学习进度-36课.json','business-school-progress.json'),JSON.stringify(state,null,2));break;
  case 'single':exportNotes(true);break;
  case 'export':exportNotes();break;
  case 'restore':$('importer').click();break;
  case 'clear':if(confirm(tr('清除当前浏览器内本版的全部草稿、手记、进度和答题记录？建议先导出备份。','Clear drafts, notes, progress and all answers in this browser? Back up your work first.'))){state=clean();loadTrial();save();paint();}break;
 }
});
$('content').addEventListener('input',e=>{
 if(e.target.hasAttribute('data-slide')){
   state.labs[current]=[$('s0').valueAsNumber,$('s1').valueAsNumber];save();updateLab();
 }
 if(e.target.hasAttribute('data-note')){
   state.notes[current]=[$('n0').value,$('n1').value];save();
 }
});
$('content').addEventListener('change',e=>{if(e.target.id==='switch')location.hash=route(e.target.value);});
$('importer').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 try{
   if(f.size>3*1024*1024)throw Error(tr('文件过大','File too large'));
   const s=validate(JSON.parse(await f.text()));
   if(confirm(tr('用这份备份替换本浏览器当前进度和手记？','Replace the progress and notes in this browser with the backup?'))){state=s;loadTrial();save();paint();msg(tr('进度和手记已恢复','Progress and notes restored.'));}
 }catch{msg(tr('无法识别这份备份，当前记录已保留。','Unrecognized backup. Your existing work is safe.'));}finally{e.target.value='';}
};
function navigation(key){
 document.documentElement.lang=tr('zh-CN','en');
 $('home').href=route('home');
 $('name').innerHTML=tr('开源商学院<small lang="en">Open Business School</small>','Open Business School');
 $('lang').lang=tr('en','zh-CN');
 $('lang').textContent=tr('English','简体中文');
 $('lang').href='#'+tr('en','zh')+'/'+(activeRoute?activeRoute[0]+'/':'')+(allowed.includes(key)?key:'home');
 $('nav').setAttribute('aria-label',tr('主导航','Main menu'));
 $('nav').innerHTML=['home','map','tools','review','journal'].map((k,i)=>link(k,tr(['全课程','找课','工具箱','经营会','手记'],['Course','Search','Tools','Meetings','Notes'])[i],'')).join('');
 document.querySelector('footer').innerHTML=tr('<span>开源商学院 · 经营决策三十六课</span><span>案例与数据均为虚构</span>','<span>Open Business School · 36 Business Decisions</span><span>All cases and figures are fictional.</span>');
 if(projectSite()){
  const a=document.createElement('a');
  a.href=projectSite().repo;
  a.textContent=tr('GitHub 仓库与下载 ↗','GitHub repository & downloads ↗');
  document.querySelector('footer').append(a);
 }
 document.querySelector('.skip').textContent=tr('直接阅读','Skip to content');
}
function fileLink(t){
 return `<button data-tool="${tools.indexOf(t)}" class="primary">↓ ${t[lang][0]} · XLSX</button>`;
}
function toolLinks(k){
 const related=tools.filter(t=>t.lessons.includes(k));
 return related.length?`<div class="attachments"><h3>${tr('带走一张工作表','Download a worksheet')}</h3>${k==='10'?`<p>${tr('编制表改成了每周七单，另算返工。把“中文”页的 C13 从 8 小时改成 18 小时，看 C21 的新增交付和 C24 的月度差额。','This variation uses seven orders a week and includes rework. Raise coaching time in C13 from 8 to 18 hours a week. Check extra deliveries in C21 and the monthly difference in C24.')}</p>`:k==='22'?`<p>${tr('先在原表看 C22 和 D22。另存副本填 D7＝180、D8＝0。只把 D8 改成 30，再看 D17、D18 和 D21。','First compare C22 and D22 in a fresh copy. For a separate quote, set D7 to 180 and D8 to 0. Change only D8 to 30. Compare D17, D18 and D21.')}</p>`:k==='01'?`<p>${tr('这份合同用续约表。另两张表可以换个场景试算。','Use the renewal sheet for this contract. The other two workbooks use different examples.')}</p>`:''}<div class="controls">${k==='01'?`<button data-renewal>↓ ${tr('续约表 · XLSX','Renewal sheet · XLSX')}</button>`:''}${related.map(fileLink).join('')}${link('tools',tr('全部工具 →','All tools →'),'small')}</div></div>`:'';
}
function toolbox(){
 return `<div class="journal tools"><div class="tool-head"><h1>${tr('九张经营表','Nine business spreadsheets')}</h1>${packButton()}</div>
 ${waiver()}
 <p class="tool-note">${tr('每个文件各有一张中文表和英文表，独立计算。下载后改浅绿色单元格，保留一份原件。所有算例均为虚构。','Each file has independent English and Chinese tabs. Keep a clean copy and edit the green cells. All examples are fictional.')}</p>
 <div class="bulklane controls">${link('pricing',tr('试算定价','Try the pricing case'))}${link('currency',tr('用本地货币试算','Use your own currency'))}</div>
 ${roundInvite(1)}${saveCase()}
 ${tools.map((t,i)=>`<section class="toolrow"><div class="num">${number(i+1)}</div><div><h2>${t[lang][0]}</h2><p>${t[lang][1]}</p>
 <div class="casejump">${t.lessons.map(k=>link(k,k+' · '+plan[Number(k)-1].short,'small')).join('')}</div></div>${fileLink(t)}</section>`).join('')}</div>`;
}
$('content').addEventListener('click',e=>{
 const btn=e.target.closest('[data-tool],[data-pack],[data-cad],[data-handout],[data-renewal],[data-kit]');if(!btn)return;
 if(current==='huddle'&&state.anchor==null){state.anchor=dayKey();save()}
 const all=btn.hasAttribute('data-pack'),kit=btn.hasAttribute('data-kit');
 const extra=btn.hasAttribute('data-handout')?'participant-'+lang+'.pdf':btn.hasAttribute('data-renewal')?'first-case.xlsx':'';
 const t=kit?{file:'teach-pricing.zip',data:library.classroom}:extra?{file:extra,data:library.extras[extra]}:btn.hasAttribute('data-cad')?{file:'pricing-cad.xlsx',data:library.cad}:all?{file:'business-tools.zip',data:library.bundle}:tools[Number(btn.dataset.tool)];
 const bytes=Uint8Array.from(atob(t.data),ch=>ch.charCodeAt(0));
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([bytes],{type:extra.endsWith('.pdf')?'application/pdf':(all||kit)?'application/zip':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
 a.download=t.file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000);
});

 document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();$('content').focus();});
// Quick cases and full lessons have separate progress records.
const rounds=library.rounds;
const ids=[1,2,3,4,5,6];
const dayKey=()=>{const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)};
const dateKey=n=>new Date(n*86400000).toISOString().slice(0,10);
const words=i=>rounds[i-1][lang];
const choiceMark=j=>'ABC'[j];
const shortLeft=()=>ids.filter(i=>!state.votes[i]);
// Pick one next step from saved work, without locking any exercise to a date.
const dueKeys=()=>core.map(c=>c.id).filter(k=>state.picks[k]!==undefined&&
 (state.picks[k]!==questions[+k-1][2]||state.history[k]===undefined||state.history[k]+7<=dayKey()))
 .sort((a,b)=>Number(state.picks[a]===questions[+a-1][2])-Number(state.picks[b]===questions[+b-1][2])||(state.history[a]||0)-(state.history[b]||0));
const quickMissed=()=>ids.filter(i=>state.votes[i]&&state.votes[i][1]!==rounds[i-1].correct);
const queueKeys=()=>dueKeys().concat(quickMissed().map(i=>'q'+i));
const offsets=[0,0,0,0,3,7,14];
const elapsed=()=>Math.max(0,dayKey()-(state.anchor??dayKey()));
const classCase=()=>[6,5,4].find(i=>elapsed()>=offsets[i])||nextShort()||1;
const scheduledDay=i=>state.anchor==null?null:state.anchor+offsets[i];
const todayCase=()=>[4,5,6].find(i=>!state.votes[i]&&elapsed()>=offsets[i]);
const shortRoute=i=>state.pending[i]!=null?'pair'+i:'round'+i;
function nextShort(){
 const pending=ids.find(i=>state.pending[i]!=null);
 if(pending)return pending;
 const last=state.recent||0;
 if(!last&&state.preview.lead>=0&&!state.votes[2])return elapsed()>=7&&!state.votes[5]?5:2;
 const first=[1,2,3].filter(i=>!state.votes[i]);
 if(first.length&&(!last||last>=4)&&todayCase())return todayCase();
 if(first.length)return first.find(i=>i>last)||first[0];
 return shortLeft()[0]||0;
}
function courseSpot(){
 const track=routes.find(r=>r[0]===state.track);
 if(track){
  const [code,list]=track;
  const pt=Math.max(0,list.indexOf(state.trackAt||state.last));
  const k=list.slice(pt).concat(list.slice(0,pt)).find(x=>!done(x));
  if(k)return {key:k,to:code+'/'+k,track:true};
  if(state.path===code)return {key:'',to:'paths'};
 }
 const pt=sequence.indexOf(state.last);
 const k=sequence.slice(pt).find(x=>!done(x))||sequence.slice(0,pt).find(x=>x!=='start'&&!done(x));
 return {key:k,to:k||'journal'};
}
function trailHome(){
 const c=courseSpot();
 return c.track?link(c.to,tr('继续路线 · ','Resume path · ')+c.key+' '+readName(c.key)+' →','keep-path'):'';
}
function lessonLink(k){
 const t=routes.find(r=>r[0]===state.track&&r[1].includes(k));
 return t?t[0]+'/'+k:k;
}
function shortTitle(i){
 return (state.pending[i]!=null?tr('继续比较 · ','Finish comparing · '):'')+number(i)+' · '+esc(words(i).title);
}
function advanceCard(){
 const n=nextShort();
 return n?link(shortRoute(n),tr('下一题 · ','Next · ')+shortTitle(n)+' →','btn primary short-next'):link('rounds',tr('查看六道题和可用的回复 →','See your cases and sample replies →'),'btn primary short-next');
}
function savedStrip(){
 const had=state.anchor!=null||state.started||state.preview.takes!=null||state.preview.draft||state.preview.waive!=null||state.preview.edit||Object.keys(state.votes).length;
 const due=queueKeys().length;
 if(!had&&!due)return '';
 const c=courseSpot(),good=state.started&&c.key&&c.key!==current;
 const next=nextShort(),path=trailHome(),isLesson=sequence.includes(current),isTeach=current==='huddle';
 let focus='';
 const wantsCourse=(isLesson||current==='home')&&good;
 if(wantsCourse)focus=path||link(c.to,tr('接着学 · ','Resume · ')+readName(c.key)+' →','');
 else if(isTeach&&elapsed()>=3)focus=link('pair'+classCase(),tr('下次课 · ','Next class · ')+shortTitle(classCase())+' →','');
 else if(!isLesson&&next)focus=link(shortRoute(next),shortTitle(next)+' →','');
 else if(!isLesson)focus=link('rounds',tr('带走回复，选择下一课','Your replies and next lesson'),'');
 const dueLink=due?link('retry',tr('复习 · ','Review · ')+due,''):'';
 const draft=state.preview.draft&&current!=='opening'?link('opening',tr('接着写回信','Finish your reply'),''):'';
 const course=!isLesson&&!wantsCourse&&good&&current!=='home'?(path||link(c.to,tr('继续正课','Resume course'),'')):'';
 if(!focus&&!dueLink&&!draft&&!course)return '';
 return `<div class="back-strip"><b>${tr('接着上次','Pick up where you left off')}</b>${focus}${dueLink}${draft}${course}</div>`;
}
function roundInvite(start){
 const next=!state.recent&&!todayCase()&&!Object.keys(state.pending).length&&!state.votes[start]?start:nextShort();
 return `<div class="go-short">${next?link(shortRoute(next),tr('试试新条件 · ','Try a variation · ')+shortTitle(next)+' →',''):link('rounds',tr('回看练习 →','Revisit the cases →'),'')}</div>`;
}
function practiceDate(key){
 const m=key.match(/^(?:round|pair)([456])$/);
 const target=m?scheduledDay(+m[1]):null;
 return dateKey(target&&target>dayKey()?target:dayKey()+(m?1:3));
}
function classCard(){
 const n=classCase();
 return `<div class="class-card"><div><div class="short-flag">${tr('下次小组讨论 · 3 分钟','Next discussion · 3 minutes')}</div>
 <h3>${esc(words(n).title)}</h3><p>${tr('分发无答案题图，先让大家独立选。两人一组，找出影响决定的数字。','Send the question card first. Ask pairs to vote independently, then name the figure that decided it.')}</p></div>
 <div class="controls"><button data-poster="${n}">${tr('无答案题图','Question card')} · PNG</button>${link('pair'+n,tr('试做 →','Try it →'),'btn')}${link('rounds',tr('选其他题','All six cases'),'small')}</div></div>`;
}
function suggestedLesson(){
 if(!ids.some(i=>state.votes[i]))return '';
 const eligible=i=>state.votes[i]&&!done(rounds[i-1].lesson);
 const fix=quickMissed().find(eligible),changed=ids.find(i=>eligible(i)&&state.votes[i][0]!==state.votes[i][1]);
 const n=fix||changed||ids.find(eligible);
 if(!n){
  const all=['01','09','22'].every(done);
  return all?`<div class="coaching">${tr('三堂配套课都学完了。挑一个决定，请同事提出一个会改变答案的条件。','You’ve finished all three related lessons. Bring one decision to your team and ask what would change their minds.')} ${link('review',tr('开一次经营会 →','Pick a team meeting →'),'')}${trailHome()}</div>`:'';
 }
 const k=rounds[n-1].lesson,j=['22','01','09'].indexOf(k);
 const why=fix?tr('第 '+number(n)+' 题还有个条件没满足。','Your choice in quick case '+number(n)+' missed a constraint.'):changed?tr('第 '+number(n)+' 题你改过主意。','You changed your mind on quick case '+number(n)+'.'):tr('从第 '+number(n)+' 题接着学。','Go further with quick case '+number(n)+'.');
 const desc=tr(['把客户的预算和制作成本写进同一份报价。','用实际交付量判断续约条件。','按到账顺序找出什么时候最缺现金。'][j],['Write a quote that covers your costs and fits the buyer’s budget.','Use the actual workload to set terms for renewal.','List payments in the order they clear. When is cash tightest?'][j]);
 return `<div class="coaching"><b>${why}</b><p>${desc}</p>${link(lessonLink(k),tr('读第 '+k+' 课 · ','Read Case '+k+' · ')+readName(k)+tr('　35–50 分钟 →',' · 35–50 min →'),'')}${trailHome()}</div>`;
}
function quickRow(i,next){
 const t=words(i),v=state.votes[i],onHold=state.pending[i]!=null;
 return `<section class="short-row ${i===next?'suggested':''}"><span class="serial">${number(i)}</span><div><h3>${link(shortRoute(i),esc(t.title),'')}</h3>
 <p>${onHold?tr('已选，等你揭晓','Choice saved · Compare before revealing'):v?tr('初选 ','First ')+choiceMark(v[0])+tr(' · 最近一次 ',' · Latest ')+choiceMark(v[1]):tr(['给修改定上限','给加购定价','安排到账时点','第 3 天 · 选多少付多少','第 7 天 · 什么时候开始抵扣','第 14 天 · 到账日期有变'][i-1],['Limit the revisions','Price an extra brief','Check the timing','Day 3 · Charge for selected tracks','Day 7 · Pass on the savings','Day 14 · A payment slips'][i-1])}</p>
 ${v&&!onHold?`<details><summary>${tr('查看回复范例','See sample reply')}</summary><blockquote>${esc(t.line)}</blockquote><button data-line="${i}">${tr('复制范例','Copy sample')}</button></details>`:''}
 <div class="row-links">${link('pair'+i,tr('两人一起做','Compare with a friend'),'')} <button data-poster="${i}">${tr('下载题图','Get card')} · PNG</button></div></div>
 ${link(shortRoute(i),onHold?tr('继续','Continue'):v?tr('再试','Retry'):tr('试做 →','Try it →'),i===next?'btn primary':'btn')}</section>`;
}
function practiceHub(){
 const next=nextShort(),count=6-shortLeft().length;
 const review=queueKeys().length;
 return `<section class="rounds-hub">
 <div class="short-flag">${tr('六道经营短练习','Quick cases')} <span>${count} / 6　${tr('已作答','answered')}</span></div>
 <h1>${tr('你怎么回这封信？','What would you tell the client?')}</h1>
 <p class="short-lead">${tr('一题约三分钟。六题都能单独做。收到朋友的题图，按左侧题号找到原题，选「两人一起做」。','Each case takes about three minutes and stands on its own. Got a card? Match its number below and choose “Compare with a friend.”')}</p>
 ${next&&state.anchor!=null?`<div class="next-visit"><b>${tr('下一题','Up next')}</b>${link(shortRoute(next),shortTitle(next)+' →','')}</div>`:''}
 <div class="controls">${review?link('retry',tr('待复习 · ','Review · ')+review):''}${count?`<button data-replies>${tr('下载已做题目的回复','Save sample replies')} · TXT</button>`:''}${link('paths',tr('选课','Study paths'),'small')}</div>
 ${count?calendarRow(next?shortRoute(next):'rounds'):''}
 ${!next?suggestedLesson():''}${count?bookmarkBlock():''}
 ${next>3?'':listGroup(0,next)}
 ${listGroup(1,next)}
 ${next>3?listGroup(0,next):''}
 ${next?suggestedLesson():''}<p class="status">${storageInfo()}</p></section>`;
}
function listGroup(group,next){
 return `<h2 class="cases-label">${group?tr('三封回信','Three follow-ups'):tr('先做一个决定','Three first decisions')}</h2>
 <p class="case-intro">${group?tr('建议第 3、7、14 天各看一封。现在就能做，也可直接发给同事。','Try one on days 3, 7 and 14, or take any of them now.'):tr('每次改一个条件，看看决定变不变。','Make the call, then see which assumption could change it.')}</p>
 <div class="short-list">${ids.slice(3*group,3*group+3).map(i=>quickRow(i,next)).join('')}</div>`;
}

function bookmarkBlock(){
 const project=projectSite();
 return `<div class="keep-repo">${project?`<a class="project-link" href="${project.repo}">${tr('在 GitHub 打开项目 ↗','Open on GitHub ↗')}</a><p>${tr('想在下次开会时找到案例和表格，可以点 Star 保存仓库，也可以收藏本页。','Star the repo to find the cases and spreadsheets for your next meeting, or bookmark this page.')}</p>`:`<b>${tr('下次继续','For your next meeting')}</b><p>${tr('保留解压文件夹，在原浏览器打开 index.html。GitHub 项目名为 ai-business-decisions。','Keep the folder and reopen index.html in this browser. Look for ai-business-decisions on GitHub.')}</p>`}
 <p>${tr('进度只在本机。换设备前请到','Your progress stays on this device. To move it, back it up in ')}${link('journal',tr('手记','Notes'),'')}${tr('备份。','.')}</p></div>`;
}
function calendarRow(key){
 return `<details class="schedule"><summary>${tr('给下次练习选个日期','Pick a day to come back')}</summary>
 <p>${tr('下载单次日历文件，自己选择是否导入。只含题目入口，不含你的选择和笔记。','Download a one-day calendar entry to import yourself. It leaves out your answers and notes.')}</p>
 <div class="controls"><input type="date" aria-label="${tr('练习日期','Practice date')}" min="${dateKey(dayKey())}" value="${practiceDate(key)}"><button data-event="${key}">${tr('下载日历','Download')} · ICS</button></div></details>`;
}
const pairRoute=i=>'pair'+i;
const pairURL=i=>projectSite()?projectSite().site+route(pairRoute(i)):'';
function noteBack(i){
 const q=tr(['哪个数字决定了你最多能承诺做几版？','你按一份的成本算，还是按全年账单算？','你看的是汇出的金额，还是扣费后实际到账的钱？','你先算的是只选六条的情况，还是十条全选？','你准备把改版的那笔钱算在哪儿？','你从哪天开始算，算到哪天？'][i-1],['Which number set your limit on takes?','Did you start with the cost of one brief or the annual bill?','Did you use the amount sent or the amount that clears?','Which did you check first, six tracks or all ten?','How did you account for the cost of switching formats?','Which days did you count?'][i-1]);
 return tr('我选好了。先别看解析，咱们对一下思路。','I’ve made my pick. Let’s compare before we look at the answer. ')+q;
}
function shareRow(i){
 const published=pairURL(i);
 return `<div class="share-box"><b>${tr('请同事独立选一次','Give a colleague the same decision')}</b>
 <p>${tr('邀请和题图都不含答案、你的选择或手记。','Invitations and cards leave out the solution, your pick and your notes.')+(!published?tr(' 离线分享时，对方可以直接按题号回复。',' Offline? They can reply with the case number and a letter.'):'' )}</p>
 <div class="controls"><button data-ask="${i}">${tr('复制完整邀请','Copy invitation')}</button>${published?`<button data-link-only="${i}">${tr('只复制链接','Copy link only')}</button>`:''}<button data-poster="${i}">${tr('保存题图','Save card')} · PNG</button></div></div>`;
}
let revealed=0,reviewKey='',reviewPick=null,reviewBatch=null,peerPick=null;
function answerBody(i){
 const t=words(i),v=state.votes[i],k=rounds[i-1].lesson,correct=rounds[i-1].correct;
 if(!v||revealed!==i)return '';
 const n=nextShort(),inPair=current.startsWith('pair');
 const friend=inPair&&peerPick!=null;
 const their=friend?`<div class="turn"><b>${tr('同伴选了 ','Your friend chose ')+choiceMark(peerPick)}</b><p>${v[1]===peerPick?tr('你们选的一样。各自说出一个会让自己改选的条件。','You agreed. Each name one condition that would make you change your mind.'):esc(t.why[peerPick])}</p></div>`:'';
 return `<section class="receipt" tabindex="-1">
 <div class="short-flag">${tr('你选了 ','Your choice · ')+choiceMark(v[1])} <span>${tr('初选 ','First choice ')+choiceMark(v[0])}</span></div>
 <h2>${v[1]===correct?tr('这份方案可行。','That works.'):tr('再看一个限制。','Check the constraint.')}</h2>
 <p>${esc(t.why[v[1]])}</p>${their}<p><b>${choiceMark(correct)+' · '+esc(t.choices[correct])}</b></p><p>${esc(t.math)}</p>
 <details><summary>${tr('逐项核对','Check all three options')}</summary>${t.why.map((d,j)=>`<p><b>${choiceMark(j)}</b>　${esc(d)}</p>`).join('')}</details>
 <div class="turn"><b>${tr('换一个条件','Change one assumption')}</b><p>${esc(t.twist)}</p></div>
 <blockquote>${esc(t.line)}</blockquote>
 <div class="controls"><button data-line="${i}">${tr('复制给客户的回复范例','Copy client wording')}</button><button class="textlink" data-again>${tr('重新选','Choose again')}</button></div>
 </section>
 <div class="short-return">${advanceCard()}${calendarRow(n?shortRoute(n):'rounds')}</div>
 <div class="deeper">${link(lessonLink(k),tr('第 '+k+' 课 · ','Read Case '+k+' · ')+readName(k)+' →','')}${trailHome()}</div>`;
}
function pausePage(i){
 const v=state.pending[i];
 return `<section class="receipt hold" tabindex="-1">
 <div class="short-flag">${tr('你选了 ','You picked ')+choiceMark(v)}<span>${tr('尚未揭晓','Answer hidden')}</span></div>
 <h2>${tr('对方怎么想？','How did your friend decide?')}</h2>
 <p>${esc(noteBack(i))}</p>
 <div class="controls"><button data-ask-back="${i}">${tr('复制给朋友的问题','Copy question for friend')}</button></div>
 <p class="quiet">${tr('只复制上面这段话。双方的选择都不会发出去。','Copies just the text above. Neither pick is included.')}</p>
 <fieldset><legend>${tr('对方选了哪项？可以跳过。','Their pick, if you know it')}</legend>
 ${[0,1,2].map(j=>`<button data-peer="${j}" aria-pressed="${j===peerPick}">${choiceMark(j)}</button>`).join('')}
 <small>${tr('对方的选择只在本页比较，不会保存。','Their pick is used here only and isn’t saved.')}</small></fieldset>
 <div class="controls"><button data-reveal class="primary">${tr('揭晓并核算','Show the reasoning')}</button><button data-again>${tr('重新选择','Change my pick')}</button></div>
 <p class="quiet">${tr('不用等回复。也可以保留这页，稍后在原浏览器回来。','You can go ahead on your own or come back in this browser later.')}</p>
 </section>`;
}
function roundPage(){
 const i=+current.at(-1),t=words(i),v=state.votes[i],open=!!v&&revealed===i;
 const pair=current.startsWith('pair'),waiting=pair&&!open&&state.pending[i]!=null;
 const mark=waiting?state.pending[i]:open?v[1]:null;
 const follow=i>3;
 const top=pair?tr('和朋友一起做 · 先选，稍后揭晓','Compare with a friend · Pick first, reveal later'):tr('三分钟 · 虚构案例','3 minutes · Fictional case');
 const jump=v&&!open&&!waiting&&nextShort()&&nextShort()!==i?`<div class="next-visit">${link(shortRoute(nextShort()),tr('继续做 ','Continue with ')+shortTitle(nextShort())+' →','')}</div>`:'';
 return `<section class="round-page">
 <div class="short-flag">${link('rounds',tr('六道短练习','All six cases'),'')} <span>${tr('短练习 ','Quick case ')}${number(i)} / 06</span></div>
 ${jump}
 <div class="case-type">${top}</div>
 <h1>${esc(t.title)}</h1><p class="short-lead">${esc(t.prompt)}</p>
 ${pair&&!open&&!waiting?`<p class="pair-caption">${tr('独立的一道题，无需登录。先留一个选择，点「揭晓」才看得到解析。','One fictional case. No account needed. Pick an option now. The answer stays hidden until you ask for it.')}</p>`:''}
 <div class="ballot">${t.choices.map((c,j)=>`<button data-vote="${j}" aria-pressed="${mark===j}"><b>${choiceMark(j)}</b><span>${esc(c)}</span></button>`).join('')}</div>
 ${!open&&!waiting?`<div class="micro-hint">${v&&!pair?`<button data-show>${tr('看上次的选择','See my last answer')}</button>`:''} ${!pair?link('pair'+i,tr('和朋友做，稍后揭晓','Compare before revealing'),'prompt-link'):link('round'+i,tr('自己练，选择后直接看解析','Try it solo instead'),'prompt-link')}</div>`:''}
 ${waiting?pausePage(i):answerBody(i)}
 ${!waiting?shareRow(i):''}
 ${open?bookmarkBlock():''}<p class="status">${storageInfo()}</p>
 </section>`;
}
function rememberVote(i,choice){
 state.votes[i]=[state.votes[i]?.[0]??choice,choice];state.recent=i;delete state.pending[i];save();
}
function invitation(i){
 const t=words(i),where=pairURL(i);
 return [tr('这道题你会怎么选？咱们各自选完，再对一下思路。','Which would you pick? Let’s compare before we look at the answer.'),where||tr('直接回我题号和 A、B 或 C 就行。','Just send back the case number and A, B or C.'),number(i)+' · '+t.title,t.prompt,t.choices.map((a,j)=>choiceMark(j)+'. '+a).join('\n'),tr('开源商学院 · 虚构案例','Open Business School · Fictional case')+(where?'':'\nGitHub · ai-business-decisions → Quick cases → '+number(i))].join('\n\n');
}


// Keep one snapshot per visit. A question is presented once per pass.
function reviewPage(){
 if(!reviewBatch)reviewBatch=queueKeys();
 if(!reviewKey)reviewKey=reviewBatch[0]||'';
 const k=reviewKey;
 if(!k){
  const soon=Object.values(state.history).map(d=>d+7).filter(n=>n>dayKey()).sort((a,b)=>a-b)[0];
  return `<section class="round-page"><div class="short-flag">${tr('复习','Review')}</div><h1>${tr('今天没有待复习的题','You’re caught up')}</h1>
  <p class="short-lead">${soon?tr('下一题将在 '+dateKey(soon)+' 回来。','Your next review is on '+dateKey(soon)+'.'):tr('短练习和正课的错题都会进来。正课自测答对后隔七天再练。','Missed quick cases and lesson questions appear here. Correct lesson answers return after seven days.')}</p>
  <div class="controls">${trailHome()||link('home',tr('继续上课','Back to the course'))}${link('rounds',tr('做一道短练习','Try a quick case'))}</div></section>`;
 }
 const quick=k.startsWith('q'),i=+k.slice(1),t=quick?words(i):null;
 const [q,opts,ans,why]=quick?[esc(t.prompt),t.choices.map(esc),rounds[i-1].correct,esc(t.math)]:questions[+k-1];
 const answered=reviewPick!=null,pos=reviewBatch.indexOf(k),more=reviewBatch[pos+1];
 const remaining=queueKeys().length;
 const progress=tr('本轮 ','This pass · ')+(pos+1)+' / '+reviewBatch.length;
 const last=tr('本轮结束。','That’s the end of this pass. ')+(remaining?tr('还有 '+remaining+' 题可以重试。',remaining+(remaining===1?' question to retry.':' questions to retry.')):tr('今天的复习完成了。','Nothing else is due today.'));
 return `<section class="round-page"><div class="short-flag">${quick?tr('短练习 ','Quick case ')+number(i):tr('复习 · 第 '+k+' 课','Review · Case '+k)}<span>${progress}</span></div><h1>${quick?esc(t.title):readName(k)}</h1><div class="short-lead">${q}</div>
 <div class="ballot">${opts.map((v,j)=>`<button data-retry="${j}" aria-pressed="${reviewPick===j}"><b>${choiceMark(j)}</b><span>${v}</span></button>`).join('')}</div>
 ${answered?`<div class="receipt" tabindex="-1"><b>${reviewPick===ans?(quick?tr('这份方案可行。','That works.'):tr('答对了，七天后再试。','Correct. Try it again in seven days.')):tr('可以在下一轮重试。','You can try this again next pass.')}</b><p>${why}</p>
 ${quick?`<p>${esc(t.why[reviewPick])}</p>`:''}
 ${more?`<button class="primary" data-further="${more}">${tr('再看一道 →','Next question →')}</button>`:`<p class="pass-end">${last}</p>${remaining?`<button data-restart>${tr('开始下一轮','Start another pass')}</button>`:''}`}</div>`:''}
 <div class="controls">${link(quick?'round'+i:lessonLink(k),tr('回到原题','Read the case'))}${trailHome()||link('home',tr('继续学习','Resume course'))}</div>
 <p class="status">${tr('自测记录会更新，不改变正课完成标记。','Your latest answer is saved without changing lesson completion.')}</p></section>`;
}


function fileOut(name,data,type){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),6000);
}
async function copyOrSave(str,name){
 try{await navigator.clipboard.writeText(str);msg(tr('已复制。','Copied.'))}catch{fileOut(name+'.txt',str,'text/plain;charset=utf-8');msg(tr('浏览器限制复制，已改为下载文本。','Copy unavailable. Saving a text file instead.'))}
}
function eventFile(input,key){
 if(!input.value||!input.reportValidity()||input.value.length!==10)return;
 const dt=input.value.replaceAll('-','');
 const site=projectSite(),ref=site?site.site+route(key):tr('用原浏览器打开 index.html，进入短练习。','Open index.html in the same browser. Choose Quick cases. ')+(key==='rounds'?'':number(+key.at(-1))+' · '+words(+key.at(-1)).title);
 const title=key==='rounds'?tr('复习与小组讨论','Review and discuss'):words(+key.at(-1)).title;
 const clean=v=>v.replace(/([,;\\])/g,'\\$1').replace(/\r?\n/g,'\\n');
 function fold(line){
  let x='',bytes=0;
  for(const c of line){
   const n=new TextEncoder().encode(c).length;
   if(bytes+n>73){x+='\r\n ';bytes=1}
   x+=c;bytes+=n;
  }
  return x;
 }
 const stamp=new Date().toISOString().replace(/[:-]|\.\d+Z/g,x=>x.endsWith('Z')?'Z':'');
 const data=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Open Business School//Practice//EN','BEGIN:VEVENT','UID:obs-'+dt+'-'+lang+'-'+key+'-obs','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+dt,'SUMMARY:'+clean('Open Business School · '+title),'DESCRIPTION:'+clean(ref),...(site?['URL:'+ref]:[]),'END:VEVENT','END:VCALENDAR',''];
 fileOut('practice-'+dt+'.ics',data.map(fold).join('\r\n'),'text/calendar;charset=utf-8');
}
// Typeset a fixed, answer-free card from public prompts only.
function makePoster(i){
 const t=words(i),cn=lang==='zh',canvas=document.createElement('canvas');
 canvas.width=1080;canvas.height=1350;
 const c=canvas.getContext('2d'),navy='#123347',rust='#ae401e',paper='#faf6ed',sans='Arial, "PingFang SC", sans-serif',serif='Georgia, "Songti SC", serif';
 function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function draw(text,x,y,font,color){c.font=font;c.fillStyle=color;c.fillText(text,x,y)}
 function wrap(s,font,width){
  c.font=font;
  const tokens=cn?s.match(/[0-9,，]+|[A-Za-z]+|./gu):s.split(/(\s+)/);
  let line='',ls=[];
  for(const token of tokens){if(line&&c.measureText(line+token).width>width&&!/^[。？、，！]/.test(token)){ls.push(line.trim());line=''}line+=token}
  if(line.trim())ls.push(line.trim());return ls;
 }
 rect(0,0,1080,1350,paper);rect(0,0,1080,142,navy);
 rect(70,49,25,45,paper);rect(103,49,25,45,'#f78558');
 draw('Open Business School',154,92,'bold 47px '+serif,paper);
 draw('0'+i+'  /  06',850,89,'bold 34px '+sans,'#ffbc90');
 draw(tr('三分钟经营题　 /　 虚构案例','QUICK CASE    /    FICTIONAL'),70,218,'bold 30px '+sans,rust);
 let title='bold 66px '+serif;const titles=wrap(t.title,title,928);
 let y=303;
 for(const l of titles){draw(l,70,y,title,navy);y+=74}
 y-=1;
 let fs=cn?44:42,lines;
 do{lines=wrap(t.prompt,fs+'px '+sans,922);if(y+(lines.length-1)*Math.round(fs*1.32)<811)break;fs--}while(fs>25);
 for(const line of lines){draw(line,70,y,fs+'px '+sans,navy);y+=Math.round(fs*1.32)}
 t.choices.forEach((s,j)=>{
  const top=853+105*j;
  rect(70,top,940,92,'#e8ece6');rect(70,top,91,92,navy);
  draw(choiceMark(j),99,top+61,'bold 41px '+sans,paper);
  let sz=40;c.font='bold '+sz+'px '+sans;
  while(c.measureText(s).width>798)c.font='bold '+(--sz)+'px '+sans;
  draw(s,188,top+60,c.font,navy);
 });
 draw(tr('你选哪一个？哪个条件会让你改选？','Which would you pick? What would change your mind?'),70,1229,'bold 34px '+sans,rust);
 const loc=pairURL(i)||'GitHub · ai-business-decisions → Quick cases → '+number(i);
 let size=28;c.font=size+'px '+sans;
 while(size>14&&c.measureText(loc).width>752){size--;c.font=size+'px '+sans}
 draw(loc,70,1300,c.font,navy);
 draw('CC BY 4.0',842,1300,'28px '+sans,navy);
 const name='quick-case-'+i+'-'+lang+'.png';
 canvas.toBlob(blob=>{if(blob)fileOut(name,blob,'image/png');else msg(tr('请改用复制邀请。','Use Copy invitation instead.'))},'image/png');
}
function rerenderQuestion(show=false){
 const oldY=scrollY;
 paint();
 const spot=document.querySelector(show?'.receipt':'.ballot');
 if(spot){
  if(show){scrollTo(0,oldY);spot.focus({preventScroll:true});spot.scrollIntoView({block:'start'})}
  else spot.querySelector('button').focus({preventScroll:true});
 }
}
$('content').addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.vote!=null||d.show!=null||d.again!=null||d.reveal!=null){
  const i=+current.at(-1);
  if(d.again!=null){
   if(state.pending[i]!=null){delete state.pending[i];save()}
   peerPick=null;revealed=0;rerenderQuestion(false);return;
  }
  if(d.vote!=null){
   const choice=Number(d.vote);
   if(current.startsWith('pair')){
    state.pending[i]=choice;revealed=0;peerPick=null;save();rerenderQuestion(true);return;
   }
   rememberVote(i,choice);
  }
  if(d.reveal!=null&&state.pending[i]!=null)rememberVote(i,state.pending[i]);
  revealed=i;rerenderQuestion(true);return;
 }
 if(d.peer!=null){
  peerPick=peerPick===+d.peer?null:+d.peer;
  document.querySelectorAll('[data-peer]').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.peer===peerPick)));
  return;
 }
 if(d.askBack)await copyOrSave(noteBack(+d.askBack),'compare-'+d.askBack+'-'+lang);
 if(d.linkOnly&&pairURL(+d.linkOnly))await copyOrSave(pairURL(+d.linkOnly),'case-link-'+d.linkOnly);
 if(d.ask)await copyOrSave(invitation(+d.ask),'quick-case-'+d.ask+'-'+lang);
 if(d.poster)makePoster(+d.poster);
 if(d.line)await copyOrSave(words(+d.line).line,'case-reply-'+d.line);
 if(d.replies!=null){
  const samples=ids.filter(i=>state.votes[i]).map(i=>number(i)+' · '+words(i).title+'\n'+words(i).line);
  fileOut('sample-replies-'+lang+'.txt',samples.join('\n\n')+'\n\nOpen Business School contributors · CC BY 4.0\n','text/plain;charset=utf-8');
 }
 if(d.event)eventFile(b.parentElement.querySelector('input'),d.event);
 if(d.retry!=null&&reviewKey){
  reviewPick=+d.retry;
  if(reviewKey.startsWith('q'))rememberVote(+reviewKey.slice(1),reviewPick);
  else{state.picks[reviewKey]=reviewPick;state.history[reviewKey]=dayKey();save()}
  rerenderQuestion(true);
 }
 if(d.further){reviewKey=d.further;reviewPick=null;rerenderQuestion()}
 if(d.restart!=null){reviewKey='';reviewPick=null;reviewBatch=null;rerenderQuestion()}


});
$('content').addEventListener('toggle',e=>{
 if(e.target.id==='edit-log'&&e.target.open&&!state.preview.edit){state.preview.edit=true;save()}
},true);
function rememberTrial(){
 state.preview.lead=lead;state.preview.draft=draft;save();
}
function loadTrial(){
 takes=state.preview.takes??240;waived=state.preview.waive??0;
 lead=state.preview.lead;draft=state.preview.draft;tried=false;revealed=0;reviewKey='';reviewPick=null;peerPick=null;reviewBatch=null;
}


loadTrial();
window.addEventListener('hashchange',paint);paint();
