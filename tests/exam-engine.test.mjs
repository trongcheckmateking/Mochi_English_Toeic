import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {advanceClock,indexBank,minute,miniIds,newAttempt,sectionIds,summarize} from '../dist/exam-engine.mjs';
const groups=JSON.parse(readFileSync(new URL('../dist/data/exam.json',import.meta.url)));
const bank=indexBank(groups), ids=[...bank.keys()];
test('full test keeps 100 questions per section and rolls forward after sleep',()=>{
 const t=newAttempt(ids,'Full','full',45,1000);
 assert.equal(sectionIds(t,bank).length,100);
 assert.equal(advanceClock(t,bank,1001),false);
 assert.equal(advanceClock(t,bank,1000+50*minute),true);
 assert.equal(t.pos,100);assert.equal(t.section,'reading');assert.equal(t.deadline,1000+120*minute);
 assert.equal(sectionIds(t,bank).length,100);advanceClock(t,bank,1000+130*minute);assert.equal(t.end,1000+120*minute);
});
test('closed tab past both deadlines ends at original final deadline',()=>{
 const t=newAttempt(ids,'Full','full',45,1000);
 advanceClock(t,bank,1000+200*minute);assert.equal(t.end,1000+120*minute);
});
test('mini draws intact groups from every Part and rotates between attempts',()=>{
 const a=miniIds(groups,bank,0),b=miniIds(groups,bank,1);
 assert.notDeepEqual(a,b);assert.equal(new Set(a.map(id=>bank.get(id).g.part)).size,7);
 for(const id of a){const {g}=bank.get(id);assert.equal(a.filter(x=>bank.get(x).g.id===g.id).length,g.questions.length);}
});
test('answers include a zero-indexed choice and count unanswered separately',()=>{
 const chosen=ids.slice(0,3),t=newAttempt(chosen,'Part 1','custom',0,1000);
 t.answers[chosen[0]]=bank.get(chosen[0]).q.answer;t.answers[chosen[1]]=(bank.get(chosen[1]).q.answer+1)%4;
 assert.equal(advanceClock(t,bank,1000+900*minute),false);
 assert.deepEqual(summarize(t,bank).byPart[1],{correct:1,wrong:1,blank:1});
});
