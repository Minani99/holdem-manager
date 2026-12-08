// 실행: node test/i18n.test.js
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const I18N = require('../js/i18n.js');
const DICT_DIR = path.join(root, 'js', 'i18n');
const dictFiles = fs.readdirSync(DICT_DIR).filter((f) => f.endsWith('.js')).sort();
dictFiles.forEach((f) => require(path.join(DICT_DIR, f)));
const E = require('../js/engine.js');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { console.error('  ✗ ' + name + '\n    ' + e.stack); process.exitCode = 1; }
}

const ko = I18N.dict('ko');
const base = I18N.baseKey;
const holders = (s) => (String(s).match(/\{\w+\}/g) || []).slice().sort().filter((x, i, a) => a.indexOf(x) === i).join(',');
const others = I18N.LANGS.map((l) => l.code).filter((c) => c !== 'ko');
const present = others.filter((c) => I18N.has(c));
console.log(`  사전: ${dictFiles.join(', ')} (ko 키 ${Object.keys(ko).length}개)`);

test('사전 파일 이름 = 지원 언어 코드, 파일마다 사전 등록', () => {
  dictFiles.forEach((f) => {
    const code = f.replace(/\.js$/, '');
    assert.ok(I18N.info(code), `${f}: LANGS 에 없는 언어`);
    assert.ok(I18N.has(code), `${f}: I18N.add('${code}', …) 가 없음`);
  });
  assert.ok(I18N.has('ko') && I18N.has('en'));
});

test('(a) 모든 언어 사전이 ko 의 키를 전부 가짐 (복수형 key_one/_other 허용) · 남는 키 없음', () => {
  const koKeys = Object.keys(ko);
  koKeys.forEach((k) => assert.ok(!/_(zero|one|two|few|many|other)$/.test(k), `ko 에는 복수형 키를 쓰지 않음: ${k}`));
  present.forEach((code) => {
    const d = I18N.dict(code);
    const bases = new Set(Object.keys(d).map(base));
    const missing = koKeys.filter((k) => !bases.has(k));
    assert.deepEqual(missing, [], `${code}: 빠진 키`);
    const extra = [...bases].filter((k) => !(k in ko));
    assert.deepEqual(extra, [], `${code}: ko 에 없는 키`);
    Object.keys(d).forEach((k) => {
      if (k !== base(k)) assert.ok(d[base(k) + '_other'] != null, `${code}: ${k} 가 있으면 ${base(k)}_other 도 필요`);
    });
  });
});

test('(b) 각 키의 {자리표시자} 집합이 ko 와 같음', () => {
  present.forEach((code) => {
    const d = I18N.dict(code);
    Object.keys(d).forEach((k) => {
      assert.equal(holders(d[k]), holders(ko[base(k)]), `${code}: ${k} 자리표시자`);
    });
  });
});

test('(c) 빈 문자열 없음', () => {
  ['ko'].concat(present).forEach((code) => {
    const d = I18N.dict(code);
    Object.keys(d).forEach((k) => {
      assert.equal(typeof d[k], 'string', `${code}: ${k} 문자열 아님`);
      assert.ok(d[k].trim().length > 0, `${code}: ${k} 비어 있음`);
    });
  });
});

test('(d) 언어 매칭 (navigator.languages)', () => {
  const cases = [
    [['ko-KR'], 'ko'], [['ko'], 'ko'], [['en-US'], 'en'], [['en-GB', 'ko'], 'en'],
    [['ja-JP'], 'ja'], [['ja'], 'ja'],
    [['zh-TW'], 'zh-TW'], [['zh-HK'], 'zh-TW'], [['zh-MO'], 'zh-TW'], [['zh-Hant'], 'zh-TW'], [['zh-Hant-CN'], 'zh-TW'],
    [['zh-CN'], 'zh-CN'], [['zh'], 'zh-CN'], [['zh-SG'], 'zh-CN'], [['zh-Hans-HK'], 'zh-CN'], [['zh_TW'], 'zh-TW'],
    [['es-MX'], 'es'], [['es'], 'es'], [['pt-PT'], 'pt-BR'], [['pt-BR'], 'pt-BR'], [['pt'], 'pt-BR'],
    [['de-AT'], 'de'], [['fr-CA'], 'fr'], [['vi-VN'], 'vi'],
    [['it-IT'], 'en'], [['ru', 'ko-KR'], 'ko'], [[], 'en'], [undefined, 'en'], ['ko-KR', 'ko'], [['', null], 'en']
  ];
  cases.forEach(([list, want]) => assert.equal(I18N.detect(list), want, JSON.stringify(list)));
});

test('resolve: 저장된 설정 우선, 사전 없는 언어는 영어로', () => {
  assert.equal(I18N.resolve('ko', ['en-US']), 'ko');
  assert.equal(I18N.resolve('en', ['ko-KR']), 'en');
  assert.equal(I18N.resolve('auto', ['ko-KR']), 'ko');
  assert.equal(I18N.resolve('auto', ['en-US']), 'en');
  assert.equal(I18N.resolve('xx', ['ko']), 'ko');          // 알 수 없는 설정 → 자동
  others.filter((c) => !I18N.has(c)).forEach((c) => {
    assert.equal(I18N.resolve(c, []), 'en', c);
    assert.equal(I18N.resolve('auto', [c]), 'en', c);
  });
  assert.deepEqual(I18N.available().map((l) => l.code).sort(), ['ko'].concat(present).sort());
});

test('t: 자리표시자 · 복수형 · 폴백', () => {
  I18N.setLang('en');
  assert.equal(I18N.t('common.people', { n: 1 }), '1 player');
  assert.equal(I18N.t('common.people', { n: 3 }), '3 players');
  assert.equal(I18N.t('tpl.saved', { name: 'A' }), "Saved 'A'");
  assert.equal(I18N.t('no.such.key'), 'no.such.key');
  assert.equal(I18N.t('tpl.saved'), "Saved '{name}'");
  I18N.setLang('ko');
  assert.equal(I18N.t('common.people', { n: 1 }), '1명');
  assert.equal(I18N.t('chips.n', { n: 2, v: '2' }), '2칩');
  // 현재 언어에 없는 키는 영어 → 한국어 순
  I18N.add('en', { 'test.onlyEn': 'EN' });
  I18N.add('ko', { 'test.onlyKo': 'KO' });
  I18N.setLang('ko');
  assert.equal(I18N.t('test.onlyEn'), 'EN');
  I18N.setLang('en');
  assert.equal(I18N.t('test.onlyKo'), 'KO');
  delete I18N.dict('en')['test.onlyEn'];
  delete I18N.dict('ko')['test.onlyKo'];
});

test('숫자 · 짧은 금액 형식', () => {
  I18N.setLang('ko');
  assert.equal(I18N.num(1234567), '1,234,567');
  assert.equal(I18N.short(20000), '2만');
  assert.equal(I18N.short(15000), '1.5만');
  assert.equal(I18N.short(5000), '5천');
  I18N.setLang('en');
  assert.equal(I18N.short(20000), '20K');
  assert.equal(I18N.short(1500), '1.5K');
  assert.equal(I18N.short(2000000), '2M');
  assert.equal(I18N.short(500), '500');
});

test('앱 · 엔진이 쓰는 키가 ko 사전에 있음', () => {
  const src = fs.readFileSync(path.join(root, 'js', 'app.js'), 'utf8');
  const used = new Set();
  let m;
  const re1 = /\bT\('([a-zA-Z0-9_.]+)'/g;
  while ((m = re1.exec(src))) used.add(m[1]);
  const re2 = /\bT\([^()]*?\?\s*'([a-zA-Z0-9_.]+)'\s*:\s*'([a-zA-Z0-9_.]+)'/g;
  while ((m = re2.exec(src))) { used.add(m[1]); used.add(m[2]); }
  const re3 = /\bWt\('([a-zA-Z0-9_.]+)'/g;
  while ((m = re3.exec(src))) { used.add(m[1] + '.money'); used.add(m[1] + '.pts'); }
  // 동적 키 ('act.' + type 등)
  ['fold', 'check', 'call', 'bet', 'raise', 'sb', 'bb', 'ante', 'return'].forEach((k) => used.add('act.' + k));
  ['none', 'bb', 'all'].forEach((k) => used.add('ante.mode.' + k));
  ['bb', 'all'].forEach((k) => used.add('ante.hint.' + k));
  ['pct', 'fixed', 'prize'].forEach((k) => ['pay.mode.', 'pay.edit.', 'pay.editTitle.', 'pay.needAll.', 'pay.saved.'].forEach((p) => used.add(p + k)));
  ['fixed', 'prize'].forEach((k) => used.add('pay.note.' + k));
  ['turbo', 'standard', 'deep'].forEach((k) => used.add('preset.' + k));
  E.STREETS.forEach((s) => used.add('street.' + s));
  const missing = [...used].filter((k) => !k.endsWith('.') && !(k in ko));
  assert.deepEqual(missing, []);
  // 엔진 오류 코드
  const esrc = fs.readFileSync(path.join(root, 'js', 'engine.js'), 'utf8');
  const codes = [];
  const re4 = /fail\('(\w+)'/g;
  while ((m = re4.exec(esrc))) codes.push(m[1]);
  assert.ok(codes.length >= 10);
  codes.forEach((c) => assert.ok(('engine.' + c) in ko, 'engine.' + c));
});

test('엔진 스트릿은 코드 (화면에서 번역)', () => {
  assert.deepEqual(E.STREETS, ['preflop', 'flop', 'turn', 'river']);
  const h = E.newHand({ players: [{ id: 'a', seat: 1, stack: 100 }, { id: 'b', seat: 2, stack: 100 }], dealerId: 'a', sb: 10, bb: 20 });
  assert.throws(() => E.act(h, 'check'), (e) => e.code === 'noCheck');
  assert.throws(() => E.act(h, 'raise', 25), (e) => e.code === 'minRaise' && e.params.amount === 40);
});

test('사전 파일이 index.html · sw.js 에 모두 등록됨', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(html.indexOf('<script src="js/i18n.js"></script>') >= 0, 'index.html: js/i18n.js');
  assert.ok(sw.indexOf("'./js/i18n.js'") >= 0, 'sw.js: ./js/i18n.js');
  const iI18n = html.indexOf('js/i18n.js'), iApp = html.indexOf('js/app.js');
  dictFiles.forEach((f) => {
    const p = 'js/i18n/' + f;
    const at = html.indexOf(`<script src="${p}"></script>`);
    assert.ok(at >= 0, `index.html 에 ${p} 없음`);
    assert.ok(at > iI18n && at < iApp, `${p} 는 i18n.js 다음, app.js 전에`);
    assert.ok(sw.indexOf(`'./${p}'`) >= 0, `sw.js ASSETS 에 ./${p} 없음`);
  });
});

console.log(`\n${passed}개 통과`);
