const glyphs = {
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 cards:'<path d="m6 6 1-3 13 3 1 13-3 1"/><rect x="3" y="7" width="13" height="14" rx="2"/><path d="M6.5 12h6m-6 4h4"/>',
 book:'<path d="M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v13"/>',
 chart:'<path d="M4 4v16h16M8 16v-5m5 5V7m5 9v-7"/>',
 flag:'<path d="M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>',
 play:'<path fill="currentColor" stroke="none" d="M7 4c0-.8.9-1.3 1.6-.9l12 8a1.1 1.1 0 0 1 0 1.8l-12 8c-.7.4-1.6-.1-1.6-.9Z"/>',
 route:'<circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="6" r="2.5"/><path d="M7.5 18H13a3 3 0 0 0 0-6h-2a3 3 0 0 1 0-6h5"/>',
 volume:'<path d="M3 9h4l5-4v14l-5-4H3Zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M7 3v4m10-4v4"/>',
 bookmark:'<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z"/>',
 check:'<path d="m4 12 5 5L20 6"/>', mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',stop:'<rect x="6" y="6" width="12" height="12" rx="1" fill="currentColor"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',edit:'<path d="m15 5 4 4M4 20l5-1L20 8l-4-4L5 15Z"/>',
 repeat:'<path d="M4 10a8 8 0 0 1 14-4l2 2m0-5v5h-5M20 14a8 8 0 0 1-14 4l-2-2m0 5v-5h5"/>',
 list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1"/>'
};
export const icon = name => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">${glyphs[name]||''}</svg>`;
export const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const sprite=(name,size=40)=>`<img class="pixel" width="${size}" height="${size}" src="/assets/${name}.png" alt="">`;
export function dayKey(offset=0){ const d=new Date(); d.setDate(d.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
export const fold=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase();
let toastTimer;
export function toast(s){const el=document.querySelector('#toast');el.textContent=s;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3900);}
export const skills={
 listening:{en:'Listening',vi:'Nghe',desc:'Nghe hiểu hội thoại và thông báo.'},
 reading:{en:'Reading',vi:'Đọc',desc:'Đọc hiểu email và văn bản.'},
 speaking:{en:'Speaking',vi:'Nói',desc:'Luyện phát âm và phản xạ nói.'},
 writing:{en:'Writing',vi:'Viết',desc:'Viết câu, email và nêu ý kiến.'}
};
