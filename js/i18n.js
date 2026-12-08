/*
 * 다국어(i18n) — 전역 I18N 하나만 노출 (DOM 없음, node 테스트에서도 require 가능)
 *
 * 언어별 사전: js/i18n/<코드>.js 에서
 *   I18N.add('en', { 'timer.break': 'Break', 'players.count_one': '{n} player', 'players.count_other': '{n} players' }, { short: fn });
 *
 * t(key, params)
 *   - '{name}' 자리표시자를 params.name 으로 바꾼다 (없는 값은 그대로 둔다)
 *   - params.n 이 숫자면 복수형 키를 먼저 찾는다: key_one / key_other (Intl.PluralRules 범주: zero·one·two·few·many·other)
 *   - 없는 키는 현재 언어 → 영어 → 한국어 → 키 이름 순으로 대체
 *
 * 추가 옵션 (add 의 세 번째 인자)
 *   short(v, num) : 짧은 금액 표기 (예: ko 2만 · 5천). 없으면 1.5K · 2M
 */
(function (root) {
  'use strict';

  // 지원 언어 — 이 목록 한 곳에서만 정의한다. 사전 파일이 없는 언어는 선택 목록에 안 보이고, 자동 선택 시 영어로 대체된다.
  var LANGS = [
    { code: 'ko', name: '한국어', locale: 'ko-KR' },
    { code: 'en', name: 'English', locale: 'en-US' },
    { code: 'ja', name: '日本語', locale: 'ja-JP' },
    { code: 'zh-CN', name: '简体中文', locale: 'zh-CN' },
    { code: 'zh-TW', name: '繁體中文', locale: 'zh-TW' },
    { code: 'es', name: 'Español', locale: 'es-ES' },
    { code: 'pt-BR', name: 'Português (Brasil)', locale: 'pt-BR' },
    { code: 'de', name: 'Deutsch', locale: 'de-DE' },
    { code: 'fr', name: 'Français', locale: 'fr-FR' },
    { code: 'vi', name: 'Tiếng Việt', locale: 'vi-VN' }
  ];
  var FALLBACK = ['en', 'ko'];
  var PLURAL_RE = /_(zero|one|two|few|many|other)$/;

  var dicts = {};
  var opts = {};
  var cur = 'en';
  var numCache = {};
  var pluralCache = {};

  function info(code) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].code === code) return LANGS[i];
    return null;
  }

  function add(code, dict, o) {
    if (!info(code)) throw new Error('I18N: unsupported language ' + code);
    var d = dicts[code] || (dicts[code] = {});
    for (var k in dict) if (Object.prototype.hasOwnProperty.call(dict, k)) d[k] = dict[k];
    if (o) opts[code] = o;
  }

  function has(code) { return !!dicts[code]; }

  // 사전이 있는 언어만 (선택 목록용, LANGS 순서)
  function available() { return LANGS.filter(function (l) { return has(l.code); }); }

  // 언어 태그 하나 → 지원 언어 코드 (사전 유무와 상관없이), 없으면 null
  function matchTag(tag) {
    var s = String(tag || '').toLowerCase().replace(/_/g, '-');
    if (!s) return null;
    var base = s.split('-')[0];
    if (base === 'zh') {
      var rest = s.slice(2);
      if (/-hans(-|$)/.test(rest)) return 'zh-CN';
      if (/-(hant|tw|hk|mo)(-|$)/.test(rest)) return 'zh-TW';
      return 'zh-CN';
    }
    if (base === 'pt') return 'pt-BR';
    if (['ko', 'en', 'ja', 'es', 'de', 'fr', 'vi'].indexOf(base) >= 0) return base;
    return null;
  }

  // 브라우저 언어 목록(navigator.languages)에서 처음 맞는 지원 언어, 없으면 'en'
  function detect(list) {
    var arr = Array.isArray(list) ? list : list ? [list] : [];
    for (var i = 0; i < arr.length; i++) {
      var m = matchTag(arr[i]);
      if (m) return m;
    }
    return 'en';
  }

  // 저장된 설정('auto' 또는 언어 코드) → 실제로 쓸 언어 (사전이 없으면 영어 → 한국어)
  function resolve(pref, list) {
    var code = pref && pref !== 'auto' && info(pref) ? pref : detect(list);
    if (has(code)) return code;
    for (var i = 0; i < FALLBACK.length; i++) if (has(FALLBACK[i])) return FALLBACK[i];
    return code;
  }

  function setLang(code) {
    cur = has(code) ? code : resolve(code, []);
    return cur;
  }
  function lang() { return cur; }
  function locale() { var l = info(cur); return l ? l.locale : 'en-US'; }

  function pluralCat(code, n) {
    var loc = (info(code) || {}).locale || 'en-US';
    try {
      if (typeof Intl !== 'undefined' && Intl.PluralRules) {
        var pr = pluralCache[loc] || (pluralCache[loc] = new Intl.PluralRules(loc));
        return pr.select(n);
      }
    } catch (e) { /* 미지원 */ }
    return n === 1 ? 'one' : 'other';
  }

  function lookup(code, key, n) {
    var d = dicts[code];
    if (!d) return undefined;
    if (typeof n === 'number') {
      var c = pluralCat(code, n);
      if (d[key + '_' + c] != null) return d[key + '_' + c];
      if (d[key + '_other'] != null) return d[key + '_other'];
    }
    return d[key];
  }

  function fill(s, params) {
    if (!params) return s;
    return s.replace(/\{(\w+)\}/g, function (m, k) {
      return Object.prototype.hasOwnProperty.call(params, k) && params[k] != null ? String(params[k]) : m;
    });
  }

  function t(key, params) {
    var n = params && typeof params.n === 'number' ? params.n : undefined;
    var order = [cur].concat(FALLBACK);
    for (var i = 0; i < order.length; i++) {
      var s = lookup(order[i], key, n);
      if (s != null) return fill(String(s), params);
    }
    return key;
  }

  // 숫자: 현재 언어의 자릿수 구분 (1,000 · 1.000 · 1 000)
  function num(n) {
    var loc = locale();
    try {
      if (typeof Intl !== 'undefined' && Intl.NumberFormat) {
        var f = numCache[loc] || (numCache[loc] = new Intl.NumberFormat(loc, { maximumFractionDigits: 2 }));
        return f.format(n);
      }
    } catch (e) { /* 미지원 */ }
    return String(n);
  }

  // 짧은 금액 표기: 언어 옵션 short 가 있으면 그것, 없으면 1.5K · 2M
  function short(v) {
    var o = opts[cur];
    if (o && typeof o.short === 'function') return o.short(v, num);
    var r = function (x) { return num(Math.round(x * 100) / 100); };
    if (v >= 1e6) return r(v / 1e6) + 'M';
    if (v >= 1e3) return r(v / 1e3) + 'K';
    return num(v);
  }

  // 테스트 · 도구용
  function dict(code) { return dicts[code] || null; }
  function baseKey(k) { return String(k).replace(PLURAL_RE, ''); }

  var I18N = {
    LANGS: LANGS,
    add: add,
    has: has,
    available: available,
    info: info,
    matchTag: matchTag,
    detect: detect,
    resolve: resolve,
    setLang: setLang,
    lang: lang,
    locale: locale,
    t: t,
    num: num,
    short: short,
    dict: dict,
    baseKey: baseKey
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = I18N;
  // 사전 파일(js/i18n/*.js)이 전역 I18N 을 쓰므로 node 에서도 전역에 둔다
  var g = typeof globalThis !== 'undefined' ? globalThis : root;
  g.I18N = I18N;
})(this);
