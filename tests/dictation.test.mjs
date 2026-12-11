import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {compareTranscript, transcriptTokens} from '../dist/dictation-score.mjs';

test('accepts case, punctuation, curly apostrophes, accent marks and hyphen variants', () => {
  const text = "We’ll meet at the café in twenty-five minutes.";
  for (const response of ['we will meet at the cafe in 25 minutes','Well meet at the cafe in twenty five MINUTES!']) {
    assert.equal(compareTranscript(text, response).exact, true);
  }
});
test('preserves meaningful words and verb endings', () => {
  const report = compareTranscript('She ships the order.', 'She shipped the order');
  assert.deepEqual(report.edits.filter(x=>x.kind!=='match'), [{kind:'replace',expected:'ships',actual:'shipped'}]);
  assert.equal(report.score,75);
});
test('one omission and one insertion do not mark every subsequent word wrong', () => {
  const result = compareTranscript('Please submit the report on Monday.', 'Please submit report on Monday morning');
  assert.deepEqual(result.edits.filter(x=>x.kind!=='match'),[{kind:'missing',expected:'the'},{kind:'extra',actual:'morning'}]);
  assert.equal(result.score,67);
});
test('does not equate well with we will unless the reference actually uses the contraction', () => {
  assert.equal(compareTranscript('It works well.', 'It works we will.').exact,false);
  assert.equal(compareTranscript("It can't wait.",'It cant wait').exact,true);
});
test('handles repeated words, an empty answer, and extra words without negative scores', () => {
  assert.equal(compareTranscript('the red box on the shelf','the box on the shelf').errors,1);
  assert.equal(compareTranscript('Good morning.','').score,0);
  assert.equal(compareTranscript('Hello','one two three four').score,0);
  assert.deepEqual(transcriptTokens('...'),[]);
});
test('covers every indexed sentence and listening passage with its original playable clip', () => {
  const data = name => JSON.parse(readFileSync(new URL('../dist/data/'+name+'.json',import.meta.url)));
  const refs = [...['work','commerce','life'].flatMap(n=>data(n).map(w=>w.example)), ...data('lessons').listening.map(l=>l.stimulus)];
  const index = data('audio');
  assert.equal(refs.length,612);
  for(const text of refs){
    assert.ok(index[text],text);
    // The GitHub checkout restores its MP3 archives with tools/prepare_media.py.
    if (existsSync(new URL('../dist/audio/',import.meta.url))) {
      assert.ok(existsSync(new URL('../dist'+index[text],import.meta.url)),text);
    }
    assert.equal(compareTranscript(text,text).score,100,text);
  }
});
