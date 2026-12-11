import {setupDictation,dictationPage,dictationPromo,mountDictation,leaveDictation} from './dictation.js';
import {setupExams,examPage,examPromo} from './exams.js';
import {icon,esc,sprite,dayKey,fold,toast,skills} from './ui.js';
import {setAudioIndex,speak,leaveMedia,toggleRecord,recordBlock,mountRecorder,hasClip} from './media.js';
const $=s=>document.querySelector(s),main=$('#main');
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();main.focus();});
const STORAGE='mochi-toeic-study-v1';
let words=[], lessons={}, topicNames=[],activeRoute=[],selected=null,checked=false,shownModel=false,reviewShown=false;
let filter={text:'',topic:'',tab:'all',page:1},staging={};
const emptyState=()=>({saved:{},words:{},lessons:{},drafts:{},reviews:{},days:{},first:dayKey()});
let state=emptyState();
try{state={...state,...JSON.parse(localStorage.getItem(STORAGE)||'{}')};}catch{}
function save(){try{localStorage.setItem(STORAGE,JSON.stringify(state));}catch{toast('Trình duyệt chưa lưu được tiến độ. Hãy kiểm tra dung lượng trống.');}}
function log(event){const key=dayKey();state.days[key]??={};state.days[key][event]=true;save();header();}
const wordKey=w=>w.word.toLowerCase();
const isLearned=w=>!!state.words[wordKey(w)];
const isDue=w=>state.reviews[wordKey(w)]?.due<=dayKey();
const stats=(k)=>lessons[k].filter((_,i)=>state.lessons[k+'-'+i]).length;
const percent=(a,b)=>Math.round(100*a/(b||1));
const bar=(a,b)=>`<div class="bar" aria-hidden="true"><i style="width:${percent(a,b)}%"></i></div>`;
function countStreak(){let n=0,offset=state.days[dayKey()]?0:-1;while(state.days[dayKey(offset)]){n++;offset--;}return n;}
function header(){
 const area=({word:'vocab',review:'vocab',lesson:'skills',skill:'skills',plan:'progress',dictation:'skills'})[activeRoute[0]]||activeRoute[0]||'home';
 $('#nav').innerHTML=[['home','grid','Tổng quan'],['vocab','cards','Từ vựng'],['skills','book','Luyện tập'],['exams','flag','Luyện đề'],['progress','chart','Tiến độ']].map(([key,g,title])=>`<a href="#${key}" class="${area===key?'on':''}" ${area===key?'aria-current="page"':''}>${icon(g)}<span>${title}</span></a>`).join('');$('#streak span').textContent=countStreak()+' ngày';
}
const link=(route,text,g='',kind='btn')=>`<a class="${kind}" href="#${route}">${g?icon(g):''}${esc(text)}</a>`;
const btn=(action,text,g='',cls='btn',extra='')=>`<button type="button" class="${cls}" data-do="${action}" ${extra}>${g?icon(g):''}${esc(text)}</button>`;
const sound=(text,label='Nghe phát âm',round=false)=>`<button class="${round?'round':'btn'}" data-say="${esc(text)}" aria-label="${esc(label)}" title="${esc(label)}" aria-pressed="false">${icon('volume')}${round?'':esc(label)}</button>`;
function nextWord(){const due=words.findIndex(isDue),fresh=words.findIndex(w=>!isLearned(w));return due>=0?'review/'+due:'word/'+Math.max(0,fresh);}
function firstExercise(k){const i=lessons[k].findIndex((_,j)=>!state.lessons[k+'-'+j]);return 'lesson/'+k+'/'+Math.max(0,i);}
function dailyWord(){const elapsed=Math.round((Date.parse(dayKey())-Date.parse(state.first||dayKey()))/86400000);return Math.max(0,elapsed)%words.length;}
function skillCards(){return `<div class="skill-grid">${Object.entries(skills).map(([k,v])=>`<a class="skill-card ${k}" href="#skill/${k}"><div class="sprite-row">${sprite(k,56)}<span class="tag">${v.vi}</span></div><h3 lang="en">${v.en}</h3><p>${v.desc}</p>${bar(stats(k),lessons[k].length)}<small>${stats(k)}/${lessons[k].length} bài hoàn thành</small></a>`).join('')}</div>`;}
function week(){
 const now=new Date(),weekday=(now.getDay()+6)%7;
 return `<div class="days">${['T2','T3','T4','T5','T6','T7','CN'].map((name,i)=>{const date=dayKey(i-weekday),done=!!state.days[date];return `<div class="day ${i===weekday?'today':''} ${done?'done':''}" title="${date} · ${done?'Đã học':'Chưa học'}"><span>${name}</span><i>${done?icon('check'):Number(date.slice(-2))}</i></div>`;}).join('')}</div>`;}
function weeklyCard(){const d=new Date();const monday=(d.getDay()+6)%7;const weekCount=Array.from({length:7},(_,i)=>!!state.days[dayKey(i-monday)]).filter(Boolean).length;return `<section class="panel"><div class="widget-head"><h2>${icon('calendar')}Tuần học của Trọng</h2><span class="date">Tháng ${d.getMonth()+1}</span></div>${week()}<p class="week-note">Đã học <b>${weekCount}/7 ngày</b> trong tuần này.</p></section>`;}
function home(){
 const i=dailyWord(),w=words[i];
 return `<section class="hero"><img src="/assets/study-room.webp" alt="Mèo Mochi học bên cửa sổ đầy nắng" class="hero-art" fetchpriority="high"><i class="deco star1"></i><i class="deco star2"></i><i class="deco star3"></i><div class="hero-copy"><span class="eyebrow">${icon('flag')} GÓC HỌC CỦA TRỌNG</span><h1>Chinh phục <br>TOEIC <span>650</span></h1><p>Học từ vựng qua ngữ cảnh, luyện trọn 4 kỹ năng cùng Mochi mỗi ngày.</p><div class="hero-actions">${link(nextWord(),Object.keys(state.words).length?'Tiếp tục học':'Bắt đầu học','play','btn primary')}${link('plan','Xem lộ trình','route','btn ghost')}</div></div></section>
 <section class="section"><div class="section-head"><h2>Luyện tập 4 kỹ năng</h2>${link('skills','Tất cả bài luyện','grid','subtle-link')}</div>${skillCards()}</section>
 ${examPromo()}<div class="dashboard-bottom"><section class="panel"><div class="widget-head"><h2>${icon('cards')}Từ vựng hôm nay</h2>${link('word/'+i,'Học từ này','','subtle-link')}</div><div class="word-feature"><h3 lang="en">${esc(w.word)}</h3>${sound(w.word,'Nghe phát âm',true)}<span class="word-type">${esc(w.pos)}</span></div><p class="meaning">${esc(w.vi)}</p><p class="quote-small" lang="en">${esc(w.example)}</p><div class="dc-daily-link">${link('dictation/vocab/'+i,'Luyện nghe câu hôm nay','volume','subtle-link')}</div></section>${weeklyCard()}</div>`;
}
const pageHead=(title,desc,art='')=>`<div class="page-head">${art?sprite(art,58):''}<div><h1>${esc(title)}</h1><p>${esc(desc)}</p></div></div>`;
function vocab(){
 return pageHead('Sổ từ vựng',`${words.length} từ và cụm từ · ${topicNames.length} chủ đề TOEIC`,'cards')+`<section class="panel vocab-panel"><div class="controls"><label class="search">${icon('search')}<input id="search" type="search" aria-label="Tìm từ tiếng Anh hoặc nghĩa tiếng Việt" placeholder="Tìm từ hoặc nghĩa tiếng Việt…" value="${esc(filter.text)}"></label><select id="topics" aria-label="Lọc chủ đề"><option value="">Tất cả chủ đề</option>${topicNames.map(t=>`<option ${filter.topic===t?'selected':''}>${esc(t)}</option>`).join('')}</select></div><div id="word-tabs"></div><div id="word-list"></div></section>`;
}
function filtered(){return words.map((w,i)=>({w,i})).filter(({w})=>(!filter.topic||w.topic===filter.topic)&&(!filter.text||fold(w.word+' '+w.vi).includes(fold(filter.text.trim())))&&(filter.tab==='all'||filter.tab==='saved'&&state.saved[wordKey(w)]||filter.tab==='done'&&isLearned(w)||filter.tab==='due'&&isDue(w)));}
function wordList(){
 const items=filtered(),pages=Math.max(1,Math.ceil(items.length/12));filter.page=Math.min(pages,Math.max(1,filter.page));
 $('#word-tabs').innerHTML=`<div class="tabs">${[['all','Tất cả',words.length],['saved','Đã lưu',Object.keys(state.saved).length],['done','Đã học',words.filter(isLearned).length],['due','Đến lịch ôn',words.filter(isDue).length]].map(([key,label,n])=>btn('tab',label+' · '+n,'','tab '+(filter.tab===key?'chosen':''),`data-id="${key}" aria-pressed="${filter.tab===key}"`)).join('')}</div>`;
 $('#word-list').innerHTML=`<div class="list-info"><span>${items.length} từ phù hợp</span>${filter.tab==='due'&&items.length?link('review/'+items[0].i,'Bắt đầu ôn','repeat','subtle-link'):''}</div><div class="word-grid">${items.slice((filter.page-1)*12,filter.page*12).map(({w,i})=>`<article class="entry"><div class="row-between"><span class="word-type">${esc(w.topic)}</span>${saveButton(i)}</div><a class="entry-link" href="#${filter.tab==='due'?'review':'word'}/${i}"><h3 lang="en">${esc(w.word)}</h3><p>${esc(w.vi)}</p></a><div class="row-between"><small>${esc(w.pos)}</small>${sound(w.word,'Nghe '+w.word,true)}</div></article>`).join('')}</div>${items.length?'':`<div class="empty">${filter.tab==='due'?'Hôm nay chưa có từ cần ôn. Từ mới sẽ xuất hiện ở đây sau khi cậu học.':filter.tab==='saved'?'Bấm biểu tượng đánh dấu trên thẻ để lưu từ vào đây.':'Chưa tìm thấy từ phù hợp.'}</div>`}${pages>1?`<div class="pagination">${btn('prev-page','Trang trước','','btn',filter.page===1?'disabled':'')}<span>${filter.page} / ${pages}</span>${btn('next-page','Trang sau','','btn',filter.page===pages?'disabled':'')}</div>`:''}`;
}
function saveButton(i){const saved=!!state.saved[wordKey(words[i])];return btn('bookmark','','bookmark','bookmark '+(saved?'saved':''),`aria-label="${saved?'Bỏ lưu':'Lưu'} ${esc(words[i].word)}" title="${saved?'Bỏ lưu':'Lưu từ'}" aria-pressed="${saved}" data-id="${i}"`);}
function crumbs(parent,label){return `<div class="crumb">${link('home','Tổng quan')}<span>/</span>${link(parent,label)}</div>`;}
function contextBlock(w){return `<div class="context"><div class="row-between"><h3>Câu trong ngữ cảnh</h3>${sound(w.example,'Nghe câu',true)}</div><p lang="en">${esc(w.example)}</p><details><summary>Xem bản dịch</summary><p>${esc(w.translation)}</p></details></div>`;}
function wordPage(i,review){
 const w=words[i],key=wordKey(w);const saved=state.drafts['word:'+key]||'',learned=isLearned(w);
 const intro=`<div class="row-between"><span class="word-type">${esc(w.topic)} · ${esc(w.pos)}</span>${saveButton(i)}</div><div class="word-feature big"><h1 lang="en">${esc(w.word)}</h1>${sound(w.word,'Nghe từ',true)}</div>`;
 if(review){return crumbs('vocab','Sổ từ vựng')+`<div class="narrow"><section class="panel study-panel">${intro}<p class="helper">Nhớ lại nghĩa của từ và nói một câu có dùng từ này.</p>${reviewShown?`<p class="large-meaning">${esc(w.vi)}</p>${contextBlock(w)}<div class="actions">${btn('review-again','Chưa nhớ','repeat')}${btn('review-remember','Đã nhớ','check','btn primary')}</div>`:btn('reveal','Xem nghĩa và câu mẫu','book','btn primary')}</section></div>`;}
 return crumbs('vocab','Sổ từ vựng')+`<div class="learn-layout"><section class="panel study-panel">${intro}<p class="large-meaning">${esc(w.vi)}</p>${contextBlock(w)}<div class="dc-word-link">${link('dictation/vocab/'+i,'Chép chính tả câu này','volume','subtle-link')}</div><label for="draft" class="field-name">Câu của Trọng</label><p class="helper">Dùng “${esc(w.word)}” để viết một câu về việc cậu có thể gặp.</p><textarea id="draft" data-key="${esc('word:'+key)}" rows="3" placeholder="Viết câu tiếng Anh của cậu…" lang="en" maxlength="5000">${esc(saved)}</textarea><div class="actions">${btn('listen-draft','Nghe câu của mình','volume')}${btn('finish-word',learned?'Lưu câu và tiếp tục':'Hoàn thành từ này','check','btn primary')}</div><p class="field-message" role="status"></p></section><aside class="stack"><section class="panel"><h2 class="small-title">${icon('mic')} Luyện nói</h2><p class="helper">Nghe câu mẫu, nhắc lại rồi thu câu của cậu để so sánh.</p>${recordBlock('word:'+key)}</section><section class="panel peach"><h2 class="small-title">${icon('repeat')} Lịch ôn từ</h2><p class="helper">Ôn lại sau 1, 3, 7, 14 và 30 ngày khi cậu nhớ đúng. Từ còn khó sẽ quay lại sau 1 ngày.</p>${state.reviews[key]?`<b>Lần ôn tới · ${dateVi(state.reviews[key].due)}</b>`:''}</section></aside></div>`;
}
function dateVi(s){return s.split('-').reverse().join('/');}
function skillHub(){return pageHead('Phòng luyện tập','Chọn một kỹ năng để bắt đầu bài luyện theo tình huống.')+skillCards()+dictationPromo()+`<section class="section panel"><h2 class="small-title">Học bốn kỹ năng theo cặp</h2><p class="helper">Sau một bài nghe, hãy nói lại thông tin chính. Sau một bài đọc, hãy viết câu trả lời hoặc email ngắn. Cuối buổi, thêm các cụm từ còn lạ vào sổ từ đã lưu.</p>${link('plan','Mở lộ trình học','route','subtle-link')}</section>`;}
function skillPage(k){const sk=skills[k];return crumbs('skills','Phòng luyện tập')+pageHead(sk.en+' · Luyện '+sk.vi.toLowerCase(),sk.desc+' '+lessons[k].length+' bài theo tình huống.',k)+(k==='listening'?dictationPromo():'')+`<div class="lesson-grid">${lessons[k].map((l,i)=>`<a class="tile ${k}" href="#lesson/${k}/${i}"><div class="row-between"><span class="word-type">Bài ${String(i+1).padStart(2,'0')}</span>${state.lessons[k+'-'+i]?icon('check'):''}</div><h3>${esc(l.title)}</h3><p>${esc(l.type)}</p></a>`).join('')}</div>`;}
function lessonPage(k,i){
 const l=lessons[k][i],key=k+'-'+i,quiz=Array.isArray(l.choices);
 let task='';
 if(quiz){
  const correct=selected===l.answer;
  task=`<h2 class="question" lang="en">${esc(l.prompt)}</h2><div class="choices" role="group" aria-label="Lựa chọn đáp án">${l.choices.map((c,j)=>btn('choose','', '',`choice ${selected===j?'selected':''} ${checked&&j===l.answer?'correct':''} ${checked&&selected===j&&!correct?'wrong':''}`,`data-id="${j}" aria-pressed="${selected===j}" ${checked?'disabled':''}`).replace('</button>',`<b>${String.fromCharCode(65+j)}</b><span lang="en">${esc(c)}</span></button>`)).join('')}</div>${checked?`<div class="feedback ${correct?'good':''}"><h3>${correct?'Chính xác!':'Đáp án đúng là '+String.fromCharCode(65+l.answer)+'.'}</h3><p>${esc(l.explanation)}</p></div><div class="actions">${btn('retry','Làm lại','repeat')}${nextLessonLink(k,i)}</div>`:btn('check-answer','Kiểm tra đáp án','check','btn primary',selected===null?'disabled':'')}`;
 }else{
  const draft=state.drafts[key]||'';
  task=`<h2 class="question">${esc(l.prompt)}</h2>${k==='speaking'?recordBlock(key):`<label for="draft" class="field-name">Bài viết của Trọng</label><textarea id="draft" rows="6" data-key="${key}" maxlength="12000" lang="en" placeholder="Viết câu trả lời bằng tiếng Anh…">${esc(draft)}</textarea><small id="word-count">${draft.trim()?draft.trim().split(/\s+/).length:0} từ</small>`}<div class="actions">${btn('model',shownModel?'Ẩn bài mẫu':'Xem bài mẫu','book')}</div><div class="model" ${shownModel?'':'hidden'}><h3>Gợi ý trả lời</h3><p lang="en">${esc(l.model)}</p>${sound(l.model,'Nghe bài mẫu')}</div><div class="criteria"><h3>Tự đánh giá</h3>${l.criteria.map((c,j)=>`<label><input type="checkbox" data-criterion="${j}" ${staging[j]?'checked':''}><span>${esc(c)}</span></label>`).join('')}</div>${btn('finish-open','Lưu bài luyện','check','btn primary')}<p class="field-message" role="status"></p>${state.lessons[key]?nextLessonLink(k,i):''}`;
 }
 return crumbs('skill/'+k,skills[k].en)+`<div class="narrow"><section class="panel study-panel"><span class="word-type">${skills[k].en} · Bài ${i+1}/${lessons[k].length} · ${esc(l.type)}</span><h1 class="lesson-title">${esc(l.title)}</h1>${k==='listening'?`<div class="listen-box">${sprite(k,44)}<div><b>Nghe tình huống</b><div class="actions">${sound(l.stimulus,'Phát bài nghe')}${btn('slow','Nghe chậm','clock')}${link('dictation/listening/'+i,'Chép chính tả','edit')}</div></div></div><details class="transcript"><summary>Xem lời thoại</summary><p lang="en">${esc(l.stimulus)}</p></details>`:`<div class="context"><span class="mini-label">${k==='reading'?'VĂN BẢN':'TÌNH HUỐNG'}</span><p lang="en">${esc(l.stimulus)}</p>${k==='speaking'?sound(l.stimulus,'Nghe mẫu'):''}</div>`}${task}</section></div>`;
}
function nextLessonLink(k,i){return i+1<lessons[k].length?link('lesson/'+k+'/'+(i+1),'Bài tiếp theo','book','btn primary'):link('skill/'+k,'Về danh sách bài','list','btn primary');}
function milestones(){
 const stages=[
 ['Làm quen đề và xác định điểm xuất phát','Làm một đề Listening & Reading có đáp án, bấm giờ theo hướng dẫn của đề. Ghi điểm từng phần và hai dạng câu sai nhiều nhất. Thu một đoạn giới thiệu bản thân làm mốc so sánh.'],
 ['Xây vốn từ theo tình huống','Mỗi buổi chọn 5 từ cùng chủ đề. Cuối chủ đề, che nghĩa và kể lại một cuộc họp, chuyến đi hoặc giao dịch bằng ít nhất 5 từ đã học.'],
 ['Dùng từ trong bốn kỹ năng','Luân phiên nghe – nói và đọc – viết. Với câu sai, tìm chi tiết trong lời thoại hoặc văn bản giải thích đáp án. Sửa bài viết và thu lại câu nói sau khi đối chiếu bài mẫu.'],
 ['Kiểm tra mức sẵn sàng','Làm một đề mới đủ thời gian và đối chiếu kết quả với mốc 650. Chọn lại chủ đề còn yếu trong sổ từ. So bản thu và email gần nhất với các tiêu chí của từng bài.']
 ];return '<section class="section panel"><h2 class="small-title">Các chặng đến mục tiêu 650</h2><div class="milestones">'+stages.map(([t,d],i)=>`<div><span class="word-type">Chặng ${i+1}</span><h3>${t}</h3><p>${d}</p></div>`).join('')+'</div></section>';
}
function plan(){return pageHead('Lộ trình TOEIC 650','Mỗi buổi khoảng 25–30 phút. Học theo nhịp của cậu và ôn các từ đến hạn trước khi thêm từ mới.','reading')+`<div class="learn-layout"><section class="panel"><h2 class="small-title">Một buổi học của Trọng</h2><div class="steps">${[
 ['1','Ôn lại từ đến hạn','5 phút · Nhìn từ, tự nhớ nghĩa và nói một câu trước khi xem lại đáp án.','vocab-due','Mở danh sách ôn'],
 ['2','Học 5 từ trong cùng một chủ đề','10 phút · Nghe từ và câu mẫu, nghĩ đến một tình huống của chính cậu rồi đặt câu. Đọc thành tiếng và thu lại.',nextWord(),'Học từ vựng'],
 ['3','Đưa từ vào bài luyện','10–15 phút · Hôm nay nghe rồi nói lại. Buổi sau đọc một văn bản và viết câu trả lời.',firstExercise('listening'),'Luyện nghe'],
 ].map(([n,t,d,r,a])=>`<section class="step"><i>${n}</i><div><h3>${t}</h3><p>${d}</p>${link(r,a,'','subtle-link')}</div></section>`).join('')}</div></section><aside class="stack"><section class="panel peach"><h2 class="small-title">${icon('target')} Mục tiêu 650</h2><p class="helper">Mốc 650/990 áp dụng cho tổng Listening và Reading. Speaking và Writing có thang điểm riêng 0–200 cho mỗi kỹ năng.</p><p class="helper">Sổ từ giúp cậu xây vốn từ. Hãy làm đề đủ thời gian để kiểm tra mình đã gần mục tiêu đến đâu.</p><a class="subtle-link" href="https://www.ets.org/toeic.html" target="_blank" rel="noopener">Thông tin kỳ thi từ ETS</a></section><section class="panel"><h2 class="small-title">Cuối mỗi tuần</h2><p class="helper">Chọn 5 từ còn khó, kể một tình huống có dùng chúng, rồi nghe lại một bản thu cũ để so sánh.</p>${link('progress','Xem tiến độ','chart','subtle-link')}</section></aside></div>`+milestones();}
function progress(){
 const n=words.filter(isLearned).length,done=Object.keys(skills).reduce((v,k)=>v+stats(k),0),total=Object.values(lessons).reduce((v,l)=>v+l.length,0),due=words.filter(isDue).length;
 return pageHead('Tiến độ của Trọng','Theo dõi những từ đã học, bài đã hoàn thành và lịch ôn trên trình duyệt này.','mochi')+`<div class="metrics">${[[n+'/'+words.length,'Từ đã học','cards'],[done+'/'+total,'Bài hoàn thành','book'],[due,'Từ đến lịch ôn','repeat'],[countStreak(),'Ngày học liên tiếp','calendar']].map(([v,l,g])=>`<div class="panel metric">${icon(g)}<b>${v}</b><span>${l}</span></div>`).join('')}</div><div class="dashboard-bottom">${weeklyCard()}<section class="panel"><h2 class="small-title">${icon('route')} Buổi học tiếp theo</h2><p class="helper">${due?'Cậu có '+due+' từ đến lịch ôn.':'Tiếp tục với một từ mới rồi chọn một bài luyện.'}</p><div class="actions">${link(nextWord(),due?'Bắt đầu ôn':'Học từ tiếp theo','play','btn primary')}${link('plan','Xem lộ trình','route','subtle-link')}</div></section></div><section class="section"><div class="section-head"><h2>Tiến độ từng kỹ năng</h2></div>${skillCards()}</section>`;
}
function render(){
 header();const [page,k,num]=activeRoute;let html;
 if(page==='dictation')html=dictationPage(activeRoute);else if(page==='exams')html=examPage(activeRoute);else if(page==='vocab')html=vocab();else if(page==='skills')html=skillHub();else if(page==='plan')html=plan();else if(page==='progress')html=progress();
 else if(['word','review'].includes(page)&&words[Number(k)]&&/^\d+$/.test(k))html=wordPage(Number(k),page==='review');
 else if(page==='skill'&&Object.hasOwn(skills,k))html=skillPage(k);
 else if(page==='lesson'&&Object.hasOwn(skills,k)&&/^\d+$/.test(num)&&lessons[k][Number(num)])html=lessonPage(k,Number(num));
 else html=home();
 main.innerHTML='<div class="view">'+html+'</div>';if(page==='vocab')wordList();if(page==='dictation')mountDictation();mountRecorder();
}
function route(){
 leaveDictation();leaveMedia();selected=null;checked=false;shownModel=false;reviewShown=false;
 activeRoute=(location.hash.slice(1)||'home').split('/');if(activeRoute[0]==='vocab-due'){filter={text:'',topic:'',tab:'due',page:1};location.replace('#vocab');return;}
 const [page,k,n]=activeRoute;staging=page==='lesson'?{...(state.lessons[k+'-'+n]?.criteria||{})}:{};
 render();window.scrollTo({top:0,behavior:'instant'});
}
function feedback(text){const el=$('.field-message');if(el)el.textContent=text;else toast(text);}
function handleWordFinish(i){
 const w=words[i],key=wordKey(w),draft=$('#draft').value.trim();
 if(draft.split(/\s+/).length<3){feedback('Hãy viết một câu tiếng Anh với từ đang học trước khi hoàn thành.');$('#draft').focus();return;}
 state.words[key]=true;state.drafts['word:'+key]=draft;state.reviews[key]??={stage:0,due:dayKey(1)};log('word:'+key);
 toast('Đã lưu câu và lịch ôn của “'+w.word+'”.');let next=words.findIndex((x,j)=>j>i&&x.topic===w.topic&&!isLearned(x));if(next<0)next=words.findIndex(x=>!isLearned(x));location.hash=next>=0?'word/'+next:'progress';
}
function finishReview(i,remember){
 const key=wordKey(words[i]),intervals=[1,3,7,14,30];const stage=remember?Math.min((state.reviews[key]?.stage??0)+1,4):0;
 state.reviews[key]={stage,due:dayKey(intervals[stage])};log('review:'+key);toast('Ôn lại “'+words[i].word+'” sau '+intervals[stage]+' ngày.');const next=words.findIndex(isDue);location.hash=next>=0?'review/'+next:'progress';
}
main.addEventListener('input',e=>{const el=e.target;if(el.id==='search'){filter.text=el.value;filter.page=1;wordList();}if(el.id==='draft'){state.drafts[el.dataset.key]=el.value;save();if($('#word-count'))$('#word-count').textContent=(el.value.trim()?el.value.trim().split(/\s+/).length:0)+' từ';}});
main.addEventListener('change',e=>{if(e.target.id==='topics'){filter.topic=e.target.value;filter.page=1;wordList();}if(e.target.hasAttribute('data-criterion'))staging[e.target.dataset.criterion]=e.target.checked;});
main.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.hasAttribute('data-record')){await toggleRecord(b);return;}if(b.dataset.say){speak(b.dataset.say,b);return;}
 const [page,k,num]=activeRoute,i=Number(k),j=Number(num),id=b.dataset.id,action=b.dataset.do;
 switch(action){
 case 'bookmark':{const key=wordKey(words[Number(id)]);if(state.saved[key])delete state.saved[key];else state.saved[key]=true;save();if(page==='vocab')wordList();else b.outerHTML=saveButton(Number(id));break;}
 case 'tab':filter.tab=id;filter.page=1;wordList();break;
 case 'prev-page':case 'next-page':filter.page+=action==='next-page'?1:-1;wordList();$('#word-tabs').scrollIntoView({block:'start'});break;
 case 'listen-draft':speak($('#draft').value.trim(),b);break;
 case 'finish-word':handleWordFinish(i);break;
 case 'reveal':reviewShown=true;render();break;
 case 'review-again':case 'review-remember':finishReview(i,action==='review-remember');break;
 case 'choose':selected=Number(id);document.querySelectorAll('.choice').forEach((c,n)=>{c.classList.toggle('selected',n===selected);c.setAttribute('aria-pressed',String(n===selected));});$('[data-do="check-answer"]').disabled=false;break;
 case 'slow':speak(lessons[k][j].stimulus,b,true);break;
 case 'check-answer':if(selected===null)return;checked=true;state.lessons[k+'-'+j]={...state.lessons[k+'-'+j],correct:selected===lessons[k][j].answer};log('lesson:'+k+'-'+j);render();break;
 case 'retry':checked=false;selected=null;render();break;
 case 'model':shownModel=!shownModel;$('.model').hidden=!shownModel;b.innerHTML=icon('book')+(shownModel?'Ẩn bài mẫu':'Xem bài mẫu');break;
 case 'finish-open':{
  if(k==='writing'&&!$('#draft').value.trim()){feedback('Viết câu trả lời trước khi lưu bài.');$('#draft').focus();return;}
  if(k==='speaking'&&!await hasClip(k+'-'+j)){feedback('Thu và dừng ghi âm để lưu bài luyện nói.');return;}
  if(!b.isConnected)return;state.lessons[k+'-'+j]={criteria:{...staging}};log('lesson:'+k+'-'+j);toast('Đã lưu bài luyện của Trọng.');location.hash=j+1<lessons[k].length?'lesson/'+k+'/'+(j+1):'skill/'+k;break;
 }
 }
});
async function init(){
 try{
 const load=async name=>{const res=await fetch('/data/'+name+'.json');if(!res.ok)throw Error(name);return res.json();};
 const [work,commerce,life,exercises]=await Promise.all(['work','commerce','life','lessons'].map(load));words=[...work,...commerce,...life];lessons=exercises;topicNames=[...new Set(words.map(w=>w.topic))];save();
 const clips=await load('audio').catch(()=>({}));setAudioIndex(clips);
 setupDictation({words,listening:lessons.listening,audio:clips,log});
 setupExams({render,log,vocabulary:words});
 window.addEventListener('hashchange',route);window.addEventListener('pagehide',leaveMedia);window.addEventListener('pagehide',leaveDictation);route();
 }catch{main.innerHTML='<div class="panel empty"><h2>Chưa tải được bài học</h2><p>Kiểm tra kết nối rồi tải lại trang.</p><button class="btn" id="reload">Tải lại</button></div>';$('#reload').onclick=()=>location.reload();}
}
init();
