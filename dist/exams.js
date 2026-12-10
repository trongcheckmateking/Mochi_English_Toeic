import {esc,icon,sprite,toast} from './ui.js';
import {parts,minute,indexBank,newAttempt,sectionIds,moveToReading,advanceClock,outcome,summarize,miniIds} from './exam-engine.mjs';
const KEY='mochi-toeic-exams-v1';
const labels={correct:'Đúng',wrong:'Sai',blank:'Bỏ trống',all:'Tất cả',flag:'Đánh dấu'};
const fresh=()=>({active:null,history:[],mistakes:{},notes:{},mini:0});
let data=fresh(), bank, groups, loadTask, loadError='', tab='all', detailPage=0, pending='', partChoice=new Set([5]), timeChoice=0;
let redraw=()=>{},logStudy=()=>{},words=[], expiryTimer;
const glyph=n=>icon(n);
const a=(href,title,cls='btn',g='')=>`<a class="${cls}" href="#${href}">${g?glyph(g):''}${esc(title)}</a>`;
const b=(cmd,title,cls='btn',value='',g='',tail='')=>`<button type="button" class="${cls}" data-ex="${cmd}" data-val="${esc(value)}" ${tail}>${g?glyph(g):''}${esc(title)}</button>`;
const strip=()=>location.hash.slice(1).split('/');
const isExam=()=>strip()[0]==='exams';
function read(){try{return {...fresh(),...JSON.parse(localStorage.getItem(KEY)||'{}')};}catch{return fresh();}}
function write(){try{localStorage.setItem(KEY,JSON.stringify(data));}catch{toast('Trình duyệt chưa lưu được lần luyện này.');}}
const clock=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return [Math.floor(s/3600),Math.floor(s%3600/60),s%60].slice(s>=3600?0:1).map(n=>String(n).padStart(2,'0')).join(':');};
const date=t=>new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(t);
const nums=a=>Object.keys(a.answers).length;
const groupAudio=g=>`<audio controls preload="none" aria-label="Nghe tình huống Part ${g.part}" src="/audio-exam/${g.id}.mp3"></audio>`;
const prevNav=()=>a('exams','Phòng luyện đề','subtle-link','list');
function loadBank(){
 if(!loadTask&&!loadError)loadTask=fetch('/data/exam.json').then(async r=>{if(!r.ok)throw Error();groups=await r.json();bank=indexBank(groups);}).catch(()=>{loadError='Chưa tải được ngân hàng câu hỏi. Kiểm tra kết nối và thử lại.';}).finally(()=>{loadTask=null;if(isExam())redraw();});
}
export function setupExams({render,log,vocabulary}){
 redraw=render;logStudy=log;words=vocabulary;data=read();
 window.addEventListener('storage',e=>{if(e.key===KEY){data=read();if(isExam())redraw();}});
 window.addEventListener('hashchange',()=>{pending='';tab='all';detailPage=0;});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
 clearInterval(expiryTimer);expiryTimer=setInterval(tick,500);
}
function finish(a,ended=Date.now()){
 if(data.history.some(x=>x.id===a.id)){data.active=null;write();return;}
 a.end=a.end||ended;
 for(const id of a.ids){const item=bank.get(id);if(!item)continue;
  if(outcome(a,item)==='correct')delete data.mistakes[id];
  else if(outcome(a,item)==='wrong')data.mistakes[id]={last:a.end,answer:a.answers[id]};
 }
 data.history.unshift(a);data.active=null;write();logStudy('exam:'+a.id);pending='';
}
function syncTime(){
 if(!bank||!data.active)return false;
 const a=data.active;if(!advanceClock(a,bank))return false;
 if(a.end){finish(a);if(isExam()&&strip()[1]==='run')location.replace('#exams/result/'+a.id);}
 else{pending='';write();toast('Đã hết giờ Listening. Bắt đầu phần Reading.');}
 return true;
}
function tick(){
 if(!bank)return;
 if(syncTime()&&isExam()){redraw();return;}
 const el=document.getElementById('exam-clock'),a=data.active;
 if(el&&a){el.textContent=a.deadline?clock(a.deadline-Date.now()):clock(Date.now()-a.start);el.classList.toggle('low',Boolean(a.deadline&&a.deadline-Date.now()<minute));}
}
function start(ids,title,mode,minutes){
 if(data.active){location.hash='exams/run';return;}
 if(!ids.length){toast('Chọn ít nhất một Part để bắt đầu.');return;}
 data.active=newAttempt(ids,title,mode,minutes);if(mode==='mini')data.mini++;write();pending='';location.hash='exams/run';
}
function top(title,desc){return `<div class="exam-intro"><div>${prevNav()}<h1>${esc(title)}</h1><p>${esc(desc)}</p></div></div>`;}
function historyRow(attempt){
 const s=summarize(attempt,bank);
 return `<a class="attempt-row" href="#exams/result/${attempt.id}"><div><b>${esc(attempt.title)}</b><small>${date(attempt.end)}</small></div><span>${s.correct}/${attempt.ids.length} đúng</span></a>`;
}
function hub(){
 const m=miniIds(groups,bank,data.mini),n=Object.keys(data.mistakes).length;
 return `<div class="exam-hero"><div><span class="eyebrow">LISTENING &amp; READING</span><h1>Phòng luyện đề</h1><p>Chọn một buổi luyện ngắn, tập trung vào Part còn yếu hoặc thử sức với đề 200 câu.</p></div><div class="exam-hero-art" aria-hidden="true">${sprite('reading',82)}${sprite('writing',48)}</div></div>
 ${data.active?`<section class="exam-resume"><div><b>Đang làm · ${esc(data.active.title)}</b><small>Đã trả lời ${nums(data.active)}/${data.active.ids.length} câu. Đồng hồ có giới hạn vẫn chạy khi rời trang.</small></div>${a('exams/run','Tiếp tục làm bài','btn primary','play')}</section>`:''}
 <div class="mode-grid">
 <article class="mode-card mini"><div class="mode-icon">${glyph('clock')}</div><span class="word-type">20 phút · ${m.length} câu</span><h2>Đề rút gọn</h2><p>Thử đủ 7 Part trong một buổi. Các lượt luyện luân phiên nhóm câu trong ngân hàng.</p>${b('mini','Làm đề rút gọn','btn primary','','play',data.active?'disabled':'')}</article>
 <article class="mode-card custom"><div class="mode-icon">${glyph('list')}</div><span class="word-type">Tự chọn thời gian</span><h2>Luyện theo Part</h2><p>Chọn một hoặc nhiều Part, nghe lại theo nhu cầu và đặt giới hạn thời gian riêng.</p>${a('exams/parts','Chọn Part','btn','grid')}</article>
 <article class="mode-card full"><div class="mode-icon">${glyph('flag')}</div><span class="word-type">120 phút · 200 câu</span><h2>Đề tổng hợp 01</h2><p>100 câu Listening trong 45 phút, sau đó 100 câu Reading trong 75 phút. Cậu chủ động phát audio.</p>${b('full','Làm đề 200 câu','btn','','flag',data.active?'disabled':'')}</article></div>
 <div class="dashboard-bottom"><section class="panel"><div class="widget-head"><h2>${glyph('repeat')}Sổ câu sai</h2>${a('exams/mistakes','Mở sổ','','')}</div><p class="helper">${n?n+' câu đang cần ôn. Làm đúng lại để đưa câu ra khỏi sổ.':'Câu trả lời sai sẽ được lưu ở đây cùng đáp án và lời giải.'}</p></section><section class="panel"><div class="widget-head"><h2>${glyph('chart')}Lịch sử làm đề</h2>${a('exams/history','Xem lịch sử','subtle-link')}</div>${data.history.length?historyRow(data.history[0]):'<p class="helper">Kết quả từng lần luyện sẽ xuất hiện sau khi cậu nộp bài.</p>'}</section></div>`;
}
function selectedIds(){return [...bank.values()].filter(x=>partChoice.has(x.g.part)).map(x=>x.id);}
function partPage(){
 return top('Chọn Part để luyện','Các câu cùng một hội thoại hoặc văn bản luôn đi cùng nhau.')+`<section class="panel"><div class="part-checks">${parts.slice(1).map((name,i)=>{const p=i+1;return `<label class="part-check"><input type="checkbox" data-ex-part="${p}" ${partChoice.has(p)?'checked':''}><span><b>Part ${p} · ${name}</b><small>${[...bank.values()].filter(x=>x.g.part===p).length} câu</small></span></label>`;}).join('')}</div><div class="exam-config"><label>Giới hạn thời gian <select id="exam-limit">${[0,5,10,15,20,30,45,60,75,120].map(v=>`<option value="${v}" ${v===timeChoice?'selected':''}>${v?v+' phút':'Không giới hạn'}</option>`).join('')}</select></label><div><span id="chosen-count">${selectedIds().length} câu đã chọn</span> ${b('custom','Bắt đầu luyện','btn primary','','play',data.active||!partChoice.size?'disabled':'')}</div></div>${data.active?a('exams/run','Tiếp tục bài đang làm','subtle-link'):''}</section>`;
}
function promptPane(item,review=false){
 const g=item.g;
 if(g.part<=4)return `<div class="exam-source">${g.image?`<img class="exam-photo" src="${esc(g.image)}" alt="${esc(g.alt)}">`:''}${groupAudio(g)}${review?`<details><summary>Xem lời thoại</summary><p lang="en">${esc(g.stimulus)}</p></details>`:''}</div>`;
 return g.stimulus?`<section class="exam-source"><h3>Văn bản</h3><p lang="en">${esc(g.stimulus)}</p></section>`:'';
}
function confirmBox(a){
 const listening=a.mode==='full'&&a.section==='listening';const scope=sectionIds(a,bank),remaining=scope.filter(id=>a.answers[id]===undefined).length;
 return `<div class="exam-confirm" role="group" aria-label="Xác nhận nộp"><b>${listening?'Nộp phần Listening và chuyển sang Reading?':'Nộp bài luyện này?'}</b><p>${remaining?'Còn '+remaining+' câu chưa chọn đáp án. ':'Đã trả lời đủ. '}${listening?'Khi sang phần Reading, các đáp án Listening sẽ được khóa.':'Sau khi nộp, cậu có thể xem đáp án và giải thích.'}</p><div class="actions">${b('back','Tiếp tục làm')}${b('confirm',listening?'Chuyển sang Reading':'Xác nhận nộp','btn primary')}</div></div>`;
}
function run(){
 const a0=data.active;if(!a0)return hub();
 const allowed=sectionIds(a0,bank),id=a0.ids[a0.pos],item=bank.get(id),{g,q}=item;
 const at=allowed.indexOf(id);
 return `<div class="exam-run-head"><div>${prevNav()}<h1>${esc(a0.title)}</h1><p>${a0.section==='mixed'?'Buổi luyện':a0.section==='listening'?'Phần Listening':'Phần Reading'} · Đã trả lời ${nums(a0)}/${a0.ids.length}</p></div><div class="timer">${glyph('clock')}<strong id="exam-clock">${clock(a0.deadline?a0.deadline-Date.now():Date.now()-a0.start)}</strong><small>${a0.deadline?'Còn lại':'Đã làm'}</small></div></div><div class="exam-layout"><section class="panel exam-question"><div class="row-between"><span class="word-type">Part ${g.part} · ${parts[g.part]}</span>${b('flag',a0.flags[id]?'Đã đánh dấu':'Đánh dấu','btn flag-btn '+(a0.flags[id]?'marked':''),'','flag',`aria-pressed="${!!a0.flags[id]}"`)}</div>${promptPane(item)}<p class="question-number">Câu ${a0.pos+1} / ${a0.ids.length}</p><h2 lang="en">${esc(q.prompt)}</h2><div class="choices" role="group" aria-label="Chọn đáp án">${q.choices.map((choice,j)=>`<button data-ex="choose" data-val="${j}" class="choice ${a0.answers[id]===j?'selected':''}" aria-pressed="${a0.answers[id]===j}"><b>${String.fromCharCode(65+j)}</b><span lang="en">${g.part<=2?'Phương án '+String.fromCharCode(65+j):esc(choice)}</span></button>`).join('')}</div><div class="actions exam-actions">${b('prev','Câu trước','btn','','',at===0?'disabled':'')}${at===allowed.length-1?b('submit',a0.section==='listening'?'Kết thúc Listening':'Nộp bài','btn primary'):b('next','Câu tiếp theo','btn primary')}</div></section><aside class="panel navigator"><div class="widget-head"><h2>Bảng câu hỏi</h2></div><div class="map-legend"><span>Đã chọn</span><span>Đánh dấu</span></div><div class="number-map">${allowed.map(x=>{const pos=a0.ids.indexOf(x);return b('jump',String(pos+1),'map-num '+(a0.answers[x]!==undefined?'answered ':'')+(a0.flags[x]?'marked ':'')+(pos===a0.pos?'current':''),pos,'',`aria-label="Đến câu ${pos+1}"`);}).join('')}</div>${b('submit',a0.section==='listening'?'Nộp phần Listening':'Nộp bài','btn submit','','check')}<small>Bài làm được lưu trên trình duyệt này.</small></aside></div>${pending==='submit'?confirmBox(a0):''}`;
}
function reviewCard(item,answer,flagged=false){
 const {g,q,id}=item;
 const text=[g.stimulus,q.prompt,...q.choices].join(' ').toLowerCase();
 const vs=words.map((w,i)=>({w,i})).filter(({w})=>(' '+text.replace(/[^a-z -]/g,' ')+' ').includes(' '+w.word.toLowerCase()+' ')).slice(0,3);
 return `<article class="exam-review-card"><div class="row-between"><span class="word-type">Part ${g.part} · ${esc(q.tag)}</span>${flagged?glyph('flag'):''}</div><details><summary lang="en">${esc(q.prompt)} <span class="reader-label">· ${esc(g.title)}</span></summary>${promptPane(item,true)}<ol type="A" class="review-options">${q.choices.map((x,i)=>`<li class="${i===q.answer?'right':i===answer?'miss':''}">${esc(x)} ${i===q.answer?'✓':''}</li>`).join('')}</ol></details><p class="review-answer">Cậu chọn <b>${answer===undefined?'bỏ trống':String.fromCharCode(65+answer)}</b> · Đáp án <b>${String.fromCharCode(65+q.answer)}</b></p><p>${esc(q.explanation)}</p>${vs.length?`<div class="vocab-chips">Tra từ ${vs.map(({w,i})=>a('word/'+i,w.word,'word-type')).join(' ')}</div>`:''}<label class="exam-note">Ghi chú của Trọng<input data-ex-note="${id}" value="${esc(data.notes[id]||'')}" maxlength="1000" placeholder="Ghi lại điều dễ nhầm…"></label></article>`;
}
function reviewList(ids,renderItem){
 const pageSize=8,last=Math.max(0,Math.ceil(ids.length/pageSize)-1);detailPage=Math.min(detailPage,last);
 return `<div class="review-list">${ids.slice(detailPage*pageSize,(detailPage+1)*pageSize).map(renderItem).join('')||'<p class="helper">Chưa có câu trong mục này.</p>'}</div>${last?`<div class="pagination">${b('review-page','Trang trước','btn',detailPage-1,'',detailPage===0?'disabled':'')}<span>${detailPage+1} / ${last+1}</span>${b('review-page','Trang sau','btn',detailPage+1,'',detailPage===last?'disabled':'')}</div>`:''}`;
}
function result(id){
 const a0=data.history.find(x=>x.id===id);if(!a0)return history();
 const s=summarize(a0,bank);const filtered=a0.ids.filter(id=>tab==='all'||(tab==='flag'?a0.flags[id]:outcome(a0,bank.get(id))===tab));
 return top('Kết quả làm bài',a0.title+' · '+date(a0.end))+`<div class="result-metrics">${[[s.correct+'/'+a0.ids.length,'Số câu đúng'],[s.wrong,'Trả lời sai'],[s.blank,'Bỏ trống'],[clock(a0.end-a0.start),'Thời gian làm']].map(([v,l])=>`<div class="panel metric"><b>${v}</b><span>${l}</span></div>`).join('')}</div><section class="panel section"><h2 class="small-title">Kết quả từng Part</h2><div class="part-scores">${Object.entries(s.byPart).map(([p,d])=>{const n=d.correct+d.wrong+d.blank;return `<div><span>Part ${p} · ${parts[p]}</span><progress max="${n}" value="${d.correct}" aria-label="Tỷ lệ đúng Part ${p}"></progress><b>${d.correct}/${n}</b></div>`;}).join('')}</div><small>Số câu đúng được tính trực tiếp trên đề luyện tự biên soạn.</small></section><section class="panel section"><div class="widget-head"><h2>Chữa từng câu</h2>${a('exams/mistakes','Sổ câu sai','subtle-link','repeat')}</div><div class="tabs">${Object.entries(labels).map(([key,label])=>b('filter',label,'tab '+(tab===key?'chosen':''),key)).join('')}</div>${reviewList(filtered,id=>reviewCard(bank.get(id),a0.answers[id],a0.flags[id]))}</section>`;
}
function mistakes(){
 const ids=Object.keys(data.mistakes).filter(id=>bank.has(id)).sort((a,b)=>data.mistakes[b].last-data.mistakes[a].last);
 return top('Sổ câu sai',ids.length+' câu cần ôn. Làm đúng trong lần luyện tiếp theo để đưa câu ra khỏi sổ.')+`<section class="panel">${ids.length?b('retry-wrong','Luyện lại '+Math.min(20,ids.length)+' câu','btn primary','','repeat',data.active?'disabled':''):'<p class="helper">Sau khi nộp đề, các câu trả lời sai sẽ tự xuất hiện ở đây.</p>'}${data.active?a('exams/run','Tiếp tục bài đang làm','subtle-link'):''}${ids.length?reviewList(ids,id=>reviewCard(bank.get(id),data.mistakes[id].answer)):''}</section>`;
}
function history(){return top('Lịch sử làm đề','Kết quả từng lần nộp bài, kèm đáp án, lời giải và thống kê theo Part.')+`<section class="panel">${data.history.map(historyRow).join('')||'<p class="helper">Cậu chưa nộp bài luyện nào.</p>'}</section>`;}
export function examPage(route){
 if(!bank){loadBank();return `<div class="panel empty">${loadError?esc(loadError)+' '+b('reload','Thử lại'):'Đang mở phòng luyện đề…'}</div>`;}
 syncTime();
 switch(route[1]){case 'run':return run();case 'parts':return partPage();case 'history':return history();case 'mistakes':return mistakes();case 'result':return result(route[2]);default:return hub();}
}
export function examPromo(){return `<section class="exam-promo"><div>${sprite('reading',47)}<div><h2>Phòng luyện đề</h2><p>Đề 200 câu, luyện từng Part và sổ câu sai.</p></div></div>${a('exams','Vào luyện đề','btn','flag')}</section>`;}
function updateRun(){
 const old=document.querySelector('.exam-source audio'),src=old?.getAttribute('src'),time=old?.currentTime,playing=old&&!old.paused;
 redraw();
 const el=document.querySelector('.exam-source audio');
 if(el&&el.getAttribute('src')===src&&time>0){el.currentTime=time;if(playing)el.play().catch(()=>{});}
}
document.addEventListener('change',e=>{
 if(e.target.matches('[data-ex-part]')){const p=Number(e.target.dataset.exPart);if(e.target.checked)partChoice.add(p);else partChoice.delete(p);redraw();}
 if(e.target.id==='exam-limit')timeChoice=Number(e.target.value);
});
document.addEventListener('input',e=>{if(e.target.matches('[data-ex-note]')){data.notes[e.target.dataset.exNote]=e.target.value;write();}});
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-ex]');if(!el||el.disabled)return;
 const cmd=el.dataset.ex,v=el.dataset.val;
 if(cmd==='reload'){loadError='';redraw();return;}
 if(!bank)return;if(syncTime()){redraw();return;}
 const a0=data.active;
 if(cmd==='mini')return start(miniIds(groups,bank,data.mini),'Đề rút gọn '+(data.mini+1),'mini',20);
 if(cmd==='full')return start([...bank.keys()],'Đề tổng hợp 01','full',45);
 if(cmd==='custom')return start(selectedIds(),'Luyện Part '+[...partChoice].sort().join(', '),'custom',timeChoice);
 if(cmd==='retry-wrong')return start(Object.keys(data.mistakes).filter(id=>bank.has(id)).sort((a,b)=>data.mistakes[b].last-data.mistakes[a].last).slice(0,20),'Ôn lại câu sai','retry',0);
 if(cmd==='filter'){tab=v;detailPage=0;redraw();return;}
 if(cmd==='review-page'){detailPage=Math.max(0,Number(v));redraw();document.querySelector('.review-list')?.scrollIntoView({block:'start'});return;}
 if(!a0)return;
 const id=a0.ids[a0.pos];
 if(cmd==='choose'){a0.answers[id]=Number(v);write();document.querySelectorAll('[data-ex="choose"]').forEach(o=>{const selected=o.dataset.val===v;o.classList.toggle('selected',selected);o.setAttribute('aria-pressed',String(selected));});document.querySelector('.map-num.current')?.classList.add('answered');const sub=document.querySelector('.exam-run-head p');if(sub)sub.textContent=sub.textContent.replace(/Đã trả lời.*/,'Đã trả lời '+nums(a0)+'/'+a0.ids.length);return;}
 if(cmd==='flag'){a0.flags[id]=!a0.flags[id];write();const marked=a0.flags[id];el.classList.toggle('marked',marked);el.setAttribute('aria-pressed',String(marked));el.innerHTML=glyph('flag')+(marked?'Đã đánh dấu':'Đánh dấu');document.querySelector('.map-num.current')?.classList.toggle('marked',marked);return;}
 if(cmd==='submit'){pending='submit';updateRun();document.querySelector('.exam-confirm')?.scrollIntoView({block:'center'});return;}
 if(cmd==='back'){pending='';updateRun();return;}
 if(cmd==='confirm'){
  if(a0.section==='listening'){moveToReading(a0,bank,Date.now());pending='';write();redraw();window.scrollTo(0,0);}
  else{finish(a0);location.hash='exams/result/'+a0.id;}return;
 }
 const allowed=sectionIds(a0,bank),idx=allowed.indexOf(id);
 let next=cmd==='jump'?a0.ids[Number(v)]:cmd==='prev'?allowed[idx-1]:cmd==='next'?allowed[idx+1]:undefined;
 if(next&&allowed.includes(next)){a0.pos=a0.ids.indexOf(next);pending='';write();updateRun();window.scrollTo(0,0);}
});
