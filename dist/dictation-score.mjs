const small = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const contractions = { "won't":'will not', "can't":'can not', cannot:'can not', "let's":'let us' };

function numberWords(n) {
  if (n < 20) return [small[n]];
  if (n < 100) return [tens[Math.floor(n / 10)], ...(n % 10 ? [small[n % 10]] : [])];
  return [small[Math.floor(n / 100)], 'hundred', ...(n % 100 ? numberWords(n % 100) : [])];
}

function rawTokens(text) {
  const plain = text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[’‘]/g, "'");
  return plain.match(/[a-z]+(?:'[a-z]+)*|[0-9]+/g) || [];
}

export function transcriptTokens(text, aliases = new Map()) {
  return rawTokens(text).flatMap(token => {
    const word = aliases.get(token) || token;
    if (/^(0|[1-9][0-9]{0,2})$/.test(word)) return numberWords(Number(word));
    const expanded = Object.hasOwn(contractions, word) ? contractions[word]
      : word.replace(/n't$/, ' not').replace(/'m$/, ' am').replace(/'re$/, ' are')
        .replace(/'ll$/, ' will').replace(/'ve$/, ' have');
    return expanded.replace(/'/g, '').split(' ');
  });
}

// Minimum word edits keep later words aligned when a learner skips or inserts a word.
export function compareTranscript(reference, response) {
  const target = transcriptTokens(reference);
  const aliases = new Map();
  const literal = new Set(rawTokens(reference));
  for (const token of literal) {
    const bare = token.replace(/'/g, '');
    if (bare !== token && !literal.has(bare)) aliases.set(bare, token);
  }
  const typed = transcriptTokens(response, aliases);
  const cost = Array.from({length: target.length + 1}, () => new Uint16Array(typed.length + 1));
  for (let j = 1; j <= typed.length; j++) cost[0][j] = j;
  for (let i = 1; i <= target.length; i++) {
    cost[i][0] = i;
    for (let j = 1; j <= typed.length; j++) {
      cost[i][j] = Math.min(
        cost[i - 1][j - 1] + Number(target[i - 1] !== typed[j - 1]),
        cost[i - 1][j] + 1, cost[i][j - 1] + 1
      );
    }
  }
  const edits = [];
  let i = target.length, j = typed.length;
  while (i || j) {
    const expected = target[i - 1], actual = typed[j - 1];
    if (i && j && cost[i][j] === cost[i - 1][j - 1] + Number(expected !== actual)) {
      edits.push({kind:expected === actual ? 'match' : 'replace', expected, actual}); i--; j--;
    } else if (i && cost[i][j] === cost[i - 1][j] + 1) {
      edits.push({kind:'missing', expected}); i--;
    } else {
      edits.push({kind:'extra', actual}); j--;
    }
  }
  const errors = cost[target.length][typed.length];
  const score = target.length ? Math.max(0,Math.round(100 * (1 - errors / target.length))) : Number(!errors) * 100;
  return {edits:edits.reverse(), errors, score, exact:errors === 0};
}
