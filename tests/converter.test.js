const test = require('node:test');
const assert = require('node:assert/strict');

const dict = require('../src/dictionary.js');
const { createConverter } = require('../src/converter.js');

test('converts hiragana sentence without spaces into kanji + furigana', () => {
  const conv = createConverter(dict);
  const html = conv.convertToHTML('わたしはがくせいです。');
  assert.equal(
    html,
    '<ruby>私<rt>わたし</rt></ruby>は<ruby>学生<rt>がくせい</rt></ruby>です。'
  );
});

test('converts spaced Duolingo hiragana tokens while keeping particles intact', () => {
  const conv = createConverter(dict);
  const html = conv.convertToHTML('わたし は みず を のみます');
  assert.equal(
    html,
    '<ruby>私<rt>わたし</rt></ruby> は <ruby>水<rt>みず</rt></ruby> を <ruby>飲<rt>の</rt></ruby>みます'
  );
});

test('handles conjugated ichidan and godan verbs with proper okurigana', () => {
  const conv = createConverter(dict);
  assert.equal(
    conv.convertToHTML('あしたともだちとすしをたべます'),
    '<ruby>明日<rt>あした</rt></ruby><ruby>友達<rt>ともだち</rt></ruby>と<ruby>寿司<rt>すし</rt></ruby>を<ruby>食<rt>た</rt></ruby>べます'
  );
  assert.equal(
    conv.convertToHTML('きのうとうきょうにいきました'),
    '<ruby>昨日<rt>きのう</rt></ruby><ruby>東京<rt>とうきょう</rt></ruby>に<ruby>行<rt>い</rt></ruby>きました'
  );
  assert.equal(
    conv.convertToHTML('ほんをよんでいます'),
    '<ruby>本<rt>ほん</rt></ruby>を<ruby>読<rt>よ</rt></ruby>んでいます'
  );
});

test('DP segmentation avoids greedy trap on きょうともだちと', () => {
  const conv = createConverter(dict);
  assert.equal(
    conv.convertToHTML('きょうともだちとあいます'),
    '<ruby>今日<rt>きょう</rt></ruby><ruby>友達<rt>ともだち</rt></ruby>と<ruby>会<rt>あ</rt></ruby>います'
  );
});

test('handles i-adjectives and prefixes like お父さん', () => {
  const conv = createConverter(dict);
  assert.equal(
    conv.convertToHTML('おとうさんのくるまはあたらしいです'),
    'お<ruby>父<rt>とう</rt></ruby>さんの<ruby>車<rt>くるま</rt></ruby>は<ruby>新<rt>あたら</rt></ruby>しいです'
  );
});

test('adds furigana on top of existing Kanji in both modes', () => {
  const conv = createConverter(dict);
  const input = '私は日本語を勉強します';
  const expected = '<ruby>私<rt>わたし</rt></ruby>は<ruby>日本語<rt>にほんご</rt></ruby>を<ruby>勉強<rt>べんきょう</rt></ruby>します';
  assert.equal(conv.convertToHTML(input, 'kanji_and_furigana'), expected);
  assert.equal(conv.convertToHTML(input, 'furigana_only'), expected);
});

test('furigana_only mode leaves hiragana untouched', () => {
  const conv = createConverter(dict);
  assert.equal(
    conv.convertToHTML('わたしはがくせいです', 'furigana_only'),
    'わたしはがくせいです'
  );
});

test('does not convert single-kana particles like は, め, て, き', () => {
  const conv = createConverter(dict);
  assert.equal(conv.convertToHTML('は'), 'は');
  assert.equal(conv.convertToHTML('て'), 'て');
  assert.equal(conv.convertToHTML('め'), 'め');
  assert.equal(conv.convertToHTML('き'), 'き');
});

test('supports custom user overrides including bracketed furigana', () => {
  const conv = createConverter(dict, {
    'はし': '橋[はし]',
    'き': '木[き]'
  });
  assert.equal(conv.convertToHTML('はし'), '<ruby>橋<rt>はし</rt></ruby>');
  assert.equal(conv.convertToHTML('き'), '<ruby>木<rt>き</rt></ruby>');
});

test('leaves English UI text unchanged', () => {
  const conv = createConverter(dict);
  const res = conv.convertText('Translate this sentence');
  assert.equal(res.changed, false);
  assert.equal(res.wordCount, 0);
});

test('adds furigana to Kanji names like 田中さん but keeps hiragana names as hiragana', () => {
  const conv = createConverter(dict);
  assert.equal(
    conv.convertToHTML('田中さん'),
    '<ruby>田中<rt>たなか</rt></ruby>さん'
  );
  assert.equal(conv.convertToHTML('たなかさん'), 'たなかさん');
  assert.equal(conv.convertToHTML('けんさん'), 'けんさん');
});

test('handles かわいかったです as 可愛かったです and avoids 買ったです', () => {
  const conv = createConverter(dict);
  assert.equal(
    conv.convertToHTML('かわいかったです！'),
    '<ruby>可愛<rt>かわい</rt></ruby>かったです！'
  );
  assert.equal(
    conv.convertToHTML('かわいいねこですね'),
    '<ruby>可愛<rt>かわい</rt></ruby>い<ruby>猫<rt>ねこ</rt></ruby>ですね'
  );
  // Plain verb かった should not match right before です
  assert.equal(
    conv.convertToHTML('ほにゃららかったです'),
    'ほにゃららかったです'
  );
});
