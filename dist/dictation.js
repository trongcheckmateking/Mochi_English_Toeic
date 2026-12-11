import {icon, sprite, esc, toast} from './ui.js';
import {recordBlock} from './media.js';
import {compareTranscript, transcriptTokens} from './dictation-score.mjs';

const PREFIX = 'mochi-dictation-v1:';
const SPEEDS = [0.7, 0.85, 1, 1.15];
const PAGE_SIZE = 12;
let catalog = [], topics = [], index = new Map(), byRoute = new Map(), records = new Map();
let logStudy = () => {}, current = null, page = 0, mode = 'vocab', topic = '';
const read = key => { try { return JSON.parse(localStorage.getItem(PREFIX + key) || 'null'); } catch { return null; } };
function store(key, value) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); }
  catch { toast('Chưa lưu được trên thiết bị. Cậu vẫn có thể luyện trong phiên này.'); }
}
let prefs = read('settings') || {};
const routeOf = item => '#dictation/' + item.route;
const rec = item => records.get(item.id) || {};
const finished = item => rec(item).last?.exact === true;
const needsWork = item => rec(item).last?.exact === false;
const shortDate = value => new Date(value).toLocaleDateString('vi-VN');
function saveItem(item, patch) {
  const updated = {...(read(item.id) || rec(item)), ...patch};
  records.set(item.id, updated);
  store(item.id, updated);
}
function settings(patch) {
  prefs = {...(read('settings') || prefs), ...patch};
  store('settings', prefs);
}
export function setupDictation({words, listening, audio, log}) {
  logStudy = log;
  catalog = [
    ...words.map((w, i) => ({
      id:'v:' + w.word, route:'vocab/' + i, kind:'vocab', topic:w.topic, title:w.word,
      text:w.example, translation:w.translation, url:audio[w.example], source:'#word/' + i
    })),
    ...listening.map((l, i) => ({
      id:'l:' + l.title, route:'listening/' + i, kind:'listening', topic:l.type, title:l.title,
      text:l.stimulus, url:audio[l.stimulus], source:'#lesson/listening/' + i
    }))
  ];
  topics = [...new Set(words.map(w => w.topic))];
  topic = topics.includes(prefs.topic) ? prefs.topic : topics[0];
  mode = ['vocab','listening','retry'].includes(prefs.mode) ? prefs.mode : 'vocab';
  index = new Map(catalog.map(item => [item.id, item]));
  byRoute = new Map(catalog.map(item => [item.route, item]));
  for (const item of catalog) {
    const entry = read(item.id);
    if (entry) records.set(item.id, entry);
  }
}
export function leaveDictation() {
  document.querySelectorAll('#dictation-stage audio').forEach(a => a.pause());
  current = null;
}
function counts() {
  const seen = catalog.filter(item => rec(item).last);
  return {seen:seen.length, done:seen.filter(finished).length, retry:seen.filter(needsWork).length};
}
function listItems() {
  if (mode === 'retry') return catalog.filter(needsWork).sort((a,b) => rec(b).last.at - rec(a).last.at);
  return catalog.filter(item => item.kind === mode && (mode !== 'vocab' || item.topic === topic));
}
function tag(item) {
  if (finished(item)) return '<span class="dc-tag good">Khớp toàn bộ</span>';
  if (needsWork(item)) return '<span class="dc-tag retry">Cần nghe lại</span>';
  if (rec(item).draft) return '<span class="dc-tag">Bản nháp</span>';
  return '';
}
function listing() {
  const items = listItems();
  const max = Math.max(0, Math.ceil(items.length / PAGE_SIZE) - 1);
  page = Math.min(page, max);
  const select = mode === 'vocab' ? `<label class="dc-topic">Chủ đề <select id="dc-topic">${topics.map(t => `<option ${topic === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>` : '';
  return `<div class="dc-list-head">${select}<small>${items.length} bài</small></div>
    <div class="dc-list">${items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(item => `<a class="dc-item" href="${routeOf(item)}"><span class="dc-list-icon">${icon(item.kind === 'vocab' ? 'volume' : 'book')}</span><span><b>${esc(item.title)}</b><small>${esc(item.topic)} · ${item.kind === 'vocab' ? 'Câu ngắn' : 'Bài nghe'}</small></span>${tag(item)}</a>`).join('')}</div>
    ${items.length ? '' : '<p class="helper">Các bài còn từ thiếu, nhầm hoặc thừa trong lần đối chiếu gần nhất sẽ xuất hiện ở đây.</p>'}
    ${max ? `<div class="pagination"><button class="btn" data-dc="prev-page" ${page === 0 ? 'disabled' : ''}>Trang trước</button><span>${page + 1} / ${max + 1}</span><button class="btn" data-dc="next-page" ${page === max ? 'disabled' : ''}>Trang sau</button></div>` : ''}`;
}
export function dictationPromo() {
  return `<section class="dc-promo"><div>${sprite('listening',44)}<div><h2>Nghe chép chính tả</h2><p>Chép lời nghe được, sửa từng từ rồi thu âm đọc lại.</p></div></div><a class="btn" href="#dictation">${icon('volume')}Vào luyện nghe</a></section>`;
}
function hub() {
  const n = counts(), last = index.get(prefs.last), resume = last || catalog[0];
  return `<div class="dc-hero"><div><a class="subtle-link" href="#skills">Phòng luyện tập</a><h1>Nghe chép chính tả</h1><p>Luyện tai với ${catalog.filter(i=>i.kind==='vocab').length} câu theo chủ đề và ${catalog.filter(i=>i.kind==='listening').length} bài nghe. Đối chiếu lời chép, sau đó nhắc lại theo giọng mẫu.</p><a class="btn primary" href="${routeOf(resume)}">${icon('play')}${last ? 'Tiếp tục · ' + esc(last.title) : 'Nghe câu đầu tiên'}</a></div><div class="dc-art" aria-hidden="true">${sprite('listening',76)}${sprite('writing',36)}</div></div>
    <div class="dc-stats"><div><b>${n.seen}</b><span>Đã đối chiếu</span></div><div><b>${n.done}</b><span>Khớp toàn bộ</span></div><div><b>${n.retry}</b><span>Cần nghe lại</span></div></div>
    <section class="panel"><h2 class="small-title">Chọn bài luyện</h2><div class="tabs">${[['vocab','Câu theo chủ đề'],['listening','Bài nghe tình huống'],['retry','Cần nghe lại']].map(([id,label])=>`<button class="tab ${mode===id?'chosen':''}" data-dc="mode" data-value="${id}" aria-pressed="${mode===id}">${label}</button>`).join('')}</div><div id="dc-listing">${listing()}</div></section>`;
}
function nextItem(item) {
  const pool = mode === 'retry' ? listItems().filter(i=>i.id!==item.id)
    : catalog.filter(i=>i.kind===item.kind && (item.kind==='listening' || i.topic===item.topic));
  if(mode === 'retry') return pool[0];
  return pool[pool.indexOf(item)+1];
}
function nextLink(item) {
  const next=nextItem(item);
  return next ? `<a class="btn" href="${routeOf(next)}">${icon('book')}Bài kế tiếp</a>`
    : '<a class="btn" href="#dictation">Về danh sách bài</a>';
}
function hintText(item, count) {
  const raw=item.text.trim().split(/\s+/);
  return count ? `<p class="dc-hint" lang="en">${esc(raw.slice(0,count).join(' '))}${count < raw.length?' …':''}</p>` : '';
}
function feedback(item) {
  const r=rec(item);
  if(!r.last || r.draft!==r.last.answer) return '';
  const result=compareTranscript(item.text,r.last.answer);
  const errors = result.edits.filter(t=>t.kind!=='match');
  const errorsHTML = errors.map(t=>{
    if(t.kind==='missing')return `<li><b>Thiếu</b> <ins lang="en">${esc(t.expected)}</ins></li>`;
    if(t.kind==='extra')return `<li><b>Thừa</b> <del lang="en">${esc(t.actual)}</del></li>`;
    return `<li><b>Nhầm</b> <del lang="en">${esc(t.actual)}</del><span>thành</span><ins lang="en">${esc(t.expected)}</ins></li>`;
  }).join('');
  return `<div class="dc-feedback ${result.exact?'perfect':''}"><div class="row-between"><h3>${result.exact?'Khớp toàn bộ lời mẫu':'Đối chiếu lời chép'}</h3><b>${result.score}%</b></div>${errors.length?`<ul class="dc-errors">${errorsHTML}</ul>`:''}<p class="dc-ref" lang="en">${esc(item.text)}</p>${item.translation?`<details><summary>Xem bản dịch</summary><p>${esc(item.translation)}</p></details>`:''}<small>Độ khớp tính theo số lần thêm, bớt hoặc thay từ. ${r.last.assisted?'Lượt này đã dùng gợi ý.':''}</small><div class="actions">${nextLink(item)}<button class="btn" data-dc="again">${icon('repeat')}Chép lại</button></div></div>`;
}
function studio(item) {
  current=item;
  if(prefs.last!==item.id)settings({last:item.id});
  const r=rec(item), speed=SPEEDS.includes(prefs.speed)?prefs.speed:1;
  return `<div id="dictation-stage"><div class="dc-title"><a class="subtle-link" href="#dictation">Danh sách bài nghe</a><h1>${esc(item.title)}</h1><p>${esc(item.topic)} · ${item.kind==='vocab'?'Câu từ vựng':'Bài nghe tình huống'}</p></div>
    <div class="learn-layout"><section class="panel dc-work"><h2 class="small-title">${icon('volume')} Nghe và chép lại</h2>
    <div class="dc-audio"><audio id="dc-model" controls preload="metadata" aria-label="Bản đọc mẫu" ${item.url ? `src="${esc(item.url)}"` : ''}></audio><p id="dc-audio-error" role="status">${item.url?'':'Chưa tải được danh mục âm thanh. Hãy tải lại trang để nghe bản mẫu.'}</p>
    <div class="dc-controls"><label>Tốc độ <select id="dc-speed">${SPEEDS.map(s=>`<option value="${s}" ${s===speed?'selected':''}>${s}×</option>`).join('')}</select></label><button class="btn" data-dc="rewind">${icon('repeat')}Lùi 3 giây</button><label><input id="dc-loop" type="checkbox" ${prefs.loop?'checked':''}>Lặp lại</label></div></div>
    <label for="dc-answer" class="field-name">Lời cậu nghe được</label><textarea id="dc-answer" rows="4" lang="en" spellcheck="false" autocapitalize="off" autocomplete="off" maxlength="3000" placeholder="Gõ lại bằng tiếng Anh…">${esc(r.draft||'')}</textarea>
    <div class="actions"><button class="btn primary" data-dc="check">${icon('check')}Đối chiếu</button><button class="btn" data-dc="hint" ${(r.hints||0)>=item.text.trim().split(/\s+/).length?'disabled':''}>Gợi ý thêm một từ</button></div>
    <small class="dc-instruction">Có thể bỏ qua chữ hoa và dấu câu. Bản nháp tự lưu trên trình duyệt này.</small><div id="dc-hint" aria-live="polite">${hintText(item,r.hints||0)}</div><p class="field-message" role="status" id="dc-message"></p><div id="dc-feedback" aria-live="polite">${feedback(item)}</div></section>
    <aside class="stack"><section class="panel"><h2 class="small-title">${icon('mic')} Nhắc lại và thu âm</h2><p class="helper">Nghe nhịp ngắt của câu, dừng mẫu rồi đọc theo. Nghe bản thu và bản mẫu lần lượt để tự so sánh.</p>${recordBlock('dictation:'+item.id)}</section>
    <section class="panel peach"><h2 class="small-title">Lần luyện gần nhất</h2><div id="dc-history">${history(item)}</div><a class="subtle-link" href="${item.source}">${item.kind==='vocab'?'Mở thẻ từ và đặt câu':'Mở bài nghe hiểu'}</a></section></aside></div></div>`;
}
function history(item){
  const r=rec(item);
  return `<p class="helper">${r.last?`${r.last.score}% khớp · ${shortDate(r.last.at)}<br>Đã đối chiếu ${r.tries} lượt.`:'Cậu chưa đối chiếu bài này.'}</p>`;
}
export function dictationPage(route) {
  const item=byRoute.get(route.slice(1).join('/'));
  return item ? studio(item) : hub();
}
export function mountDictation() {
  const audio=document.querySelector('#dc-model');
  if(!audio)return;
  audio.playbackRate=SPEEDS.includes(prefs.speed)?prefs.speed:1;
  audio.loop=Boolean(prefs.loop);
  audio.addEventListener('error',()=>{const msg=document.getElementById('dc-audio-error');if(msg)msg.textContent='Chưa phát được bản mẫu. Kiểm tra kết nối rồi mở lại bài.';});
}
function refreshList(){const el=document.querySelector('#dc-listing');if(el)el.innerHTML=listing();}
document.addEventListener('change',e=>{
  if(e.target.id==='dc-topic'){topic=e.target.value;page=0;settings({topic});refreshList();}
  if(e.target.id==='dc-speed'){const speed=Number(e.target.value);document.querySelector('#dc-model').playbackRate=speed;settings({speed});}
  if(e.target.id==='dc-loop'){document.querySelector('#dc-model').loop=e.target.checked;settings({loop:e.target.checked});}
});
document.addEventListener('input',e=>{
  if(e.target.id!=='dc-answer'||!current)return;
  saveItem(current,{draft:e.target.value});
  document.querySelector('#dc-feedback').innerHTML='';
  document.querySelector('#dc-message').textContent='';
});
document.addEventListener('play',e=>{
  if(!e.target.closest?.('#dictation-stage'))return;
  if(document.querySelector('#dictation-stage .recording, #dictation-stage [data-record]:disabled')){e.target.pause();return;}
  document.querySelectorAll('#dictation-stage audio').forEach(audio=>{if(audio!==e.target)audio.pause();});
},true);
document.addEventListener('click',e=>{
  if(e.target.closest('#dictation-stage [data-record]'))document.querySelectorAll('#dictation-stage audio').forEach(audio=>audio.pause());
},true);
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-dc]');
  if(!button || button.disabled)return;
  const action=button.dataset.dc;
  if(action==='mode'){
    mode=button.dataset.value;page=0;settings({mode});
    document.querySelectorAll('[data-dc="mode"]').forEach(b=>{const on=b===button;b.classList.toggle('chosen',on);b.setAttribute('aria-pressed',String(on));});
    refreshList();return;
  }
  if(action==='prev-page'||action==='next-page'){page=Math.max(0,page+(action==='next-page'?1:-1));refreshList();return;}
  if(!current)return;
  const r=rec(current),answer=document.querySelector('#dc-answer');
  if(action==='rewind'){const audio=document.querySelector('#dc-model');if(audio.readyState)audio.currentTime=Math.max(0,audio.currentTime-3);return;}
  if(action==='hint'){
    const max=current.text.trim().split(/\s+/).length, count=Math.min((r.hints||0)+1,max);saveItem(current,{hints:count});
    document.querySelector('#dc-hint').innerHTML=hintText(current,count);button.disabled=count>=max;return;
  }
  if(action==='again'){
    saveItem(current,{draft:'',hints:0});answer.value='';answer.focus();document.querySelector('#dc-hint').textContent='';
    document.querySelector('[data-dc="hint"]').disabled=false;document.querySelector('#dc-feedback').innerHTML='';return;
  }
  if(action==='check'){
    if(!transcriptTokens(answer.value).length){document.querySelector('#dc-message').textContent='Gõ ít nhất một từ tiếng Anh trước khi đối chiếu.';answer.focus();return;}
    const report=compareTranscript(current.text,answer.value);
    if(r.last?.answer!==answer.value || !document.querySelector('.dc-feedback')){
      const last={answer:answer.value,score:report.score,exact:report.exact,at:Date.now(),assisted:Boolean(r.hints)};
      saveItem(current,{draft:answer.value,last,tries:(r.tries||0)+1});
      logStudy('dictation:'+current.id);
    }
    document.querySelector('#dc-message').textContent='';
    document.querySelector('#dc-feedback').innerHTML=feedback(current);
    document.querySelector('#dc-history').innerHTML=history(current);
  }
});
