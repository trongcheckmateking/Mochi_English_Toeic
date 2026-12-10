export const parts = ['','Mô tả ảnh','Hỏi – đáp','Hội thoại','Bài nói ngắn','Hoàn thành câu','Hoàn thành văn bản','Đọc hiểu'];
export const minute = 60000;
export function indexBank(groups){
 const items=new Map();
 for(const g of groups)g.questions.forEach((q,i)=>{const id=g.id+'_'+(i+1);items.set(id,{id,g,q});});
 return items;
}
export function newAttempt(ids,title,mode,minutes,now=Date.now()){
 return {id:crypto.randomUUID(),ids:[...ids],title,mode,section:mode==='full'?'listening':'mixed',answers:{},flags:{},pos:0,start:now,deadline:minutes?now+minutes*minute:0,end:0};
}
export function sectionIds(a,bank){
 if(a.section==='mixed')return a.ids;
 return a.ids.filter(id=>(bank.get(id).g.part<5)===(a.section==='listening'));
}
export function moveToReading(a,bank,now){
 a.section='reading';a.pos=a.ids.indexOf(sectionIds(a,bank)[0]);a.deadline=now+75*minute;
}
export function advanceClock(a,bank,now=Date.now()){
 if(a.end||!a.deadline||now<a.deadline)return false;
 if(a.mode==='full'&&a.section==='listening')moveToReading(a,bank,a.deadline);
 if(now>=a.deadline)a.end=a.deadline;
 return true;
}
export function outcome(a,item){
 const choice=a.answers[item.id];
 return choice===undefined?'blank':choice===item.q.answer?'correct':'wrong';
}
export function summarize(a,bank){
 const total={correct:0,wrong:0,blank:0};
 const byPart={};
 for(const id of a.ids){const item=bank.get(id);if(!item)continue;const p=item.g.part,key=outcome(a,item);byPart[p]??={correct:0,wrong:0,blank:0};byPart[p][key]++;total[key]++;}
 return {...total,byPart};
}
export function miniIds(groups,bank,iteration=0){
 const quota=[0,1,3,1,1,3,1,1];
 const picks=new Set();
 for(let p=1;p<=7;p++){
  const pool=groups.filter(g=>g.part===p);if(!pool.length)continue;
  for(let j=0;j<Math.min(quota[p],pool.length);j++)picks.add(pool[(iteration*quota[p]+j)%pool.length].id);
 }
 return [...bank].filter(([,item])=>picks.has(item.g.id)).map(([id])=>id);
}
