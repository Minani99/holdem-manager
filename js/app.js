/* 홀덤 매니저 — 화면 / 상태 관리 */
(function () {
  'use strict';

  const E = window.Engine;
  const I18N = window.I18N;
  // 번역: T('settle.playing', { n: 3 }) — 사전은 js/i18n/<언어>.js
  const T = (key, params) => I18N.t(key, params);
  const KEY = 'holdem-manager:v1';
  const MAX_SEATS = 10;
  const TPL_KEY = 'holdem-manager:templates';   // '내 블라인드 구조' (게임 기록과 따로 보관 · 새 게임에도 유지)
  const TPL_MAX = 20;
  const PAY_MAX = 10;                            // 시상 순위 최대 개수
  const PAY_AMT_MAX = 999999999;                 // 고정 금액 시상 한 순위 최대 금액
  const PRIZE_LEN = 20;                          // 상품 시상 문구 최대 글자 수
  const PAY_MODES = ['pct', 'fixed', 'prize'];     // 표시 이름: 'pay.mode.<방식>'
  const APP_VERSION = '1.0.0';
  const APP_AUTHOR = 'Minani99';
  const PRIVACY_URL = 'https://minani99.github.io/holdem-manager/privacy.html';
  const COLORS = ['#f6c350', '#5b9dff', '#3ddc84', '#ff6b73', '#b28cff', '#ff8fc8', '#2fd3c4', '#ff9b4a', '#a3e05c', '#5fd0ff'];

  // ---------------------------------------------------------------- 유틸
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const fmt = (n) => I18N.num(Math.round(n) || 0);   // 현재 언어의 자릿수 구분
  // 금액 표시: 기본은 꺼짐(포인트 'P'). 설정에서 켜면 돈 단위(언어별: 원 · $ …)와 상금 · 손익 · 정산 용어를 써요.
  const money = () => !!(S && S.prefs && S.prefs.money);
  // 금액 표기는 이 세 함수에서만: 포인트 '1,000P'(공통) / 돈 = 사전 'money.fmt' (ko '{v}원', en '${v}')
  const amt = (v) => (money() ? T('money.fmt', { v }) : v + 'P');
  const unit = () => (money() ? T('money.unit') : 'P');   // 입력칸 이름 '(원)' · '($)' · '(P)'
  const won = (n) => amt(fmt(n));
  const swon = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + won(Math.abs(n));   // 부호 있는 금액 (+$500 · −3,000원)
  // 돈 모드 / 포인트 모드 용어: Wt('stats.total') → 'stats.total.money' 또는 'stats.total.pts'
  const Wt = (key, params) => T(key + (money() ? '.money' : '.pts'), params);
  const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n));
  // 칩 개수 표기 ('1,000칩' · '1,000 chips') — v 는 보여줄 문자열(부호 등), n 은 복수형 판단용
  const chipsTxt = (n, v) => T('chips.n', { n: Math.abs(Math.round(n) || 0), v: v != null ? v : fmt(n) });
  // 자리 표기 ('3번 자리' · 'Seat 3' / 자리 없음)
  const seatTxt = (s) => (s ? T('seat.n', { s }) : T('seat.none'));
  // 엔진 오류 → 번역 문구 (엔진은 code · params 를 붙여 던진다: 'engine.<code>')
  function engineError(e) {
    if (!e || !e.code) return String((e && e.message) || e);
    const p = Object.assign({}, e.params);
    if (typeof p.amount === 'number') p.amount = fmt(p.amount);
    return T('engine.' + e.code, p);
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const uid = () => Math.random().toString(36).slice(2, 10);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const initial = (name) => (String(name || '?').trim()[0] || '?').toUpperCase();
  const sum = (arr, f) => arr.reduce((a, x) => a + f(x), 0);
  // 시상 비율: 소수 첫째 자리까지 (33.3 · 33.3 · 33.4 등), 합계 100 판정은 부동소수점 오차 허용
  const pctRound = (x) => { const v = Math.round(Number(x) * 10) / 10; return Number.isFinite(v) ? v : 0; };
  const is100 = (total) => Math.abs(total - 100) < 1e-6;
  const wide = () => matchMedia('(min-width: 760px)').matches;
  function fmtTime(ms) {
    const t = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    const p = (x) => String(x).padStart(2, '0');
    return h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
  }
  // 긴 시간 (예: 1시간 5분 · 1h 5m)
  function fmtDur(min) {
    const h = Math.floor(min / 60), m = min % 60;
    return h ? (m ? T('dur.hm', { h, m }) : T('dur.h', { h })) : T('dur.m', { m });
  }
  const mins = (n) => T('time.min', { n });   // '15분' · '15 min'
  // 짧은 금액 (ko 2만 · 5천 / 그 외 20K · 1.5M) — 언어별 규칙은 i18n
  const fmtMan = (v) => I18N.short(v);
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const getPath = (o, path) => path.split('.').reduce((x, k) => (x == null ? x : x[k]), o);
  function setPath(o, path, v) {
    const ks = path.split('.'), last = ks.pop();
    ks.reduce((x, k) => x[k], o)[last] = v;
  }

  // ---------------------------------------------------------------- 아이콘
  const I = {
    clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9.5 2.5h5"/>',
    table: '<rect x="2" y="6" width="20" height="12" rx="6"/><rect x="6.5" y="9.5" width="11" height="5" rx="2.5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18 14.3c2.1.7 3.5 2.8 3.5 5.7"/>',
    settings: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    play: '<path d="M7.5 5.2v13.6a1 1 0 0 0 1.5.86l11.2-6.8a1 1 0 0 0 0-1.72L9 4.34a1 1 0 0 0-1.5.86z" fill="currentColor" stroke="none"/>',
    pause: '<rect x="6" y="4.5" width="4.2" height="15" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.2" fill="currentColor" stroke="none"/>',
    next: '<path d="M5 5.5v13l10-6.5z" fill="currentColor"/><path d="M18.5 5v14"/>',
    prev: '<path d="M19 5.5v13L9 12z" fill="currentColor"/><path d="M5.5 5v14"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5.5a2.5 2.5 0 0 0 2.5 4M16 6h2.5a2.5 2.5 0 0 1-2.5 4"/><path d="M12 13v4M8.5 20.5h7M10 17h4v3.5h-4z"/>',
    chip: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
    shuffle: '<path d="M3 7h3c4.5 0 6.5 10 11 10h4"/><path d="M3 17h3c1.7 0 3-1.4 4.2-3.3M13.8 10.3C15 8.4 16.3 7 18 7h3"/><path d="m18 4 3 3-3 3M18 14l3 3-3 3"/>',
    coffee: '<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3.5v2.5M12 3.5v2.5"/>',
    grip: '<circle cx="9" cy="6" r="1.4" fill="currentColor"/><circle cx="15" cy="6" r="1.4" fill="currentColor"/><circle cx="9" cy="12" r="1.4" fill="currentColor"/><circle cx="15" cy="12" r="1.4" fill="currentColor"/><circle cx="9" cy="18" r="1.4" fill="currentColor"/><circle cx="15" cy="18" r="1.4" fill="currentColor"/>',
    sound: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>'
  };
  const icon = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;

  // ---------------------------------------------------------------- 블라인드 프리셋
  // 홀덤펍·대회에서 흔히 쓰는 블라인드 진행 (100/200 → 200/300 → 200/400 → 300/600 …)
  const LADDER = [
    [10, 20], [15, 30], [25, 50], [50, 100], [75, 150], [100, 200], [200, 300], [200, 400], [300, 600],
    [400, 800], [500, 1000], [600, 1200], [800, 1600], [1000, 2000], [1200, 2400], [1500, 3000],
    [2000, 4000], [2500, 5000], [3000, 6000], [4000, 8000], [5000, 10000], [6000, 12000], [8000, 16000],
    [10000, 20000], [15000, 30000], [20000, 40000], [25000, 50000], [30000, 60000], [40000, 80000], [50000, 100000]
  ];
  // 모든 프리셋: 시작 스택 ≈ 100BB(딥스택은 200BB), 약 1시간마다 10분 휴식
  // 이름 · 설명은 사전: 'preset.<키>' · 'preset.desc'
  const PRESETS = {
    turbo: { min: 10, depth: 100, every: 6 },
    standard: { min: 15, depth: 100, every: 4 },
    deep: { min: 20, depth: 200, every: 3 }
  };
  const presetLabel = (k) => T('preset.' + k);
  const presetDesc = (k) => T('preset.desc', { min: PRESETS[k].min });
  // startBB: 시작 빅블라인드 (0이면 시작 칩의 약 100BB로 자동)
  function buildLevels(key, startChips, startBB) {
    const p = PRESETS[key] || PRESETS.standard;
    const target = startBB > 0 ? startBB : Math.max(1, startChips / p.depth);
    let start = 0, best = Infinity;
    LADDER.forEach(([, bb], i) => { const d = Math.abs(Math.log(bb / target)); if (d < best) { best = d; start = i; } });
    const out = [], count = 20;
    for (let i = 0; i < count && start + i < LADDER.length; i++) {
      const [sb, bb] = LADDER[start + i];
      out.push({ sb, bb, min: p.min });
      if ((i + 1) % p.every === 0 && i < count - 1) out.push({ brk: true, min: 10 });
    }
    return out;
  }
  // 사용자가 고른 레벨·휴식 시간을 구조에 적용 (levelMin 0 = 프리셋 기본값)
  function applyTimes(L, g) {
    g = g || S.game;
    L.forEach((l) => {
      if (l.brk) { if (g.breakMin > 0) l.min = g.breakMin; } else if (g.levelMin > 0) l.min = g.levelMin;
    });
    return L;
  }
  // 앤티 금액 자동 계산: BB 앤티 = BB, 전원 앤티 = BB의 약 1/8 을 보기 좋은 단위로 반올림
  function anteFor(mode, bb) {
    if (!(bb > 0)) return 0;
    if (mode === 'bb') return bb;
    if (mode !== 'all') return 0;
    const step = bb < 1000 ? 25 : bb < 4000 ? 100 : 500;
    return Math.max(step, Math.round(bb / 8 / step) * step);
  }
  // 고른 앤티 방식·시작 레벨을 구조에 적용 (휴식 제외, 시작 레벨 전은 0)
  function applyAntes(L, g) {
    g = g || S.game;
    let no = 0;
    L.forEach((l) => {
      if (l.brk) return;
      no++;
      l.ante = g.anteMode && g.anteMode !== 'none' && no >= (g.anteStart || 1) ? anteFor(g.anteMode, l.bb) : 0;
    });
    return L;
  }

  // ---------------------------------------------------------------- 상태
  function defaultState() {
    return {
      v: 1,
      started: false,
      screen: 'clock',
      game: {
        mode: 'tournament',
        name: '',
        buyIn: { won: 20000, chips: 20000 },
        rebuy: { on: true, won: 20000, chips: 20000, until: 6 },
        addon: { on: false, won: 20000, chips: 20000 },
        cash: { sb: 100, bb: 200, ante: 0 },
        preset: 'standard',
        startBB: 200,
        levelMin: 0,
        breakMin: 10,
        anteMode: 'none',     // 'none' | 'bb'(BB 앤티) | 'all'(전원 앤티)
        anteStart: 1,         // 앤티를 시작하는 레벨 번호
        levels: buildLevels('standard', 20000, 200),
        // 시상: mode 'pct'(비율 · auto 면 엔트리 수에 따라 자동, 아니면 pcts) / 'fixed'(순위별 고정 금액) / 'prize'(순위별 상품 문구)
        payout: { mode: 'pct', auto: true, pcts: [], fixed: [], prizes: [] },
        templateName: ''      // 마지막으로 불러온 '내 구조' 이름 (칩 on 표시용)
      },
      prefs: { sound: true, vibrate: true, warn: true, wake: true, money: false, lang: 'auto' },   // lang: 'auto'(기기 언어) 또는 언어 코드
      clock: { level: 0, running: false, remain: 15 * 60000, endsAt: 0, warned: -1 },
      startedAt: 0,
      players: [],
      lastNames: [],        // 직전 게임 플레이어 이름 (정산 화면 '지난 판 멤버 불러오기'용, 최대 30명)
      button: 1,
      handNo: 0,
      hand: null,
      undo: [],
      lastHand: null,       // 직전 핸드 되돌리기용 (칩 분배 직전 상태 1개만)
      outSeq: 0,
      finished: false
    };
  }
  // 고정 금액 · 상품 문구 한 칸 정리 (이상한 값은 0 / '')
  const cleanAmt = (x) => { const v = Math.round(Number(x)); return v > 0 && v <= PAY_AMT_MAX ? v : 0; };
  const cleanPrize = (x) => String(x == null ? '' : x).trim().slice(0, PRIZE_LEN);
  // 시상 설정 정리: 직접 설정인데 비율이 없거나 이상하면 자동으로, 고정 금액 · 상품 목록이 비면 비율 방식으로 되돌린다
  // (예전 저장 데이터에는 mode 가 없어서 'pct')
  function cleanPayout(v) {
    const o = v && typeof v === 'object' ? v : {};
    const pcts = Array.isArray(o.pcts) ? o.pcts.map(pctRound).filter((x) => x > 0 && x <= 100).slice(0, PAY_MAX) : [];
    const auto = o.auto !== false || !pcts.length;
    const fixed = Array.isArray(o.fixed) ? o.fixed.map(cleanAmt).filter((x) => x > 0).slice(0, PAY_MAX) : [];
    const prizes = Array.isArray(o.prizes) ? o.prizes.map(cleanPrize).filter(Boolean).slice(0, PAY_MAX) : [];
    let mode = PAY_MODES.indexOf(o.mode) >= 0 ? o.mode : 'pct';
    if ((mode === 'fixed' && !fixed.length) || (mode === 'prize' && !prizes.length)) mode = 'pct';
    return { mode, auto, pcts: auto ? [] : pcts, fixed, prizes };
  }
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      const d = defaultState();
      const dCash = Object.assign({}, d.game.cash);
      const m = Object.assign(d, s, { game: Object.assign(d.game, s.game), prefs: Object.assign(d.prefs, s.prefs) });
      // 중첩 객체는 따로 병합 (예전 저장 데이터에 없는 cash.ante 기본값)
      m.game.cash = Object.assign(dCash, s.game && s.game.cash);
      m.game.payout = cleanPayout(s.game && s.game.payout);
      if (typeof m.game.templateName !== 'string') m.game.templateName = '';
      if (m.prefs.lang !== 'auto' && !I18N.info(m.prefs.lang)) m.prefs.lang = 'auto';
      // 예전 저장 데이터의 플레이어에는 리엔트리 횟수가 없다
      if (!Array.isArray(m.players)) m.players = [];
      m.players.forEach((p) => { if (!(p.reentries >= 0)) p.reentries = 0; });
      // 예전 버전의 시작 화면 플레이어 목록(draft)은 지난 판 이름으로 옮기고 지운다
      if (!Array.isArray(m.lastNames)) m.lastNames = [];
      if (Array.isArray(s.draft) && s.draft.length && !m.lastNames.length) m.lastNames = s.draft.slice(0, 30);
      delete m.draft;
      delete m.seatRandom;
      // 게임 시작 전이고 직접 편집한 구조가 아니면 최신 프리셋으로 다시 만든다
      if (!m.started && m.game.preset !== 'custom') m.game.levels = applyAntes(applyTimes(buildLevels(m.game.preset, m.game.buyIn.chips, m.game.startBB), m.game), m.game);
      return m;
    } catch (e) { return null; }
  }
  let S = load() || defaultState();
  // ----- 언어: 저장된 설정('auto' = 기기 언어) → 사전이 있는 언어로 정하고 문서 lang · 제목 · 설명을 갱신
  const navLangs = () => (navigator.languages && navigator.languages.length ? Array.from(navigator.languages) : [navigator.language || 'en']);
  function applyLang() {
    I18N.setLang(I18N.resolve(S.prefs.lang, navLangs()));
    document.documentElement.lang = I18N.lang();
    document.title = T('app.title');
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', T('app.description'));
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 공간 부족 등 */ }
  }

  // ----- 내 블라인드 구조 (별도 저장소)
  // 레벨 한 줄 정리: 휴식 { brk, min } / 레벨 { sb, bb, ante, min } — 이상한 값이면 null
  function cleanLevel(l) {
    if (!l || typeof l !== 'object') return null;
    const min = Math.round(Number(l.min));
    if (!(min > 0)) return null;
    if (l.brk) return { brk: true, min };
    const sb = Math.round(Number(l.sb)), bb = Math.round(Number(l.bb)), ante = Math.round(Number(l.ante)) || 0;
    return sb > 0 && bb > 0 ? { sb, bb, ante: Math.max(0, ante), min } : null;
  }
  function loadTemplates() {
    try {
      const a = JSON.parse(localStorage.getItem(TPL_KEY) || '[]');
      if (!Array.isArray(a)) return [];
      return a.filter((t) => t && typeof t.name === 'string' && t.name && t.data && Array.isArray(t.data.levels))
        .map((t) => Object.assign({}, t, { id: String(t.id || uid()), data: Object.assign({}, t.data, { levels: t.data.levels.map(cleanLevel).filter(Boolean) }) }))
        .filter((t) => t.data.levels.some((l) => !l.brk))
        .slice(-TPL_MAX);
    } catch (e) { return []; }
  }
  let TPL = loadTemplates();
  function saveTemplates(list) {
    try { localStorage.setItem(TPL_KEY, JSON.stringify(list)); } catch (e) { toast(T('tpl.noSpace'), 'warn'); return false; }
    TPL = list;
    return true;
  }

  // 화면 전용 임시 상태 (저장 안 함)
  const UI = { raiseOpen: false, raiseTo: 0, raiseKey: '', activePot: 0, shownDealt: 0, bustQueue: [], modal: null, resolve: null, resolveValue: null, sheetId: null, npSeat: null, structOpen: false, rebuyOpen: false, preview: null, payEdit: null, importList: [], importSel: [], copyText: '' };

  // ---------------------------------------------------------------- 파생 값
  const isT = () => S.game.mode === 'tournament';
  const levels = () => S.game.levels;
  const curLevel = () => levels()[S.clock.level] || levels()[levels().length - 1] || { sb: 0, bb: 0, min: 1 };
  const player = (id) => S.players.find((p) => p.id === id);
  function levelNo(i) {
    let n = 0;
    for (let k = 0; k <= i && k < levels().length; k++) if (!levels()[k].brk) n++;
    return n;
  }
  function blindsAt(i) {
    const L = levels();
    for (let k = i; k >= 0; k--) if (L[k] && !L[k].brk) return L[k];
    for (let k = i; k < L.length; k++) if (!L[k].brk) return L[k];
    return { sb: 0, bb: 0 };
  }
  const anteOn = () => S.game.anteMode === 'bb' || S.game.anteMode === 'all';
  // 레벨의 앤티 (앤티 없음이면 0)
  const lvAnte = (l) => (anteOn() && l ? l.ante || 0 : 0);
  function currentBlinds() {
    const g = S.game;
    if (isT()) { const l = blindsAt(S.clock.level); return { sb: l.sb, bb: l.bb, ante: lvAnte(l) }; }
    return { sb: g.cash.sb, bb: g.cash.bb, ante: anteOn() ? g.cash.ante || 0 : 0 };
  }
  // 앤티 표시: BB 앤티 "BB앤티 200" / 전원 앤티 "앤티 25" / 없으면 ''
  const anteLabel = (ante) => (!(ante > 0) || !anteOn() ? '' : T(S.game.anteMode === 'bb' ? 'ante.bbTag' : 'ante.tag', { v: fmt(ante) }));
  // 블라인드 한 줄 "100 / 200 · BB앤티 200" (앤티 없으면 블라인드만)
  const blindsTxt = (l) => `${fmt(l.sb)} / ${fmt(l.bb)}${anteLabel(lvAnte(l)) ? ' · ' + anteLabel(lvAnte(l)) : ''}`;
  const anteTag = (ante) => (anteLabel(ante) ? ` <span class="ante-tag">${anteLabel(ante)}</span>` : '');
  const anteLine = (ante) => (anteLabel(ante) ? `<div class="ante-line">${anteLabel(ante)}</div>` : '');
  function nextBlindLevel() {
    const L = levels();
    for (let k = S.clock.level + 1; k < L.length; k++) if (!L[k].brk) return L[k];
    return null;
  }
  function clockRemain() {
    const c = S.clock;
    return c.running ? Math.max(0, c.endsAt - Date.now()) : c.remain;
  }
  function msToNextBreak() {
    const L = levels();
    if (curLevel().brk) return 0;
    let ms = clockRemain();
    for (let k = S.clock.level + 1; k < L.length; k++) {
      if (L[k].brk) return ms;
      ms += L[k].min * 60000;
    }
    return null;
  }
  function rebuyOpen() {
    const r = S.game.rebuy;
    if (!isT()) return true;
    if (!r.on) return false;
    return !r.until || levelNo(S.clock.level) <= r.until;
  }
  const chipRatio = () => S.game.buyIn.chips / Math.max(1, S.game.buyIn.won); // 1원당 칩
  const activePlayers = () => S.players.filter((p) => p.status !== 'out');
  const seated = () => S.players.filter((p) => p.status !== 'out' && p.seat).sort((a, b) => a.seat - b.seat);
  const eligible = () => seated().filter((p) => p.status === 'in' && p.stack > 0);
  function freeSeats() {
    const used = new Set(seated().map((p) => p.seat));
    const out = [];
    for (let n = 1; n <= MAX_SEATS; n++) if (!used.has(n)) out.push(n);
    return out;
  }
  // 10자리에 고르게 퍼진 자리 번호 (예: 4명 → 1, 4, 6, 9 · 1번 자리 기준 좌우 대칭)
  function spreadSeats(count) {
    const c = clamp(Math.floor(count) || 0, 0, MAX_SEATS), out = [];
    for (let i = 0; i < c; i++) out.push(Math.round((i * MAX_SEATS) / c) + 1);
    return out;
  }
  // 새로 앉힐 기본 자리: 가장 넓게 비어 있는 구간의 가운데 빈 자리 (빈 자리가 없으면 null)
  function bestFreeSeat() {
    const used = seated().map((p) => p.seat).filter((n) => n >= 1 && n <= MAX_SEATS);
    const taken = Array.from(new Set(used)).sort((a, b) => a - b);
    if (!taken.length) return 1;
    if (taken.length >= MAX_SEATS) return null;
    let best = null, bestGap = 0;
    taken.forEach((a, i) => {
      const b = taken[(i + 1) % taken.length];
      const gap = ((b - a + MAX_SEATS) % MAX_SEATS) || MAX_SEATS;   // a 다음부터 b 까지의 칸 수
      if (gap > bestGap) { bestGap = gap; best = ((a - 1 + Math.floor(gap / 2)) % MAX_SEATS) + 1; }
    });
    return bestGap > 1 ? best : (freeSeats()[0] || null);
  }
  const inHand = (id) => !!(S.hand && S.hand.seats[id]);
  function buttonPlayer() {
    const el = eligible();
    if (!el.length) return null;
    return el.find((p) => p.seat >= (S.button || 1)) || el[0];
  }
  function previewPositions() {
    const el = eligible();
    if (el.length < 2) return {};
    const d = buttonPlayer(), i = el.indexOf(d), n = el.length;
    return n === 2 ? { d: d.id, sb: d.id, bb: el[(i + 1) % n].id } : { d: d.id, sb: el[(i + 1) % n].id, bb: el[(i + 2) % n].id };
  }
  function standings() {
    const alive = S.players.filter((p) => p.status !== 'out').sort((a, b) => b.stack - a.stack);
    const out = S.players.filter((p) => p.status === 'out').sort((a, b) => b.outSeq - a.outSeq);
    return alive.concat(out);
  }
  const cashValue = (p) => (p.cashout || 0) + (p.status === 'out' ? 0 : p.stack / chipRatio());
  const cashNet = (p) => Math.round(cashValue(p) - p.invested);
  // ----- 토너먼트 정산: 엔트리 · 상금 풀 · 시상
  const entryOf = (p) => (p.buyins || 0) + (p.reentries || 0);
  const entryCount = () => sum(S.players, entryOf);
  const reentryCount = () => sum(S.players, (p) => p.reentries || 0);
  const prizePool = () => sum(S.players, (p) => p.invested || 0);
  // 엔트리 수에 따른 자동 시상 비율 (홀덤펍에서 흔히 쓰는 표)
  function autoPcts(n) {
    if (n < 2) return [];
    if (n <= 5) return [100];
    if (n <= 9) return [65, 35];
    if (n <= 17) return [50, 30, 20];
    if (n <= 26) return [40, 25, 20, 15];
    return [35, 23, 17, 14, 11];
  }
  // 지금 쓰는 시상 비율 (엔트리 0~1명이면 시상 없음)
  function payoutPcts() {
    if (entryCount() < 2) return [];
    const pay = S.game.payout || {};
    return !pay.auto && Array.isArray(pay.pcts) && pay.pcts.length ? pay.pcts.slice() : autoPcts(entryCount());
  }
  // 순위별 시상액: 100 단위(풀이 100 미만이면 1 단위)로 내림하고, 비율 합이 100이면 남는 금액은 1등에게
  function payoutAmounts(pool, pcts) {
    pool = pool != null ? pool : prizePool();
    pcts = pcts || payoutPcts();
    if (!pcts.length || !(pool > 0)) return pcts.map(() => 0);
    const step = pool < 100 ? 1 : 100;
    const out = pcts.map((pc) => Math.max(0, Math.floor((pool * (Number(pc) || 0)) / 100 / step + 1e-9) * step));
    if (is100(sum(pcts, (x) => Number(x) || 0))) out[0] += pool - sum(out, (x) => x);
    return out;
  }
  const payMode = () => (S.game.payout && S.game.payout.mode) || 'pct';
  // 순위별 시상 (표시용 공통): [{ place, label, amount, pct? }]
  //   비율 · 고정 금액: amount = 숫자, label = won(amount) (비율은 pct 도 함께)
  //   상품: amount = null, label = 상품 문구
  // 시상 인원 = 이 배열 길이
  function prizePlaces() {
    const pay = S.game.payout || {}, mode = payMode();
    if (mode === 'fixed') return (pay.fixed || []).map((a, i) => ({ place: i + 1, label: won(a), amount: a }));
    if (mode === 'prize') return (pay.prizes || []).map((t, i) => ({ place: i + 1, label: t, amount: null }));
    const pcts = payoutPcts(), amts = payoutAmounts(prizePool(), pcts);
    return pcts.map((pc, i) => ({ place: i + 1, label: won(amts[i]), amount: amts[i], pct: pc }));
  }
  // 시상이 실제로 있는 순위인지 (비율로 계산한 금액이 0이면 없음으로 본다)
  const hasPrize = (pl) => !!pl && (pl.amount == null ? !!pl.label : pl.amount > 0);
  // 고정 금액 · 상품 순위 수 기본값: 지금 엔트리 기준 자동 단계표 (엔트리 2명 미만이면 3순위)
  const defaultPlaces = () => (entryCount() < 2 ? 3 : autoPcts(entryCount()).length);
  const rankOf = (p) => standings().indexOf(p) + 1;
  // 결과 문구용 날짜 (게임 이름이 없을 때)
  function gameTitle() {
    if (S.game.name) return S.game.name;
    const d = new Date(S.startedAt || Date.now());
    let date;
    try { date = d.toLocaleDateString(I18N.locale(), { month: 'short', day: 'numeric' }); } catch (e) { date = `${d.getMonth() + 1}/${d.getDate()}`; }
    return T('result.dateTitle', { date, mode: modeName() });
  }
  const modeName = () => T(isT() ? 'mode.tournament' : 'mode.cash');
  // 칩 가치 문구 (예: "1칩 = 1P")
  const chipValueText = () => {
    const g = S.game, per = g.buyIn.won / Math.max(1, g.buyIn.chips);
    return T('buyin.chipValue', { v: amt(I18N.num(Number(per.toFixed(2)))) });
  };
  function ratioText() {
    const g = S.game;
    return `${won(g.buyIn.won)} → <b>${chipsTxt(g.buyIn.chips)}</b> · ${chipValueText()}`;
  }

  // ---------------------------------------------------------------- 사운드 / 진동 / 화면 유지
  let actx = null;
  function audio() {
    if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); }
    if (actx && actx.state === 'suspended') actx.resume();
    return actx;
  }
  // 효과음: 배음을 겹친 벨(차임) 소리를 잔향과 함께 합성 — 외부 음원 파일 없이 동작
  let bus = null;
  function soundBus() {
    const ctx = audio();
    if (!ctx) return null;
    if (bus) return bus;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 3;
    const len = Math.floor(ctx.sampleRate * 2.4), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.4);
    }
    const verb = ctx.createConvolver();
    verb.buffer = ir;
    const wet = ctx.createGain(), dry = ctx.createGain(), input = ctx.createGain();
    wet.gain.value = 0.3;
    dry.gain.value = 0.85;
    input.connect(dry).connect(comp);
    input.connect(verb).connect(wet).connect(comp);
    comp.connect(ctx.destination);
    bus = input;
    return bus;
  }
  function bell(freq, start, opts) {
    const ctx = audio(), dest = soundBus();
    if (!ctx || !dest) return;
    const o = opts || {}, t0 = ctx.currentTime + start, vol = o.vol || 0.22, decay = o.decay || 2;
    const partials = o.soft ? [[1, 1], [2, 0.3], [3, 0.1]] : [[1, 1], [2.01, 0.45], [3.02, 0.2], [4.17, 0.1], [5.43, 0.05]];
    partials.forEach(([ratio, amp], k) => {
      const osc = ctx.createOscillator(), g = ctx.createGain(), d = decay / (1 + k * 0.7);
      osc.type = 'sine';
      osc.frequency.value = freq * ratio;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol * amp, t0 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      osc.connect(g).connect(dest);
      osc.start(t0);
      osc.stop(t0 + d + 0.05);
    });
  }
  const SND = {
    // 블라인드 업: 맑게 올라가는 차임 (솔-시-레-솔)
    level() {
      [[783.99, 0], [987.77, 0.16], [1174.66, 0.32]].forEach(([f, t]) => bell(f, t, { decay: 2.2 }));
      bell(1567.98, 0.5, { decay: 2.8, vol: 0.15 });
    },
    // 휴식 시작: 부드럽게 내려가는 '딩-동'
    brk() { bell(659.25, 0, { soft: true, decay: 2.4, vol: 0.32 }); bell(523.25, 0.5, { soft: true, decay: 3.2, vol: 0.32 }); },
    // 휴식 끝: 밝게 두 번 울리고 마무리
    resume() { bell(880, 0, { decay: 1.1 }); bell(880, 0.18, { decay: 1.1 }); bell(1318.51, 0.4, { decay: 2.6 }); }
  };
  // 안드로이드 앱(WebView)에서는 MainActivity가 window.HoldemNative 로 진동 · 화면 유지 · 전체 화면을 제공해요.
  const NATIVE = typeof window.HoldemNative === 'object' && window.HoldemNative ? window.HoldemNative : null;
  function vibrate(pattern) {
    if (!S.prefs.vibrate) return;
    if (NATIVE) { try { NATIVE.vibrate(JSON.stringify([].concat(pattern))); } catch (e) { /* 미지원 */ } return; }
    if (navigator.vibrate) { try { navigator.vibrate(pattern); } catch (e) { /* 미지원 */ } }
  }
  // 버튼을 눌렀을 때 짧은 진동 (햅틱)
  const tap = () => vibrate(12);
  let wakeLock = null, wakeBusy = false;
  async function keepAwake() {
    if (NATIVE) { NATIVE.keepAwake(!!(S.started && S.prefs.wake)); return; }
    if (!S.started || !S.prefs.wake || wakeLock || wakeBusy || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
    wakeBusy = true;
    try {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } catch (e) { /* 권한 없음 */ }
    wakeBusy = false;
  }
  function releaseWake() { if (NATIVE) NATIVE.keepAwake(false); if (wakeLock) { wakeLock.release(); wakeLock = null; } }
  function toggleFullscreen() {
    if (NATIVE) { NATIVE.toggleFullscreen(); return; }
    const d = document;
    if (d.fullscreenElement || d.webkitFullscreenElement) {
      (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      return;
    }
    const el = d.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return toast(T('toast.noFullscreen'));
    const r = req.call(el);
    if (r && r.catch) r.catch(() => toast(T('toast.fullscreenFail')));
  }

  // ---------------------------------------------------------------- 타이머
  function resetClock() {
    const first = levels()[0];
    S.clock = { level: 0, running: false, remain: (first ? first.min : 15) * 60000, endsAt: 0, warned: -1 };
  }
  function setRemain(ms) {
    const c = S.clock;
    if (c.running) c.endsAt = Date.now() + ms; else c.remain = ms;
  }
  function gotoLevel(i) {
    const c = S.clock;
    c.level = clamp(i, 0, levels().length - 1);
    c.warned = -1;
    setRemain(levels()[c.level].min * 60000);
  }
  function tick() {
    if (S.started && isT() && S.clock.running) {
      const c = S.clock;
      let rem = c.endsAt - Date.now();
      if (rem <= 0) {
        const wasBrk = !!curLevel().brk;
        let moved = false;
        while (rem <= 0) {
          if (c.level >= levels().length - 1) { c.running = false; c.remain = 0; break; }
          c.level++;
          moved = true;
          rem += levels()[c.level].min * 60000;
        }
        if (c.running) c.endsAt = Date.now() + rem;
        save();
        render();
        if (moved) announceLevel(wasBrk);
        else toast(T('toast.lastLevelEnded'), 'warn');
      }
    }
    updateClock();
  }
  function updateClock() {
    const ms = clockRemain();
    const L = curLevel();
    const total = Math.max(1, (L.min || 1) * 60000);
    $$('[data-clock="time"]').forEach((el) => {
      el.textContent = fmtTime(ms);
      el.classList.toggle('paused', !S.clock.running);
    });
    $$('[data-clock="bar"]').forEach((el) => { el.style.width = clamp((ms / total) * 100, 0, 100).toFixed(2) + '%'; });
    $$('[data-clock="elapsed"]').forEach((el) => { el.textContent = fmtTime(Date.now() - (S.startedAt || Date.now())); });
    $$('[data-clock="nextbreak"]').forEach((el) => {
      const nb = msToNextBreak();
      el.textContent = L.brk ? T('clock.onBreak') : nb == null ? T('clock.noBreaksLeft') : T('clock.nextBreakIn', { time: fmtTime(nb) });
    });
  }
  function announceLevel(fromBreak) {
    const L = curLevel();
    const resume = !L.brk && fromBreak;   // 휴식이 끝나고 게임 재개
    if (S.prefs.sound) (L.brk ? SND.brk : resume ? SND.resume : SND.level)();
    vibrate(L.brk ? [700, 300, 700] : resume ? [150, 80, 150, 80, 150, 80, 500] : [300, 120, 300, 120, 600]);
    // 화면을 가리지 않는 배너: 터치는 아래 화면으로 그대로 전달되고 6초 뒤 저절로 사라진다
    const nx = nextBlindLevel();
    $$('.announce').forEach((x) => x.remove());
    const el = document.createElement('div');
    el.className = 'announce' + (L.brk ? ' brk' : resume ? ' resume' : '');
    el.setAttribute('role', 'status');
    const no = levelNo(S.clock.level);
    el.innerHTML = L.brk
      ? `<div class="announce-card"><span class="a-ico">${icon('coffee')}</span>
          <div class="a-text"><div class="a-k">${T('clock.breakTime')}</div><div class="a-s">${nx ? T('clock.afterBreak', { blinds: blindsTxt(nx) }) : T('announce.rest')}</div></div>
          <div class="a-v">${T('announce.breakLen', { n: L.min })}</div></div>`
      : `<div class="announce-card">${resume ? `<span class="a-ico">${icon('play')}</span>` : ''}
          <div class="a-text"><div class="a-k">${resume ? T('announce.resumeLevel', { no }) : T('clock.levelN', { no })}</div>
            <div class="a-s">${resume ? T('announce.resumeSub') : T('announce.levelSub')}</div></div>
          <div class="a-v">${fmt(L.sb)} / ${fmt(L.bb)}${anteLabel(lvAnte(L)) ? `<small class="a-ante">${anteLabel(lvAnte(L))}</small>` : ''}</div></div>`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 6200);
  }

  // ---------------------------------------------------------------- 모달 / 토스트
  // 토스트: 동시에 최대 2개 (새로 오면 가장 오래된 것을 바로 지움) · 같은 문구가 연달아 오면 하나로 합쳐 시간만 연장
  const TOAST_MS = 1800;
  function armToast(el) {
    clearTimeout(el._hide);
    clearTimeout(el._drop);
    el.classList.remove('out');
    el._hide = setTimeout(() => el.classList.add('out'), TOAST_MS);
    el._drop = setTimeout(() => el.remove(), TOAST_MS + 350);
  }
  function toast(msg, kind) {
    const root = $('#toast-root');
    if (!root) return;
    const key = (kind || '') + '|' + msg;
    const all = $$('.toast', root);
    const last = all[all.length - 1];
    if (last && last.dataset.key === key) return armToast(last);
    all.slice(0, Math.max(0, all.length - 1)).forEach((x) => x.remove());
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.dataset.key = key;
    el.textContent = msg;
    root.appendChild(el);
    armToast(el);
  }
  function openModal(html, opts) {
    opts = opts || {};
    UI.modal = opts;
    $('#modal-root').innerHTML = `<div class="modal-back" data-action="${opts.locked ? 'noop' : 'modal-close'}"><div class="modal" role="dialog" aria-modal="true" data-action="noop">${html}</div></div>`;
    const f = $('#modal-root [autofocus]');
    if (f) setTimeout(() => { f.focus(); if (f.select) f.select(); }, 60);
  }
  function closeModal() {
    $('#modal-root').innerHTML = '';
    UI.modal = null;
    if (UI.resolve) { const r = UI.resolve; UI.resolve = null; UI.resolveValue = null; r(null); }
  }
  function confirmBox(o) {
    return new Promise((res) => {
      openModal(`<h3 class="m-title">${o.title}</h3>${o.body ? `<p class="m-body">${o.body}</p>` : ''}
        <div class="m-actions"><button class="btn" data-action="m-resolve" data-v="0">${o.cancel || T('common.cancel')}</button>
        <button class="btn ${o.danger ? 'btn-red' : 'btn-gold'}" data-action="m-resolve" data-v="1">${o.ok || T('common.ok')}</button></div>`);
      UI.resolve = res;
      UI.resolveValue = null;
    });
  }
  function promptNumber(o) {
    return new Promise((res) => {
      UI.preview = o.preview || null;
      openModal(`<h3 class="m-title">${o.title}</h3>${o.body ? `<p class="m-body">${o.body}</p>` : ''}
        <input class="input big-input" id="pn-input" type="number" inputmode="numeric" min="0" value="${o.value != null ? o.value : ''}" autofocus>
        ${o.quick ? `<div class="chips-row" style="justify-content:center">${o.quick.map((q) => `<button class="chip-opt" data-action="pn-quick" data-v="${q[1]}">${q[0]}</button>`).join('')}</div>` : ''}
        <p class="hint" id="pn-preview" style="text-align:center;margin-top:10px">${o.preview ? o.preview(Number(o.value)) : ''}</p>
        <div class="m-actions"><button class="btn" data-action="m-resolve" data-v="0">${T('common.cancel')}</button>
        <button class="btn btn-gold" data-action="m-resolve" data-v="1">${o.ok || T('common.ok')}</button></div>`);
      UI.resolve = res;
      UI.resolveValue = () => {
        const inp = $('#pn-input');
        const v = Math.round(Number(inp.value));
        if (inp.value === '' || !Number.isFinite(v) || v < (o.min != null ? o.min : 0)) { toast(T('toast.badNumber'), 'warn'); return undefined; }
        return v;
      };
    });
  }
  function promptText(o) {
    return new Promise((res) => {
      openModal(`<h3 class="m-title">${o.title}</h3>${o.body ? `<p class="m-body">${o.body}</p>` : ''}
        <input class="input" id="pt-input" maxlength="${o.max || 10}" value="${esc(o.value || '')}" autofocus style="margin-top:10px">
        <div class="m-actions"><button class="btn" data-action="m-resolve" data-v="0">${T('common.cancel')}</button>
        <button class="btn btn-gold" data-action="m-resolve" data-v="1">${T('common.ok')}</button></div>`);
      UI.resolve = res;
      UI.resolveValue = () => {
        const v = $('#pt-input').value.trim();
        if (!v) { toast(T('toast.needName'), 'warn'); return undefined; }
        return v;
      };
    });
  }

  // ---------------------------------------------------------------- 렌더링
  let resizeObs = null;
  function render() {
    const app = $('#app');
    const prevMain = $('.main', app);
    const scrollTop = prevMain ? prevMain.scrollTop : 0;
    const key = S.started ? S.screen : 'setup';
    if (!S.started) {
      app.innerHTML = `<div class="shell"><main class="main">${renderSetup()}</main></div>`;
    } else if (UI.focus) {
      app.innerHTML = renderFocus();
    } else {
      app.innerHTML = `<div class="shell">${renderNav()}<main class="main ${key === 'table' ? 'fixed' : ''}">${SCREENS[key]()}</main></div>`;
    }
    const main = $('.main', app);
    if (main && app.dataset.screen === key) main.scrollTop = scrollTop;
    app.dataset.screen = key;
    if (key === 'table') {
      layoutTable();
      const area = $('.table-area');
      if (window.ResizeObserver && area) {
        if (!resizeObs) resizeObs = new ResizeObserver(() => layoutTable());
        resizeObs.disconnect();
        resizeObs.observe(area);
      }
    }
    $$('.act-log').forEach((el) => { el.scrollLeft = el.scrollWidth; });
    updateClock();
  }
  function renderPanelOnly() {
    const panel = $('.panel');
    if (!panel) return render();
    panel.className = 'panel' + (UI.raiseOpen ? ' raise-open' : '');
    panel.innerHTML = renderPanel();
    $$('.act-log').forEach((el) => { el.scrollLeft = el.scrollWidth; });
    layoutTable();
  }

  function renderNav() {
    const items = [['clock', T(isT() ? 'nav.timer' : 'nav.status'), 'clock'], ['players', T('nav.settle'), 'trophy'], ['table', T('nav.table'), 'table'], ['settings', T('nav.settings'), 'settings']];
    return `<nav class="nav"><div class="nav-brand">♠</div>${items.map(([k, label, ic]) => `
      <button class="nav-item ${S.screen === k ? 'on' : ''}" data-action="nav" data-screen="${k}">
        <span class="ico-wrap">${icon(ic)}</span><span class="nav-label">${label}</span>
        ${k === 'table' && S.hand && S.screen !== 'table' ? '<span class="nav-dot"></span>' : ''}
      </button>`).join('')}</nav>`;
  }

  // ----- 공통 폼 조각
  const numField = (label, path, value, attrs) => `<div class="field"><label>${label}</label>
    <input class="input" type="number" inputmode="numeric" min="0" data-bind="${path}" data-num value="${value}" ${attrs || ''}></div>`;
  const toggleRow = (path, title, sub, checked, rerender) => `<label class="toggle-row">
    <div class="t-text"><div class="t-title">${title}</div>${sub ? `<div class="t-sub">${sub}</div>` : ''}</div>
    <span class="switch"><input type="checkbox" data-bind="${path}" ${rerender ? 'data-rerender' : ''} ${checked ? 'checked' : ''}><i></i></span></label>`;

  function renderBuyIn() {
    const g = S.game, t = isT();
    const lockCash = !t && S.started;
    return `<h2 class="sec-title">${T(t ? 'buyin.titleT' : 'buyin.titleC')}</h2>
      <div class="grid-2">
        ${numField(Wt('buyin.amount', { unit: unit() }), 'game.buyIn.won', g.buyIn.won, lockCash ? 'disabled' : '')}
        ${numField(T(t ? 'buyin.startChips' : 'buyin.chipsPer'), 'game.buyIn.chips', g.buyIn.chips, lockCash ? 'disabled' : '')}
      </div>
      <p class="hint" style="margin-top:8px" data-derived="ratio">${ratioText()}</p>
      ${lockCash ? `<p class="hint" style="margin-top:4px">${T('buyin.locked')}</p>` : ''}
      ${t ? `<div class="divider"></div>${rebuyAddonFields()}` : cashBuyinHint()}`;
  }
  const cashBuyinHint = () => `<p class="hint" style="margin-top:6px">${T('buyin.cashHint')}</p>`;
  // 토너먼트 리바이 · 애드온 설정 (설정 화면 · 시작 화면 공통)
  function rebuyAddonFields() {
    const g = S.game;
    return `${toggleRow('game.rebuy.on', T('rebuy.allow'), T('rebuy.allowSub'), g.rebuy.on, true)}
      ${g.rebuy.on ? `<div class="sub-fields grid-3">
        ${numField(Wt('rebuy.amount', { unit: unit() }), 'game.rebuy.won', g.rebuy.won)}
        ${numField(T('rebuy.chips'), 'game.rebuy.chips', g.rebuy.chips)}
        ${numField(T('rebuy.until'), 'game.rebuy.until', g.rebuy.until)}</div>` : ''}
      ${toggleRow('game.addon.on', T('addon.allow'), T('addon.allowSub'), g.addon.on, true)}
      ${g.addon.on ? `<div class="sub-fields grid-2">
        ${numField(Wt('addon.amount', { unit: unit() }), 'game.addon.won', g.addon.won)}
        ${numField(T('addon.chips'), 'game.addon.chips', g.addon.chips)}</div>` : ''}`;
  }
  // 리바이 기간 문구 (리바이 없음 / Lv 6까지 / 계속 가능 / 마감)
  function rebuyStatus() {
    const r = S.game.rebuy;
    return !r.on ? T('rebuy.none') : rebuyOpen() ? (r.until ? T('rebuy.untilLvShort', { n: r.until }) : T('rebuy.open')) : T('rebuy.closed');
  }
  // 시작 화면 ③ 칩 · 바이인: 시작 칩과 바이인만 기본으로 보이고, 리바이 · 애드온은 접어 둔다
  function renderSetupBuyIn() {
    const g = S.game, t = isT();
    const chipsField = numField(T(t ? 'buyin.startChips' : 'buyin.chipsPer'), 'game.buyIn.chips', g.buyIn.chips);
    const wonField = numField(Wt('buyin.amount', { unit: unit() }), 'game.buyIn.won', g.buyIn.won);
    const rbState = [g.rebuy.on ? T('rebuy.stateOn', { until: g.rebuy.until ? T('rebuy.untilLv', { n: g.rebuy.until }) : T('rebuy.always') }) : T('rebuy.none'), T(g.addon.on ? 'addon.yes' : 'addon.no')].join(' · ');
    return `<h2 class="sec-title"><span class="step-no">③</span> ${T('setup.step3')}</h2>
      <div class="grid-2">${t ? chipsField + wonField : wonField + chipsField}</div>
      <p class="hint" style="margin-top:8px" data-derived="ratio">${ratioText()}</p>
      ${t ? `<details class="rebuy-details" ${UI.rebuyOpen ? 'open' : ''}><summary>${T('rebuy.details')} <span class="rb-state">${rbState}</span></summary>
        <div class="rebuy-body">${rebuyAddonFields()}</div></details>` : cashBuyinHint()}`;
  }

  // 모든 줄의 시간이 같으면 그 값, 아니면 0
  const sameMin = (arr) => (arr.length && arr.every((l) => l.min === arr[0].min) ? arr[0].min : 0);
  function structSummary() {
    const L = levels();
    const first = L.find((l) => !l.brk) || { sb: 0, bb: 0 };
    return `<div class="struct-summary">
      <span>${T('struct.levels', { n: L.filter((l) => !l.brk).length })}</span>
      <span>${T('struct.breaks', { n: L.filter((l) => l.brk).length })}</span>
      <span>${T('struct.total', { v: fmtDur(sum(L, (l) => l.min)) })}</span>
      <span>${T('struct.start', { v: `${fmt(first.sb)} / ${fmt(first.bb)}` })}</span>
      ${anteOn() ? `<span>${T('struct.ante', { mode: T(S.game.anteMode === 'bb' ? 'ante.mode.bb' : 'ante.mode.all'), start: S.game.anteStart > 1 ? T('ante.fromLv', { n: S.game.anteStart }) : T('ante.fromStart') })}</span>` : ''}
      ${S.game.preset === 'custom' ? `<span class="tag gold">${T('struct.custom')}</span>` : ''}</div>`;
  }
  // 앤티 방식 고르기 (토너먼트 · 캐시 공통) — 안내 문구: 'ante.hint.bb' · 'ante.hint.all'
  function anteModeField() {
    const m = anteOn() ? S.game.anteMode : 'none';
    return `<div class="field" style="margin-top:14px"><span class="field-label">${T('ante.label')}</span>
        <div class="chips-row" style="margin-top:2px">${['none', 'bb', 'all'].map((v) => `<button class="chip-opt ${m === v ? 'on' : ''}" data-action="ante-mode" data-v="${v}">${T('ante.mode.' + v)}</button>`).join('')}</div>
        ${m !== 'none' ? `<p class="hint" style="margin-top:6px">${T('ante.hint.' + m)}</p>` : ''}</div>`;
  }
  // 프리셋 아래 '내 구조': 저장한 구조 칩(누르면 불러오기 · × 삭제) + 지금 구조 저장
  function templateField() {
    const cur = S.game.templateName;
    const chips = TPL.map((t) => `<span class="tpl-chip ${t.name === cur ? 'on' : ''}">
        <button class="tpl-load" data-action="tpl-load" data-id="${esc(t.id)}">${esc(t.name)}</button>
        <button class="tpl-del" data-action="tpl-del" data-id="${esc(t.id)}" aria-label="${T('tpl.deleteAria', { name: esc(t.name) })}">${icon('x')}</button></span>`).join('');
    return `<div class="field tpl-field"><span class="field-label">${T('tpl.label')}</span>
        <div class="tpl-row">${chips}<button class="tpl-add" data-action="tpl-save">${icon('plus')} ${T('tpl.saveCur')}</button></div>
        ${TPL.length ? '' : `<p class="hint" style="margin-top:6px">${T('tpl.hint')}</p>`}</div>`;
  }
  function renderStructure(inSettings) {
    const g = S.game;
    const presets = Object.keys(PRESETS).map((k) => `<button class="preset ${g.preset === k ? 'on' : ''}" data-action="preset" data-k="${k}"><b>${presetLabel(k)}</b><span>${presetDesc(k)}</span></button>`).join('');
    const editor = renderLevelEditor();
    const lvMin = sameMin(levels().filter((l) => !l.brk)), brkMin = sameMin(levels().filter((l) => l.brk));
    const hasBrk = levels().some((l) => l.brk);
    const LV_OPTS = [10, 12, 15, 20, 30], BRK_OPTS = [5, 10, 15, 20];
    const otherMin = lvMin && LV_OPTS.indexOf(lvMin) < 0;
    const timeHint = `<p class="hint" style="margin-top:6px">${T('struct.timeHint')}</p>`;
    return `<h2 class="sec-title">${inSettings ? T('struct.title') : setupBlindsTitle()}</h2>
      <div class="preset-grid">${presets}</div>
      ${templateField()}
      <div class="field" style="margin-top:14px"><span class="field-label">${T('struct.startBlinds')}</span>
        <div class="chips-row" style="margin-top:2px">${[[100, '50 / 100'], [200, '100 / 200'], [400, '200 / 400'], [600, '300 / 600'], [0, T('struct.autoBB')]].map(([v, t]) => `<button class="chip-opt ${(g.startBB || 0) === v ? 'on' : ''}" data-action="start-bb" data-v="${v}">${t}</button>`).join('')}</div>
        <p class="hint" style="margin-top:6px">${T('struct.startHint', { chips: fmt(g.buyIn.chips), bb: Math.round(g.buyIn.chips / ((levels().find((l) => !l.brk) || { bb: 1 }).bb)) })}</p></div>
      ${anteModeField()}
      ${anteOn() ? `<div class="field" style="margin-top:14px"><span class="field-label">${T('ante.startLabel')}</span>
        <div class="chips-row" style="margin-top:2px">${[1, 3, 5].map((v) => `<button class="chip-opt ${(g.anteStart || 1) === v ? 'on' : ''}" data-action="ante-start" data-v="${v}">${T('ante.startChip', { n: v })}</button>`).join('')}</div></div>` : ''}
      <div class="field" style="margin-top:14px"><span class="field-label">${T('struct.levelTime')}</span>
        <div class="chips-row" style="margin-top:2px">${LV_OPTS.map((v) => `<button class="chip-opt ${lvMin === v ? 'on' : ''}" data-action="lv-min" data-v="${v}">${mins(v)}</button>`).join('')}<button class="chip-opt ${otherMin ? 'on' : ''}" data-action="lv-min-custom">${customMinLabel(otherMin ? lvMin : 0)}</button></div>
        ${hasBrk ? '' : timeHint}</div>
      ${hasBrk ? `<div class="field" style="margin-top:14px"><span class="field-label">${T('struct.breakTime')}</span>
        <div class="chips-row" style="margin-top:2px">${BRK_OPTS.map((v) => `<button class="chip-opt ${brkMin === v ? 'on' : ''}" data-action="brk-min" data-v="${v}">${mins(v)}</button>`).join('')}</div>
        ${timeHint}</div>` : ''}
      <p class="hint" style="margin-top:8px">${T('struct.presetHint')}</p>
      ${structSummary()}
      ${inSettings ? editor : `<details class="struct-details" ${UI.structOpen ? 'open' : ''}><summary>${T('struct.details')}</summary>${editor}</details>`}`;
  }
  // '직접 입력' 칩 문구 (다른 시간이 적용돼 있으면 '직접 입력 · 25분')
  const customMinLabel = (m) => (m ? T('struct.customInputV', { v: mins(m) }) : T('struct.customInput'));
  function renderLevelEditor() {
    let no = 0;
    const hasAnte = anteOn();
    const rows = levels().map((l, i) => {
      const cur = S.started && i === S.clock.level ? 'cur' : '';
      const del = `<button class="lv-del" data-action="lv-del" data-i="${i}" aria-label="${T('common.delete')}">${icon('x')}</button>`;
      // SB/BB/앤티 는 쉼표로 보여주려고 text 입력칸 사용
      const num = (k) => (k === 'min'
        ? `<input class="input" type="number" inputmode="numeric" min="1" data-lv="${i}" data-k="${k}" value="${l[k]}">`
        : `<input class="input" type="text" inputmode="numeric" autocomplete="off" data-lv="${i}" data-k="${k}" value="${fmt(l[k])}">`);
      if (l.brk) return `<div class="lv-row brk ${cur}"><span class="lv-no lv-drag" data-i="${i}" aria-label="${T('lv.dragAria')}">${icon('grip')}</span><span class="brk-label">${icon('coffee')} <span class="brk-text">${T('lv.break')}</span></span>${num('min')}${del}</div>`;
      no++;
      return `<div class="lv-row ${cur}"><span class="lv-no">${no}</span>${num('sb')}${num('bb')}${hasAnte ? num('ante') : ''}${num('min')}${del}</div>`;
    }).join('');
    return `<div class="lv-table ${hasAnte ? 'has-ante' : ''}"><div class="lv-head"><span style="text-align:center">${T('lv.level')}</span><span>SB</span><span>BB</span>${hasAnte ? `<span>${T('lv.ante')}</span>` : ''}<span>${T('lv.min')}</span><span></span></div>${rows}</div>
      <div class="lv-tools">
        <button class="btn btn-sm" data-action="lv-add">${icon('plus')} ${T('lv.addLevel')}</button>
        <button class="btn btn-sm" data-action="lv-add-break">${icon('coffee')} ${T('lv.addBreak')}</button>
      </div>
      <p class="hint" style="margin-top:10px">${T('lv.dragHint')}</p>`;
  }
  function renderCashBlinds() {
    const c = S.game.cash;
    const opts = [[100, 200], [200, 400], [500, 1000], [1000, 2000]];
    return `<h2 class="sec-title">${S.started ? T('cash.blinds') : setupBlindsTitle()}</h2>
      <div class="grid-2">${numField(T('cash.sb'), 'game.cash.sb', c.sb)}${numField(T('cash.bb'), 'game.cash.bb', c.bb)}</div>
      <div class="chips-row">${opts.map(([s, b]) => `<button class="chip-opt ${c.sb === s && c.bb === b ? 'on' : ''}" data-action="cash-blinds" data-sb="${s}" data-bb="${b}">${fmt(s)} / ${fmt(b)}</button>`).join('')}</div>
      ${anteModeField()}
      ${anteOn() ? `<div class="grid-2" style="margin-top:4px">${numField(T(S.game.anteMode === 'bb' ? 'cash.anteBB' : 'cash.anteAll'), 'game.cash.ante', c.ante || 0)}</div>` : ''}
      ${S.started ? `<p class="hint" style="margin-top:10px">${T('cash.nextHandHint')}</p>` : ''}`;
  }

  // ----- 새 게임 설정
  const setupBlindsTitle = () => `<span class="step-no">②</span> ${T('setup.step2')}`;
  // 앱 구성 안내 (클릭 동작 없음): [아이콘, 제목 키, 설명 키]
  const SETUP_GUIDE = [['clock', 'nav.timer', 'guide.timer'], ['trophy', 'nav.settle', 'guide.settle'], ['table', 'nav.table', 'guide.table']];
  // 언어 버튼 (처음 화면 · 설정): 지금 언어 이름 표시, 누르면 언어 선택 창
  const langName = () => { const l = I18N.info(I18N.lang()); return l ? l.name : ''; };
  function renderSetup() {
    const g = S.game;
    const modeCard = (mode, ic, title, sub) => `<button class="mode-card ${g.mode === mode ? 'on' : ''}" data-action="set-mode" data-mode="${mode}">${icon(ic)}<b>${title}</b><span>${sub}</span></button>`;
    return `<div class="setup">
      <header class="setup-hero"><button class="lang-btn" data-action="lang-open" aria-label="${esc(T('lang.title'))}">${icon('globe')}<span>${esc(langName())}</span></button>
        <div class="logo-mark">♠</div><h1>${T('app.name')}</h1><p>${T('setup.tagline')}</p></header>
      <div class="setup-guide">${SETUP_GUIDE.map(([ic, title, sub]) => `<div class="guide-item">${icon(ic)}<b>${T(title)}</b><span>${T(sub)}</span></div>`).join('')}</div>
      <p class="setup-note">${T('setup.note')}</p>
      <section class="card">
        <h2 class="sec-title"><span class="step-no">①</span> ${T('setup.step1')}</h2>
        <div class="mode-pick">
          ${modeCard('tournament', 'trophy', T('mode.tournament'), T('setup.tournamentSub'))}
          ${modeCard('cash', 'chip', T('mode.cash'), T('setup.cashSub'))}
        </div>
        <div class="field"><label>${T('setup.gameName')}</label><input class="input" data-bind="game.name" value="${esc(g.name)}" placeholder="${esc(T('setup.gameNamePh'))}" maxlength="20"></div>
      </section>
      <section class="card" id="sec-blinds">${isT() ? renderStructure(false) : renderCashBlinds()}</section>
      <section class="card" id="sec-buyin">${renderSetupBuyIn()}</section>
      <div class="setup-footer"><div class="footer-row">
        <button class="btn btn-gold btn-lg" data-action="start-game">${icon('play')} ${T('setup.start')}</button></div></div>
    </div>`;
  }

  // ----- 타이머 / 현황 화면
  function tournamentStats() {
    if (!S.players.length) {
      const L = levels(), cur = S.clock.level;
      const total = L.filter((l) => !l.brk).length, brksLeft = L.slice(cur + 1).filter((l) => l.brk).length;
      return `
      <div class="stat"><div class="k">${T('stats.levelProgress')}</div><div class="v">${levelNo(cur)}<small>/ ${total}</small></div><div class="s">${T('stats.perLevel', { v: mins((L.find((l) => !l.brk) || { min: 0 }).min) })}</div></div>
      <div class="stat"><div class="k">${T('stats.breaksLeft')}</div><div class="v">${T('stats.breaksLeftV', { n: brksLeft })}</div><div class="s" data-clock="nextbreak"></div></div>
      <div class="stat wide"><div class="k">${T('stats.elapsed')}</div><div class="v" data-clock="elapsed">-</div></div>
      <button class="stat wide stat-cta" data-action="nav" data-screen="players"><div class="k">${icon('users')} ${T('stats.addPlayersCta')}</div><div class="s">${T('stats.addPlayersSub')}</div></button>`;
    }
    const alive = activePlayers();
    const chips = sum(alive, (p) => p.stack);
    const avg = alive.length ? chips / alive.length : 0;
    const bb = blindsAt(S.clock.level).bb || 1;
    return `
      <div class="stat"><div class="k">${T('stats.remaining')}</div><div class="v">${alive.length}<small>/ ${S.players.length}</small></div><div class="s">${T('stats.handNo', { no: S.handNo })}</div></div>
      <div class="stat"><div class="k">${T('stats.avgStack')}</div><div class="v">${fmt(avg)}</div><div class="s">${I18N.num(Number((avg / bb).toFixed(1)))} BB</div></div>
      <div class="stat"><div class="k">${Wt('stats.total')}</div><div class="v">${won(sum(S.players, (p) => p.invested))}</div><div class="s">${T('stats.totalChips', { v: fmt(chips) })}</div></div>
      <div class="stat"><div class="k">${T('stats.rebuyAddon')}</div><div class="v">${sum(S.players, (p) => p.rebuys)} · ${sum(S.players, (p) => p.addons)}</div><div class="s">${rebuyStatus()}</div></div>
      <div class="stat wide"><div class="k">${T('stats.elapsed')}</div><div class="v" data-clock="elapsed">-</div></div>`;
  }
  function levelList() {
    let no = 0;
    const cur = S.clock.level;
    return levels().map((l, i) => {
      if (!l.brk) no++;
      if (i < cur - 1) return '';
      const cls = i < cur ? 'past' : i === cur ? 'cur' : '';
      return `<button class="lv-item ${cls} ${l.brk ? 'brk' : ''}" data-action="clock-goto" data-i="${i}">
        <span class="n">${l.brk ? T('lv.break') : T('lv.short', { no })}</span>
        <span class="b">${l.brk ? T('clock.breakTimeLong') : fmt(l.sb) + ' / ' + fmt(l.bb) + anteTag(lvAnte(l))}</span>
        <span class="m">${mins(l.min)}</span></button>`;
    }).join('');
  }
  // 큰 남은 시간 숫자를 누르면 시작/일시정지 (▶ 버튼과 같은 동작)
  const clockAria = (c) => T(c.running ? 'clock.ariaPause' : 'clock.ariaStart');
  const tapHint = (c) => (c.running ? '' : `<div class="tap-hint">${T('clock.tapHint')}</div>`);
  function renderClockScreen() {
    if (!isT()) return renderCashStatus();
    const c = S.clock, L = curLevel(), nx = nextBlindLevel(), brk = !!L.brk, bl = blindsAt(c.level);
    return `<div class="clock-screen">
      <section class="clock-main ${brk ? 'is-break' : ''}">
        <div class="clock-top"><span class="game-name">${esc(S.game.name || T('mode.tournament'))}</span>
          <button class="btn btn-sm btn-ghost" data-action="focus-on">${icon('full')} <span class="btn-text">${T('clock.focus')}</span></button></div>
        ${!c.running ? `<div class="paused-badge">${T('clock.paused')}</div>` : ''}
        ${brk ? `<div class="break-ico">${icon('coffee')}</div>` : ''}
        <div class="lvl-label">${brk ? T('clock.breakLabel') : T('clock.levelN', { no: levelNo(c.level) })}</div>
        <div class="time ${c.running ? '' : 'paused'}" data-clock="time" data-action="clock-toggle" role="button" tabindex="0" aria-label="${clockAria(c)}">${fmtTime(clockRemain())}</div>
        ${tapHint(c)}
        <div class="progress"><i data-clock="bar"></i></div>
        ${brk
          ? `<div class="blinds-now"><small>${T('clock.blindsAfterBreak')}</small><b>${nx ? fmt(nx.sb) + ' / ' + fmt(nx.bb) : '-'}</b>${nx ? anteLine(lvAnte(nx)) : ''}</div>`
          : `<div class="blinds-now"><small>${T('clock.blinds')}</small><b>${fmt(bl.sb)} / ${fmt(bl.bb)}</b>${anteLine(lvAnte(bl))}</div>`}
        <div class="blinds-next">${brk ? '' : nx ? `${T('clock.next')} <b>${fmt(nx.sb)} / ${fmt(nx.bb)}</b>${anteTag(lvAnte(nx))} · ` : T('clock.lastLevel') + ' · '}<span data-clock="nextbreak"></span></div>
        <div class="clock-ctrls">
          <button class="round-btn" data-action="clock-level" data-d="-1" aria-label="${T('clock.prevLevel')}">${icon('prev')}</button>
          <button class="round-btn" data-action="clock-add" data-ms="-60000" aria-label="${T('clock.minusMinAria')}">${T('clock.minusMin')}</button>
          <button class="play-btn ${c.running ? 'running' : ''}" data-action="clock-toggle" aria-label="${T(c.running ? 'clock.pause' : 'clock.start')}">${icon(c.running ? 'pause' : 'play')}</button>
          <button class="round-btn" data-action="clock-add" data-ms="60000" aria-label="${T('clock.plusMinAria')}">${T('clock.plusMin')}</button>
          <button class="round-btn" data-action="clock-level" data-d="1" aria-label="${T('clock.nextLevel')}">${icon('next')}</button>
        </div>
      </section>
      <aside class="clock-side">
        <div class="stat-grid">${tournamentStats()}</div>
        <div class="card"><div class="card-title">${T('struct.title')} <button class="btn btn-sm btn-ghost" data-action="nav" data-screen="settings">${T('common.edit')}</button></div>
          <div class="lv-list">${levelList()}</div></div>
      </aside>
    </div>`;
  }
  function renderCashStatus() {
    const c = S.game.cash, alive = activePlayers();
    const rows = S.players.slice().sort((a, b) => cashNet(b) - cashNet(a)).map((p) => {
      const n = cashNet(p);
      return `<div class="result-row"><span class="avatar sm" style="--c:${p.color}">${esc(initial(p.name))}</span>
        <span class="rn">${esc(p.name)}<small>${p.status === 'out' ? T('player.left') : chipsTxt(p.stack)} · ${T('player.buyin', { v: won(p.invested) })}</small></span>
        <span class="rv ${n > 0 ? 'plus' : n < 0 ? 'minus' : ''}">${swon(n)}</span></div>`;
    }).join('');
    const playing = seated().filter((p) => p.status === 'in').length, away = seated().filter((p) => p.status === 'away').length;
    return `<div class="clock-screen">
      <section class="clock-main">
        <div class="clock-top"><span class="game-name">${esc(S.game.name || T('mode.cash'))}</span>
          <button class="btn btn-sm btn-ghost" data-action="focus-on">${icon('full')} <span class="btn-text">${T('clock.focus')}</span></button></div>
        <div class="lvl-label">${T('clock.cashGame')}</div>
        <div class="blinds-now"><small>${T('clock.blinds')}</small><b style="font-size:clamp(56px, min(15vw, 17vh), 150px)">${fmt(c.sb)} / ${fmt(c.bb)}</b>${anteLine(currentBlinds().ante)}</div>
        <div class="blinds-next" style="margin-top:12px">${T('stats.elapsed')}</div>
        <div class="time" style="font-size:clamp(48px, min(12vw, 13vh), 120px)" data-clock="elapsed"></div>
        <div class="clock-ctrls"><button class="btn btn-gold btn-lg" data-action="nav" data-screen="table">${icon('table')} ${T('cash.toTable')}</button></div>
      </section>
      <aside class="clock-side">
        <div class="stat-grid">
          <div class="stat"><div class="k">${T('cash.playing')}</div><div class="v">${T('common.peopleV', { n: playing })}</div><div class="s">${T('cash.awayCount', { n: away })}</div></div>
          <div class="stat"><div class="k">${T('cash.hands')}</div><div class="v">${S.handNo}</div><div class="s">${T('cash.handsSub')}</div></div>
          <div class="stat"><div class="k">${T('stats.totalBuyin')}</div><div class="v">${won(sum(S.players, (p) => p.invested))}</div><div class="s">${T('cash.topups', { n: sum(S.players, (p) => p.rebuys) })}</div></div>
          <div class="stat"><div class="k">${T('cash.tableChips')}</div><div class="v">${fmt(sum(alive, (p) => p.stack))}</div><div class="s">${ratioText().replace(/<[^>]+>/g, '')}</div></div>
        </div>
        <div class="card"><div class="card-title">${Wt('cash.netNow')}</div><div class="result-list" style="margin-top:0">${rows || `<div class="empty-note">${T('cash.noPlayers')}</div>`}</div></div>
      </aside>
    </div>`;
  }

  // ----- 테이블 화면
  // 행동 이름: 'act.fold' · 'act.check' · 'act.call' · 'act.bet' · 'act.raise' · 'act.sb' · 'act.bb' · 'act.ante' · 'act.return'
  const actLabel = (type) => T('act.' + type);
  const streetName = (i) => T('street.' + E.STREETS[i]);
  function lastAction(h, id) {
    for (let i = h.log.length - 1; i >= 0; i--) {
      const e = h.log[i];
      if (e.street !== h.street) break;
      if (e.id === id && e.type !== 'return' && e.type !== 'sb' && e.type !== 'bb' && e.type !== 'ante') return e;
    }
    return null;
  }
  function renderTopbar() {
    const no = S.hand ? S.hand.no : S.handNo + 1;
    let clock;
    if (isT()) {
      const L = curLevel(), bl = blindsAt(S.clock.level), run = S.clock.running;
      clock = `<button class="mini-clock ${run ? '' : 'paused'} ${L.brk ? 'brk' : ''}" data-action="clock-toggle" aria-label="${T(run ? 'clock.ariaPauseTimer' : 'clock.ariaStartTimer')}">
        <span class="mc-lv">${L.brk ? T('lv.break') : T('lv.short', { no: levelNo(S.clock.level) })}</span>
        <span class="mc-bl">${fmt(bl.sb)}/${fmt(bl.bb)}</span>${anteLabel(lvAnte(bl)) ? `<span class="mc-ante">${anteLabel(lvAnte(bl))}</span>` : ''}
        <span class="mc-time" data-clock="time">${fmtTime(clockRemain())}</span>
        <span class="mc-ico">${icon(run ? 'pause' : 'play')}</span></button>`;
    } else {
      clock = `<div class="mini-clock" style="padding-right:14px"><span class="mc-lv">${T('table.cash')}</span>
        <span class="mc-bl">${fmt(S.game.cash.sb)}/${fmt(S.game.cash.bb)}</span>${anteLabel(currentBlinds().ante) ? `<span class="mc-ante">${anteLabel(currentBlinds().ante)}</span>` : ''}<span class="mc-time" data-clock="elapsed"></span></div>`;
    }
    return `<div class="topbar">${clock}<span class="hand-no">${T('stats.handNo', { no })}</span>
      <button class="btn btn-icon sm btn-ghost" data-action="fullscreen" aria-label="${T('common.fullscreen')}">${icon('full')}</button></div>`;
  }
  function renderCenter() {
    const h = S.hand;
    // 아무도 앉지 않았으면 가운데에 안내
    const guide = !h && !seated().length ? `<div class="center-guide">${T('table.seatGuide')}</div>` : '';
    if (!h && isT() && curLevel().brk) {
      const nx = nextBlindLevel();
      return `<div class="table-center center-break"><div class="break-ico">${icon('coffee')}</div>
        <div class="pot-label">${T('clock.breakTime')}</div><div class="center-blinds" data-clock="time">${fmtTime(clockRemain())}</div>
        <div class="pot-sub">${nx ? T('clock.afterBreak', { blinds: blindsTxt(nx) }) : T('clock.onBreak')}</div>${guide}</div>`;
    }
    if (!h) {
      const bl = currentBlinds();
      return `<div class="table-center"><div class="center-logo">♠</div>
        <div class="pot-label">${T('clock.blinds')}</div><div class="center-blinds">${fmt(bl.sb)} / ${fmt(bl.bb)}</div>${anteLine(bl.ante)}${guide}</div>`;
    }
    const seats = Object.values(h.seats);
    const total = E.potTotal(h);   // 앤티 포함
    const streetBets = h.phase === 'betting' ? sum(seats, (s) => s.street) : 0;
    const dealt = [0, 3, 4, 5][h.street];
    const pots = h.phase === 'betting' ? E.computePots(h, true).pots : h.pots || [];
    const cards = [0, 1, 2, 3, 4].map((i) => `<span class="card-slot ${i < dealt ? 'dealt' : ''}" style="${i < UI.shownDealt ? 'animation:none' : ''}"></span>`).join('');
    UI.shownDealt = dealt;
    const pill = h.phase === 'showdown' ? `<span class="street-pill sd">${T('table.showdown')}</span>` : h.phase === 'done' ? `<span class="street-pill">${T('table.handOver')}</span>` : `<span class="street-pill">${streetName(h.street)}</span>`;
    return `<div class="table-center">${pill}
      <div class="board">${cards}</div>
      <div class="pot-label">${T('table.pot')}</div>
      <div class="pot-amount">${fmt(total)}</div>
      ${streetBets && total > streetBets ? `<div class="pot-sub">${T('table.potSplit', { mid: fmt(total - streetBets), bets: fmt(streetBets) })}</div>` : ''}
      ${pots.length > 1 ? `<div class="side-pots">${pots.map((p, i) => `<span class="side-pot">${i ? T('table.sideN', { i }) : T('table.main')} <b>${fmt(p.amount)}</b></span>`).join('')}</div>` : ''}
    </div>`;
  }
  function renderSeats() {
    const h = S.hand;
    const pre = h ? null : previewPositions();
    const sdPot = h && h.phase === 'showdown' ? h.pots[UI.activePot] : null;
    let bets = '';
    // 10개 고정 자리: n번 자리 = (n-1)번째 칸. 빈 자리는 핸드 전에만 눌러서 앉힐 수 있어요.
    const bySeat = {};
    seated().forEach((p) => { if (p.seat >= 1 && p.seat <= MAX_SEATS && !bySeat[p.seat]) bySeat[p.seat] = p; });
    const emptySeat = (n) => (h
      ? `<div class="seat empty locked" data-slot="${n - 1}" aria-hidden="true"><div class="seat-card"><span class="empty-no">${n}</span></div></div>`
      : `<button class="seat empty" data-action="seat-add" data-n="${n}" data-slot="${n - 1}" aria-label="${T('seat.sitAria', { s: n })}"><div class="seat-card"><span class="empty-no">${T('seat.emptyN', { s: n })}</span></div></button>`);
    const seatHtml = (p) => {
      const hs = h ? h.seats[p.id] : null;
      const cls = ['seat'];
      let stackTxt = fmt(hs ? hs.stack : p.stack), stackCls = '', label = '', labelCls = '';
      const isD = h ? h.dealerId === p.id : pre.d === p.id;
      const pos = h ? (h.sbId === p.id ? 'SB' : h.bbId === p.id ? 'BB' : '') : (pre.sb === p.id ? 'SB' : pre.bb === p.id ? 'BB' : '');
      if (!hs) {
        if (h || p.status !== 'in' || p.stack <= 0) {
          cls.push('idle');
          labelCls = 'idle';
          label = p.status === 'away' ? T('player.away') : p.stack <= 0 ? T('player.noChips') : T('seat.waiting');
        } else cls.push('btn-target');
      } else {
        if (hs.folded) { cls.push('folded'); label = actLabel('fold'); labelCls = 'fold'; }
        else if (hs.allIn && hs.stack === 0) { stackTxt = T('seat.allinBig'); stackCls = 'allin'; }
        if (h.phase === 'betting') {
          if (h.actorId === p.id) cls.push('acting');
          if (!hs.folded) {
            const e = lastAction(h, p.id);
            if (e) { label = e.allIn ? T('act.allin') : actLabel(e.type); labelCls = e.allIn ? 'allin' : e.type; }
          }
          if (hs.street > 0) bets += `<div class="bet" data-bet="${p.id}"><span class="chip-ico"></span>${fmt(hs.street)}</div>`;
        }
        if (sdPot && sdPot.eligible.indexOf(p.id) >= 0) {
          cls.push('pickable');
          if (h.sel[UI.activePot].indexOf(p.id) >= 0) cls.push('picked');
        }
        if (h.phase === 'done') {
          const d = h.final[p.id] - hs.start;
          stackTxt = fmt(h.final[p.id]);
          stackCls = '';
          if (d > 0) { cls.push('winner'); label = '+' + fmt(d); labelCls = 'win'; }
          else if (d < 0 && !hs.folded) { label = '−' + fmt(-d); labelCls = 'lose'; }
        }
      }
      return `<div class="${cls.join(' ')}" data-action="seat-tap" data-id="${p.id}" data-slot="${p.seat - 1}" style="--c:${p.color}">
        <div class="seat-card"><span class="avatar">${esc(initial(p.name))}</span>
          <div class="name">${esc(p.name)}</div><div class="stack ${stackCls}">${stackTxt}</div>
          ${label ? `<span class="act-label ${labelCls}">${label}</span>` : ''}</div>
        ${isD ? '<span class="dbtn">D</span>' : ''}${pos ? `<span class="pos-tag ${pos.toLowerCase()}">${pos}</span>` : ''}
      </div>`;
    };
    let html = '';
    for (let n = 1; n <= MAX_SEATS; n++) html += bySeat[n] ? seatHtml(bySeat[n]) : emptySeat(n);
    return html + bets;
  }
  function renderTableScreen() {
    return `<div class="table-screen">${renderTopbar()}
      <div class="table-area"><div class="felt"></div>${renderCenter()}${renderSeats()}</div>
      <div class="panel ${UI.raiseOpen ? 'raise-open' : ''}">${renderPanel()}</div></div>`;
  }

  // 경기장(스타디움) 모양 둘레를 따라 좌석을 같은 간격으로 배치 — 아래 가운데부터 시계방향
  function stadiumPoints(cx, cy, w, h, n) {
    const horiz = w >= h, r = (horiz ? h : w) / 2, L = Math.abs(w - h), PI = Math.PI;
    const P = 2 * L + 2 * PI * r;
    const at = (s) => {
      if (horiz) {
        if (s < L / 2) return [cx - s, cy + r];
        s -= L / 2;
        if (s < PI * r) { const a = PI / 2 + s / r; return [cx - L / 2 + r * Math.cos(a), cy + r * Math.sin(a)]; }
        s -= PI * r;
        if (s < L) return [cx - L / 2 + s, cy - r];
        s -= L;
        if (s < PI * r) { const a = -PI / 2 + s / r; return [cx + L / 2 + r * Math.cos(a), cy + r * Math.sin(a)]; }
        s -= PI * r;
        return [cx + L / 2 - s, cy + r];
      }
      const q = (PI * r) / 2;
      if (s < q) { const a = PI / 2 + s / r; return [cx + r * Math.cos(a), cy + L / 2 + r * Math.sin(a)]; }
      s -= q;
      if (s < L) return [cx - r, cy + L / 2 - s];
      s -= L;
      if (s < PI * r) { const a = PI + s / r; return [cx + r * Math.cos(a), cy - L / 2 + r * Math.sin(a)]; }
      s -= PI * r;
      if (s < L) return [cx + r, cy - L / 2 + s];
      s -= L;
      const a = s / r;
      return [cx + r * Math.cos(a), cy + L / 2 + r * Math.sin(a)];
    };
    const pts = [];
    for (let i = 0; i < n; i++) pts.push(at((i / n) * P));
    return pts;
  }
  function layoutTable() {
    const area = $('.table-area');
    if (!area) return;
    const W = area.clientWidth, H = area.clientHeight;
    if (!W || !H) return;
    const seats = $$('.seat', area);
    // 좌석 크기: 가장 큰 좌석 기준 (빈 자리와 앉은 자리 크기가 조금 달라도 테이블 크기가 흔들리지 않게)
    let sw = 0, sh = 0;
    seats.forEach((el) => { sw = Math.max(sw, el.offsetWidth); sh = Math.max(sh, el.offsetHeight); });
    sw = sw || 96;
    sh = sh || 70;
    const padX = sw / 2 + 14, padY = sh / 2 + 22;
    const pw = Math.max(80, W - padX * 2), ph = Math.max(80, H - padY * 2);
    const cx = W / 2, cy = H / 2;
    const felt = $('.felt', area);
    felt.style.cssText = `left:${cx - pw / 2}px;top:${cy - ph / 2}px;width:${pw}px;height:${ph}px`;
    // 자리 위치는 항상 10칸 고정 (n번 자리 = n-1번째 칸)
    const pts = stadiumPoints(cx, cy, pw, ph, MAX_SEATS);
    const pos = {};
    seats.forEach((el) => {
      const pt = pts[clamp(+el.dataset.slot || 0, 0, MAX_SEATS - 1)];
      el.style.left = pt[0] + 'px';
      el.style.top = pt[1] + 'px';
      el.classList.add('placed');
      if (el.dataset.id) pos[el.dataset.id] = pt;
    });
    const center = $('.table-center', area);
    if (center) center.style.width = Math.max(130, pw >= ph ? pw - sw * 1.7 : pw - sw * 1.75) + 'px';
    // 가운데 팟 표시 영역 (베팅 칩이 이 위로 올라가지 않게)
    let box = null;
    if (center) {
      // 가운데 영역 자체는 넓게 잡혀 있어서, 실제로 보이는 내용(카드 · 팟 글자)만 합쳐서 쓴다
      const a = area.getBoundingClientRect();
      Array.from(center.children).forEach((c) => {
        const r = c.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const b = { l: r.left - a.left - 2, t: r.top - a.top - 4, r: r.right - a.left + 2, b: r.bottom - a.top + 10 };
        box = box ? { l: Math.min(box.l, b.l), t: Math.min(box.t, b.t), r: Math.max(box.r, b.r), b: Math.max(box.b, b.b) } : b;
      });
    }
    const hitsBox = (x, y, bw, bh) => !!box && x + bw / 2 > box.l && x - bw / 2 < box.r && y + bh / 2 > box.t && y - bh / 2 < box.b;
    // 베팅 칩: 좌석에서 테이블 중심선 쪽으로, 좌석 카드와 겹치지 않을 만큼 띄운다
    const horiz = pw >= ph, half = Math.abs(pw - ph) / 2;
    const placedBets = [];
    $$('.bet', area).forEach((el) => {
      const p = pos[el.dataset.bet];
      if (!p) return;
      const bw = el.offsetWidth, bh = el.offsetHeight;
      const tx = horiz ? clamp(p[0], cx - half, cx + half) : cx;
      const ty = horiz ? cy : clamp(p[1], cy - half, cy + half);
      const dist = Math.hypot(tx - p[0], ty - p[1]) || 1;
      const ux = (tx - p[0]) / dist, uy = (ty - p[1]) / dist;
      const reach = Math.abs(ux) * (sw + bw) / 2 + Math.abs(uy) * (sh + bh) / 2 + (uy < 0 ? 18 : 0) + 8;
      const d = Math.min(dist * 0.85, reach);
      // 후보 자리: 기본(중심 쪽) → 좌석 카드 바로 위/아래. 좁은 화면(휴대폰 세로)에서
      // 팟 표시나 다른 칩과 겹치지 않는 첫 자리를 고른다.
      const ax = p[0] + ux * Math.max(0, (sw - bw) / 2);
      const toward = p[1] > cy ? -1 : 1;
      const vert = (vy) => [ax, p[1] + vy * ((sh + bh) / 2 + (vy < 0 ? 28 : 24))];
      const cands = [[p[0] + ux * d, p[1] + uy * d], vert(toward), vert(-toward)];
      const ok = ([x, y]) => !hitsBox(x, y, bw, bh)
        && x - bw / 2 >= 0 && x + bw / 2 <= W && y - bh / 2 >= 0 && y + bh / 2 <= H
        && !placedBets.some((q) => Math.abs(q[0] - x) < (q[2] + bw) / 2 + 2 && Math.abs(q[1] - y) < (q[3] + bh) / 2 + 2);
      const [x, y] = cands.find(ok) || cands[0];
      placedBets.push([x, y, bw, bh]);
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      el.classList.add('placed');
    });
  }

  // ----- 액션 패널
  function renderPanel() {
    const h = S.hand;
    if (!h) return renderPrePanel();
    if (h.phase === 'betting') return renderActPanel();
    if (h.phase === 'showdown') return renderShowdownPanel();
    return renderDonePanel();
  }
  function renderPrePanel() {
    const el = eligible();
    // '다음 핸드'를 실수로 눌렀을 때 칩 분배 전으로 돌아가는 버튼
    const revert = S.lastHand ? `<button class="btn btn-sm btn-ghost revert-btn" data-action="hand-revert">↶ ${T('pre.revert')}</button>` : '';
    if (el.length < 2) {
      const few = seated().length < 2;
      const waiting = S.players.filter((p) => !p.seat && p.status !== 'out').length;
      return `<div class="pre"><div class="pre-info"><div class="pre-title">${T(few ? 'pre.needTwoSeated' : 'pre.cannotStart')}</div>
        <div class="hint" style="margin-top:4px">${few ? T('pre.seatHint') + (waiting ? ' · ' + T('pre.waiting', { n: waiting }) : '') : T('pre.needChips')}</div>${revert}</div>
        <div class="pre-actions"><button class="btn btn-lg btn-ghost" data-action="nav" data-screen="players">${icon('trophy')} ${T('pre.toSettle')}</button></div></div>`;
    }
    const pos = previewPositions(), bl = currentBlinds();
    const nm = (id) => esc(player(id).name);
    return `<div class="pre">
      <div class="pre-info">
        <div class="pre-title">${T('pre.title', { no: S.handNo + 1, n: el.length })}</div>
        <div class="pre-pos">
          <span><i class="pos-chip d">D</i><b>${nm(pos.d)}</b></span>
          <span><i class="pos-chip sb">SB</i><b>${nm(pos.sb)}</b> ${fmt(bl.sb)}</span>
          <span><i class="pos-chip bb">BB</i><b>${nm(pos.bb)}</b> ${fmt(bl.bb)}${bl.ante > 0 && S.game.anteMode === 'bb' ? ` <span class="ante-tag">+ ${T('ante.bbTag', { v: fmt(bl.ante) })}</span>` : ''}</span>
          ${bl.ante > 0 && S.game.anteMode === 'all' ? `<span><i class="pos-chip ante">A</i>${T('pre.allAnte', { v: `<b>${fmt(bl.ante)}</b>` })}</span>` : ''}
        </div>
        <div class="hint" style="margin-top:6px">${T('pre.buttonHint')}</div>
        ${isT() && !S.clock.running ? `<div class="warn-line">● ${T('pre.timerStopped')}</div>` : ''}
        ${isT() && curLevel().brk ? `<div class="warn-line">● ${T('pre.onBreak')}</div>` : ''}
        ${revert}
      </div>
      <div class="pre-actions">
        <button class="btn btn-lg btn-ghost" data-action="random-button">${icon('shuffle')} ${T('pre.randomButton')}</button>
        <button class="btn btn-gold btn-lg" data-action="hand-start">${icon('play')} ${T('pre.startHand')}</button>
      </div></div>`;
  }
  function renderLog(h) {
    let out = '', st = -1;
    h.log.forEach((e) => {
      if (e.type === 'return') return;
      if ((e.type === 'sb' || e.type === 'bb') && !e.amount) return;   // 앤티로 올인해 블라인드를 못 낸 경우
      if (e.street !== st) { st = e.street; out += `<span class="log-street">${streetName(st)}</span>`; }
      const p = player(e.id);
      const lab = e.allIn && e.type !== 'sb' && e.type !== 'bb' ? T('act.allin') : actLabel(e.type);
      const amt = e.amount != null && e.type !== 'fold' && e.type !== 'check' ? ' ' + fmt(e.amount) : '';
      out += `<span class="log-item"><b>${esc(p ? p.name : '?')}</b> ${lab}${amt}</span>`;
    });
    return out;
  }
  function snapRaise(L, v, unit) {
    if (!Number.isFinite(v)) v = L.minTo;
    if (v >= L.maxTo) return L.maxTo;
    v = Math.round(v / unit) * unit;
    return clamp(v, L.minTo, L.maxTo);
  }
  function renderRaiseBox(h, L) {
    const pre = h.street === 0 && h.currentBet === h.bb;
    const quick = pre ? [['2.5BB', 'x2.5'], ['3BB', 'x3'], ['4BB', 'x4']] : [[T('raise.halfPot'), 'p0.5'], [T('raise.threeQuarterPot'), 'p0.75'], [T('raise.pot'), 'p1']];
    return `<div class="raise-top">
        <button class="step-btn" data-action="raise-step" data-d="-1" aria-label="${T('raise.less')}">${icon('minus')}</button>
        <div class="raise-amt"><small>${T(L.isBet ? 'raise.betTotal' : 'raise.raiseTotal')}</small>
          <input class="raise-input" type="text" inputmode="numeric" data-raise-input value="${fmt(UI.raiseTo)}"></div>
        <button class="step-btn" data-action="raise-step" data-d="1" aria-label="${T('raise.more')}">${icon('plus')}</button>
        <button class="step-btn raise-close" data-action="raise-close" aria-label="${T('common.close')}">${icon('x')}</button>
      </div>
      <input class="slider" type="range" min="${L.minTo}" max="${L.maxTo}" step="${h.unit}" value="${UI.raiseTo}" data-raise-slider aria-label="${T('raise.sliderAria')}">
      <div class="raise-quick"><button data-action="raise-set" data-v="min">${T('raise.min')}</button>${quick.map(([t, v]) => `<button data-action="raise-set" data-v="${v}">${t}</button>`).join('')}<button data-action="raise-set" data-v="max">${T('act.allin')}</button></div>`;
  }
  function renderActPanel() {
    const h = S.hand, L = E.legal(h), p = player(L.id);
    const key = h.no + ':' + h.log.length;
    if (UI.raiseKey !== key) { UI.raiseKey = key; UI.raiseTo = L.minTo; if (!wide()) UI.raiseOpen = false; }
    const verb = actLabel(L.isBet ? 'bet' : 'raise');
    const btns = [`<button class="act-btn act-fold" data-action="act" data-type="fold">${actLabel('fold')}</button>`];
    btns.push(L.canCheck
      ? `<button class="act-btn act-check" data-action="act" data-type="check">${actLabel('check')}</button>`
      : `<button class="act-btn act-call" data-action="act" data-type="call">${L.callIsAllIn ? T('act.callAllin') : actLabel('call')}<small>${fmt(L.callAmt)}</small></button>`);
    if (L.canRaise) {
      btns.push(`<button class="act-btn act-raise" data-action="raise-main">${UI.raiseOpen || wide() ? verb : verb + ' ›'}<small data-raise-label>${fmt(UI.raiseTo)}</small></button>`);
      btns.push(`<button class="act-btn act-allin" data-action="act" data-type="allin">${T('act.allin')}<small>${fmt(L.maxTo)}</small></button>`);
    }
    const gridCls = btns.length === 4 ? '' : btns.length === 3 ? 'three' : 'two';
    const na = L.callIsAllIn ? T('raise.naShort') : `${T('raise.naTitle')}<br><span class="hint">${T('raise.naSub')}</span>`;
    return `<div class="panel-act">
      <div class="act-side">
        <div class="actor"><span class="avatar" style="--c:${p.color}">${esc(initial(p.name))}</span>
          <div class="actor-body"><div class="actor-name"><b>${esc(p.name)}</b><span class="turn-tag">${T('act.turn')}</span></div>
          <div class="actor-pills"><span>${T('act.stack', { v: `<b>${fmt(L.stack)}</b>` })}</span><span class="${L.toCall ? 'need' : 'free'}">${L.toCall ? T('act.toCall', { v: `<b>${fmt(L.callAmt)}</b>` }) : T('act.canCheck')}</span><span>${T('act.pot', { v: `<b>${fmt(L.pot)}</b>` })}</span></div></div></div>
        <div class="act-log">${renderLog(h)}</div>
      </div>
      <div class="raise-box">${L.canRaise ? renderRaiseBox(h, L) : `<div class="raise-na">${na}</div>`}</div>
      <div class="act-main">
        <div class="act-grid ${gridCls}">${btns.join('')}</div>
        <div class="act-tools">
          <button class="btn btn-sm" data-action="undo" ${S.undo.length ? '' : 'disabled'}>${icon('undo')} ${T('common.undo')}</button>
          <button class="btn btn-sm btn-ghost" data-action="hand-cancel">${T('act.cancelHand')}</button>
        </div>
      </div></div>`;
  }
  const potName = (i) => (i === 0 ? T('table.mainPot') : T('table.sidePotN', { i }));
  function renderShowdownPanel() {
    const h = S.hand;
    const ready = h.sel.every((s) => s.length > 0);
    const nm = (id) => esc(player(id).name);
    const cards = h.pots.map((pot, i) => {
      const single = pot.eligible.length === 1, sel = h.sel[i];
      const note = single ? T('sd.single') : sel.length > 1 ? T('sd.split', { n: sel.length, v: fmt(pot.amount / sel.length) }) : sel.length ? T('sd.picked') : T('sd.pick');
      return `<div class="pot-card ${UI.activePot === i ? 'active' : ''} ${sel.length ? 'resolved' : ''}" data-action="pot-focus" data-i="${i}">
        <div class="pot-card-head"><span>${potName(i)} · ${T('common.people', { n: pot.eligible.length })}</span><b>${fmt(pot.amount)}</b></div>
        <div class="pot-elig">${pot.eligible.map((id) => `<button class="pchip ${sel.indexOf(id) >= 0 ? 'on' : ''}" data-action="toggle-winner" data-i="${i}" data-id="${id}" ${single ? 'disabled' : ''}>
          <span class="avatar" style="--c:${player(id).color}">${esc(initial(player(id).name))}</span>${nm(id)}</button>`).join('')}</div>
        <div class="pot-note">${note}</div></div>`;
    }).join('');
    const refunds = Object.keys(h.refunds || {}).map((id) => `${nm(id)} ${fmt(h.refunds[id])}`).join(', ');
    return `<div class="sd-head"><b>${T('table.showdown')}</b>
        <span class="hint">${h.pots.length > 1 ? T('sd.multi', { n: h.pots.length }) : T('sd.pickWinner')}</span>
        ${h.runout ? `<span class="tag gold">${T('sd.runout')}</span>` : ''}</div>
      <div class="pot-cards">${cards}</div>
      ${refunds ? `<p class="hint" style="margin-top:8px">${T('sd.refunds', { list: refunds })}</p>` : ''}
      <div class="sd-actions">
        <button class="btn btn-lg" data-action="undo" aria-label="${T('common.undo')}" ${S.undo.length ? '' : 'disabled'}>${icon('undo')}</button>
        <button class="btn btn-gold btn-lg" data-action="sd-confirm" ${ready ? '' : 'disabled'}>${icon('chip')} ${T('sd.confirm')}</button>
      </div>`;
  }
  function renderDonePanel() {
    const h = S.hand;
    const nm = (id) => esc(player(id).name);
    const pots = h.pots.map((pot, i) => `<div>${h.pots.length > 1 ? potName(i) : T('table.potWord')} <b>${fmt(pot.amount)}</b> → <b>${pot.winners.map(nm).join(', ')}</b>${pot.winners.length > 1 ? ` (${T('done.split')})` : ''}</div>`).join('');
    const deltas = h.ring.map((id) => ({ id, d: h.final[id] - h.seats[id].start })).filter((x) => x.d !== 0).sort((a, b) => b.d - a.d);
    return `<div class="done-head"><b>${T('done.title', { no: h.no })}</b>${h.uncontested ? `<span class="tag">${T('done.allFold')}</span>` : ''}</div>
      <div class="done-pots">${pots}</div>
      <div class="done-deltas">${deltas.map((x) => `<span class="delta-chip"><span class="avatar" style="--c:${player(x.id).color}">${esc(initial(player(x.id).name))}</span>${nm(x.id)} <b class="${x.d > 0 ? 'plus' : 'minus'}">${signed(x.d)}</b></span>`).join('')}</div>
      <div class="sd-actions">
        <button class="btn btn-lg" data-action="undo" aria-label="${T('common.undo')}">${icon('undo')}</button>
        <button class="btn btn-gold btn-lg" data-action="hand-next">${T('done.nextHand')} ${icon('next')}</button>
      </div>`;
  }

  // ----- 정산 화면
  // 캐시 게임 플레이어 카드
  function pcard(p) {
    const tags = [];
    if (inHand(p.id)) tags.push(`<span class="tag gold">${T('player.inHand')}</span>`);
    if (p.status === 'away') tags.push(`<span class="tag">${T('player.away')}</span>`);
    if (p.status === 'in' && p.stack <= 0) tags.push(`<span class="tag red">${T('player.noChips')}</span>`);
    const n = cashNet(p);
    const sub = T('player.buyin', { v: won(p.invested) }) + (p.rebuys ? ` (${T('player.topupsN', { n: p.rebuys })})` : '');
    const right = `<b>${p.status === 'out' ? T('player.left') : fmt(p.stack)}</b><small class="${n > 0 ? 'plus' : n < 0 ? 'minus' : ''}">${swon(n)}</small>`;
    return `<button class="pcard ${p.status === 'out' ? 'out' : ''}" data-action="player-sheet" data-id="${p.id}">
      <span class="seat-no">${p.seat || '–'}</span>
      <span class="avatar" style="--c:${p.color}">${esc(initial(p.name))}</span>
      <span class="pinfo"><span class="pname">${esc(p.name)} ${tags.join('')}</span><span class="psub">${sub}</span></span>
      <span class="pstack">${right}</span></button>`;
  }
  // 횟수 요약: "바이인 1 · 리엔트리 1 · 리바이 2 · 애드온 1"
  const countText = (p) => [T('count.buyin', { v: p.buyins || 0 }), p.reentries ? T('count.reentry', { v: p.reentries }) : '', p.rebuys ? T('count.rebuy', { v: p.rebuys }) : '', p.addons ? T('count.addon', { v: p.addons }) : ''].filter(Boolean).join(' · ');
  // 지난 판 멤버 중 지금 목록에 없는 이름
  function importCandidates() {
    const have = new Set(S.players.map((p) => String(p.name || '').trim()));
    return (S.lastNames || []).map((n) => String(n || '').trim()).filter((n, i, a) => n && !have.has(n) && a.indexOf(n) === i);
  }
  function settleHead() {
    return `<div class="page-head"><h1 class="page-title">${T('nav.settle')}</h1>
        <div class="row wrap head-btns">
          ${importCandidates().length ? `<button class="btn btn-ghost" data-action="import-open">${icon('users')} ${T('import.title')}</button>` : ''}
          ${seated().length >= 2 ? `<button class="btn btn-ghost" data-action="seat-shuffle">${icon('shuffle')} ${T('settle.shuffle')}</button>` : ''}
          <button class="btn btn-gold" data-action="add-player">${icon('plus')} ${T('settle.addPlayer')}</button></div></div>`;
  }
  // 시상 방식별 이름 · 수정 버튼 문구 · 안내 (사전: 'pay.mode.<방식>' · 'pay.edit.<방식>' · 'pay.note.<방식>')
  const payModeNote = (mode) => (mode === 'pct' ? Wt('pay.note.pct') : T('pay.note.' + mode));
  // 시상 방식 선택 칩 [비율 %][고정 금액][상품] — 누르면 그 방식 편집 상태로
  const payModeChips = (cur) => `<div class="chips-row pay-modes" role="group" aria-label="${T('pay.modeAria')}">${PAY_MODES.map((k) =>
    `<button class="chip-opt ${cur === k ? 'on' : ''}" data-action="pay-mode" data-v="${k}" aria-pressed="${cur === k}">${T('pay.mode.' + k)}</button>`).join('')}</div>`;
  // 고정 금액 합계가 상금 풀(총 포인트)보다 크면 안내 (저장은 막지 않음 · 참가자가 없어 풀이 0이면 생략)
  const fixedOverNote = (total, pool) => (pool > 0 && total > pool ? Wt('pay.over', { v: won(pool) }) : '');
  const placeTxt = (i) => T('pay.place', { place: i });   // '1등' · '1st'
  // 시상 카드 (보기 / 수정)
  function payoutCard() {
    const pool = prizePool(), pay = S.game.payout, mode = payMode();
    if (UI.payEdit) return payoutEditor(pool);
    const places = prizePlaces();
    const rows = places.map((pl, i) => {
      const head = `<div class="pay-row ${i === 0 ? 'first' : ''} ${pl.amount == null ? 'text' : ''}"><span class="pay-rk">${placeTxt(pl.place)}</span>`;
      if (pl.amount == null) return `${head}<b class="pay-prize">${esc(pl.label)}</b></div>`;
      return `${head}<span class="pay-pc">${pl.pct != null ? pl.pct + '%' : ''}</span><b class="pay-amt">${pl.label}</b></div>`;
    }).join('');
    const manual = mode !== 'pct' || !pay.auto;
    const warns = [];
    if (manual && S.players.length && places.length > S.players.length) warns.push(T('pay.tooManyPlaces', { places: places.length, n: S.players.length }));
    const total = mode === 'fixed' ? sum(places, (pl) => pl.amount) : 0;
    if (mode === 'fixed' && fixedOverNote(total, pool)) warns.push(T('pay.fixedOver', { total: won(total), over: fixedOverNote(total, pool) }));
    const note = mode === 'pct' ? T(pay.auto ? 'pay.autoNote' : 'pay.manualNote')
      : mode === 'fixed' ? `${payModeNote(mode)} · ${T('pay.sumV', { v: won(total) })}` : payModeNote(mode);
    return `<section class="card pay-card">
      <div class="card-title"><span class="ct-name">${icon('trophy')} ${T('pay.title')}</span><span class="row ct-tools">
        ${mode === 'pct' && !pay.auto ? `<button class="btn btn-sm btn-ghost" data-action="pay-auto">${T('pay.toAuto')}</button>` : ''}
        <button class="btn btn-sm" data-action="pay-edit">${T('pay.edit.' + mode)}</button></span></div>
      ${payModeChips(mode)}
      ${rows ? `<div class="pay-list">${rows}</div>` : `<div class="empty-note">${T('pay.empty')}</div>`}
      ${warns.map((w) => `<div class="warn-line">● ${w}</div>`).join('')}
      <p class="hint" style="margin-top:10px">${note} · ${Wt('pay.pool')} ${won(pool)}</p></section>`;
  }
  // 편집 시작 값: 저장된 설정이 있으면 그대로, 고정 금액 · 상품을 처음 고르면 기본 순위 수만큼 빈 칸
  function payDraftInit(mode) {
    const pay = S.game.payout || {};
    if (mode === 'fixed') return pay.fixed && pay.fixed.length ? pay.fixed.slice() : Array(defaultPlaces()).fill(0);
    if (mode === 'prize') return pay.prizes && pay.prizes.length ? pay.prizes.slice() : Array(defaultPlaces()).fill('');
    if (!pay.auto && pay.pcts && pay.pcts.length) return pay.pcts.slice();
    const cur = payoutPcts();
    return cur.length ? cur : [100];
  }
  const payDraft = () => (UI.payEdit ? UI.payEdit.d[UI.payEdit.mode] : null);
  // 수정 중인 시상 점검: 빈 순위가 없어야 저장 가능 (비율은 합계 100 도 필요, 고정 금액은 풀보다 많아도 안내만)
  function payDraftState(mode, d) {
    if (mode === 'fixed') {
      const total = sum(d, (x) => x);
      if (d.some((x) => !(x > 0))) return { total, ok: false, msg: `<span class="minus">${T('pay.emptyFixed')}</span>` };
      const over = fixedOverNote(total, prizePool());
      return { total, ok: true, msg: `${T('pay.sumV', { v: `<b>${won(total)}</b>` })}${over ? ` <span class="pay-over">· ${over}</span>` : ''}` };
    }
    if (mode === 'prize') {
      if (d.some((x) => !cleanPrize(x))) return { total: 0, ok: false, msg: `<span class="minus">${T('pay.emptyPrize')}</span>` };
      return { total: 0, ok: true, msg: T('pay.prizeCount', { n: d.length }) };
    }
    const total = sum(d, (x) => x);
    if (d.some((x) => !(x > 0))) return { total, ok: false, msg: `<span class="minus">${T('pay.emptyPct')}</span>` };
    if (!is100(total)) return { total, ok: false, msg: `<span class="minus">${T('pay.pctNot100', { v: `<b>${pctRound(total)}%</b>` })}</span>` };
    return { total, ok: true, msg: T('pay.sumV', { v: '<b>100%</b>' }) };
  }
  // 순위 한 줄 입력칸 (비율: 숫자 % · 고정 금액: 쉼표 표시 숫자 · 상품: 자유 문구)
  function payEditInput(mode, x, i) {
    const rk = placeTxt(i + 1);
    if (mode === 'fixed') return `<span class="pay-input"><input class="input" type="text" inputmode="numeric" autocomplete="off" maxlength="11" data-pay-i="${i}" value="${x > 0 ? fmt(x) : ''}" placeholder="${esc(T('pay.amountPh'))}" aria-label="${esc(T('pay.amountAria', { place: rk }))}"><i>${unit()}</i></span>`;
    if (mode === 'prize') return `<span class="pay-input text"><input class="input" type="text" autocomplete="off" maxlength="${PRIZE_LEN}" data-pay-i="${i}" value="${esc(x)}" placeholder="${esc(T('pay.prizePh'))}" aria-label="${esc(T('pay.prizeAria', { place: rk }))}"></span>`;
    return `<span class="pay-input"><input class="input" type="number" inputmode="decimal" min="0.1" max="100" step="0.1" data-pay-i="${i}" value="${x > 0 ? x : ''}" aria-label="${esc(T('pay.pctAria', { place: rk }))}"><i>%</i></span>`;
  }
  function payoutEditor(pool) {
    const mode = UI.payEdit.mode, d = payDraft(), st = payDraftState(mode, d), pay = S.game.payout;
    const amts = mode === 'pct' ? payoutAmounts(pool, d) : [];
    const rows = d.map((x, i) => `<div class="pay-edit-row ${mode === 'pct' ? '' : 'wide'}"><span class="pay-rk">${placeTxt(i + 1)}</span>
        ${payEditInput(mode, x, i)}
        ${mode === 'pct' ? `<b class="pay-amt" data-pay-amt="${i}">${won(amts[i])}</b>` : ''}</div>`).join('');
    // 다른 방식에서 비율로 바꾸는 중이거나 직접 정한 비율이면 '자동으로' 도 고를 수 있게
    const autoBtn = mode === 'pct' && (payMode() !== 'pct' || !pay.auto) ? `<button class="btn btn-sm btn-ghost" data-action="pay-auto">${T('pay.toAuto')}</button>` : '';
    return `<section class="card pay-card editing">
      <div class="card-title"><span class="ct-name">${icon('trophy')} ${T('pay.editTitle.' + mode)}</span>${autoBtn ? `<span class="row ct-tools">${autoBtn}</span>` : ''}</div>
      ${payModeChips(mode)}
      <p class="hint pay-mode-note">${payModeNote(mode)}</p>
      <div class="pay-list">${rows}</div>
      <div class="row wrap" style="margin-top:12px">
        <button class="btn btn-sm" data-action="pay-add" ${d.length >= PAY_MAX ? 'disabled' : ''}>${icon('plus')} ${T('pay.addPlace')}</button>
        <button class="btn btn-sm" data-action="pay-del" ${d.length <= 1 ? 'disabled' : ''}>${icon('minus')} ${T('pay.delPlace')}</button></div>
      <p class="pay-sum" data-pay-sum>${st.msg}</p>
      <div class="m-actions"><button class="btn" data-action="pay-cancel">${T('common.cancel')}</button><button class="btn btn-gold" data-action="pay-save" ${st.ok ? '' : 'disabled'}>${T('common.save')}</button></div></section>`;
  }
  // 플레이 중 한 줄: 이름(누르면 시트) + 빠른 버튼
  function liveRow(p, aliveCount) {
    const g = S.game, locked = inHand(p.id), dis = locked ? 'disabled' : '';
    const tags = [];
    if (locked) tags.push(`<span class="tag gold">${T('player.inHand')}</span>`);
    if (S.finished && aliveCount === 1) tags.push(`<span class="tag gold">${T('player.winner')}</span>`);
    else if (p.stack <= 0) tags.push(`<span class="tag red">${T('player.noChips')}</span>`);
    const btns = [];
    if (g.rebuy.on && rebuyOpen()) btns.push(`<button class="sbtn gold" data-action="s-rebuy" data-id="${p.id}" ${dis}>+${T('rebuy.word')}</button>`);
    if (g.addon.on) btns.push(`<button class="sbtn gold" data-action="s-addon" data-id="${p.id}" ${dis}>+${T('addon.word')}</button>`);
    if (aliveCount > 1) btns.push(`<button class="sbtn red" data-action="s-out" data-id="${p.id}" ${dis}>${T('player.bust')}</button>`);
    return `<div class="srow ${locked ? 'locked' : ''}">
      <button class="srow-main" data-action="player-sheet" data-id="${p.id}">
        <span class="seat-no">${p.seat || '–'}</span>
        <span class="avatar" style="--c:${p.color}">${esc(initial(p.name))}</span>
        <span class="pinfo"><span class="pname">${esc(p.name)} ${tags.join('')}</span><span class="psub">${countText(p)} · ${won(p.invested)}</span></span>
        <span class="srow-more" aria-hidden="true">›</span></button>
      ${btns.length ? `<div class="srow-acts">${btns.join('')}</div>` : ''}
      ${locked ? `<p class="srow-note">${T('player.lockedNote')}</p>` : ''}</div>`;
  }
  // 탈락 한 줄: 순위 · 이름 · 엔트리 횟수 · 시상 배지 (+ 리엔트리)
  function outRow(p, places) {
    const g = S.game, rk = rankOf(p), pl = places[rk - 1];
    const canRe = g.rebuy.on && rebuyOpen();
    return `<div class="srow out">
      <button class="srow-main" data-action="player-sheet" data-id="${p.id}">
        <span class="rank-no">${T('settle.rankNo', { place: rk })}</span>
        <span class="avatar sm" style="--c:${p.color}">${esc(initial(p.name))}</span>
        <span class="pinfo"><span class="pname">${esc(p.name)}</span><span class="psub">${T('player.entries', { n: entryOf(p) })} · ${won(p.invested)}</span></span>
        ${hasPrize(pl) ? `<span class="prize-badge ${pl.amount == null ? 'text' : ''}" title="${esc(pl.label)}"><small>${T('pay.badge')}</small><span class="pb-v">${esc(pl.label)}</span></span>` : ''}</button>
      ${canRe ? `<div class="srow-acts"><button class="sbtn gold" data-action="s-reenter" data-id="${p.id}">${T('reentry.word')} · ${won(g.buyIn.won)}</button></div>` : ''}</div>`;
  }
  // 엔트리 요약 "엔트리 12 (리엔트리 2)"
  const entrySummary = () => { const re = reentryCount(); return T('settle.entries', { v: entryCount() }) + (re ? ` (${T('count.reentry', { v: re })})` : ''); };
  // 게임이 끝났을 때 맨 위 결과 카드
  function resultCard() {
    const list = standings(), champ = list[0], places = prizePlaces();
    const rows = list.slice(0, Math.max(1, places.length)).map((p, i) => {
      const pl = places[i];
      const v = !hasPrize(pl) ? '–' : pl.amount == null ? esc(pl.label) : `${pl.label}${pl.pct != null ? `<small>${pl.pct}%</small>` : ''}`;
      return `<div class="result-row ${i === 0 ? 'first' : ''}"><span class="rk">${i + 1}</span>
        <span class="rn">${esc(p.name)}<small>${T('player.entries', { n: entryOf(p) })} · ${won(p.invested)}</small></span>
        <span class="rv ${pl && pl.amount == null ? 'text' : ''}">${v}</span></div>`;
    }).join('');
    return `<section class="card result-card">
      <div class="rc-head"><div class="trophy">${icon('trophy')}</div>
        <div class="rc-text"><div class="rc-k">${T('result.gameOver')}</div><h2 class="rc-title">${T('result.champ', { name: esc(champ.name) })}</h2>
        <p class="hint">${entrySummary()} · ${Wt('pay.pool')} ${won(prizePool())}</p></div></div>
      <div class="result-list">${rows}</div>
      <div class="rc-actions"><button class="btn" data-action="copy-result">${icon('copy')} ${T('result.copy')}</button>
        <button class="btn btn-gold" data-action="new-game">${T('result.newRound')}</button></div></section>`;
  }
  function renderPlayersT() {
    const g = S.game;
    const alive = S.players.filter((p) => p.status !== 'out').sort((a, b) => (a.seat || 99) - (b.seat || 99));
    const out = S.players.filter((p) => p.status === 'out').sort((a, b) => b.outSeq - a.outSeq);
    const places = prizePlaces(), mode = payMode(), re = reentryCount();
    const payTxt = mode === 'fixed' ? T('pay.mode.fixed') : mode === 'prize' ? T('pay.mode.prize') : T(g.payout.auto ? 'pay.auto' : 'pay.manual');
    const stats = `
      <div class="stat"><div class="k">${T('settle.entriesK')}</div><div class="v">${entryCount()}</div><div class="s">${re ? T('settle.reentryIncl', { v: re }) : T('settle.noReentry')}</div></div>
      <div class="stat"><div class="k">${T('stats.remaining')}</div><div class="v">${alive.length}<small>/ ${S.players.length}</small></div><div class="s">${rebuyStatus()}</div></div>
      <div class="stat"><div class="k">${Wt('pay.pool')}</div><div class="v">${won(prizePool())}</div><div class="s">${T('count.rebuy', { v: sum(S.players, (p) => p.rebuys || 0) })} · ${T('count.addon', { v: sum(S.players, (p) => p.addons || 0) })}</div></div>
      <div class="stat"><div class="k">${T('settle.paidPlaces')}</div><div class="v">${T('common.peopleV', { n: places.length })}</div><div class="s">${payTxt}</div></div>`;
    return `<div class="page settle">
      ${settleHead()}
      ${S.finished && alive.length === 1 ? resultCard() : ''}
      <div class="stat-row">${stats}</div>
      ${payoutCard()}
      <div class="section-label">${T('settle.playing', { n: alive.length })}</div>
      <div class="settle-list">${alive.map((p) => liveRow(p, alive.length)).join('') || `<div class="empty-note">${T('settle.emptyT')}</div>`}</div>
      ${out.length ? `<div class="section-label">${T('settle.busted', { n: out.length })}</div><div class="settle-list">${out.map((p) => outRow(p, places)).join('')}</div>` : ''}
      <p class="hint" style="margin-top:18px">${T('settle.hintT')}</p>
    </div>`;
  }
  // 캐시 손익 줄 (정산 화면 · 결과 창 공통)
  function cashRows() {
    return S.players.slice().sort((a, b) => cashNet(b) - cashNet(a)).map((p, i) => {
      const n = cashNet(p);
      return `<div class="result-row"><span class="rk">${i + 1}</span>
        <span class="rn">${esc(p.name)}<small>${T('player.buyin', { v: won(p.invested) })} → ${won(Math.round(cashValue(p)))}</small></span>
        <span class="rv ${n > 0 ? 'plus' : n < 0 ? 'minus' : ''}">${swon(n)}</span></div>`;
    }).join('');
  }
  const cashNetNote = () => Wt('cash.netNote') + ` (${chipValueText()})`;
  function renderPlayersC() {
    const alive = S.players.filter((p) => p.status !== 'out').sort((a, b) => (a.seat || 99) - (b.seat || 99));
    const out = S.players.filter((p) => p.status === 'out').sort((a, b) => b.outSeq - a.outSeq);
    const chips = sum(alive, (p) => p.stack);
    const stats = `<div class="stat"><div class="k">${T('settle.seated')}</div><div class="v">${seated().length}<small>/ ${MAX_SEATS}</small></div></div>
         <div class="stat"><div class="k">${T('cash.tableChips')}</div><div class="v">${fmt(chips)}</div></div>
         <div class="stat"><div class="k">${T('stats.totalBuyin')}</div><div class="v">${won(prizePool())}</div></div>
         <div class="stat"><div class="k">${T('settle.chipValue')}</div><div class="v" style="font-size:18px">${chipValueText()}</div></div>`;
    return `<div class="page settle">
      ${settleHead()}
      <div class="stat-row">${stats}</div>
      <section class="card">
        <div class="card-title"><span class="ct-name">${icon('chip')} ${Wt('cash.net')}</span>
          ${S.players.length ? `<button class="btn btn-sm" data-action="copy-result">${icon('copy')} ${T('result.copy')}</button>` : ''}</div>
        ${S.players.length ? `<div class="result-list">${cashRows()}</div>` : `<div class="empty-note">${T('settle.emptyC')}</div>`}
        <p class="hint" style="margin-top:10px">${cashNetNote()}.</p></section>
      <div class="section-label">${T('settle.playing', { n: alive.length })}</div>
      <div class="player-grid">${alive.map(pcard).join('') || `<div class="empty-note">${T('settle.noneplaying')}</div>`}</div>
      ${out.length ? `<div class="section-label">${T('settle.left', { n: out.length })}</div><div class="player-grid">${out.map(pcard).join('')}</div>` : ''}
      <p class="hint" style="margin-top:18px">${Wt('settle.hintC')}</p>
    </div>`;
  }
  const renderPlayers = () => (isT() ? renderPlayersT() : renderPlayersC());

  // ----- 결과 복사
  function resultText() {
    const head = T('copy.head', { app: T('app.name'), title: gameTitle() });
    if (!isT()) {
      const lines = [head, `${T('stats.totalBuyin')} ${won(prizePool())} · ${chipValueText()}`];
      S.players.slice().sort((a, b) => cashNet(b) - cashNet(a)).forEach((p) => {
        lines.push(`${p.name} ${swon(cashNet(p))} (${T('player.buyin', { v: won(p.invested) })} → ${won(Math.round(cashValue(p)))})`);
      });
      return lines.join('\n');
    }
    const list = standings(), places = prizePlaces();
    const lines = [head, `${entrySummary()} · ${T('copy.total', { v: won(prizePool()) })}`];
    const n = Math.min(list.length, Math.max(1, places.length));
    // 금액이면 "1위 민수 50,000P", 상품이면 "1위 민수 · 치킨 기프티콘"
    const prizeText = (pl) => (!hasPrize(pl) ? '' : pl.amount == null ? ' · ' + pl.label : ' ' + pl.label);
    list.slice(0, n).forEach((p, i) => lines.push(`${T('rank.n', { place: i + 1 })} ${p.name}${prizeText(places[i])}`));
    const rest = list.slice(n).map((p, i) => `${T('rank.n', { place: n + i + 1 })} ${p.name}`);
    if (rest.length) lines.push(T('copy.rest', { list: rest.join(', ') }));
    return lines.join('\n');
  }
  // 클립보드 API → 안 되면 textarea + execCommand('copy') → 그래도 안 되면 직접 복사할 수 있게 보여주기
  function copyByTextarea(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try { ta.setSelectionRange(0, text.length); } catch (e) { /* 미지원 */ }
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
  async function copyResult() {
    const text = resultText();
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); ok = true; }
    } catch (e) { ok = false; }
    if (!ok) ok = copyByTextarea(text);
    if (ok) return toast(T('copy.done'), 'ok');
    openModal(`<h3 class="m-title">${T('result.copy')}</h3><p class="m-body">${T('copy.manual')}</p>
      <textarea class="input copy-area" readonly>${esc(text)}</textarea>
      <div class="m-actions"><button class="btn" data-action="modal-close">${T('common.close')}</button></div>`);
  }

  // ----- 지난 판 멤버 불러오기
  function openImport() {
    const list = importCandidates();
    if (!list.length) return toast(T('import.none'));
    UI.importList = list;
    UI.importSel = list.map(() => true);
    openModal(`<h3 class="m-title">${T('import.title')}</h3>
      <p class="m-body">${T('import.body', { v: won(S.game.buyIn.won) })}</p>
      <div class="import-tools"><button class="btn btn-sm btn-ghost" data-action="import-all" data-import-all></button><span class="hint" data-import-count></span></div>
      <div class="import-chips">${list.map((name, i) => `<button class="pchip on" data-action="import-toggle" data-i="${i}" aria-pressed="true"><span class="avatar" style="--c:${COLORS[i % COLORS.length]}">${esc(initial(name))}</span>${esc(name)}</button>`).join('')}</div>
      <p class="hint" style="margin-top:10px" data-import-note></p>
      <div class="m-actions"><button class="btn" data-action="modal-close">${T('common.cancel')}</button><button class="btn btn-gold" data-action="import-save" data-import-save></button></div>`);
    updateImportUi();
  }
  function updateImportUi() {
    const n = UI.importSel.filter(Boolean).length, all = n === UI.importList.length, free = freeSeats().length;
    $$('[data-action="import-toggle"]').forEach((b) => { const on = !!UI.importSel[+b.dataset.i]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    const allBtn = $('[data-import-all]');
    if (allBtn) allBtn.textContent = T(all ? 'import.clearAll' : 'import.selectAll');
    const cnt = $('[data-import-count]');
    if (cnt) cnt.textContent = T('import.selected', { n });
    const note = $('[data-import-note]');
    if (note) note.textContent = n > free ? T('import.noSeatNote', { free, extra: n - free }) : '';
    const ok = $('[data-import-save]');
    if (ok) { ok.textContent = n ? T('import.addN', { n }) : T('common.add'); ok.disabled = !n; }
  }

  // ----- 언어 선택 (설정 화면 칩 · 처음 화면 버튼 → 창)
  // 'auto' + 사전이 있는 언어들 (각 언어 자기 이름으로)
  function langOptions() {
    const auto = I18N.info(I18N.resolve('auto', navLangs()));
    return [{ code: 'auto', name: T('lang.auto'), sub: auto ? auto.name : '' }].concat(I18N.available().map((l) => ({ code: l.code, name: l.name, sub: '' })));
  }
  const langPref = () => (S.prefs.lang && S.prefs.lang !== 'auto' && I18N.has(S.prefs.lang) ? S.prefs.lang : 'auto');
  const langChips = () => `<div class="chips-row lang-chips">${langOptions().map((o) =>
    `<button class="chip-opt ${langPref() === o.code ? 'on' : ''}" data-action="set-lang" data-v="${o.code}" ${o.code !== 'auto' ? `lang="${o.code}"` : ''}>${esc(o.name)}${o.sub ? ` <small>· ${esc(o.sub)}</small>` : ''}</button>`).join('')}</div>`;
  function openLangPicker() {
    openModal(`<h3 class="m-title">${icon('globe')} ${T('lang.title')}</h3>
      <div class="lang-list">${langOptions().map((o) => `<button class="lang-opt ${langPref() === o.code ? 'on' : ''}" data-action="set-lang" data-v="${o.code}" ${o.code !== 'auto' ? `lang="${o.code}"` : ''}><b>${esc(o.name)}</b>${o.sub ? `<span>${esc(o.sub)}</span>` : ''}</button>`).join('')}</div>
      <div class="m-actions"><button class="btn" data-action="modal-close">${T('common.close')}</button></div>`);
  }

  // ----- 설정 화면
  function renderSettings() {
    const g = S.game, t = isT();
    return `<div class="page narrow">
      <div class="page-head"><h1 class="page-title">${T('nav.settings')}</h1></div>
      <section class="card">
        <h2 class="sec-title">${T('settings.game')}</h2>
        <div class="field"><label>${T('settings.gameName')}</label><input class="input" data-bind="game.name" value="${esc(g.name)}" placeholder="${esc(modeName())}" maxlength="20"></div>
        <p class="hint" style="margin-top:10px">${T('settings.modeHint', { mode: `<b>${modeName()}</b>` })}</p>
      </section>
      <section class="card" id="sec-buyin">${renderBuyIn()}</section>
      <section class="card" id="sec-blinds">${t ? renderStructure(true) : renderCashBlinds()}</section>
      <section class="card">
        <h2 class="sec-title">${T('settings.alerts')}</h2>
        ${t ? toggleRow('prefs.sound', T('settings.sound'), T('settings.soundSub'), S.prefs.sound) : ''}
        ${toggleRow('prefs.vibrate', T('settings.vibrate'), T(t ? 'settings.vibrateSubT' : 'settings.vibrateSubC'), S.prefs.vibrate)}
        ${toggleRow('prefs.wake', T('settings.wake'), T('settings.wakeSub'), S.prefs.wake)}
        ${toggleRow('prefs.money', T('settings.money'), T('settings.moneySub'), S.prefs.money, true)}
        <div class="row wrap" style="margin-top:12px">
          ${t ? `<button class="btn btn-sm" data-action="test-sound">${icon('sound')} ${T('settings.testSound')}</button>` : ''}
          <button class="btn btn-sm" data-action="fullscreen">${icon('full')} ${T('common.fullscreen')}</button></div>
      </section>
      <section class="card">
        <h2 class="sec-title">${icon('globe')} ${T('lang.title')}</h2>
        ${langChips()}
      </section>
      <section class="card">
        <h2 class="sec-title">${T('settings.manage')}</h2>
        <div class="row wrap">
          <button class="btn" data-action="results">${icon('trophy')} ${t ? T('settings.standings') : Wt('settings.results')}</button>
          <button class="btn btn-danger-ghost" data-action="new-game">${T('settings.newGame')}</button></div>
        <p class="hint" style="margin-top:12px">${T('settings.autosave')}</p>
      </section>
      <section class="card app-info">
        <h2 class="sec-title">${T('settings.about')}</h2>
        <div class="info-row"><span>${T('settings.version')}</span><b>${APP_VERSION}</b></div>
        <div class="info-row"><span>${T('settings.author')}</span><b>${APP_AUTHOR}</b></div>
        <div class="info-row"><span>${T('settings.privacy')}</span><a class="info-link" href="${PRIVACY_URL}${I18N.lang() === 'ko' ? '' : '#en'}" target="_blank" rel="noopener">${T('settings.privacyLink')} ›</a></div>
        <p class="hint" style="margin-top:12px">${T('settings.disclaimer')}</p>
        <p class="copyright">© 2026 ${APP_AUTHOR}. All rights reserved.</p>
      </section>
    </div>`;
  }

  // 타이머만 크게 보여주는 화면 (메뉴·버튼 없이)
  function renderFocus() {
    const exit = `<button class="focus-exit" data-action="focus-off">${icon('x')} ${T('focus.exit')}</button>`;
    if (!isT()) {
      const c = S.game.cash;
      return `<div class="focus">${exit}
        <div class="f-level">${T('clock.cashGame')}</div>
        <div class="f-blinds">${fmt(c.sb)} / ${fmt(c.bb)}</div>${anteLine(currentBlinds().ante)}
        <div class="f-next">${T('stats.elapsed')}</div>
        <div class="f-time small" data-clock="elapsed"></div></div>`;
    }
    const c = S.clock, L = curLevel(), brk = !!L.brk, nx = nextBlindLevel(), bl = blindsAt(c.level);
    const alive = activePlayers(), chips = sum(alive, (p) => p.stack);
    return `<div class="focus ${brk ? 'is-break' : ''}">${exit}
      ${!c.running ? `<div class="paused-badge">${T('clock.paused')}</div>` : ''}
      <div class="f-level">${brk ? icon('coffee') + ' ' + T('clock.breakTime') : T('clock.levelN', { no: levelNo(c.level) })}</div>
      <div class="f-time time ${c.running ? '' : 'paused'}" data-clock="time" data-action="clock-toggle" role="button" tabindex="0" aria-label="${clockAria(c)}">${fmtTime(clockRemain())}</div>
      ${tapHint(c)}
      <div class="progress f-progress"><i data-clock="bar"></i></div>
      <div class="f-blinds">${brk ? (nx ? `<small>${T('focus.afterBreak')}</small> ` + fmt(nx.sb) + ' / ' + fmt(nx.bb) : T('clock.onBreak')) : fmt(bl.sb) + ' / ' + fmt(bl.bb)}</div>
      ${brk ? (nx ? anteLine(lvAnte(nx)) : '') : anteLine(lvAnte(bl))}
      <div class="f-next">${!brk && nx ? `${T('clock.next')} <b>${fmt(nx.sb)} / ${fmt(nx.bb)}</b>${anteTag(lvAnte(nx))} · ` : ''}<span data-clock="nextbreak"></span></div>
      ${S.players.length ? `<div class="f-stats"><span>${T('stats.remaining')} <b>${alive.length}/${S.players.length}</b></span><span>${T('stats.avgStack')} <b>${fmt(alive.length ? chips / alive.length : 0)}</b></span><span>${Wt('stats.total')} <b>${won(sum(S.players, (p) => p.invested))}</b></span></div>` : ''}
      <button class="f-play" data-action="clock-toggle" aria-label="${T(c.running ? 'clock.pause' : 'clock.start')}">${icon(c.running ? 'pause' : 'play')}</button>
    </div>`;
  }

  const SCREENS = { clock: renderClockScreen, table: renderTableScreen, players: renderPlayers, settings: renderSettings };

  // ---------------------------------------------------------------- 게임 동작
  function nextColor() {
    const used = new Set(S.players.filter((p) => p.status !== 'out').map((p) => p.color));
    return COLORS.find((c) => !used.has(c)) || COLORS[S.players.length % COLORS.length];
  }
  function makePlayer(name, seat, buyWon) {
    const g = S.game, w = buyWon != null ? buyWon : g.buyIn.won;
    return {
      id: uid(), name, seat,
      stack: isT() ? g.buyIn.chips : Math.round(w * chipRatio()),
      invested: w, buyins: 1, reentries: 0, rebuys: 0, addons: 0,
      status: 'in', color: nextColor(), outSeq: 0, cashout: 0
    };
  }
  // 게임 시작: 플레이어 없이 시작하고, 플레이어는 정산 · 팟 계산 탭에서 추가해요.
  function startGame() {
    const g = S.game;
    if (!(g.buyIn.won > 0 && g.buyIn.chips > 0)) return toast(Wt('toast.checkBuyinChips'), 'warn');
    if (isT() && !g.levels.some((l) => !l.brk && l.sb > 0 && l.bb > 0)) return toast(T('toast.needLevel'), 'warn');
    if (!isT() && !(g.cash.sb > 0 && g.cash.bb >= g.cash.sb)) return toast(T('toast.checkBlinds'), 'warn');
    S.players = [];
    S.started = true;
    S.startedAt = Date.now();
    S.screen = isT() ? 'clock' : 'table';   // 토너먼트 = 타이머, 캐시 = 팟 계산
    resetClock();
    Object.assign(S, { button: 1, handNo: 0, hand: null, undo: [], lastHand: null, outSeq: 0, finished: false });
    save();
    render();
    keepAwake();
    toast(T(isT() ? 'toast.startedT' : 'toast.startedC'), 'ok');
  }
  function startHand() {
    const el = eligible();
    if (el.length < 2) return toast(T('toast.needTwo'), 'warn');
    const bl = currentBlinds();
    if (!(bl.sb > 0 && bl.bb > 0)) return toast(T('toast.checkBlinds'), 'warn');
    const d = buttonPlayer();
    const withAnte = bl.ante > 0 && anteOn();
    S.hand = E.newHand({
      players: el.map((p) => ({ id: p.id, seat: p.seat, stack: p.stack })), dealerId: d.id, sb: bl.sb, bb: bl.bb, no: S.handNo + 1,
      ante: withAnte ? bl.ante : 0, anteMode: withAnte ? S.game.anteMode : 'none'
    });
    S.button = d.seat;
    S.undo = [];
    S.lastHand = null;   // 새 핸드를 시작하면 직전 핸드로는 돌아갈 수 없어요
    UI.raiseKey = '';
    UI.raiseOpen = false;
    UI.shownDealt = 0;
    if (S.hand.phase === 'showdown') initShowdown(S.hand);
    save();
    render();
    keepAwake();
  }
  function initShowdown(h) {
    h.sel = h.pots.map((p) => (p.eligible.length === 1 ? [p.eligible[0]] : []));
    h.touched = h.pots.map(() => false);
    UI.activePot = Math.max(0, h.pots.findIndex((p) => p.eligible.length > 1));
  }
  function doAct(type, amount) {
    const snap = JSON.stringify(S.hand);
    try {
      E.act(S.hand, type, amount);
    } catch (e) {
      S.hand = JSON.parse(snap);
      return toast(engineError(e), 'warn');
    }
    S.undo.push(snap);
    if (S.undo.length > 300) S.undo.shift();
    UI.raiseOpen = false;
    if (S.hand.phase === 'showdown') initShowdown(S.hand);
    save();
    render();
  }
  function toggleWinner(i, id) {
    const h = S.hand, pot = h.pots[i];
    if (!pot || pot.eligible.length === 1 || pot.eligible.indexOf(id) < 0) return;
    const sel = h.sel[i], k = sel.indexOf(id);
    if (k >= 0) sel.splice(k, 1); else sel.push(id);
    h.touched[i] = true;
    // 더 큰 팟을 이긴 사람이 다음 팟에도 참가했다면 그 팟도 이긴다 (같은 패이므로)
    for (let j = i + 1; j < h.pots.length; j++) {
      if (h.pots[j].eligible.length === 1 || h.touched[j]) continue;
      h.sel[j] = h.sel[j - 1].filter((x) => h.pots[j].eligible.indexOf(x) >= 0);
    }
    save();
    render();
  }
  function finishHand() {
    const h = S.hand;
    if (!h || h.phase !== 'done') return;
    // 칩을 반영하기 전 상태를 하나만 보관 → '직전 핸드 되돌리기'
    S.lastHand = {
      hand: JSON.stringify(h), undo: S.undo.slice(), players: JSON.stringify(S.players),
      button: S.button, handNo: S.handNo, outSeq: S.outSeq, finished: S.finished
    };
    h.ring.forEach((id) => { const p = player(id); if (p) p.stack = h.final[id]; });
    S.handNo = h.no;
    const dealer = player(h.dealerId);
    if (dealer && dealer.seat) S.button = (dealer.seat % MAX_SEATS) + 1;
    S.hand = null;
    S.undo = [];
    UI.raiseOpen = false;
    UI.shownDealt = 0;
    save();
    render();
    UI.bustQueue = h.ring.filter((id) => h.final[id] === 0).sort((a, b) => h.seats[a].start - h.seats[b].start);
    nextBust();
  }
  // 직전 핸드의 칩 분배 전(결과 화면)으로 되돌리기 — 그 뒤의 리바이 · 탈락 처리도 함께 취소
  async function revertHand() {
    if (!S.lastHand || S.hand) return;
    closeModal();
    if (!(await confirmBox({ title: T('confirm.revertTitle'), body: T('confirm.revertBody'), ok: T('common.undo') }))) return;
    const lh = S.lastHand;
    if (!lh || S.hand) return;
    S.players = JSON.parse(lh.players);
    Object.assign(S, { button: lh.button, handNo: lh.handNo, outSeq: lh.outSeq, finished: lh.finished });
    S.hand = JSON.parse(lh.hand);
    S.undo = (lh.undo || []).slice();
    S.lastHand = null;
    UI.bustQueue = [];
    closeModal();
    UI.raiseKey = '';
    UI.raiseOpen = false;
    UI.activePot = 0;
    UI.shownDealt = 5;
    save();
    render();
    toast(T('toast.reverted'), 'ok');
  }
  function eliminate(p) {
    p.status = 'out';
    p.seat = null;
    p.stack = 0;
    S.outSeq++;
    p.outSeq = S.outSeq;
    toast(T('toast.busted', { name: p.name, place: activePlayers().length + 1 }));
  }
  function addRebuy(p) {
    const r = S.game.rebuy;
    p.stack += r.chips;
    p.invested += r.won;
    p.rebuys++;
  }
  const rebuyToast = (p) => T('toast.rebuy', { name: p.name, chips: chipsTxt(S.game.rebuy.chips, '+' + fmt(S.game.rebuy.chips)) });
  const addonToast = (p) => T('toast.addon', { name: p.name, chips: chipsTxt(S.game.addon.chips, '+' + fmt(S.game.addon.chips)) });
  function addAddon(p) {
    const a = S.game.addon;
    p.stack += a.chips;
    p.invested += a.won;
    p.addons++;
  }
  // 리바이 / 애드온 1회 취소: 횟수 −1, 낸 금액만큼 빼고 칩도 그만큼 줄인다 (0 미만 금지)
  function undoBuy(p, kind) {
    const isRe = kind === 'rebuy', c = isRe ? S.game.rebuy : S.game.addon, key = isRe ? 'rebuys' : 'addons';
    if (!(p[key] > 0)) return false;
    p[key]--;
    p.invested = Math.max(0, p.invested - c.won);
    p.stack = Math.max(0, p.stack - c.chips);
    return true;
  }
  // 탈락한 사람 리엔트리: 바이인을 다시 내고 시작 칩으로 새 자리에 (자리가 다 찼으면 자리 없이)
  function reenter(p) {
    const g = S.game;
    p.reentries = (p.reentries || 0) + 1;
    p.invested += g.buyIn.won;
    p.stack = g.buyIn.chips;
    p.status = 'in';
    p.seat = bestFreeSeat();
    p.outSeq = 0;
    S.finished = false;
    save();
    render();
    toast(`${T('toast.reentered', { name: p.name })} · ${seatTxt(p.seat)}`, 'ok');
  }
  function addTopUp(p, w) {
    p.stack += Math.round(w * chipRatio());
    p.invested += w;
    p.rebuys++;
  }
  function cashLeave(p) {
    p.cashout = (p.cashout || 0) + p.stack / chipRatio();
    p.stack = 0;
    p.status = 'out';
    p.seat = null;
    S.outSeq++;
    p.outSeq = S.outSeq;
  }
  function nextBust() {
    const id = UI.bustQueue.shift();
    if (!id) return checkTournamentEnd();
    const p = player(id);
    if (!p || p.stack > 0) return nextBust();
    if (isT() && !rebuyOpen()) {
      eliminate(p);
      save();
      render();
      return nextBust();
    }
    showBustModal(p);
  }
  function showBustModal(p) {
    UI.sheetId = p.id;
    const g = S.game;
    const actions = isT()
      ? `<button class="btn btn-red" data-action="bust-out">${T('bust.out', { place: activePlayers().length })}</button>
         <button class="btn btn-gold" data-action="bust-rebuy">${T('rebuy.word')} ${won(g.rebuy.won)}</button>`
      : `<button class="btn" data-action="bust-away">${T('player.away')}</button>
         <button class="btn btn-danger-ghost" data-action="bust-leave">${T('bust.leave')}</button>
         <button class="btn btn-gold" data-action="bust-topup">${T('player.topup')}</button>`;
    openModal(`<div class="m-head"><span class="avatar lg" style="--c:${p.color}">${esc(initial(p.name))}</span>
      <div><div class="m-name">${esc(p.name)}</div><div class="m-sub">${T('bust.sub')}</div></div></div>
      <p class="m-body">${isT() ? T('bust.bodyT', { chips: chipsTxt(g.rebuy.chips) }) : Wt('bust.bodyC')}</p>
      <div class="m-actions">${actions}</div>`, { locked: true });
  }
  function checkTournamentEnd() {
    if (!isT() || S.finished) return;
    const alive = activePlayers();
    if (S.players.length >= 2 && alive.length === 1) {
      S.finished = true;
      save();
      render();
      if (S.prefs.sound) SND.level();
      openResults();
    }
  }
  function openResults() {
    const t = isT();
    let head, rows, canCopy = !!S.players.length;
    if (t) {
      const list = standings(), pool = prizePool();
      const champ = S.finished ? list[0] : null;
      const places = prizePlaces();
      const info = `${Wt('pay.pool')} ${won(pool)} · ${entrySummary()}`;
      head = champ
        ? `<div class="trophy">${icon('trophy')}</div><h3 class="m-title" style="text-align:center">${T('result.champ', { name: esc(champ.name) })}</h3>
           <p class="m-body" style="text-align:center">${info} · ${T('result.hands', { n: S.handNo })}</p>`
        : `<h3 class="m-title">${T('result.standings')}</h3><p class="m-body">${info} · ${T('result.byChips')}</p>`;
      // 시상액: 순위가 확정된 사람(탈락자 · 우승자)만 표시
      rows = list.map((p, i) => {
        const pl = (p.status === 'out' || champ) && hasPrize(places[i]) ? places[i] : null;
        return `<div class="result-row has-prize ${i === 0 && champ ? 'first' : ''}"><span class="rk">${i + 1}</span>
          <span class="rn">${esc(p.name)}<small>${p.status === 'out' ? T('player.busted') : chipsTxt(p.stack)}</small></span>
          <span class="rv">${won(p.invested)}<small>${T('player.entries', { n: entryOf(p) })}</small></span>
          <span class="rv prize ${pl ? '' : 'none'} ${pl && pl.amount == null ? 'text' : ''}">${pl ? esc(pl.label) : '–'}<small>${T('pay.badge')}</small></span></div>`;
      }).join('');
      canCopy = !!champ;
    } else {
      head = `<h3 class="m-title">${Wt('result.cashTitle')}</h3><p class="m-body">${cashNetNote()}.</p>`;
      rows = cashRows();
    }
    openModal(`${head}<div class="result-list">${rows}</div>
      <div class="m-actions"><button class="btn" data-action="modal-close">${T('common.close')}</button>
      ${canCopy ? `<button class="btn" data-action="copy-result">${icon('copy')} ${T('result.copy')}</button>` : ''}
      <button class="btn btn-gold" data-action="new-game">${T('result.newGame')}</button></div>`);
  }
  function openPlayerSheet(id) {
    const p = player(id);
    if (!p) return;
    UI.sheetId = id;
    const t = isT(), g = S.game, locked = inHand(id);
    const tile = (action, title, sub, cls, disabled) => `<button class="m-tile ${cls || ''}" data-action="${action}" ${disabled ? 'disabled' : ''}><b>${title}</b><span>${sub}</span></button>`;
    const tiles = [];
    // 리바이 · 애드온 1회 취소 (토너먼트, 횟수가 있을 때)
    const undoTiles = () => {
      if (!t) return;
      if (p.rebuys > 0) tiles.push(tile('p-rebuy-undo', T('sheet.undoRebuy'), `${T('sheet.countChange', { from: p.rebuys, to: p.rebuys - 1 })} · ${chipsTxt(g.rebuy.chips, '−' + fmt(g.rebuy.chips))}`, '', locked));
      if (p.addons > 0) tiles.push(tile('p-addon-undo', T('sheet.undoAddon'), `${T('sheet.countChange', { from: p.addons, to: p.addons - 1 })} · ${chipsTxt(g.addon.chips, '−' + fmt(g.addon.chips))}`, '', locked));
    };
    if (p.status !== 'out') {
      if (t) {
        if (g.rebuy.on) tiles.push(tile('p-rebuy', T('rebuy.word'), rebuyOpen() ? `${chipsTxt(g.rebuy.chips, '+' + fmt(g.rebuy.chips))} · ${won(g.rebuy.won)}` : T('toast.rebuyClosed'), 'gold', locked || !rebuyOpen()));
        if (g.addon.on) tiles.push(tile('p-addon', T('addon.word'), `${chipsTxt(g.addon.chips, '+' + fmt(g.addon.chips))} · ${won(g.addon.won)}`, 'gold', locked));
        undoTiles();
      } else tiles.push(tile('p-topup', T('player.topup'), T('sheet.topupSub'), 'gold', locked));
      tiles.push(tile('p-chips', T('sheet.editChips'), T('sheet.editChipsSub'), '', locked));
      tiles.push(tile('p-seat', T('sheet.moveSeat'), seatTxt(p.seat), '', locked));
      tiles.push(tile('p-rename', T('sheet.rename'), esc(p.name)));
      if (!t) tiles.push(tile('p-away', T(p.status === 'away' ? 'sheet.back' : 'player.away'), T(p.status === 'away' ? 'sheet.backSub' : 'sheet.awaySub'), '', locked));
      tiles.push(t ? tile('p-out', T('sheet.bust'), T('sheet.bustSub'), 'danger', locked) : tile('p-leave', Wt('sheet.leave'), T('sheet.leaveSub', { v: won(Math.round(p.stack / chipRatio())) }), 'danger', locked));
    } else {
      if (t && g.rebuy.on && rebuyOpen()) tiles.push(tile('p-reenter', T('reentry.word'), `${chipsTxt(g.buyIn.chips, '+' + fmt(g.buyIn.chips))} · ${won(g.buyIn.won)}`, 'gold'));
      tiles.push(tile('p-restore', T(t ? 'sheet.unbust' : 'sheet.rejoin'), T(t ? 'sheet.unbustSub' : 'sheet.rejoinSub')));
      undoTiles();
      tiles.push(tile('p-rename', T('sheet.rename'), esc(p.name)));
    }
    if (!locked) tiles.push(tile('p-delete', T('sheet.delete'), T('sheet.deleteSub'), 'danger'));
    const where = p.status === 'out' ? (t ? `${T('rank.n', { place: standings().indexOf(p) + 1 })} · ${T('player.busted')}` : T('player.left')) : p.seat ? `${seatTxt(p.seat)}${p.status === 'away' ? ' · ' + T('player.away') : ''}` : seatTxt(null);
    const sub = t ? `${where}<br>${countText(p)}` : where;
    const stackSub = t ? T('sheet.invested', { v: won(p.invested) }) : swon(cashNet(p));
    openModal(`<div class="m-head"><span class="avatar lg" style="--c:${p.color}">${esc(initial(p.name))}</span>
        <div><div class="m-name">${esc(p.name)}</div><div class="m-sub">${sub}</div></div>
        <div class="m-stack"><b>${fmt(p.stack)}</b><small>${stackSub}</small></div></div>
      ${locked ? `<p class="hint" style="margin-bottom:12px">${T('sheet.lockedNote')}</p>` : ''}
      <div class="m-grid">${tiles.join('')}</div>
      <div class="m-actions"><button class="btn" data-action="modal-close">${T('common.close')}</button></div>`);
  }
  function openSeatPicker(id) {
    const p = player(id);
    const btns = [];
    for (let n = 1; n <= MAX_SEATS; n++) {
      const o = seated().find((q) => q.seat === n);
      btns.push(`<button class="${p.seat === n ? 'cur' : ''} ${o && o !== p ? 'taken' : ''}" data-action="seat-pick" data-n="${n}">${n}<span>${o ? esc(o.name) : T('seat.empty')}</span></button>`);
    }
    openModal(`<h3 class="m-title">${T('sheet.moveSeat')}</h3><p class="m-body">${T('seat.pickBody', { name: esc(p.name) })}</p>
      <div class="seat-pick" style="margin-top:14px">${btns.join('')}</div>
      <div class="m-actions"><button class="btn" data-action="modal-close">${T('common.close')}</button></div>`);
  }
  // 새 플레이어 바이인 입력 (토너먼트: 바이인 1회 안내 / 캐시: 금액 입력) — 추가 · 앉히기 모달 공통
  function npBuyInFields() {
    const g = S.game;
    return isT()
      ? `<p class="hint">${T('player.buyin', { v: `<b>${won(g.buyIn.won)}</b>` })} → <b>${chipsTxt(g.buyIn.chips)}</b>${S.handNo > 0 ? ` (${T('np.late')})` : ''}</p>`
      : `<div class="field"><label>${Wt('buyin.amount', { unit: unit() })}</label><input class="input" id="np-won" type="number" inputmode="numeric" value="${g.buyIn.won}">
         <div class="chips-row">${[10000, 20000, 30000, 50000].map((v) => `<button class="chip-opt" data-action="np-won" data-v="${v}">${fmtMan(v)}</button>`).join('')}</div>
         <p class="hint" id="np-chips">→ ${chipsTxt(g.buyIn.won * chipRatio())}</p></div>`;
  }
  function openAddPlayer() {
    const free = freeSeats();
    // 자리가 다 차도 자리 없이 추가할 수 있어요 (10명 넘게 정산 가능)
    UI.npSeat = bestFreeSeat();
    const seatOpts = free.map((n) => `<button class="chip-opt ${n === UI.npSeat ? 'on' : ''}" data-action="np-seat" data-n="${n}">${T('np.seatN', { s: n })}</button>`).join('')
      + `<button class="chip-opt ${UI.npSeat == null ? 'on' : ''}" data-action="np-seat" data-n="0">${T('np.noSeat')}</button>`;
    openModal(`<h3 class="m-title">${T('np.title')}</h3>
      <div class="stack-v" style="margin-top:14px">
        <div class="field"><label>${T('np.name')}</label><input class="input" id="np-name" maxlength="10" placeholder="${esc(T('np.name'))}" autofocus></div>
        <div class="field"><label>${T('np.seat')}</label><div class="chips-row" style="margin-top:0">${seatOpts}</div>
          ${free.length ? '' : `<p class="hint" style="margin-top:6px">${T('np.full')}</p>`}</div>
        ${npBuyInFields()}
      </div>
      <div class="m-actions"><button class="btn" data-action="modal-close">${T('common.cancel')}</button><button class="btn btn-gold" data-action="np-save">${T('common.add')}</button></div>`);
  }
  // 팟 계산 화면에서 빈 자리를 눌렀을 때: 자리 없는 사람을 앉히거나 새 플레이어를 만들어 앉힌다
  function openSeatAdd(n) {
    UI.npSeat = n;
    const waiting = S.players.filter((p) => !p.seat && p.status !== 'out');
    const list = waiting.length ? `<div class="field"><span class="field-label">${T('np.waitingLabel')}</span>
        <div class="sit-list">${waiting.map((p) => `<button class="pchip" data-action="seat-sit" data-id="${p.id}"><span class="avatar" style="--c:${p.color}">${esc(initial(p.name))}</span>${esc(p.name)}</button>`).join('')}</div></div>
        <div class="or-line"><span>${T('np.orNew')}</span></div>` : '';
    openModal(`<h3 class="m-title">${T('seat.sitAria', { s: n })}</h3>
      <div class="stack-v" style="margin-top:14px">
        ${list}
        <div class="field"><label>${T('np.name')}</label><input class="input" id="np-name" maxlength="10" placeholder="${esc(T('np.newNamePh'))}" ${waiting.length ? '' : 'autofocus'}></div>
        ${npBuyInFields()}
      </div>
      <div class="m-actions"><button class="btn" data-action="modal-close">${T('common.cancel')}</button><button class="btn btn-gold" data-action="np-save">${T('np.sit')}</button></div>`);
  }
  async function editLevelsMinutes() {
    const firstLv = levels().find((l) => !l.brk);
    const v = await promptNumber({ title: T('prompt.levelMinTitle'), body: T('prompt.levelMinBody'), value: firstLv ? firstLv.min : 15, min: 1, quick: [10, 12, 15, 20].map((m) => [mins(m), m]), preview: (m) => (m > 0 ? T('stats.perLevel', { v: mins(m) }) : '') });
    if (!v) return;
    setTimes('levelMin', v);
  }
  // 레벨(levelMin) 또는 휴식(breakMin) 시간을 저장하고 구조 전체에 바로 반영 (프리셋은 그대로)
  function setTimes(key, v) {
    const c = S.clock, cur = curLevel(), oldMin = cur.min;
    S.game[key] = v;
    const brk = key === 'breakMin';
    levels().forEach((l) => { if (!!l.brk === brk) l.min = v; });
    if (!S.started) resetClock();
    else if (cur.min !== oldMin && !c.running && c.remain === oldMin * 60000) c.remain = cur.min * 60000;
    save();
    render();
  }

  // ---------------------------------------------------------------- 액션 (data-action)
  const ACTIONS = {
    noop() {},
    nav(d) { S.screen = d.screen; UI.raiseOpen = false; save(); render(); },
    fullscreen: toggleFullscreen,
    'focus-on'() {
      UI.focus = true;
      const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req && !document.fullscreenElement) { const r = req.call(el); if (r && r.catch) r.catch(() => {}); }
      render();
    },
    'focus-off'() {
      UI.focus = false;
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
      render();
    },
    'modal-close': closeModal,
    'm-resolve'(d) {
      const r = UI.resolve;
      let val = d.v === '1';
      if (val && UI.resolveValue) { val = UI.resolveValue(); if (val === undefined) return; }
      else if (!val && UI.resolveValue) val = null;
      UI.resolve = null;
      UI.resolveValue = null;
      closeModal();
      if (r) r(val);
    },
    'pn-quick'(d) {
      const inp = $('#pn-input');
      inp.value = d.v;
      if (UI.preview) $('#pn-preview').textContent = UI.preview(Number(d.v));
    },

    // 새 게임 설정
    'set-mode'(d) {
      const g = S.game;
      g.mode = d.mode;
      if (!isT() && anteOn() && !(g.cash.ante > 0)) g.cash.ante = anteFor(g.anteMode, g.cash.bb);
      resetClock();
      save();
      render();
    },
    'start-game': () => startGame(),
    async 'start-bb'(d) {
      const v = +d.v;
      if (S.started && !(await confirmBox({ title: T('confirm.startBBTitle'), body: T('confirm.startBBBody') }))) return;
      S.game.startBB = v;
      S.game.templateName = '';
      if (S.game.preset === 'custom') S.game.preset = 'standard';
      S.game.levels = applyAntes(applyTimes(buildLevels(S.game.preset, S.game.buyIn.chips, v)));
      if (!S.started) resetClock(); else S.clock.level = Math.min(S.clock.level, levels().length - 1);
      save();
      render();
    },
    async preset(d) {
      if (!PRESETS[d.k]) return;
      if (S.started && !(await confirmBox({ title: T('confirm.presetTitle', { name: presetLabel(d.k) }), body: T('confirm.presetBody') }))) return;
      S.game.preset = d.k;
      S.game.templateName = '';
      S.game.levelMin = 0; // 프리셋 레벨 시간 사용 (휴식 시간은 유지)
      S.game.levels = applyAntes(applyTimes(buildLevels(d.k, S.game.buyIn.chips, S.game.startBB)));
      if (!S.started) resetClock();
      else { S.clock.level = Math.min(S.clock.level, levels().length - 1); }
      save();
      render();
    },
    'cash-blinds'(d) {
      const c = S.game.cash, oldBB = c.bb;
      c.sb = +d.sb;
      c.bb = +d.bb;
      syncCashAnte(oldBB);
      save();
      render();
    },
    // 앤티 방식 (토너먼트: 구조 전체에 바로 반영 / 캐시: 앤티 금액 자동 채움)
    async 'ante-mode'(d) {
      const g = S.game, v = d.v === 'bb' || d.v === 'all' ? d.v : 'none';
      if (v === (anteOn() ? g.anteMode : 'none')) return;
      if (isT()) {
        if (S.started && !(await confirmBox({ title: T('confirm.anteModeTitle'), body: T('confirm.anteBody') }))) return;
        g.anteMode = v;
        applyAntes(levels());
      } else {
        const prev = anteOn() ? g.anteMode : 'none';
        g.anteMode = v;
        // 비어 있거나 이전 방식의 자동 금액 그대로면 새 방식에 맞게 채운다
        if (v !== 'none' && (!(g.cash.ante > 0) || g.cash.ante === anteFor(prev, g.cash.bb))) g.cash.ante = anteFor(v, g.cash.bb);
      }
      save();
      render();
    },
    async 'ante-start'(d) {
      const v = Math.max(1, +d.v || 1);
      if (v === (S.game.anteStart || 1)) return;
      if (S.started && !(await confirmBox({ title: T('confirm.anteStartTitle', { n: v }), body: T('confirm.anteBody') }))) return;
      S.game.anteStart = v;
      applyAntes(levels());
      save();
      render();
    },
    'lv-add'() {
      const L = levels();
      const last = L.slice().reverse().find((l) => !l.brk) || { sb: 50, bb: 100, min: 15 };
      const idx = LADDER.findIndex((x) => x[1] > last.bb);
      const [sb, bb] = idx >= 0 ? LADDER[idx] : [last.sb * 2, last.bb * 2];
      const no = L.filter((l) => !l.brk).length + 1;
      const ante = anteOn() && no >= (S.game.anteStart || 1) ? anteFor(S.game.anteMode, bb) : 0;
      L.push({ sb, bb, ante, min: S.game.levelMin > 0 ? S.game.levelMin : last.min });
      S.game.preset = 'custom';
      save();
      render();
    },
    'lv-add-break'() { levels().push({ brk: true, min: S.game.breakMin > 0 ? S.game.breakMin : 10 }); S.game.preset = 'custom'; save(); render(); },
    'lv-del'(d) {
      const L = levels(), i = +d.i;
      if (L.filter((l) => !l.brk).length <= 1 && !L[i].brk) return toast(T('toast.keepOneLevel'), 'warn');
      L.splice(i, 1);
      if (S.started) {
        if (S.clock.level > i) S.clock.level--;
        else if (S.clock.level === i) gotoLevel(Math.min(i, L.length - 1));
        S.clock.level = clamp(S.clock.level, 0, L.length - 1);
      } else resetClock();
      S.game.preset = 'custom';
      save();
      render();
    },
    'lv-min'(d) { setTimes('levelMin', +d.v); },
    'lv-min-custom': editLevelsMinutes,
    'brk-min'(d) { setTimes('breakMin', +d.v); },

    // 타이머
    'clock-toggle'() {
      if (!isT()) return;
      tap();
      const c = S.clock;
      if (c.running) {
        c.remain = Math.max(0, c.endsAt - Date.now());
        c.running = false;
      } else {
        if (c.remain <= 0) {
          if (c.level >= levels().length - 1) return toast(T('toast.lastLevel'), 'warn');
          gotoLevel(c.level + 1);
        }
        c.endsAt = Date.now() + c.remain;
        c.running = true;
        audio();
        keepAwake();
      }
      save();
      render();
    },
    'clock-level'(d) {
      const before = S.clock.level;
      gotoLevel(before + +d.d);
      if (S.clock.level === before) return;
      save();
      render();
      const L = curLevel();
      toast(L.brk ? T('clock.breakTimeLong') : `${T('clock.levelN', { no: levelNo(S.clock.level) })} · ${blindsTxt(L)}`);
    },
    'clock-add'(d) { setRemain(clamp(clockRemain() + +d.ms, 0, 6 * 3600000)); save(); updateClock(); },
    async 'clock-goto'(d) {
      const i = +d.i;
      if (i === S.clock.level) return;
      const L = levels()[i];
      if (!(await confirmBox({ title: T(L.brk ? 'confirm.gotoBreak' : 'confirm.gotoLevel', { no: levelNo(i) }), body: L.brk ? '' : T('confirm.gotoBody', { blinds: blindsTxt(L) }) }))) return;
      gotoLevel(i);
      save();
      render();
    },
    'test-sound'() {
      // 세 가지 알림음을 차례로 들려준다
      audio();
      SND.level(); vibrate([300, 120, 300]); toast('① ' + T('sound.level'));
      setTimeout(() => { SND.brk(); toast('② ' + T('sound.break')); }, 3000);
      setTimeout(() => { SND.resume(); toast('③ ' + T('sound.resume')); }, 6500);
    },

    // 테이블
    'hand-start'() { tap(); startHand(); },
    'random-button'() {
      const el = eligible();
      if (el.length < 2) return;
      S.button = el[Math.floor(Math.random() * el.length)].seat;
      save();
      render();
      toast(T('toast.dealer', { name: buttonPlayer().name }));
    },
    'seat-tap'(d) {
      const h = S.hand, p = player(d.id);
      if (!p) return;
      if (!h) {
        if (p.status === 'in' && p.stack > 0) { S.button = p.seat; save(); render(); }
        else openPlayerSheet(p.id);
        return;
      }
      if (h.phase === 'showdown') {
        const pot = h.pots[UI.activePot];
        if (pot && pot.eligible.indexOf(p.id) >= 0) toggleWinner(UI.activePot, p.id);
        return;
      }
      if (!h.seats[p.id]) openPlayerSheet(p.id);
    },
    act(d) { tap(); doAct(d.type); },
    'raise-main'() {
      if (!wide() && !UI.raiseOpen) { UI.raiseOpen = true; renderPanelOnly(); return; }
      tap();
      doAct('raise', UI.raiseTo);
    },
    'raise-close'() { UI.raiseOpen = false; renderPanelOnly(); },
    'raise-step'(d) {
      const h = S.hand;
      setRaise(UI.raiseTo + +d.d * h.bb);
    },
    'raise-set'(d) {
      const h = S.hand, L = E.legal(h), v = d.v;
      let x;
      if (v === 'min') x = L.minTo;
      else if (v === 'max') x = L.maxTo;
      else if (v[0] === 'x') x = h.bb * parseFloat(v.slice(1));
      else x = h.currentBet + parseFloat(v.slice(1)) * (L.pot + L.toCall);
      setRaise(x);
    },
    undo() {
      if (!S.undo.length) return;
      S.hand = JSON.parse(S.undo.pop());
      UI.raiseKey = '';
      UI.shownDealt = 5;
      save();
      render();
    },
    async 'hand-cancel'() {
      if (!(await confirmBox({ title: T('confirm.cancelHandTitle'), body: T('confirm.cancelHandBody'), ok: T('act.cancelHand'), danger: true }))) return;
      S.hand = null;
      S.undo = [];
      save();
      render();
    },
    'pot-focus'(d) { UI.activePot = +d.i; render(); },
    'toggle-winner'(d) { tap(); UI.activePot = +d.i; toggleWinner(+d.i, d.id); },
    'sd-confirm'() {
      tap();
      const snap = JSON.stringify(S.hand);
      try { E.settle(S.hand, S.hand.sel); } catch (e) { S.hand = JSON.parse(snap); return toast(engineError(e), 'warn'); }
      S.undo.push(snap);
      save();
      render();
    },
    'hand-next'() { tap(); finishHand(); },
    'hand-revert': revertHand,

    // 탈락 / 칩 소진
    'bust-out'() { const p = player(UI.sheetId); eliminate(p); closeModal(); save(); render(); nextBust(); },
    'bust-rebuy'() { const p = player(UI.sheetId); addRebuy(p); closeModal(); save(); render(); toast(rebuyToast(p), 'ok'); nextBust(); },
    'bust-away'() { const p = player(UI.sheetId); p.status = 'away'; closeModal(); save(); render(); nextBust(); },
    'bust-leave'() { const p = player(UI.sheetId); cashLeave(p); closeModal(); save(); render(); toast(T('toast.left', { name: p.name, v: swon(cashNet(p)) })); nextBust(); },
    async 'bust-topup'() {
      const p = player(UI.sheetId);
      closeModal();
      const w = await askTopUp(p);
      if (w) { addTopUp(p, w); save(); render(); toast(T('toast.topup', { name: p.name, v: won(w) }), 'ok'); nextBust(); }
      else showBustModal(p);
    },

    // 플레이어
    'player-sheet'(d) { openPlayerSheet(d.id); },
    'add-player': openAddPlayer,
    'np-seat'(d, el) { UI.npSeat = +d.n || null; $$('[data-action="np-seat"]').forEach((b) => b.classList.toggle('on', b === el)); },
    'np-won'(d) { const inp = $('#np-won'); inp.value = d.v; updateNpChips(); },
    'np-save'() {
      const name = $('#np-name').value.trim();
      if (!name) return toast(T('toast.needName'), 'warn');
      let w;
      if (!isT()) {
        w = Math.round(Number($('#np-won').value));
        if (!(w > 0)) return toast(Wt('toast.checkBuyin'), 'warn');
      }
      // 고른 자리가 그새 찼으면 자리 없이 추가 (seat null 허용)
      const seat = UI.npSeat && !seated().some((q) => q.seat === UI.npSeat) ? UI.npSeat : null;
      const p = makePlayer(name, seat, w);
      S.players.push(p);
      closeModal();
      save();
      render();
      toast(`${T('toast.added', { name })} · ${seatTxt(seat)}`, 'ok');
    },
    // 팟 계산: 빈 자리 누르기 (핸드 전에만)
    'seat-add'(d) {
      const n = +d.n;
      if (S.hand) return toast(T('toast.afterHandSeat'), 'warn');
      if (!(n >= 1 && n <= MAX_SEATS) || seated().some((q) => q.seat === n)) return render();
      tap();
      openSeatAdd(n);
    },
    'seat-sit'(d) {
      const p = player(d.id), n = UI.npSeat;
      if (!p || p.seat || p.status === 'out' || !n) return closeModal();
      if (S.hand) return toast(T('toast.afterHandSeat'), 'warn');
      if (seated().some((q) => q.seat === n)) { closeModal(); render(); return toast(T('toast.seatTaken'), 'warn'); }
      p.seat = n;
      closeModal();
      save();
      render();
      toast(`${p.name} · ${seatTxt(n)}`, 'ok');
    },
    async 'seat-shuffle'() {
      if (S.hand) return toast(T('toast.afterHandShuffle'), 'warn');
      const list = seated();
      if (list.length < 2) return;
      if (!(await confirmBox({ title: T('confirm.shuffleTitle'), body: T('confirm.shuffleBody') }))) return;
      if (S.hand) return;
      const seats = shuffle(spreadSeats(list.length));
      list.forEach((p, i) => { p.seat = seats[i]; });
      S.button = seats[Math.floor(Math.random() * seats.length)];
      save();
      render();
      toast(T('toast.shuffled'), 'ok');
    },
    'p-rebuy'() { const p = player(UI.sheetId); addRebuy(p); closeModal(); save(); render(); toast(rebuyToast(p), 'ok'); },
    'p-addon'() {
      const p = player(UI.sheetId);
      addAddon(p);
      closeModal();
      save();
      render();
      toast(addonToast(p), 'ok');
    },
    'p-rebuy-undo'() { sheetUndo('rebuy'); },
    'p-addon-undo'() { sheetUndo('addon'); },
    async 'p-topup'() {
      const p = player(UI.sheetId);
      closeModal();
      const w = await askTopUp(p);
      if (!w) return;
      addTopUp(p, w);
      save();
      render();
      toast(T('toast.topup', { name: p.name, v: won(w) }), 'ok');
    },
    async 'p-chips'() {
      const p = player(UI.sheetId);
      closeModal();
      const v = await promptNumber({ title: T('prompt.chipsTitle', { name: esc(p.name) }), body: T('prompt.chipsBody'), value: p.stack, preview: (x) => (Number.isFinite(x) ? chipsTxt(x - p.stack, signed(x - p.stack)) : '') });
      if (v == null) return;
      p.stack = v;
      save();
      render();
    },
    'p-seat'() { const id = UI.sheetId; closeModal(); openSeatPicker(id); },
    'seat-pick'(d) {
      const p = player(UI.sheetId), n = +d.n;
      const o = seated().find((q) => q.seat === n);
      if (o && o !== p) {
        if (!p.seat) return toast(T('toast.noSwapNoSeat'), 'warn');
        if (inHand(o.id)) return toast(T('toast.noSwapInHand'), 'warn');
        o.seat = p.seat;
      }
      p.seat = n;
      closeModal();
      save();
      render();
    },
    async 'p-rename'() {
      const p = player(UI.sheetId);
      closeModal();
      const v = await promptText({ title: T('sheet.rename'), value: p.name });
      if (!v) return;
      p.name = v;
      save();
      render();
    },
    'p-away'() { const p = player(UI.sheetId); p.status = p.status === 'away' ? 'in' : 'away'; closeModal(); save(); render(); },
    async 'p-out'() {
      const p = player(UI.sheetId);
      closeModal();
      if (!(await confirmBox({ title: T('confirm.bustTitle', { name: esc(p.name) }), body: T('confirm.bustBody', { place: activePlayers().length, chips: chipsTxt(p.stack) }), ok: T('player.bust'), danger: true }))) return;
      eliminate(p);
      save();
      render();
      checkTournamentEnd();
    },
    async 'p-leave'() {
      const p = player(UI.sheetId);
      closeModal();
      const value = Math.round(p.stack / chipRatio());
      if (!(await confirmBox({ title: `${esc(p.name)} · ${Wt('sheet.leave')}`, body: T('confirm.leaveBody', { chips: chipsTxt(p.stack), v: `<b>${won(value)}</b>`, total: won(p.invested), netLabel: Wt('cash.net'), net: `<b>${swon(Math.round((p.cashout || 0) + value - p.invested))}</b>` }), ok: T('bust.leave') }))) return;
      cashLeave(p);
      save();
      render();
    },
    // 시트의 리엔트리 (정산 화면 탈락 목록의 [리엔트리] 와 같은 동작)
    'p-reenter'() {
      const p = player(UI.sheetId);
      closeModal();
      if (!p || p.status !== 'out') return;
      reenter(p);
    },
    async 'p-restore'() {
      const p = player(UI.sheetId);
      closeModal();
      if (isT()) {
        const v = await promptNumber({ title: `${esc(p.name)} · ${T('sheet.unbust')}`, body: T('prompt.unbustBody'), value: S.game.buyIn.chips, min: 1 });
        if (!v) return;
        p.stack = v;
      } else {
        const w = await askTopUp(p);
        if (!w) return;
        addTopUp(p, w);
      }
      p.status = 'in';
      p.seat = bestFreeSeat();   // 자리가 다 찼으면 자리 없이 복귀
      p.outSeq = 0;
      S.finished = false;
      save();
      render();
      toast(`${T('toast.restored', { name: p.name })} · ${seatTxt(p.seat)}`, 'ok');
    },
    async 'p-delete'() {
      const p = player(UI.sheetId);
      closeModal();
      if (!(await confirmBox({ title: T('confirm.deleteTitle', { name: esc(p.name) }), body: T('confirm.deleteBody'), ok: T('common.delete'), danger: true }))) return;
      S.players = S.players.filter((x) => x !== p);
      save();
      render();
    },

    // 정산 화면: 빠른 버튼 (확인창 없이 바로 반영)
    's-rebuy'(d) {
      const p = player(d.id);
      if (!p || p.status === 'out') return render();
      if (inHand(p.id)) return toast(T('toast.afterHandRebuy'), 'warn');
      if (!S.game.rebuy.on || !rebuyOpen()) { render(); return toast(T('toast.rebuyClosed'), 'warn'); }
      tap();
      addRebuy(p);
      save();
      render();
      toast(rebuyToast(p), 'ok');
    },
    's-addon'(d) {
      const p = player(d.id);
      if (!p || p.status === 'out') return render();
      if (inHand(p.id)) return toast(T('toast.afterHandAddon'), 'warn');
      if (!S.game.addon.on) return render();
      tap();
      addAddon(p);
      save();
      render();
      toast(addonToast(p), 'ok');
    },
    's-out'(d) {
      const p = player(d.id);
      if (!p || p.status === 'out') return render();
      if (inHand(p.id)) return toast(T('toast.afterHandBust'), 'warn');
      if (activePlayers().length <= 1) return toast(T('toast.lastPlayer'), 'warn');
      tap();
      eliminate(p);   // 토스트 "OO 탈락 · N위"
      save();
      render();
      checkTournamentEnd();
    },
    's-reenter'(d) {
      const p = player(d.id);
      if (!p || p.status !== 'out') return render();
      if (!S.game.rebuy.on || !rebuyOpen()) { render(); return toast(T('toast.reentryClosed'), 'warn'); }
      tap();
      reenter(p);
    },
    // 시상 (UI.payEdit = { mode, d: { 방식: 수정 중인 목록 } } — 방식을 오가도 고친 내용은 저장 전까지 유지)
    'pay-edit'() {
      const mode = payMode();
      UI.payEdit = { mode, d: { [mode]: payDraftInit(mode) } };
      render();
    },
    'pay-mode'(d) {
      const mode = d.v;
      if (PAY_MODES.indexOf(mode) < 0) return;
      if (!UI.payEdit) UI.payEdit = { mode, d: {} };
      UI.payEdit.mode = mode;
      if (!UI.payEdit.d[mode]) UI.payEdit.d[mode] = payDraftInit(mode);
      render();
    },
    'pay-cancel'() { UI.payEdit = null; render(); },
    'pay-add'() {
      const d = payDraft();
      if (!d || d.length >= PAY_MAX) return;
      d.push(UI.payEdit.mode === 'prize' ? '' : 0);
      render();
      const inp = $(`[data-pay-i="${d.length - 1}"]`);
      if (inp) inp.focus();
    },
    'pay-del'() {
      const d = payDraft();
      if (!d || d.length <= 1) return;
      d.pop();
      render();
    },
    'pay-save'() {
      const d = payDraft();
      if (!d) return;
      const mode = UI.payEdit.mode, st = payDraftState(mode, d);
      if (!st.ok) return toast(mode === 'pct' && d.every((x) => x > 0) ? T('pay.need100') : T('pay.needAll.' + mode), 'warn');
      // 다른 방식의 설정은 그대로 두고 (다시 고르면 이어서 수정) 이번 방식만 바꾼다
      const cur = S.game.payout;
      if (mode === 'fixed') S.game.payout = Object.assign({}, cur, { mode, fixed: d.slice() });
      else if (mode === 'prize') S.game.payout = Object.assign({}, cur, { mode, prizes: d.map(cleanPrize) });
      else S.game.payout = Object.assign({}, cur, { mode, auto: false, pcts: d.slice() });
      UI.payEdit = null;
      save();
      render();
      toast(T('pay.saved.' + mode), 'ok');
    },
    'pay-auto'() {
      S.game.payout = Object.assign({}, S.game.payout, { mode: 'pct', auto: true, pcts: [] });
      UI.payEdit = null;
      save();
      render();
      toast(T('pay.autoToast'), 'ok');
    },
    'copy-result'() { copyResult(); },
    // 지난 판 멤버 불러오기
    'import-open': openImport,
    'import-toggle'(d) {
      const i = +d.i;
      if (!(i >= 0 && i < UI.importSel.length)) return;
      UI.importSel[i] = !UI.importSel[i];
      updateImportUi();
    },
    'import-all'() {
      const all = UI.importSel.every(Boolean);
      UI.importSel = UI.importList.map(() => !all);
      updateImportUi();
    },
    'import-save'() {
      const have = new Set(S.players.map((p) => String(p.name || '').trim()));
      const names = UI.importList.filter((n, i) => UI.importSel[i] && !have.has(n));
      if (!names.length) return closeModal();
      let noSeat = 0;
      // 자리는 bestFreeSeat() 로 한 명씩 차례대로 (다 차면 자리 없이)
      names.forEach((name) => {
        const seat = bestFreeSeat();
        if (!seat) noSeat++;
        S.players.push(makePlayer(name, seat));
      });
      UI.importList = [];
      UI.importSel = [];
      closeModal();
      save();
      render();
      toast(T('import.added', { n: names.length }) + (noSeat ? ' · ' + T('import.addedNoSeat', { n: noSeat }) : ''), 'ok');
    },
    // 내 블라인드 구조
    'tpl-save': saveTemplate,
    async 'tpl-load'(d) {
      const t = TPL.find((x) => x.id === d.id);
      if (!t) return;
      if (S.started && !(await confirmBox({ title: T('confirm.tplLoadTitle', { name: esc(t.name) }), body: T('confirm.keepLevel') }))) return;
      applyTemplate(t);
    },
    async 'tpl-del'(d) {
      const t = TPL.find((x) => x.id === d.id);
      if (!t) return;
      if (!(await confirmBox({ title: T('confirm.tplDelTitle', { name: esc(t.name) }), body: T('confirm.tplDelBody'), ok: T('common.delete'), danger: true }))) return;
      if (!saveTemplates(TPL.filter((x) => x.id !== t.id))) return;
      if (S.game.templateName === t.name) { S.game.templateName = ''; save(); }
      render();
    },

    // 언어
    'lang-open': openLangPicker,
    'set-lang'(d) {
      const v = d.v === 'auto' || I18N.has(d.v) ? d.v : 'auto';
      S.prefs.lang = v;
      save();
      applyLang();
      if (UI.modal) closeModal();
      render();
    },

    // 게임 관리
    results: openResults,
    async 'new-game'() {
      closeModal();
      if (!(await confirmBox({ title: T('confirm.newGameTitle'), body: T('confirm.newGameBody'), ok: T('result.newGame'), danger: true }))) return;
      // 직전 게임 플레이어 이름 (중복 제거 · 최대 30명). 플레이어 없이 한 판이면 예전 목록을 그대로 둔다.
      const names = Array.from(new Set(S.players.map((p) => String(p.name || '').trim()).filter(Boolean))).slice(0, 30);
      const keep = { game: S.game, prefs: S.prefs, lastNames: names.length ? names : (S.lastNames || []).slice(0, 30) };
      S = Object.assign(defaultState(), keep);
      UI.payEdit = null;
      resetClock();
      releaseWake();
      save();
      render();
    }
  };

  function askTopUp(p) {
    const base = S.game.buyIn.won;
    return promptNumber({
      title: `${esc(p.name)} · ${T('player.topup')}`, body: Wt('prompt.topupBody', { unit: unit() }), value: base, min: 1,
      quick: [[fmtMan(base), base], [fmtMan(base * 2), base * 2], [fmtMan(10000), 10000], [fmtMan(50000), 50000]].filter((q, i, a) => a.findIndex((x) => x[1] === q[1]) === i),
      preview: (w) => (w > 0 ? `→ ${chipsTxt(w * chipRatio())}` : ''), ok: T('prompt.buyinOk')
    });
  }
  // 플레이어 시트: 리바이 / 애드온 1회 취소
  function sheetUndo(kind) {
    const p = player(UI.sheetId);
    if (!p) return closeModal();
    if (inHand(p.id)) return toast(T('toast.afterHandUndo'), 'warn');
    closeModal();
    if (!undoBuy(p, kind)) return;
    save();
    render();
    toast(T(kind === 'rebuy' ? 'toast.rebuyUndone' : 'toast.addonUndone', { name: p.name }), 'ok');
  }
  // 지금 블라인드 구조를 '내 구조'로 저장 (같은 이름이면 덮어쓰기 확인, 20개가 차면 가장 오래된 것 삭제 확인)
  async function saveTemplate() {
    const g = S.game;
    let def = g.name || '';
    if (!def) { let n = TPL.length + 1; while (TPL.some((t) => t.name === T('tpl.defaultName', { no: n }))) n++; def = T('tpl.defaultName', { no: n }); }
    const name = await promptText({ title: T('tpl.saveCur'), body: T('tpl.saveBody'), value: def, max: 20 });
    if (!name) return;
    let list = TPL.slice();
    const same = list.find((t) => t.name === name);
    if (same) {
      if (!(await confirmBox({ title: T('confirm.overwriteTitle', { name: esc(name) }), body: T('confirm.overwriteBody'), ok: T('confirm.overwriteOk') }))) return;
    } else if (list.length >= TPL_MAX) {
      const oldest = list.reduce((a, b) => ((a.savedAt || 0) <= (b.savedAt || 0) ? a : b));
      if (!(await confirmBox({ title: T('confirm.tplMaxTitle', { n: TPL_MAX }), body: T('confirm.tplMaxBody', { name: esc(oldest.name) }), ok: T('confirm.tplMaxOk'), danger: true }))) return;
      list = list.filter((t) => t !== oldest);
    }
    const item = {
      id: same ? same.id : uid(), name, savedAt: Date.now(),
      data: {
        levels: JSON.parse(JSON.stringify(g.levels)), preset: g.preset, startBB: g.startBB, levelMin: g.levelMin,
        breakMin: g.breakMin, anteMode: g.anteMode, anteStart: g.anteStart, chips: g.buyIn.chips
      }
    };
    list = same ? list.map((t) => (t.id === same.id ? item : t)) : list.concat(item);
    if (!saveTemplates(list)) return;
    g.templateName = name;
    save();
    render();
    toast(T('tpl.saved', { name }), 'ok');
  }
  // '내 구조' 불러오기: 시작 전이면 시작 칩까지 복원하고 타이머를 처음으로, 시작 후엔 구조만 바꾸고 레벨 번호 유지
  function applyTemplate(t) {
    const g = S.game, x = t.data || {};
    const L = (x.levels || []).map(cleanLevel).filter(Boolean);   // 새 객체 = 깊은 복사
    if (!L.some((l) => !l.brk)) return toast(T('tpl.invalid'), 'warn');
    g.levels = L;
    if (PRESETS[x.preset] || x.preset === 'custom') g.preset = x.preset;
    ['startBB', 'levelMin', 'breakMin'].forEach((k) => { if (Number(x[k]) >= 0) g[k] = Math.round(Number(x[k])); });
    g.anteMode = x.anteMode === 'bb' || x.anteMode === 'all' ? x.anteMode : 'none';
    g.anteStart = Math.max(1, Math.round(Number(x.anteStart)) || 1);
    if (!S.started && x.chips > 0 && x.chips !== g.buyIn.chips) {
      // 리바이 · 애드온 칩이 시작 칩과 같았다면 같이 바꿔준다 (입력칸과 같은 규칙)
      const old = g.buyIn.chips;
      g.buyIn.chips = Math.round(x.chips);
      if (g.rebuy.chips === old) g.rebuy.chips = g.buyIn.chips;
      if (g.addon.chips === old) g.addon.chips = g.buyIn.chips;
    }
    g.templateName = t.name;
    if (!S.started) resetClock();
    else S.clock.level = clamp(S.clock.level, 0, levels().length - 1);
    save();
    render();
    toast(T('tpl.loaded', { name: t.name }), 'ok');
  }
  function updateNpChips() {
    const w = Number($('#np-won').value);
    $('#np-chips').textContent = w > 0 ? `→ ${chipsTxt(w * chipRatio())}` : '';
  }
  // 캐시: BB가 바뀌었을 때 앤티가 이전 BB 기준 자동 금액이면 새 BB에 맞춰 바꾼다
  function syncCashAnte(oldBB) {
    const g = S.game, c = g.cash;
    if (!anteOn() || c.bb === oldBB || c.ante !== anteFor(g.anteMode, oldBB)) return;
    c.ante = anteFor(g.anteMode, c.bb);
    $$('[data-bind="game.cash.ante"]').forEach((el) => { el.value = c.ante; });
  }
  function setRaise(v) {
    const h = S.hand, L = h && E.legal(h);
    if (!L || !L.canRaise) return;
    UI.raiseTo = snapRaise(L, Number(v), h.unit);
    $$('[data-raise-label]').forEach((el) => { el.textContent = fmt(UI.raiseTo); });
    const inp = $('[data-raise-input]');
    if (inp) inp.value = fmt(UI.raiseTo);
    const sl = $('[data-raise-slider]');
    if (sl) sl.value = UI.raiseTo;
  }

  // ---------------------------------------------------------------- 입력 바인딩
  function onBind(t) {
    const path = t.dataset.bind;
    let v;
    if (t.type === 'checkbox') v = t.checked;
    else if ('num' in t.dataset) {
      v = Math.round(Number(t.value));
      if (t.value === '' || !Number.isFinite(v) || v < 0) { t.value = getPath(S, path); return toast(T('toast.badNumber'), 'warn'); }
    } else v = t.value.trim();
    const old = getPath(S, path);
    const oldCashBB = S.game.cash.bb;
    setPath(S, path, v);
    const g = S.game;
    const sync = (p) => $$(`[data-bind="${p}"]`).forEach((el) => { el.value = getPath(S, p); });
    if (!S.started) {
      // 리바이/애드온 금액이 바이인과 같았다면 같이 바꿔준다
      if (path === 'game.buyIn.won') {
        if (g.rebuy.won === old) { g.rebuy.won = v; sync('game.rebuy.won'); }
        if (g.addon.won === old) { g.addon.won = v; sync('game.addon.won'); }
      }
      if (path === 'game.buyIn.chips') {
        if (g.rebuy.chips === old) { g.rebuy.chips = v; sync('game.rebuy.chips'); }
        if (g.addon.chips === old) { g.addon.chips = v; sync('game.addon.chips'); }
        if (g.preset !== 'custom' && v > 0) {
          g.levels = applyAntes(applyTimes(buildLevels(g.preset, v, g.startBB)));
          resetClock();
          const sec = $('#sec-blinds');
          if (sec && isT()) sec.innerHTML = renderStructure(false);
        }
      }
    }
    if (path === 'game.cash.sb' && v > 0) { g.cash.bb = v * 2; sync('game.cash.bb'); }
    if (path === 'game.cash.sb' || path === 'game.cash.bb') syncCashAnte(oldCashBB);
    if (path.indexOf('game.cash') === 0) {
      $$('[data-action="cash-blinds"]').forEach((b) => b.classList.toggle('on', +b.dataset.sb === g.cash.sb && +b.dataset.bb === g.cash.bb));
    }
    if (path.indexOf('game.buyIn') === 0) $$('[data-derived="ratio"]').forEach((el) => { el.innerHTML = ratioText(); });
    if (path === 'prefs.wake') { if (v) keepAwake(); else releaseWake(); }
    save();
    if ('rerender' in t.dataset) render();
  }
  // 시상 입력: 다시 그리지 않고 금액 · 합계 · 저장 버튼만 갱신 (입력 중 포커스 유지)
  function onPayInput(t) {
    const d = payDraft(), i = +t.dataset.payI;
    if (!d || !(i >= 0 && i < d.length)) return;
    const mode = UI.payEdit.mode;
    if (mode === 'fixed') d[i] = Math.min(PAY_AMT_MAX, Number(t.value.replace(/[^\d]/g, '')) || 0);
    else if (mode === 'prize') d[i] = t.value.slice(0, PRIZE_LEN);
    else {
      const v = pctRound(t.value);
      d[i] = t.value !== '' && v > 0 ? v : 0;
      const amts = payoutAmounts(prizePool(), d);
      $$('[data-pay-amt]').forEach((el) => { el.textContent = won(amts[+el.dataset.payAmt] || 0); });
    }
    const st = payDraftState(mode, d);
    const s = $('[data-pay-sum]');
    if (s) s.innerHTML = st.msg;
    const b = $('[data-action="pay-save"]');
    if (b) b.disabled = !st.ok;
  }
  // 고정 금액 입력칸: 다 입력하고 나면 쉼표를 넣어 다시 보여준다
  function onPayChange(t) {
    const d = payDraft(), i = +t.dataset.payI;
    if (!d || UI.payEdit.mode !== 'fixed' || !(i >= 0 && i < d.length)) return;
    t.value = d[i] > 0 ? fmt(d[i]) : '';
  }
  function onLevelEdit(t) {
    const i = +t.dataset.lv, k = t.dataset.k, lv = levels()[i];
    if (!lv) return;
    const show = (key) => (key === 'min' ? lv[key] : fmt(lv[key] || 0)); // SB/BB/앤티 는 쉼표 표시
    const v = Number(t.value.replace(/[^\d]/g, ''));
    if (k === 'ante' ? !(v >= 0) : !(v > 0)) { t.value = show(k); return toast(T('toast.positive'), 'warn'); }
    const oldMin = lv.min, oldBB = lv.bb;
    lv[k] = v;
    t.value = show(k);
    if (k === 'sb') {
      lv.bb = v * 2;
      const bbIn = $(`[data-lv="${i}"][data-k="bb"]`);
      if (bbIn) bbIn.value = fmt(lv.bb);
    }
    // 앤티가 이전 BB 기준 자동 금액이었으면 새 BB에 맞춰 바꾼다
    if (k !== 'ante' && lv.bb !== oldBB && anteOn() && lv.ante > 0 && lv.ante === anteFor(S.game.anteMode, oldBB)) {
      lv.ante = anteFor(S.game.anteMode, lv.bb);
      const anIn = $(`[data-lv="${i}"][data-k="ante"]`);
      if (anIn) anIn.value = fmt(lv.ante);
    }
    if (k === 'min') {
      if (!S.started && i === 0) resetClock();
      else if (S.started && i === S.clock.level && !S.clock.running && S.clock.remain === oldMin * 60000) S.clock.remain = v * 60000;
      // 레벨·휴식 시간 칩 표시 갱신
      const lvMin = sameMin(levels().filter((l) => !l.brk)), brkMin = sameMin(levels().filter((l) => l.brk));
      $$('[data-action="lv-min"]').forEach((b) => b.classList.toggle('on', +b.dataset.v === lvMin));
      $$('[data-action="brk-min"]').forEach((b) => b.classList.toggle('on', +b.dataset.v === brkMin));
      $$('[data-action="lv-min-custom"]').forEach((b) => {
        const other = lvMin > 0 && !$(`[data-action="lv-min"][data-v="${lvMin}"]`);
        b.classList.toggle('on', other);
        b.textContent = customMinLabel(other ? lvMin : 0);
      });
    }
    S.game.preset = 'custom';
    $$('.preset.on').forEach((el) => el.classList.remove('on'));
    const sm = $('.struct-summary');
    if (sm) sm.outerHTML = structSummary();
    save();
  }

  // ---------------------------------------------------------------- 시작
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const fn = ACTIONS[el.dataset.action];
    if (fn) fn(el.dataset, el, e);
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.matches('[data-bind]')) onBind(t);
    else if (t.matches('[data-lv]')) onLevelEdit(t);
    else if (t.matches('[data-pay-i]')) onPayChange(t);
    else if (t.matches('[data-raise-input]')) setRaise(Number(t.value.replace(/[^\d]/g, '')));
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.matches('[data-raise-slider]')) setRaise(Number(t.value));
    else if (t.id === 'np-won') updateNpChips();
    else if (t.matches('[data-pay-i]')) onPayInput(t);
    else if (t.id === 'pn-input' && UI.preview) $('#pn-preview').textContent = UI.preview(Number(t.value));
  });
  // 폼 제출로 페이지가 다시 열리지 않게 (입력은 data-action 으로 처리)
  document.addEventListener('submit', (e) => { e.preventDefault(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !UI.modal) return;
    const t = e.target;
    if (t.id === 'pn-input' || t.id === 'pt-input') { e.preventDefault(); ACTIONS['m-resolve']({ v: '1' }); }
    else if (t.id === 'np-name' && isT()) { e.preventDefault(); ACTIONS['np-save'](); }
    else if (t.matches && t.matches('[data-raise-input]')) t.blur();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && UI.focus) ACTIONS['focus-off'](); });
  // role="button" 으로 만든 요소(타이머 숫자)도 키보드 Enter · Space 로 누를 수 있게
  document.addEventListener('keydown', (e) => {
    if ((e.key !== 'Enter' && e.key !== ' ') || UI.modal) return;
    const t = e.target;
    if (t && t.matches && t.matches('[role="button"][data-action]')) { e.preventDefault(); t.click(); }
  });
  document.addEventListener('toggle', (e) => {
    if (!e.target.matches) return;
    if (e.target.matches('details.struct-details')) UI.structOpen = e.target.open;
    else if (e.target.matches('details.rebuy-details')) UI.rebuyOpen = e.target.open;
  }, true);
  document.addEventListener('pointerdown', () => { audio(); keepAwake(); }, { passive: true });

  // 휴식 줄 끌어서 옮기기 (터치·마우스 공통)
  let drag = null;
  document.addEventListener('pointerdown', (e) => {
    const handle = e.target.closest('.lv-drag');
    if (!handle) return;
    e.preventDefault();
    const row = handle.closest('.lv-row');
    const rows = $$('.lv-row', row.parentElement);
    drag = { row, rows, from: +handle.dataset.i, to: +handle.dataset.i, startY: e.clientY, mids: rows.map((r) => { const b = r.getBoundingClientRect(); return b.top + b.height / 2; }) };
    row.classList.add('dragging');
    if (handle.setPointerCapture) handle.setPointerCapture(e.pointerId);
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag) return;
    drag.row.style.transform = `translateY(${e.clientY - drag.startY}px)`;
    // 끌고 있는 줄을 뺀 나머지 중 손가락보다 위에 있는 줄 수 = 들어갈 위치
    drag.to = drag.mids.filter((m, i) => i !== drag.from && m < e.clientY).length;
    const others = drag.rows.filter((r) => r !== drag.row);
    drag.rows.forEach((r) => r.classList.remove('drop-before', 'drop-after'));
    if (drag.to < others.length) others[drag.to].classList.add('drop-before');
    else if (others.length) others[others.length - 1].classList.add('drop-after');
  });
  const endDrag = () => {
    if (!drag) return;
    const { from, to } = drag;
    drag = null;
    if (from !== to) {
      const L = levels(), cur = L[S.clock.level];
      const [item] = L.splice(from, 1);
      L.splice(to, 0, item);
      if (S.started) S.clock.level = Math.max(0, L.indexOf(cur));
      S.game.preset = 'custom';
      save();
    }
    render();
  };
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { keepAwake(); tick(); } });
  window.addEventListener('resize', () => { if (S.started && S.screen === 'table') layoutTable(); });
  // 화면 회전으로 휴대폰 ↔ 태블릿 배치가 바뀌면 패널을 다시 그린다
  const wideMq = matchMedia('(min-width: 760px)');
  const onWideChange = () => { UI.raiseOpen = false; if (S.started && S.screen === 'table') renderPanelOnly(); };
  if (wideMq.addEventListener) wideMq.addEventListener('change', onWideChange); else if (wideMq.addListener) wideMq.addListener(onWideChange);

  applyLang();
  render();
  setInterval(tick, 250);
  // 안드로이드 뒤로 가기: 열린 창이 있으면 닫고 true, 없으면 false(앱 종료)를 돌려줘요.
  window.__holdemBack = () => {
    if ($('#modal-root').innerHTML.trim()) { if (!(UI.modal && UI.modal.locked)) closeModal(); return true; }
    if (UI.raiseOpen) { UI.raiseOpen = false; render(); return true; }
    if (UI.focus) { ACTIONS['focus-off'](); return true; }
    return false;
  };
  if (!NATIVE && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
