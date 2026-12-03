/* 홀덤 매니저 — 화면 / 상태 관리 */
(function () {
  'use strict';

  const E = window.Engine;
  const KEY = 'holdem-manager:v1';
  const MAX_SEATS = 10;
  const TPL_KEY = 'holdem-manager:templates';   // '내 블라인드 구조' (게임 기록과 따로 보관 · 새 게임에도 유지)
  const TPL_MAX = 20;
  const PAY_MAX = 10;                            // 시상 순위 최대 개수
  const PAY_AMT_MAX = 999999999;                 // 고정 금액 시상 한 순위 최대 금액
  const PRIZE_LEN = 20;                          // 상품 시상 문구 최대 글자 수
  const PAY_MODES = [['pct', '비율 %'], ['fixed', '고정 금액'], ['prize', '상품']];
  const APP_VERSION = '1.0.0';
  const APP_AUTHOR = 'Minani99';
  const PRIVACY_URL = 'https://minani99.github.io/holdem-manager/privacy.html';
  const COLORS = ['#f6c350', '#5b9dff', '#3ddc84', '#ff6b73', '#b28cff', '#ff8fc8', '#2fd3c4', '#ff9b4a', '#a3e05c', '#5fd0ff'];

  // ---------------------------------------------------------------- 유틸
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const fmt = (n) => (Math.round(n) || 0).toLocaleString('ko-KR');
  // 금액 표시: 기본은 꺼짐(포인트 'P'). 설정에서 켜면 '원'과 상금 · 손익 · 정산 용어를 써요.
  const money = () => !!(S && S.prefs && S.prefs.money);
  const unit = () => (money() ? '원' : 'P');
  const won = (n) => fmt(n) + unit();
  const W = (withMoney, plain) => (money() ? withMoney : plain);
  const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n));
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
  function fmtDur(min) {
    const h = Math.floor(min / 60), m = min % 60;
    return h ? `${h}시간${m ? ' ' + m + '분' : ''}` : `${m}분`;
  }
  function fmtMan(v) {
    if (v >= 10000) return (v / 10000).toString().replace(/\.0$/, '') + '만';
    if (v >= 1000) return (v / 1000) + '천';
    return fmt(v);
  }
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
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/>'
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
  const PRESETS = {
    turbo: { label: '터보', min: 10, depth: 100, every: 6, desc: '10분 레벨 · 1시간마다 휴식' },
    standard: { label: '표준', min: 15, depth: 100, every: 4, desc: '15분 레벨 · 1시간마다 휴식' },
    deep: { label: '딥스택', min: 20, depth: 200, every: 3, desc: '20분 레벨 · 1시간마다 휴식' }
  };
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
      prefs: { sound: true, vibrate: true, warn: true, wake: true, money: false },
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
    let mode = PAY_MODES.some(([k]) => k === o.mode) ? o.mode : 'pct';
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
    try { localStorage.setItem(TPL_KEY, JSON.stringify(list)); } catch (e) { toast('저장 공간이 부족해서 구조를 저장하지 못했어요', 'warn'); return false; }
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
  const anteLabel = (ante) => (!(ante > 0) || !anteOn() ? '' : (S.game.anteMode === 'bb' ? 'BB앤티 ' : '앤티 ') + fmt(ante));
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
    return `${d.getMonth() + 1}월 ${d.getDate()}일 ${isT() ? '토너먼트' : '캐시 게임'}`;
  }
  function ratioText() {
    const g = S.game, per = g.buyIn.won / Math.max(1, g.buyIn.chips);
    return `${won(g.buyIn.won)} → <b>${fmt(g.buyIn.chips)}칩</b> · 1칩 = ${Number(per.toFixed(2)).toLocaleString('ko-KR')}${unit()}`;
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
    if (!req) return toast('이 브라우저는 전체 화면을 지원하지 않아요');
    const r = req.call(el);
    if (r && r.catch) r.catch(() => toast('전체 화면으로 전환하지 못했어요'));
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
        else toast('마지막 레벨이 끝났어요. 설정에서 레벨을 추가하세요', 'warn');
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
      el.textContent = L.brk ? '휴식 중' : nb == null ? '남은 휴식 없음' : '다음 휴식까지 ' + fmtTime(nb);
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
          <div class="a-text"><div class="a-k">BREAK TIME</div><div class="a-s">${nx ? `휴식 후 ${fmt(nx.sb)} / ${fmt(nx.bb)}${anteLabel(lvAnte(nx)) ? ' · ' + anteLabel(lvAnte(nx)) : ''}` : '잠시 쉬어가요'}</div></div>
          <div class="a-v">휴식 ${L.min}분</div></div>`
      : `<div class="announce-card">${resume ? `<span class="a-ico">${icon('play')}</span>` : ''}
          <div class="a-text"><div class="a-k">${resume ? '휴식 끝 · LEVEL ' + no : 'LEVEL ' + no}</div>
            <div class="a-s">${resume ? '자리로 돌아와 게임을 다시 시작하세요' : '블라인드 업 · 다음 핸드부터'}</div></div>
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
        <div class="m-actions"><button class="btn" data-action="m-resolve" data-v="0">${o.cancel || '취소'}</button>
        <button class="btn ${o.danger ? 'btn-red' : 'btn-gold'}" data-action="m-resolve" data-v="1">${o.ok || '확인'}</button></div>`);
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
        <div class="m-actions"><button class="btn" data-action="m-resolve" data-v="0">취소</button>
        <button class="btn btn-gold" data-action="m-resolve" data-v="1">${o.ok || '확인'}</button></div>`);
      UI.resolve = res;
      UI.resolveValue = () => {
        const inp = $('#pn-input');
        const v = Math.round(Number(inp.value));
        if (inp.value === '' || !Number.isFinite(v) || v < (o.min != null ? o.min : 0)) { toast('올바른 숫자를 입력하세요', 'warn'); return undefined; }
        return v;
      };
    });
  }
  function promptText(o) {
    return new Promise((res) => {
      openModal(`<h3 class="m-title">${o.title}</h3>${o.body ? `<p class="m-body">${o.body}</p>` : ''}
        <input class="input" id="pt-input" maxlength="${o.max || 10}" value="${esc(o.value || '')}" autofocus style="margin-top:10px">
        <div class="m-actions"><button class="btn" data-action="m-resolve" data-v="0">취소</button>
        <button class="btn btn-gold" data-action="m-resolve" data-v="1">확인</button></div>`);
      UI.resolve = res;
      UI.resolveValue = () => {
        const v = $('#pt-input').value.trim();
        if (!v) { toast('이름을 입력하세요', 'warn'); return undefined; }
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
    const items = [['clock', isT() ? '타이머' : '현황', 'clock'], ['players', '정산', 'trophy'], ['table', '팟 계산', 'table'], ['settings', '설정', 'settings']];
    return `<nav class="nav"><div class="nav-brand">♠</div>${items.map(([k, label, ic]) => `
      <button class="nav-item ${S.screen === k ? 'on' : ''}" data-action="nav" data-screen="${k}">
        <span class="ico-wrap">${icon(ic)}</span>${label}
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
    return `<h2 class="sec-title">${t ? '바이인 · 리바이 · 애드온' : '바이인 · 칩 가치'}</h2>
      <div class="grid-2">
        ${numField(`바이인 ${W('금액', '포인트')} (${unit()})`, 'game.buyIn.won', g.buyIn.won, lockCash ? 'disabled' : '')}
        ${numField(t ? '시작 칩' : '바이인 금액당 칩', 'game.buyIn.chips', g.buyIn.chips, lockCash ? 'disabled' : '')}
      </div>
      <p class="hint" style="margin-top:8px" data-derived="ratio">${ratioText()}</p>
      ${lockCash ? '<p class="hint" style="margin-top:4px">게임 중에는 칩 가치를 바꿀 수 없어요 (계산이 틀어지지 않도록).</p>' : ''}
      ${t ? `<div class="divider"></div>${rebuyAddonFields()}` : CASH_BUYIN_HINT}`;
  }
  const CASH_BUYIN_HINT = '<p class="hint" style="margin-top:6px">캐시 게임은 추가 바이인을 언제든 할 수 있고, 금액도 사람마다 다르게 정할 수 있어요.</p>';
  // 토너먼트 리바이 · 애드온 설정 (설정 화면 · 시작 화면 공통)
  function rebuyAddonFields() {
    const g = S.game;
    return `${toggleRow('game.rebuy.on', '리바이 · 리엔트리 허용', '칩을 모두 잃으면 다시 구매할 수 있어요 · 탈락한 사람도 같은 기간 안에 바이인을 다시 내고 리엔트리할 수 있어요', g.rebuy.on, true)}
      ${g.rebuy.on ? `<div class="sub-fields grid-3">
        ${numField(`리바이 ${W('금액', '포인트')} (${unit()})`, 'game.rebuy.won', g.rebuy.won)}
        ${numField('리바이 칩', 'game.rebuy.chips', g.rebuy.chips)}
        ${numField('가능 레벨 (0=계속)', 'game.rebuy.until', g.rebuy.until)}</div>` : ''}
      ${toggleRow('game.addon.on', '애드온 허용', '정해진 금액으로 칩을 추가 구매해요', g.addon.on, true)}
      ${g.addon.on ? `<div class="sub-fields grid-2">
        ${numField(`애드온 ${W('금액', '포인트')} (${unit()})`, 'game.addon.won', g.addon.won)}
        ${numField('애드온 칩', 'game.addon.chips', g.addon.chips)}</div>` : ''}`;
  }
  // 시작 화면 ③ 칩 · 바이인: 시작 칩과 바이인만 기본으로 보이고, 리바이 · 애드온은 접어 둔다
  function renderSetupBuyIn() {
    const g = S.game, t = isT();
    const chipsField = numField(t ? '시작 칩' : '바이인 금액당 칩', 'game.buyIn.chips', g.buyIn.chips);
    const wonField = numField(`바이인 ${W('금액', '포인트')} (${unit()})`, 'game.buyIn.won', g.buyIn.won);
    const rbState = [g.rebuy.on ? `리바이·리엔트리 ${g.rebuy.until ? g.rebuy.until + '레벨까지' : '계속'}` : '리바이 없음', g.addon.on ? '애드온 있음' : '애드온 없음'].join(' · ');
    return `<h2 class="sec-title"><span class="step-no">③</span> 칩 · 바이인</h2>
      <div class="grid-2">${t ? chipsField + wonField : wonField + chipsField}</div>
      <p class="hint" style="margin-top:8px" data-derived="ratio">${ratioText()}</p>
      ${t ? `<details class="rebuy-details" ${UI.rebuyOpen ? 'open' : ''}><summary>리바이 · 리엔트리 · 애드온 설정 (선택) <span class="rb-state">${rbState}</span></summary>
        <div class="rebuy-body">${rebuyAddonFields()}</div></details>` : CASH_BUYIN_HINT}`;
  }

  // 모든 줄의 시간이 같으면 그 값, 아니면 0
  const sameMin = (arr) => (arr.length && arr.every((l) => l.min === arr[0].min) ? arr[0].min : 0);
  function structSummary() {
    const L = levels();
    const first = L.find((l) => !l.brk) || { sb: 0, bb: 0 };
    return `<div class="struct-summary">
      <span>레벨 <b>${L.filter((l) => !l.brk).length}</b>개</span>
      <span>휴식 <b>${L.filter((l) => l.brk).length}</b>회</span>
      <span>전체 <b>${fmtDur(sum(L, (l) => l.min))}</b></span>
      <span>시작 <b>${fmt(first.sb)} / ${fmt(first.bb)}</b></span>
      ${anteOn() ? `<span>앤티 <b>${S.game.anteMode === 'bb' ? 'BB 앤티' : '전원 앤티'} · ${S.game.anteStart > 1 ? S.game.anteStart + '레벨부터' : '처음부터'}</b></span>` : ''}
      ${S.game.preset === 'custom' ? '<span class="tag gold">직접 편집함</span>' : ''}</div>`;
  }
  // 앤티 방식 고르기 (토너먼트 · 캐시 공통)
  const ANTE_HINT = {
    bb: '빅블라인드가 테이블 전체 앤티를 한 번에 내요 (요즘 대회 표준). 칩이 모자라면 블라인드를 먼저 내요.',
    all: '모든 플레이어가 핸드마다 조금씩 내요 (BB의 약 1/8).'
  };
  function anteModeField() {
    const m = anteOn() ? S.game.anteMode : 'none';
    return `<div class="field" style="margin-top:14px"><span class="field-label">앤티</span>
        <div class="chips-row" style="margin-top:2px">${[['none', '없음'], ['bb', 'BB 앤티'], ['all', '전원 앤티']].map(([v, t]) => `<button class="chip-opt ${m === v ? 'on' : ''}" data-action="ante-mode" data-v="${v}">${t}</button>`).join('')}</div>
        ${ANTE_HINT[m] ? `<p class="hint" style="margin-top:6px">${ANTE_HINT[m]}</p>` : ''}</div>`;
  }
  // 프리셋 아래 '내 구조': 저장한 구조 칩(누르면 불러오기 · × 삭제) + 지금 구조 저장
  function templateField() {
    const cur = S.game.templateName;
    const chips = TPL.map((t) => `<span class="tpl-chip ${t.name === cur ? 'on' : ''}">
        <button class="tpl-load" data-action="tpl-load" data-id="${esc(t.id)}">${esc(t.name)}</button>
        <button class="tpl-del" data-action="tpl-del" data-id="${esc(t.id)}" aria-label="${esc(t.name)} 삭제">${icon('x')}</button></span>`).join('');
    return `<div class="field tpl-field"><span class="field-label">내 구조</span>
        <div class="tpl-row">${chips}<button class="tpl-add" data-action="tpl-save">${icon('plus')} 지금 구조 저장</button></div>
        ${TPL.length ? '' : '<p class="hint" style="margin-top:6px">자주 쓰는 구조를 저장해 두면 다음에 한 번에 불러올 수 있어요</p>'}</div>`;
  }
  function renderStructure(inSettings) {
    const g = S.game;
    const presets = Object.keys(PRESETS).map((k) => `<button class="preset ${g.preset === k ? 'on' : ''}" data-action="preset" data-k="${k}"><b>${PRESETS[k].label}</b><span>${PRESETS[k].desc}</span></button>`).join('');
    const editor = renderLevelEditor();
    const lvMin = sameMin(levels().filter((l) => !l.brk)), brkMin = sameMin(levels().filter((l) => l.brk));
    const hasBrk = levels().some((l) => l.brk);
    const LV_OPTS = [10, 12, 15, 20, 30], BRK_OPTS = [5, 10, 15, 20];
    const otherMin = lvMin && LV_OPTS.indexOf(lvMin) < 0;
    const timeHint = '<p class="hint" style="margin-top:6px">누르면 모든 레벨에 한 번에 적용돼요</p>';
    return `<h2 class="sec-title">${inSettings ? '블라인드 구조' : SETUP_BLINDS_TITLE}</h2>
      <div class="preset-grid">${presets}</div>
      ${templateField()}
      <div class="field" style="margin-top:14px"><span class="field-label">시작 블라인드</span>
        <div class="chips-row" style="margin-top:2px">${[[100, '50 / 100'], [200, '100 / 200'], [400, '200 / 400'], [600, '300 / 600'], [0, '자동 (100BB)']].map(([v, t]) => `<button class="chip-opt ${(g.startBB || 0) === v ? 'on' : ''}" data-action="start-bb" data-v="${v}">${t}</button>`).join('')}</div>
        <p class="hint" style="margin-top:6px">시작 칩 ${fmt(g.buyIn.chips)} = 시작 블라인드의 <b>${Math.round(g.buyIn.chips / ((levels().find((l) => !l.brk) || { bb: 1 }).bb))}BB</b> · 가볍게 할 땐 100 / 200 시작이 무난해요</p></div>
      ${anteModeField()}
      ${anteOn() ? `<div class="field" style="margin-top:14px"><span class="field-label">앤티 시작</span>
        <div class="chips-row" style="margin-top:2px">${[1, 3, 5].map((v) => `<button class="chip-opt ${(g.anteStart || 1) === v ? 'on' : ''}" data-action="ante-start" data-v="${v}">${v}레벨부터</button>`).join('')}</div></div>` : ''}
      <div class="field" style="margin-top:14px"><span class="field-label">레벨 시간</span>
        <div class="chips-row" style="margin-top:2px">${LV_OPTS.map((v) => `<button class="chip-opt ${lvMin === v ? 'on' : ''}" data-action="lv-min" data-v="${v}">${v}분</button>`).join('')}<button class="chip-opt ${otherMin ? 'on' : ''}" data-action="lv-min-custom">${otherMin ? `직접 입력 · ${lvMin}분` : '직접 입력'}</button></div>
        ${hasBrk ? '' : timeHint}</div>
      ${hasBrk ? `<div class="field" style="margin-top:14px"><span class="field-label">휴식 시간</span>
        <div class="chips-row" style="margin-top:2px">${BRK_OPTS.map((v) => `<button class="chip-opt ${brkMin === v ? 'on' : ''}" data-action="brk-min" data-v="${v}">${v}분</button>`).join('')}</div>
        ${timeHint}</div>` : ''}
      <p class="hint" style="margin-top:8px">홀덤펍·대회에서 많이 쓰는 블라인드 진행이에요 (1시간마다 휴식).</p>
      ${structSummary()}
      ${inSettings ? editor : `<details class="struct-details" ${UI.structOpen ? 'open' : ''}><summary>레벨 자세히 보기 · 편집 ›</summary>${editor}</details>`}`;
  }
  function renderLevelEditor() {
    let no = 0;
    const hasAnte = anteOn();
    const rows = levels().map((l, i) => {
      const cur = S.started && i === S.clock.level ? 'cur' : '';
      const del = `<button class="lv-del" data-action="lv-del" data-i="${i}" aria-label="삭제">${icon('x')}</button>`;
      // SB/BB/앤티 는 쉼표로 보여주려고 text 입력칸 사용
      const num = (k) => (k === 'min'
        ? `<input class="input" type="number" inputmode="numeric" min="1" data-lv="${i}" data-k="${k}" value="${l[k]}">`
        : `<input class="input" type="text" inputmode="numeric" autocomplete="off" data-lv="${i}" data-k="${k}" value="${fmt(l[k])}">`);
      if (l.brk) return `<div class="lv-row brk ${cur}"><span class="lv-no lv-drag" data-i="${i}" aria-label="끌어서 휴식 위치 옮기기">${icon('grip')}</span><span class="brk-label">${icon('coffee')} 휴식</span>${num('min')}${del}</div>`;
      no++;
      return `<div class="lv-row ${cur}"><span class="lv-no">${no}</span>${num('sb')}${num('bb')}${hasAnte ? num('ante') : ''}${num('min')}${del}</div>`;
    }).join('');
    return `<div class="lv-table ${hasAnte ? 'has-ante' : ''}"><div class="lv-head"><span style="text-align:center">레벨</span><span>SB</span><span>BB</span>${hasAnte ? '<span>앤티</span>' : ''}<span>분</span><span></span></div>${rows}</div>
      <div class="lv-tools">
        <button class="btn btn-sm" data-action="lv-add">${icon('plus')} 레벨 추가</button>
        <button class="btn btn-sm" data-action="lv-add-break">${icon('coffee')} 휴식 추가</button>
      </div>
      <p class="hint" style="margin-top:10px">휴식 줄 왼쪽의 <b>⠿</b> 를 위아래로 끌면 휴식 위치를 옮길 수 있어요.</p>`;
  }
  function renderCashBlinds() {
    const c = S.game.cash;
    const opts = [[100, 200], [200, 400], [500, 1000], [1000, 2000]];
    return `<h2 class="sec-title">${S.started ? '블라인드' : SETUP_BLINDS_TITLE}</h2>
      <div class="grid-2">${numField('스몰 블라인드 (SB)', 'game.cash.sb', c.sb)}${numField('빅 블라인드 (BB)', 'game.cash.bb', c.bb)}</div>
      <div class="chips-row">${opts.map(([s, b]) => `<button class="chip-opt ${c.sb === s && c.bb === b ? 'on' : ''}" data-action="cash-blinds" data-sb="${s}" data-bb="${b}">${fmt(s)} / ${fmt(b)}</button>`).join('')}</div>
      ${anteModeField()}
      ${anteOn() ? `<div class="grid-2" style="margin-top:4px">${numField(S.game.anteMode === 'bb' ? 'BB 앤티 (BB가 냄)' : '앤티 (1인당)', 'game.cash.ante', c.ante || 0)}</div>` : ''}
      ${S.started ? '<p class="hint" style="margin-top:10px">바꾼 블라인드는 다음 핸드부터 적용돼요.</p>' : ''}`;
  }

  // ----- 새 게임 설정
  const SETUP_BLINDS_TITLE = '<span class="step-no">②</span> 블라인드';
  // 앱 구성 안내 (클릭 동작 없음)
  const SETUP_GUIDE = [['clock', '타이머', '블라인드 시계'], ['trophy', '정산', '참가 · 리바이 · 시상 계산'], ['table', '팟 계산', '핸드 진행 · 사이드팟']];
  function renderSetup() {
    const g = S.game;
    const modeCard = (mode, ic, title, sub) => `<button class="mode-card ${g.mode === mode ? 'on' : ''}" data-action="set-mode" data-mode="${mode}">${icon(ic)}<b>${title}</b><span>${sub}</span></button>`;
    return `<div class="setup">
      <header class="setup-hero"><div class="logo-mark">♠</div><h1>홀덤 매니저</h1><p>친선 홈게임 진행을 한 곳에서</p></header>
      <div class="setup-guide">${SETUP_GUIDE.map(([ic, title, sub]) => `<div class="guide-item">${icon(ic)}<b>${title}</b><span>${sub}</span></div>`).join('')}</div>
      <p class="setup-note">플레이어는 시작한 뒤 정산이나 팟 계산 탭에서 언제든 추가할 수 있어요.</p>
      <section class="card">
        <h2 class="sec-title"><span class="step-no">①</span> 게임 방식</h2>
        <div class="mode-pick">
          ${modeCard('tournament', 'trophy', '토너먼트', '시간마다 블라인드가 올라가요')}
          ${modeCard('cash', 'chip', '캐시 게임', '고정 블라인드 · 자유 바이인')}
        </div>
        <div class="field"><label>게임 이름 (선택)</label><input class="input" data-bind="game.name" value="${esc(g.name)}" placeholder="예: 금요일 홈게임" maxlength="20"></div>
      </section>
      <section class="card" id="sec-blinds">${isT() ? renderStructure(false) : renderCashBlinds()}</section>
      <section class="card" id="sec-buyin">${renderSetupBuyIn()}</section>
      <div class="setup-footer"><div class="footer-row">
        <button class="btn btn-gold btn-lg" data-action="start-game">${icon('play')} 시작하기</button></div></div>
    </div>`;
  }

  // ----- 타이머 / 현황 화면
  function tournamentStats() {
    if (!S.players.length) {
      const L = levels(), cur = S.clock.level;
      const total = L.filter((l) => !l.brk).length, brksLeft = L.slice(cur + 1).filter((l) => l.brk).length;
      return `
      <div class="stat"><div class="k">레벨 진행</div><div class="v">${levelNo(cur)}<small>/ ${total}</small></div><div class="s">레벨당 ${(L.find((l) => !l.brk) || { min: 0 }).min}분</div></div>
      <div class="stat"><div class="k">남은 휴식</div><div class="v">${brksLeft}<small>회</small></div><div class="s" data-clock="nextbreak"></div></div>
      <div class="stat wide"><div class="k">경과 시간</div><div class="v" data-clock="elapsed">-</div></div>
      <button class="stat wide stat-cta" data-action="nav" data-screen="players"><div class="k">${icon('users')} 정산 · 팟 계산에 플레이어 추가</div><div class="s">추가하면 칩 · 리바이 · 핸드 진행 · 사이드팟 계산도 쓸 수 있어요</div></button>`;
    }
    const alive = activePlayers();
    const chips = sum(alive, (p) => p.stack);
    const avg = alive.length ? chips / alive.length : 0;
    const bb = blindsAt(S.clock.level).bb || 1;
    const r = S.game.rebuy;
    const rebuyTxt = !r.on ? '리바이 없음' : rebuyOpen() ? (r.until ? `리바이 Lv ${r.until}까지` : '리바이 계속 가능') : '리바이 마감';
    return `
      <div class="stat"><div class="k">남은 인원</div><div class="v">${alive.length}<small>/ ${S.players.length}</small></div><div class="s">핸드 #${S.handNo}</div></div>
      <div class="stat"><div class="k">평균 스택</div><div class="v">${fmt(avg)}</div><div class="s">${(avg / bb).toFixed(1)} BB</div></div>
      <div class="stat"><div class="k">${W('총 상금', '총 바이인')}</div><div class="v">${won(sum(S.players, (p) => p.invested))}</div><div class="s">총 칩 ${fmt(chips)}</div></div>
      <div class="stat"><div class="k">리바이 · 애드온</div><div class="v">${sum(S.players, (p) => p.rebuys)} · ${sum(S.players, (p) => p.addons)}</div><div class="s">${rebuyTxt}</div></div>
      <div class="stat wide"><div class="k">경과 시간</div><div class="v" data-clock="elapsed">-</div></div>`;
  }
  function levelList() {
    let no = 0;
    const cur = S.clock.level;
    return levels().map((l, i) => {
      if (!l.brk) no++;
      if (i < cur - 1) return '';
      const cls = i < cur ? 'past' : i === cur ? 'cur' : '';
      return `<button class="lv-item ${cls} ${l.brk ? 'brk' : ''}" data-action="clock-goto" data-i="${i}">
        <span class="n">${l.brk ? '휴식' : 'LV ' + no}</span>
        <span class="b">${l.brk ? '휴식 시간' : fmt(l.sb) + ' / ' + fmt(l.bb) + anteTag(lvAnte(l))}</span>
        <span class="m">${l.min}분</span></button>`;
    }).join('');
  }
  // 큰 남은 시간 숫자를 누르면 시작/일시정지 (▶ 버튼과 같은 동작)
  const clockAria = (c) => `남은 시간 · 눌러서 타이머 ${c.running ? '일시정지' : '시작'}`;
  const tapHint = (c) => (c.running ? '' : '<div class="tap-hint">숫자를 눌러도 시작·정지돼요</div>');
  function renderClockScreen() {
    if (!isT()) return renderCashStatus();
    const c = S.clock, L = curLevel(), nx = nextBlindLevel(), brk = !!L.brk, bl = blindsAt(c.level);
    return `<div class="clock-screen">
      <section class="clock-main ${brk ? 'is-break' : ''}">
        <div class="clock-top"><span class="game-name">${esc(S.game.name || '토너먼트')}</span>
          <button class="btn btn-sm btn-ghost" data-action="focus-on">${icon('full')} 타이머만 보기</button></div>
        ${!c.running ? '<div class="paused-badge">일시정지</div>' : ''}
        ${brk ? `<div class="break-ico">${icon('coffee')}</div>` : ''}
        <div class="lvl-label">${brk ? 'BREAK TIME · 휴식 중' : 'LEVEL ' + levelNo(c.level)}</div>
        <div class="time ${c.running ? '' : 'paused'}" data-clock="time" data-action="clock-toggle" role="button" tabindex="0" aria-label="${clockAria(c)}">${fmtTime(clockRemain())}</div>
        ${tapHint(c)}
        <div class="progress"><i data-clock="bar"></i></div>
        ${brk
          ? `<div class="blinds-now"><small>휴식 후 블라인드</small><b>${nx ? fmt(nx.sb) + ' / ' + fmt(nx.bb) : '-'}</b>${nx ? anteLine(lvAnte(nx)) : ''}</div>`
          : `<div class="blinds-now"><small>BLINDS</small><b>${fmt(bl.sb)} / ${fmt(bl.bb)}</b>${anteLine(lvAnte(bl))}</div>`}
        <div class="blinds-next">${brk ? '' : nx ? `다음 <b>${fmt(nx.sb)} / ${fmt(nx.bb)}</b>${anteTag(lvAnte(nx))} · ` : '마지막 레벨 · '}<span data-clock="nextbreak"></span></div>
        <div class="clock-ctrls">
          <button class="round-btn" data-action="clock-level" data-d="-1" aria-label="이전 레벨">${icon('prev')}</button>
          <button class="round-btn" data-action="clock-add" data-ms="-60000" aria-label="1분 빼기">−1분</button>
          <button class="play-btn ${c.running ? 'running' : ''}" data-action="clock-toggle" aria-label="${c.running ? '일시정지' : '시작'}">${icon(c.running ? 'pause' : 'play')}</button>
          <button class="round-btn" data-action="clock-add" data-ms="60000" aria-label="1분 더하기">+1분</button>
          <button class="round-btn" data-action="clock-level" data-d="1" aria-label="다음 레벨">${icon('next')}</button>
        </div>
      </section>
      <aside class="clock-side">
        <div class="stat-grid">${tournamentStats()}</div>
        <div class="card"><div class="card-title">블라인드 구조 <button class="btn btn-sm btn-ghost" data-action="nav" data-screen="settings">편집</button></div>
          <div class="lv-list">${levelList()}</div></div>
      </aside>
    </div>`;
  }
  function renderCashStatus() {
    const c = S.game.cash, alive = activePlayers();
    const rows = S.players.slice().sort((a, b) => cashNet(b) - cashNet(a)).map((p) => {
      const n = cashNet(p);
      return `<div class="result-row"><span class="avatar sm" style="--c:${p.color}">${esc(initial(p.name))}</span>
        <span class="rn">${esc(p.name)}<small>${p.status === 'out' ? '퇴장' : fmt(p.stack) + '칩'} · 바이인 ${won(p.invested)}</small></span>
        <span class="rv ${n > 0 ? 'plus' : n < 0 ? 'minus' : ''}">${signed(n)}${unit()}</span></div>`;
    }).join('');
    return `<div class="clock-screen">
      <section class="clock-main">
        <div class="clock-top"><span class="game-name">${esc(S.game.name || '캐시 게임')}</span>
          <button class="btn btn-sm btn-ghost" data-action="focus-on">${icon('full')} 타이머만 보기</button></div>
        <div class="lvl-label">CASH GAME</div>
        <div class="blinds-now"><small>BLINDS</small><b style="font-size:clamp(56px, min(15vw, 17vh), 150px)">${fmt(c.sb)} / ${fmt(c.bb)}</b>${anteLine(currentBlinds().ante)}</div>
        <div class="blinds-next" style="margin-top:12px">경과 시간</div>
        <div class="time" style="font-size:clamp(48px, min(12vw, 13vh), 120px)" data-clock="elapsed"></div>
        <div class="clock-ctrls"><button class="btn btn-gold btn-lg" data-action="nav" data-screen="table">${icon('table')} 팟 계산으로</button></div>
      </section>
      <aside class="clock-side">
        <div class="stat-grid">
          <div class="stat"><div class="k">플레이 중</div><div class="v">${seated().filter((p) => p.status === 'in').length}<small>명</small></div><div class="s">자리 비움 ${seated().filter((p) => p.status === 'away').length}명</div></div>
          <div class="stat"><div class="k">핸드</div><div class="v">${S.handNo}</div><div class="s">진행한 핸드 수</div></div>
          <div class="stat"><div class="k">총 바이인</div><div class="v">${won(sum(S.players, (p) => p.invested))}</div><div class="s">추가 바이인 ${sum(S.players, (p) => p.rebuys)}회</div></div>
          <div class="stat"><div class="k">테이블 칩</div><div class="v">${fmt(sum(alive, (p) => p.stack))}</div><div class="s">${ratioText().replace(/<[^>]+>/g, '')}</div></div>
        </div>
        <div class="card"><div class="card-title">${W('현재 손익', '현재 득실')}</div><div class="result-list" style="margin-top:0">${rows || '<div class="empty-note">플레이어가 없어요</div>'}</div></div>
      </aside>
    </div>`;
  }

  // ----- 테이블 화면
  const ACT_LABEL = { fold: '폴드', check: '체크', call: '콜', bet: '벳', raise: '레이즈', sb: 'SB', bb: 'BB', ante: '앤티', return: '반환' };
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
      clock = `<button class="mini-clock ${run ? '' : 'paused'} ${L.brk ? 'brk' : ''}" data-action="clock-toggle" aria-label="타이머 ${run ? '일시정지' : '시작'}">
        <span class="mc-lv">${L.brk ? '휴식' : 'LV ' + levelNo(S.clock.level)}</span>
        <span class="mc-bl">${fmt(bl.sb)}/${fmt(bl.bb)}</span>${anteLabel(lvAnte(bl)) ? `<span class="mc-ante">${anteLabel(lvAnte(bl))}</span>` : ''}
        <span class="mc-time" data-clock="time">${fmtTime(clockRemain())}</span>
        <span class="mc-ico">${icon(run ? 'pause' : 'play')}</span></button>`;
    } else {
      clock = `<div class="mini-clock" style="padding-right:14px"><span class="mc-lv">CASH</span>
        <span class="mc-bl">${fmt(S.game.cash.sb)}/${fmt(S.game.cash.bb)}</span>${anteLabel(currentBlinds().ante) ? `<span class="mc-ante">${anteLabel(currentBlinds().ante)}</span>` : ''}<span class="mc-time" data-clock="elapsed"></span></div>`;
    }
    return `<div class="topbar">${clock}<span class="hand-no">핸드 #${no}</span>
      <button class="btn btn-icon sm btn-ghost" data-action="fullscreen" aria-label="전체 화면">${icon('full')}</button></div>`;
  }
  function renderCenter() {
    const h = S.hand;
    // 아무도 앉지 않았으면 가운데에 안내
    const guide = !h && !seated().length ? '<div class="center-guide">빈 자리를 눌러 플레이어를 앉히세요</div>' : '';
    if (!h && isT() && curLevel().brk) {
      const nx = nextBlindLevel();
      return `<div class="table-center center-break"><div class="break-ico">${icon('coffee')}</div>
        <div class="pot-label">BREAK TIME</div><div class="center-blinds" data-clock="time">${fmtTime(clockRemain())}</div>
        <div class="pot-sub">${nx ? `휴식 후 ${fmt(nx.sb)} / ${fmt(nx.bb)}${anteLabel(lvAnte(nx)) ? ' · ' + anteLabel(lvAnte(nx)) : ''}` : '휴식 중'}</div>${guide}</div>`;
    }
    if (!h) {
      const bl = currentBlinds();
      return `<div class="table-center"><div class="center-logo">♠</div>
        <div class="pot-label">BLINDS</div><div class="center-blinds">${fmt(bl.sb)} / ${fmt(bl.bb)}</div>${anteLine(bl.ante)}${guide}</div>`;
    }
    const seats = Object.values(h.seats);
    const total = E.potTotal(h);   // 앤티 포함
    const streetBets = h.phase === 'betting' ? sum(seats, (s) => s.street) : 0;
    const dealt = [0, 3, 4, 5][h.street];
    const pots = h.phase === 'betting' ? E.computePots(h, true).pots : h.pots || [];
    const cards = [0, 1, 2, 3, 4].map((i) => `<span class="card-slot ${i < dealt ? 'dealt' : ''}" style="${i < UI.shownDealt ? 'animation:none' : ''}"></span>`).join('');
    UI.shownDealt = dealt;
    const pill = h.phase === 'showdown' ? '<span class="street-pill sd">쇼다운</span>' : h.phase === 'done' ? '<span class="street-pill">핸드 종료</span>' : `<span class="street-pill">${E.STREETS[h.street]}</span>`;
    return `<div class="table-center">${pill}
      <div class="board">${cards}</div>
      <div class="pot-label">POT</div>
      <div class="pot-amount">${fmt(total)}</div>
      ${streetBets && total > streetBets ? `<div class="pot-sub">가운데 ${fmt(total - streetBets)} · 베팅 ${fmt(streetBets)}</div>` : ''}
      ${pots.length > 1 ? `<div class="side-pots">${pots.map((p, i) => `<span class="side-pot">${i ? '사이드' + i : '메인'} <b>${fmt(p.amount)}</b></span>`).join('')}</div>` : ''}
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
      : `<button class="seat empty" data-action="seat-add" data-n="${n}" data-slot="${n - 1}" aria-label="${n}번 자리에 앉히기"><div class="seat-card"><span class="empty-no">+ ${n}번</span></div></button>`);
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
          label = p.status === 'away' ? '자리 비움' : p.stack <= 0 ? '칩 없음' : '대기';
        } else cls.push('btn-target');
      } else {
        if (hs.folded) { cls.push('folded'); label = '폴드'; labelCls = 'fold'; }
        else if (hs.allIn && hs.stack === 0) { stackTxt = 'ALL-IN'; stackCls = 'allin'; }
        if (h.phase === 'betting') {
          if (h.actorId === p.id) cls.push('acting');
          if (!hs.folded) {
            const e = lastAction(h, p.id);
            if (e) { label = e.allIn ? '올인' : ACT_LABEL[e.type]; labelCls = e.allIn ? 'allin' : e.type; }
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
    const revert = S.lastHand ? '<button class="btn btn-sm btn-ghost revert-btn" data-action="hand-revert">↶ 직전 핸드 되돌리기</button>' : '';
    if (el.length < 2) {
      const few = seated().length < 2;
      const waiting = S.players.filter((p) => !p.seat && p.status !== 'out').length;
      return `<div class="pre"><div class="pre-info"><div class="pre-title">${few ? '자리에 2명 이상 앉으면 핸드를 시작할 수 있어요' : '핸드를 시작할 수 없어요'}</div>
        <div class="hint" style="margin-top:4px">${few ? `테이블의 빈 자리를 누르면 플레이어를 앉힐 수 있어요${waiting ? ` · 자리 없이 기다리는 사람 ${waiting}명` : ''}.` : '칩이 있는 플레이어가 2명 이상 앉아 있어야 해요 (자리 비움 · 칩 없음 제외).'}</div>${revert}</div>
        <div class="pre-actions"><button class="btn btn-lg btn-ghost" data-action="nav" data-screen="players">${icon('trophy')} 정산 탭에서 보기</button></div></div>`;
    }
    const pos = previewPositions(), bl = currentBlinds();
    const nm = (id) => esc(player(id).name);
    return `<div class="pre">
      <div class="pre-info">
        <div class="pre-title">핸드 #${S.handNo + 1} 준비 · ${el.length}명</div>
        <div class="pre-pos">
          <span><i class="pos-chip d">D</i><b>${nm(pos.d)}</b></span>
          <span><i class="pos-chip sb">SB</i><b>${nm(pos.sb)}</b> ${fmt(bl.sb)}</span>
          <span><i class="pos-chip bb">BB</i><b>${nm(pos.bb)}</b> ${fmt(bl.bb)}${bl.ante > 0 && S.game.anteMode === 'bb' ? ` <span class="ante-tag">+ BB앤티 ${fmt(bl.ante)}</span>` : ''}</span>
          ${bl.ante > 0 && S.game.anteMode === 'all' ? `<span><i class="pos-chip ante">A</i>전원 <b>${fmt(bl.ante)}</b></span>` : ''}
        </div>
        <div class="hint" style="margin-top:6px">좌석을 누르면 딜러 버튼을 옮길 수 있어요</div>
        ${isT() && !S.clock.running ? '<div class="warn-line">● 블라인드 타이머가 멈춰 있어요 — 위 시계를 눌러 시작하세요</div>' : ''}
        ${isT() && curLevel().brk ? '<div class="warn-line">● 지금은 휴식 시간이에요</div>' : ''}
        ${revert}
      </div>
      <div class="pre-actions">
        <button class="btn btn-lg btn-ghost" data-action="random-button">${icon('shuffle')} 버튼 랜덤</button>
        <button class="btn btn-gold btn-lg" data-action="hand-start">${icon('play')} 핸드 시작</button>
      </div></div>`;
  }
  function renderLog(h) {
    let out = '', st = -1;
    h.log.forEach((e) => {
      if (e.type === 'return') return;
      if ((e.type === 'sb' || e.type === 'bb') && !e.amount) return;   // 앤티로 올인해 블라인드를 못 낸 경우
      if (e.street !== st) { st = e.street; out += `<span class="log-street">${E.STREETS[st]}</span>`; }
      const p = player(e.id);
      const lab = e.allIn && e.type !== 'sb' && e.type !== 'bb' ? '올인' : ACT_LABEL[e.type];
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
    const quick = pre ? [['2.5BB', 'x2.5'], ['3BB', 'x3'], ['4BB', 'x4']] : [['½팟', 'p0.5'], ['¾팟', 'p0.75'], ['팟', 'p1']];
    return `<div class="raise-top">
        <button class="step-btn" data-action="raise-step" data-d="-1" aria-label="줄이기">${icon('minus')}</button>
        <div class="raise-amt"><small>${L.isBet ? '벳' : '레이즈'} 금액 (총액)</small>
          <input class="raise-input" type="text" inputmode="numeric" data-raise-input value="${fmt(UI.raiseTo)}"></div>
        <button class="step-btn" data-action="raise-step" data-d="1" aria-label="늘리기">${icon('plus')}</button>
        <button class="step-btn raise-close" data-action="raise-close" aria-label="닫기">${icon('x')}</button>
      </div>
      <input class="slider" type="range" min="${L.minTo}" max="${L.maxTo}" step="${h.unit}" value="${UI.raiseTo}" data-raise-slider aria-label="금액 조절">
      <div class="raise-quick"><button data-action="raise-set" data-v="min">최소</button>${quick.map(([t, v]) => `<button data-action="raise-set" data-v="${v}">${t}</button>`).join('')}<button data-action="raise-set" data-v="max">올인</button></div>`;
  }
  function renderActPanel() {
    const h = S.hand, L = E.legal(h), p = player(L.id);
    const key = h.no + ':' + h.log.length;
    if (UI.raiseKey !== key) { UI.raiseKey = key; UI.raiseTo = L.minTo; if (!wide()) UI.raiseOpen = false; }
    const verb = L.isBet ? '벳' : '레이즈';
    const btns = [`<button class="act-btn act-fold" data-action="act" data-type="fold">폴드</button>`];
    btns.push(L.canCheck
      ? '<button class="act-btn act-check" data-action="act" data-type="check">체크</button>'
      : `<button class="act-btn act-call" data-action="act" data-type="call">${L.callIsAllIn ? '콜 · 올인' : '콜'}<small>${fmt(L.callAmt)}</small></button>`);
    if (L.canRaise) {
      btns.push(`<button class="act-btn act-raise" data-action="raise-main">${UI.raiseOpen || wide() ? verb : verb + ' ›'}<small data-raise-label>${fmt(UI.raiseTo)}</small></button>`);
      btns.push(`<button class="act-btn act-allin" data-action="act" data-type="allin">올인<small>${fmt(L.maxTo)}</small></button>`);
    }
    const gridCls = btns.length === 4 ? '' : btns.length === 3 ? 'three' : 'two';
    const na = L.callIsAllIn ? '스택이 부족해서 콜하면 올인이에요' : '이번 차례에는 레이즈할 수 없어요<br><span class="hint">앞선 올인이 최소 레이즈에 못 미쳐 콜 또는 폴드만 가능해요</span>';
    return `<div class="panel-act">
      <div class="act-side">
        <div class="actor"><span class="avatar" style="--c:${p.color}">${esc(initial(p.name))}</span>
          <div class="actor-body"><div class="actor-name"><b>${esc(p.name)}</b><span class="turn-tag">차례</span></div>
          <div class="actor-pills"><span>스택 <b>${fmt(L.stack)}</b></span><span class="${L.toCall ? 'need' : 'free'}">${L.toCall ? `콜 <b>${fmt(L.callAmt)}</b>` : '체크 가능'}</span><span>팟 <b>${fmt(L.pot)}</b></span></div></div></div>
        <div class="act-log">${renderLog(h)}</div>
      </div>
      <div class="raise-box">${L.canRaise ? renderRaiseBox(h, L) : `<div class="raise-na">${na}</div>`}</div>
      <div class="act-main">
        <div class="act-grid ${gridCls}">${btns.join('')}</div>
        <div class="act-tools">
          <button class="btn btn-sm" data-action="undo" ${S.undo.length ? '' : 'disabled'}>${icon('undo')} 되돌리기</button>
          <button class="btn btn-sm btn-ghost" data-action="hand-cancel">핸드 취소</button>
        </div>
      </div></div>`;
  }
  function renderShowdownPanel() {
    const h = S.hand;
    const ready = h.sel.every((s) => s.length > 0);
    const nm = (id) => esc(player(id).name);
    const cards = h.pots.map((pot, i) => {
      const single = pot.eligible.length === 1, sel = h.sel[i];
      const note = single ? '혼자 남은 팟 — 자동 지급' : sel.length > 1 ? `스플릿 ${sel.length}명 · 1인당 약 ${fmt(pot.amount / sel.length)}` : sel.length ? '승자 선택됨' : '승자를 누르세요 (동점이면 여러 명)';
      return `<div class="pot-card ${UI.activePot === i ? 'active' : ''} ${sel.length ? 'resolved' : ''}" data-action="pot-focus" data-i="${i}">
        <div class="pot-card-head"><span>${i === 0 ? '메인팟' : '사이드팟 ' + i} · ${pot.eligible.length}명</span><b>${fmt(pot.amount)}</b></div>
        <div class="pot-elig">${pot.eligible.map((id) => `<button class="pchip ${sel.indexOf(id) >= 0 ? 'on' : ''}" data-action="toggle-winner" data-i="${i}" data-id="${id}" ${single ? 'disabled' : ''}>
          <span class="avatar" style="--c:${player(id).color}">${esc(initial(player(id).name))}</span>${nm(id)}</button>`).join('')}</div>
        <div class="pot-note">${note}</div></div>`;
    }).join('');
    const refunds = Object.keys(h.refunds || {}).map((id) => `${nm(id)} ${fmt(h.refunds[id])}`).join(', ');
    return `<div class="sd-head"><b>쇼다운</b>
        <span class="hint">${h.pots.length > 1 ? `팟이 ${h.pots.length}개로 나뉘었어요 · 메인팟부터 승자를 고르면 사이드팟은 자동으로 채워져요` : '이긴 사람을 선택하세요'}</span>
        ${h.runout ? '<span class="tag gold">올인 — 리버까지 카드를 모두 깔아주세요</span>' : ''}</div>
      <div class="pot-cards">${cards}</div>
      ${refunds ? `<p class="hint" style="margin-top:8px">돌려받는 칩: ${refunds}</p>` : ''}
      <div class="sd-actions">
        <button class="btn btn-lg" data-action="undo" aria-label="되돌리기" ${S.undo.length ? '' : 'disabled'}>${icon('undo')}</button>
        <button class="btn btn-gold btn-lg" data-action="sd-confirm" ${ready ? '' : 'disabled'}>${icon('chip')} 칩 분배</button>
      </div>`;
  }
  function renderDonePanel() {
    const h = S.hand;
    const nm = (id) => esc(player(id).name);
    const pots = h.pots.map((pot, i) => `<div>${h.pots.length > 1 ? (i === 0 ? '메인팟' : '사이드팟 ' + i) : '팟'} <b>${fmt(pot.amount)}</b> → <b>${pot.winners.map(nm).join(', ')}</b>${pot.winners.length > 1 ? ' (스플릿)' : ''}</div>`).join('');
    const deltas = h.ring.map((id) => ({ id, d: h.final[id] - h.seats[id].start })).filter((x) => x.d !== 0).sort((a, b) => b.d - a.d);
    return `<div class="done-head"><b>핸드 #${h.no} 종료</b>${h.uncontested ? '<span class="tag">모두 폴드</span>' : ''}</div>
      <div class="done-pots">${pots}</div>
      <div class="done-deltas">${deltas.map((x) => `<span class="delta-chip"><span class="avatar" style="--c:${player(x.id).color}">${esc(initial(player(x.id).name))}</span>${nm(x.id)} <b class="${x.d > 0 ? 'plus' : 'minus'}">${signed(x.d)}</b></span>`).join('')}</div>
      <div class="sd-actions">
        <button class="btn btn-lg" data-action="undo" aria-label="되돌리기">${icon('undo')}</button>
        <button class="btn btn-gold btn-lg" data-action="hand-next">다음 핸드 ${icon('next')}</button>
      </div>`;
  }

  // ----- 정산 화면
  // 캐시 게임 플레이어 카드
  function pcard(p) {
    const tags = [];
    if (inHand(p.id)) tags.push('<span class="tag gold">핸드 중</span>');
    if (p.status === 'away') tags.push('<span class="tag">자리 비움</span>');
    if (p.status === 'in' && p.stack <= 0) tags.push('<span class="tag red">칩 없음</span>');
    const n = cashNet(p);
    const sub = `바이인 ${won(p.invested)}${p.rebuys ? ` (추가 ${p.rebuys}회)` : ''}`;
    const right = `<b>${p.status === 'out' ? '퇴장' : fmt(p.stack)}</b><small class="${n > 0 ? 'plus' : n < 0 ? 'minus' : ''}">${signed(n)}${unit()}</small>`;
    return `<button class="pcard ${p.status === 'out' ? 'out' : ''}" data-action="player-sheet" data-id="${p.id}">
      <span class="seat-no">${p.seat || '–'}</span>
      <span class="avatar" style="--c:${p.color}">${esc(initial(p.name))}</span>
      <span class="pinfo"><span class="pname">${esc(p.name)} ${tags.join('')}</span><span class="psub">${sub}</span></span>
      <span class="pstack">${right}</span></button>`;
  }
  // 횟수 요약: "바이인 1 · 리엔트리 1 · 리바이 2 · 애드온 1"
  const countText = (p) => [`바이인 ${p.buyins || 0}`, p.reentries ? `리엔트리 ${p.reentries}` : '', p.rebuys ? `리바이 ${p.rebuys}` : '', p.addons ? `애드온 ${p.addons}` : ''].filter(Boolean).join(' · ');
  // 칩 가치 문구 (예: "1칩 = 1P")
  const chipValueText = () => ratioText().replace(/<[^>]+>/g, '').split(' · ')[1];
  // 지난 판 멤버 중 지금 목록에 없는 이름
  function importCandidates() {
    const have = new Set(S.players.map((p) => String(p.name || '').trim()));
    return (S.lastNames || []).map((n) => String(n || '').trim()).filter((n, i, a) => n && !have.has(n) && a.indexOf(n) === i);
  }
  function settleHead() {
    return `<div class="page-head"><h1 class="page-title">정산</h1>
        <div class="row wrap head-btns">
          ${importCandidates().length ? `<button class="btn btn-ghost" data-action="import-open">${icon('users')} 지난 판 멤버 불러오기</button>` : ''}
          ${seated().length >= 2 ? `<button class="btn btn-ghost" data-action="seat-shuffle">${icon('shuffle')} 자리 섞기</button>` : ''}
          <button class="btn btn-gold" data-action="add-player">${icon('plus')} 참가 추가</button></div></div>`;
  }
  // 시상 방식별 이름 · 수정 버튼 문구 · 안내
  const PAY_WORD = { pct: '비율', fixed: '금액', prize: '상품' };
  const payModeNote = (mode) => (mode === 'fixed' ? '참가 인원과 상관없이 정한 금액을 줘요'
    : mode === 'prize' ? '순위별로 정한 상품을 줘요' : `${W('상금 풀', '총 포인트')}을 정한 비율대로 나눠요`);
  // 시상 방식 선택 칩 [비율 %][고정 금액][상품] — 누르면 그 방식 편집 상태로
  const payModeChips = (cur) => `<div class="chips-row pay-modes" role="group" aria-label="시상 방식">${PAY_MODES.map(([k, t]) =>
    `<button class="chip-opt ${cur === k ? 'on' : ''}" data-action="pay-mode" data-v="${k}" aria-pressed="${cur === k}">${t}</button>`).join('')}</div>`;
  // 고정 금액 합계가 상금 풀(총 포인트)보다 크면 안내 (저장은 막지 않음 · 참가자가 없어 풀이 0이면 생략)
  const fixedOverNote = (total, pool) => (pool > 0 && total > pool ? `${W('상금 풀', '총 포인트')}(${won(pool)})보다 많아요` : '');
  // 시상 카드 (보기 / 수정)
  function payoutCard() {
    const pool = prizePool(), pay = S.game.payout, mode = payMode();
    if (UI.payEdit) return payoutEditor(pool);
    const places = prizePlaces();
    const rows = places.map((pl, i) => {
      const head = `<div class="pay-row ${i === 0 ? 'first' : ''} ${pl.amount == null ? 'text' : ''}"><span class="pay-rk">${pl.place}등</span>`;
      if (pl.amount == null) return `${head}<b class="pay-prize">${esc(pl.label)}</b></div>`;
      return `${head}<span class="pay-pc">${pl.pct != null ? pl.pct + '%' : ''}</span><b class="pay-amt">${pl.label}</b></div>`;
    }).join('');
    const manual = mode !== 'pct' || !pay.auto;
    const warns = [];
    if (manual && S.players.length && places.length > S.players.length) warns.push(`시상 순위(${places.length}등)가 참가 인원(${S.players.length}명)보다 많아요`);
    const total = mode === 'fixed' ? sum(places, (pl) => pl.amount) : 0;
    if (mode === 'fixed' && fixedOverNote(total, pool)) warns.push(`고정 금액 합계(${won(total)})가 ${fixedOverNote(total, pool)}`);
    const note = mode === 'pct' ? (pay.auto ? '참가 인원에 따라 자동으로 바뀌어요' : '직접 정한 비율이에요')
      : mode === 'fixed' ? `${payModeNote(mode)} · 합계 ${won(total)}` : payModeNote(mode);
    return `<section class="card pay-card">
      <div class="card-title"><span class="ct-name">${icon('trophy')} 시상</span><span class="row ct-tools">
        ${mode === 'pct' && !pay.auto ? '<button class="btn btn-sm btn-ghost" data-action="pay-auto">자동으로</button>' : ''}
        <button class="btn btn-sm" data-action="pay-edit">${PAY_WORD[mode]} 수정</button></span></div>
      ${payModeChips(mode)}
      ${rows ? `<div class="pay-list">${rows}</div>` : '<div class="empty-note">참가자가 2명 이상이면 시상 금액이 계산돼요</div>'}
      ${warns.map((w) => `<div class="warn-line">● ${w}</div>`).join('')}
      <p class="hint" style="margin-top:10px">${note} · ${W('상금 풀', '총 포인트')} ${won(pool)}</p></section>`;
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
      if (d.some((x) => !(x > 0))) return { total, ok: false, msg: '<span class="minus">비어 있는 순위가 있어요 — 금액을 입력하세요</span>' };
      const over = fixedOverNote(total, prizePool());
      return { total, ok: true, msg: `합계 <b>${won(total)}</b>${over ? ` <span class="pay-over">· ${over}</span>` : ''}` };
    }
    if (mode === 'prize') {
      if (d.some((x) => !cleanPrize(x))) return { total: 0, ok: false, msg: '<span class="minus">비어 있는 순위가 있어요 — 상품을 입력하세요</span>' };
      return { total: 0, ok: true, msg: `<b>${d.length}개</b> 순위에 상품을 줘요` };
    }
    const total = sum(d, (x) => x);
    if (d.some((x) => !(x > 0))) return { total, ok: false, msg: '<span class="minus">비어 있는 순위가 있어요 — 비율을 입력하세요</span>' };
    if (!is100(total)) return { total, ok: false, msg: `<span class="minus">합계 <b>${pctRound(total)}%</b> — 100%가 되어야 저장할 수 있어요</span>` };
    return { total, ok: true, msg: '합계 <b>100%</b>' };
  }
  // 순위 한 줄 입력칸 (비율: 숫자 % · 고정 금액: 쉼표 표시 숫자 · 상품: 자유 문구)
  function payEditInput(mode, x, i) {
    const rk = `${i + 1}등`;
    if (mode === 'fixed') return `<span class="pay-input"><input class="input" type="text" inputmode="numeric" autocomplete="off" maxlength="11" data-pay-i="${i}" value="${x > 0 ? fmt(x) : ''}" placeholder="금액" aria-label="${rk} 금액"><i>${unit()}</i></span>`;
    if (mode === 'prize') return `<span class="pay-input text"><input class="input" type="text" autocomplete="off" maxlength="${PRIZE_LEN}" data-pay-i="${i}" value="${esc(x)}" placeholder="예: 치킨 기프티콘" aria-label="${rk} 상품"></span>`;
    return `<span class="pay-input"><input class="input" type="number" inputmode="decimal" min="0.1" max="100" step="0.1" data-pay-i="${i}" value="${x > 0 ? x : ''}" aria-label="${rk} 비율"><i>%</i></span>`;
  }
  function payoutEditor(pool) {
    const mode = UI.payEdit.mode, d = payDraft(), st = payDraftState(mode, d), pay = S.game.payout;
    const amts = mode === 'pct' ? payoutAmounts(pool, d) : [];
    const rows = d.map((x, i) => `<div class="pay-edit-row ${mode === 'pct' ? '' : 'wide'}"><span class="pay-rk">${i + 1}등</span>
        ${payEditInput(mode, x, i)}
        ${mode === 'pct' ? `<b class="pay-amt" data-pay-amt="${i}">${won(amts[i])}</b>` : ''}</div>`).join('');
    // 다른 방식에서 비율로 바꾸는 중이거나 직접 정한 비율이면 '자동으로' 도 고를 수 있게
    const autoBtn = mode === 'pct' && (payMode() !== 'pct' || !pay.auto) ? '<button class="btn btn-sm btn-ghost" data-action="pay-auto">자동으로</button>' : '';
    return `<section class="card pay-card editing">
      <div class="card-title"><span class="ct-name">${icon('trophy')} 시상 ${PAY_WORD[mode]} 수정</span>${autoBtn ? `<span class="row ct-tools">${autoBtn}</span>` : ''}</div>
      ${payModeChips(mode)}
      <p class="hint pay-mode-note">${payModeNote(mode)}</p>
      <div class="pay-list">${rows}</div>
      <div class="row wrap" style="margin-top:12px">
        <button class="btn btn-sm" data-action="pay-add" ${d.length >= PAY_MAX ? 'disabled' : ''}>${icon('plus')} 순위 추가</button>
        <button class="btn btn-sm" data-action="pay-del" ${d.length <= 1 ? 'disabled' : ''}>${icon('minus')} 마지막 순위 삭제</button></div>
      <p class="pay-sum" data-pay-sum>${st.msg}</p>
      <div class="m-actions"><button class="btn" data-action="pay-cancel">취소</button><button class="btn btn-gold" data-action="pay-save" ${st.ok ? '' : 'disabled'}>저장</button></div></section>`;
  }
  // 플레이 중 한 줄: 이름(누르면 시트) + 빠른 버튼
  function liveRow(p, aliveCount) {
    const g = S.game, locked = inHand(p.id), dis = locked ? 'disabled' : '';
    const tags = [];
    if (locked) tags.push('<span class="tag gold">핸드 중</span>');
    if (S.finished && aliveCount === 1) tags.push('<span class="tag gold">우승</span>');
    else if (p.stack <= 0) tags.push('<span class="tag red">칩 없음</span>');
    const btns = [];
    if (g.rebuy.on && rebuyOpen()) btns.push(`<button class="sbtn gold" data-action="s-rebuy" data-id="${p.id}" ${dis}>+리바이</button>`);
    if (g.addon.on) btns.push(`<button class="sbtn gold" data-action="s-addon" data-id="${p.id}" ${dis}>+애드온</button>`);
    if (aliveCount > 1) btns.push(`<button class="sbtn red" data-action="s-out" data-id="${p.id}" ${dis}>탈락</button>`);
    return `<div class="srow ${locked ? 'locked' : ''}">
      <button class="srow-main" data-action="player-sheet" data-id="${p.id}">
        <span class="seat-no">${p.seat || '–'}</span>
        <span class="avatar" style="--c:${p.color}">${esc(initial(p.name))}</span>
        <span class="pinfo"><span class="pname">${esc(p.name)} ${tags.join('')}</span><span class="psub">${countText(p)} · ${won(p.invested)}</span></span>
        <span class="srow-more" aria-hidden="true">›</span></button>
      ${btns.length ? `<div class="srow-acts">${btns.join('')}</div>` : ''}
      ${locked ? '<p class="srow-note">핸드 진행 중이에요 · 핸드가 끝나면 처리할 수 있어요</p>' : ''}</div>`;
  }
  // 탈락 한 줄: 순위 · 이름 · 엔트리 횟수 · 시상 배지 (+ 리엔트리)
  function outRow(p, places) {
    const g = S.game, rk = rankOf(p), pl = places[rk - 1];
    const canRe = g.rebuy.on && rebuyOpen();
    return `<div class="srow out">
      <button class="srow-main" data-action="player-sheet" data-id="${p.id}">
        <span class="rank-no">${rk}<small>위</small></span>
        <span class="avatar sm" style="--c:${p.color}">${esc(initial(p.name))}</span>
        <span class="pinfo"><span class="pname">${esc(p.name)}</span><span class="psub">엔트리 ${entryOf(p)}회 · ${won(p.invested)}</span></span>
        ${hasPrize(pl) ? `<span class="prize-badge ${pl.amount == null ? 'text' : ''}" title="${esc(pl.label)}"><small>시상</small><span class="pb-v">${esc(pl.label)}</span></span>` : ''}</button>
      ${canRe ? `<div class="srow-acts"><button class="sbtn gold" data-action="s-reenter" data-id="${p.id}">리엔트리 · ${won(g.buyIn.won)}</button></div>` : ''}</div>`;
  }
  // 게임이 끝났을 때 맨 위 결과 카드
  function resultCard() {
    const list = standings(), champ = list[0], places = prizePlaces();
    const re = reentryCount();
    const rows = list.slice(0, Math.max(1, places.length)).map((p, i) => {
      const pl = places[i];
      const v = !hasPrize(pl) ? '–' : pl.amount == null ? esc(pl.label) : `${pl.label}${pl.pct != null ? `<small>${pl.pct}%</small>` : ''}`;
      return `<div class="result-row ${i === 0 ? 'first' : ''}"><span class="rk">${i + 1}</span>
        <span class="rn">${esc(p.name)}<small>엔트리 ${entryOf(p)}회 · ${won(p.invested)}</small></span>
        <span class="rv ${pl && pl.amount == null ? 'text' : ''}">${v}</span></div>`;
    }).join('');
    return `<section class="card result-card">
      <div class="rc-head"><div class="trophy">${icon('trophy')}</div>
        <div class="rc-text"><div class="rc-k">게임 종료</div><h2 class="rc-title">${esc(champ.name)} 우승!</h2>
        <p class="hint">엔트리 ${entryCount()}${re ? ` (리엔트리 ${re})` : ''} · ${W('상금 풀', '총 포인트')} ${won(prizePool())}</p></div></div>
      <div class="result-list">${rows}</div>
      <div class="rc-actions"><button class="btn" data-action="copy-result">${icon('copy')} 결과 복사</button>
        <button class="btn btn-gold" data-action="new-game">새 판 시작</button></div></section>`;
  }
  function renderPlayersT() {
    const g = S.game, r = g.rebuy;
    const alive = S.players.filter((p) => p.status !== 'out').sort((a, b) => (a.seat || 99) - (b.seat || 99));
    const out = S.players.filter((p) => p.status === 'out').sort((a, b) => b.outSeq - a.outSeq);
    const places = prizePlaces(), mode = payMode(), re = reentryCount();
    const payTxt = mode === 'fixed' ? '고정 금액' : mode === 'prize' ? '상품' : g.payout.auto ? '자동' : '직접 설정';
    const rebuyTxt = !r.on ? '리바이 없음' : rebuyOpen() ? (r.until ? `리바이 Lv ${r.until}까지` : '리바이 계속 가능') : '리바이 마감';
    const stats = `
      <div class="stat"><div class="k">엔트리</div><div class="v">${entryCount()}</div><div class="s">${re ? `리엔트리 ${re} 포함` : '리엔트리 없음'}</div></div>
      <div class="stat"><div class="k">남은 인원</div><div class="v">${alive.length}<small>/ ${S.players.length}</small></div><div class="s">${rebuyTxt}</div></div>
      <div class="stat"><div class="k">${W('상금 풀', '총 포인트')}</div><div class="v">${won(prizePool())}</div><div class="s">리바이 ${sum(S.players, (p) => p.rebuys || 0)} · 애드온 ${sum(S.players, (p) => p.addons || 0)}</div></div>
      <div class="stat"><div class="k">시상 인원</div><div class="v">${places.length}<small>명</small></div><div class="s">${payTxt}</div></div>`;
    return `<div class="page settle">
      ${settleHead()}
      ${S.finished && alive.length === 1 ? resultCard() : ''}
      <div class="stat-row">${stats}</div>
      ${payoutCard()}
      <div class="section-label">플레이 중 · ${alive.length}명</div>
      <div class="settle-list">${alive.map((p) => liveRow(p, alive.length)).join('') || '<div class="empty-note">‘+ 참가 추가’를 눌러 참가자를 넣으세요</div>'}</div>
      ${out.length ? `<div class="section-label">탈락 · ${out.length}명</div><div class="settle-list">${out.map((p) => outRow(p, places)).join('')}</div>` : ''}
      <p class="hint" style="margin-top:18px">핸드를 기록하지 않아도 참가 · 리바이 · 애드온 횟수와 탈락 순서만 누르면 시상이 자동으로 계산돼요. 이름을 누르면 칩 수정 · 자리 이동 · 횟수 취소 · 탈락 취소를 할 수 있어요.</p>
    </div>`;
  }
  // 캐시 손익 줄 (정산 화면 · 결과 창 공통)
  function cashRows() {
    return S.players.slice().sort((a, b) => cashNet(b) - cashNet(a)).map((p, i) => {
      const n = cashNet(p);
      return `<div class="result-row"><span class="rk">${i + 1}</span>
        <span class="rn">${esc(p.name)}<small>바이인 ${won(p.invested)} → ${won(Math.round(cashValue(p)))}</small></span>
        <span class="rv ${n > 0 ? 'plus' : n < 0 ? 'minus' : ''}">${signed(n)}${unit()}</span></div>`;
    }).join('');
  }
  const cashNetNote = () => W('남은 칩을 돈으로 바꿨을 때의 손익이에요', '남은 칩을 포인트로 환산한 득실이에요') + ` (${chipValueText()})`;
  function renderPlayersC() {
    const alive = S.players.filter((p) => p.status !== 'out').sort((a, b) => (a.seat || 99) - (b.seat || 99));
    const out = S.players.filter((p) => p.status === 'out').sort((a, b) => b.outSeq - a.outSeq);
    const chips = sum(alive, (p) => p.stack);
    const stats = `<div class="stat"><div class="k">앉은 인원</div><div class="v">${seated().length}<small>/ ${MAX_SEATS}</small></div></div>
         <div class="stat"><div class="k">테이블 칩</div><div class="v">${fmt(chips)}</div></div>
         <div class="stat"><div class="k">총 바이인</div><div class="v">${won(prizePool())}</div></div>
         <div class="stat"><div class="k">칩 가치</div><div class="v" style="font-size:18px">${chipValueText()}</div></div>`;
    return `<div class="page settle">
      ${settleHead()}
      <div class="stat-row">${stats}</div>
      <section class="card">
        <div class="card-title"><span class="ct-name">${icon('chip')} ${W('손익', '득실')}</span>
          ${S.players.length ? `<button class="btn btn-sm" data-action="copy-result">${icon('copy')} 결과 복사</button>` : ''}</div>
        ${S.players.length ? `<div class="result-list">${cashRows()}</div>` : '<div class="empty-note">‘+ 참가 추가’를 눌러 플레이어를 넣으세요</div>'}
        <p class="hint" style="margin-top:10px">${cashNetNote()}.</p></section>
      <div class="section-label">플레이 중 · ${alive.length}명</div>
      <div class="player-grid">${alive.map(pcard).join('') || '<div class="empty-note">플레이 중인 사람이 없어요</div>'}</div>
      ${out.length ? `<div class="section-label">퇴장 · ${out.length}명</div><div class="player-grid">${out.map(pcard).join('')}</div>` : ''}
      <p class="hint" style="margin-top:18px">플레이어를 누르면 추가 바이인 · 칩 수정 · 자리 비움 · ${W('정산', '결과 확인')}을 할 수 있어요.</p>
    </div>`;
  }
  const renderPlayers = () => (isT() ? renderPlayersT() : renderPlayersC());

  // ----- 결과 복사
  function resultText() {
    const head = `[홀덤 매니저] ${gameTitle()} 결과`;
    if (!isT()) {
      const lines = [head, `총 바이인 ${won(prizePool())} · ${chipValueText()}`];
      S.players.slice().sort((a, b) => cashNet(b) - cashNet(a)).forEach((p) => {
        lines.push(`${p.name} ${signed(cashNet(p))}${unit()} (바이인 ${won(p.invested)} → ${won(Math.round(cashValue(p)))})`);
      });
      return lines.join('\n');
    }
    const list = standings(), places = prizePlaces(), re = reentryCount();
    const lines = [head, `엔트리 ${entryCount()}${re ? ` (리엔트리 ${re})` : ''} · 총 ${won(prizePool())}`];
    const n = Math.min(list.length, Math.max(1, places.length));
    // 금액이면 "1위 민수 50,000P", 상품이면 "1위 민수 · 치킨 기프티콘"
    const prizeText = (pl) => (!hasPrize(pl) ? '' : pl.amount == null ? ' · ' + pl.label : ' ' + pl.label);
    list.slice(0, n).forEach((p, i) => lines.push(`${i + 1}위 ${p.name}${prizeText(places[i])}`));
    const rest = list.slice(n).map((p, i) => `${n + i + 1}위 ${p.name}`);
    if (rest.length) lines.push('탈락 순위: ' + rest.join(', '));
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
    if (ok) return toast('결과를 복사했어요 — 카톡에 붙여넣기 하세요', 'ok');
    openModal(`<h3 class="m-title">결과 복사</h3><p class="m-body">자동 복사가 안 되는 환경이에요. 아래 글을 길게 눌러 복사하세요.</p>
      <textarea class="input copy-area" readonly>${esc(text)}</textarea>
      <div class="m-actions"><button class="btn" data-action="modal-close">닫기</button></div>`);
  }

  // ----- 지난 판 멤버 불러오기
  function openImport() {
    const list = importCandidates();
    if (!list.length) return toast('불러올 지난 판 멤버가 없어요');
    UI.importList = list;
    UI.importSel = list.map(() => true);
    openModal(`<h3 class="m-title">지난 판 멤버 불러오기</h3>
      <p class="m-body">참가할 사람을 고르세요 · 바이인 1회(${won(S.game.buyIn.won)})로 추가돼요</p>
      <div class="import-tools"><button class="btn btn-sm btn-ghost" data-action="import-all" data-import-all></button><span class="hint" data-import-count></span></div>
      <div class="import-chips">${list.map((name, i) => `<button class="pchip on" data-action="import-toggle" data-i="${i}" aria-pressed="true"><span class="avatar" style="--c:${COLORS[i % COLORS.length]}">${esc(initial(name))}</span>${esc(name)}</button>`).join('')}</div>
      <p class="hint" style="margin-top:10px" data-import-note></p>
      <div class="m-actions"><button class="btn" data-action="modal-close">취소</button><button class="btn btn-gold" data-action="import-save" data-import-save></button></div>`);
    updateImportUi();
  }
  function updateImportUi() {
    const n = UI.importSel.filter(Boolean).length, all = n === UI.importList.length, free = freeSeats().length;
    $$('[data-action="import-toggle"]').forEach((b) => { const on = !!UI.importSel[+b.dataset.i]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    const allBtn = $('[data-import-all]');
    if (allBtn) allBtn.textContent = all ? '전체 해제' : '전체 선택';
    const cnt = $('[data-import-count]');
    if (cnt) cnt.textContent = `${n}명 선택`;
    const note = $('[data-import-note]');
    if (note) note.textContent = n > free ? `빈 자리가 ${free}개라 ${n - free}명은 자리 없이 추가돼요 (팟 계산 탭에서 나중에 앉힐 수 있어요).` : '';
    const ok = $('[data-import-save]');
    if (ok) { ok.textContent = n ? `${n}명 추가` : '추가'; ok.disabled = !n; }
  }

  // ----- 설정 화면
  function renderSettings() {
    const g = S.game, t = isT();
    return `<div class="page narrow">
      <div class="page-head"><h1 class="page-title">설정</h1></div>
      <section class="card">
        <h2 class="sec-title">게임</h2>
        <div class="field"><label>게임 이름</label><input class="input" data-bind="game.name" value="${esc(g.name)}" placeholder="${t ? '토너먼트' : '캐시 게임'}" maxlength="20"></div>
        <p class="hint" style="margin-top:10px">게임 방식: <b>${t ? '토너먼트' : '캐시 게임'}</b> · 방식을 바꾸려면 새 게임을 시작하세요.</p>
      </section>
      <section class="card" id="sec-buyin">${renderBuyIn()}</section>
      <section class="card" id="sec-blinds">${t ? renderStructure(true) : renderCashBlinds()}</section>
      <section class="card">
        <h2 class="sec-title">알림 · 화면</h2>
        ${t ? toggleRow('prefs.sound', '레벨업 알림음', '블라인드가 오를 때 소리로 알려줘요', S.prefs.sound) : ''}
        ${toggleRow('prefs.vibrate', '진동', t ? '블라인드업 · 휴식 알림과 버튼을 누를 때 진동 (안드로이드)' : '버튼을 누를 때 진동 (안드로이드)', S.prefs.vibrate)}
        ${toggleRow('prefs.wake', '화면 꺼짐 방지', '게임 중에는 화면이 자동으로 꺼지지 않아요', S.prefs.wake)}
        ${toggleRow('prefs.money', '금액(원) 단위로 표시', '끄면 포인트(P)로 표시해요 · 칩 계산은 똑같아요', S.prefs.money, true)}
        <div class="row wrap" style="margin-top:12px">
          ${t ? `<button class="btn btn-sm" data-action="test-sound">${icon('sound')} 알림 테스트</button>` : ''}
          <button class="btn btn-sm" data-action="fullscreen">${icon('full')} 전체 화면</button></div>
      </section>
      <section class="card">
        <h2 class="sec-title">게임 관리</h2>
        <div class="row wrap">
          <button class="btn" data-action="results">${icon('trophy')} ${t ? '순위 보기' : W('정산 보기', '결과 보기')}</button>
          <button class="btn btn-danger-ghost" data-action="new-game">새 게임 시작</button></div>
        <p class="hint" style="margin-top:12px">모든 기록은 이 기기의 브라우저에 자동 저장돼요. 앱을 닫았다 열어도 이어서 진행할 수 있어요.</p>
      </section>
      <section class="card app-info">
        <h2 class="sec-title">앱 정보</h2>
        <div class="info-row"><span>버전</span><b>${APP_VERSION}</b></div>
        <div class="info-row"><span>만든 사람</span><b>${APP_AUTHOR}</b></div>
        <div class="info-row"><span>개인정보</span><a class="info-link" href="${PRIVACY_URL}" target="_blank" rel="noopener">개인정보처리방침 ›</a></div>
        <p class="hint" style="margin-top:12px">실제 돈을 거는 도박용 앱이 아니에요. 친선 게임의 블라인드 타이머 · 칩 계산 도구예요.</p>
        <p class="copyright">© 2026 ${APP_AUTHOR}. All rights reserved.</p>
      </section>
    </div>`;
  }

  // 타이머만 크게 보여주는 화면 (메뉴·버튼 없이)
  function renderFocus() {
    const exit = `<button class="focus-exit" data-action="focus-off">${icon('x')} 나가기</button>`;
    if (!isT()) {
      const c = S.game.cash;
      return `<div class="focus">${exit}
        <div class="f-level">CASH GAME</div>
        <div class="f-blinds">${fmt(c.sb)} / ${fmt(c.bb)}</div>${anteLine(currentBlinds().ante)}
        <div class="f-next">경과 시간</div>
        <div class="f-time small" data-clock="elapsed"></div></div>`;
    }
    const c = S.clock, L = curLevel(), brk = !!L.brk, nx = nextBlindLevel(), bl = blindsAt(c.level);
    const alive = activePlayers(), chips = sum(alive, (p) => p.stack);
    return `<div class="focus ${brk ? 'is-break' : ''}">${exit}
      ${!c.running ? '<div class="paused-badge">일시정지</div>' : ''}
      <div class="f-level">${brk ? icon('coffee') + ' BREAK TIME' : 'LEVEL ' + levelNo(c.level)}</div>
      <div class="f-time time ${c.running ? '' : 'paused'}" data-clock="time" data-action="clock-toggle" role="button" tabindex="0" aria-label="${clockAria(c)}">${fmtTime(clockRemain())}</div>
      ${tapHint(c)}
      <div class="progress f-progress"><i data-clock="bar"></i></div>
      <div class="f-blinds">${brk ? (nx ? '<small>휴식 후</small> ' + fmt(nx.sb) + ' / ' + fmt(nx.bb) : '휴식 중') : fmt(bl.sb) + ' / ' + fmt(bl.bb)}</div>
      ${brk ? (nx ? anteLine(lvAnte(nx)) : '') : anteLine(lvAnte(bl))}
      <div class="f-next">${!brk && nx ? `다음 <b>${fmt(nx.sb)} / ${fmt(nx.bb)}</b>${anteTag(lvAnte(nx))} · ` : ''}<span data-clock="nextbreak"></span></div>
      ${S.players.length ? `<div class="f-stats"><span>남은 인원 <b>${alive.length}/${S.players.length}</b></span><span>평균 스택 <b>${fmt(alive.length ? chips / alive.length : 0)}</b></span><span>${W('총 상금', '총 바이인')} <b>${won(sum(S.players, (p) => p.invested))}</b></span></div>` : ''}
      <button class="f-play" data-action="clock-toggle" aria-label="${c.running ? '일시정지' : '시작'}">${icon(c.running ? 'pause' : 'play')}</button>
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
    if (!(g.buyIn.won > 0 && g.buyIn.chips > 0)) return toast(`바이인 ${W('금액', '포인트')}와 칩을 확인하세요`, 'warn');
    if (isT() && !g.levels.some((l) => !l.brk && l.sb > 0 && l.bb > 0)) return toast('블라인드 레벨을 1개 이상 만들어 주세요', 'warn');
    if (!isT() && !(g.cash.sb > 0 && g.cash.bb >= g.cash.sb)) return toast('블라인드 금액을 확인하세요', 'warn');
    S.players = [];
    S.started = true;
    S.startedAt = Date.now();
    S.screen = isT() ? 'clock' : 'table';   // 토너먼트 = 타이머, 캐시 = 팟 계산
    resetClock();
    Object.assign(S, { button: 1, handNo: 0, hand: null, undo: [], lastHand: null, outSeq: 0, finished: false });
    save();
    render();
    keepAwake();
    toast(isT() ? '게임 시작! ▶ 버튼을 누르면 타이머가 시작돼요' : '게임 시작! 빈 자리를 눌러 플레이어를 앉히세요', 'ok');
  }
  function startHand() {
    const el = eligible();
    if (el.length < 2) return toast('칩이 있는 플레이어가 2명 이상 필요해요', 'warn');
    const bl = currentBlinds();
    if (!(bl.sb > 0 && bl.bb > 0)) return toast('블라인드 금액을 확인하세요', 'warn');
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
      return toast(e.message, 'warn');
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
    if (!(await confirmBox({ title: '직전 핸드로 돌아갈까요?', body: '칩 분배 전 상태로 돌아가요. 그 뒤에 한 리바이·탈락 처리도 함께 취소돼요.', ok: '되돌리기' }))) return;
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
    toast('직전 핸드 결과 화면으로 돌아왔어요', 'ok');
  }
  function eliminate(p) {
    p.status = 'out';
    p.seat = null;
    p.stack = 0;
    S.outSeq++;
    p.outSeq = S.outSeq;
    toast(`${p.name} 탈락 · ${activePlayers().length + 1}위`);
  }
  function addRebuy(p) {
    const r = S.game.rebuy;
    p.stack += r.chips;
    p.invested += r.won;
    p.rebuys++;
  }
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
    toast(`${p.name} 리엔트리 · ${p.seat ? p.seat + '번 자리' : '자리 없음'}`, 'ok');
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
      ? `<button class="btn btn-red" data-action="bust-out">탈락 (${activePlayers().length}위)</button>
         <button class="btn btn-gold" data-action="bust-rebuy">리바이 ${won(g.rebuy.won)}</button>`
      : `<button class="btn" data-action="bust-away">자리 비움</button>
         <button class="btn btn-danger-ghost" data-action="bust-leave">퇴장</button>
         <button class="btn btn-gold" data-action="bust-topup">추가 바이인</button>`;
    openModal(`<div class="m-head"><span class="avatar lg" style="--c:${p.color}">${esc(initial(p.name))}</span>
      <div><div class="m-name">${esc(p.name)}</div><div class="m-sub">칩을 모두 잃었어요</div></div></div>
      <p class="m-body">${isT() ? `리바이하면 ${fmt(g.rebuy.chips)}칩을 받고 계속 플레이해요.` : `추가 바이인을 하거나, 잠시 빠지거나, ${W('정산하고', '결과를 남기고')} 나갈 수 있어요.`}</p>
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
      const places = prizePlaces(), re = reentryCount();
      const info = `${W('상금 풀', '총 포인트')} ${won(pool)} · 엔트리 ${entryCount()}${re ? ` (리엔트리 ${re})` : ''}`;
      head = champ
        ? `<div class="trophy">${icon('trophy')}</div><h3 class="m-title" style="text-align:center">${esc(champ.name)} 우승!</h3>
           <p class="m-body" style="text-align:center">${info} · ${S.handNo}핸드</p>`
        : `<h3 class="m-title">현재 순위</h3><p class="m-body">${info} · 남은 사람은 칩 순서</p>`;
      // 시상액: 순위가 확정된 사람(탈락자 · 우승자)만 표시
      rows = list.map((p, i) => {
        const pl = (p.status === 'out' || champ) && hasPrize(places[i]) ? places[i] : null;
        return `<div class="result-row has-prize ${i === 0 && champ ? 'first' : ''}"><span class="rk">${i + 1}</span>
          <span class="rn">${esc(p.name)}<small>${p.status === 'out' ? '탈락' : fmt(p.stack) + '칩'}</small></span>
          <span class="rv">${won(p.invested)}<small>엔트리 ${entryOf(p)}회</small></span>
          <span class="rv prize ${pl ? '' : 'none'} ${pl && pl.amount == null ? 'text' : ''}">${pl ? esc(pl.label) : '–'}<small>시상</small></span></div>`;
      }).join('');
      canCopy = !!champ;
    } else {
      head = `<h3 class="m-title">${W('정산', '결과')}</h3><p class="m-body">${cashNetNote()}.</p>`;
      rows = cashRows();
    }
    openModal(`${head}<div class="result-list">${rows}</div>
      <div class="m-actions"><button class="btn" data-action="modal-close">닫기</button>
      ${canCopy ? `<button class="btn" data-action="copy-result">${icon('copy')} 결과 복사</button>` : ''}
      <button class="btn btn-gold" data-action="new-game">새 게임</button></div>`);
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
      if (p.rebuys > 0) tiles.push(tile('p-rebuy-undo', '리바이 1회 취소', `${p.rebuys}회 → ${p.rebuys - 1}회 · −${fmt(g.rebuy.chips)}칩`, '', locked));
      if (p.addons > 0) tiles.push(tile('p-addon-undo', '애드온 1회 취소', `${p.addons}회 → ${p.addons - 1}회 · −${fmt(g.addon.chips)}칩`, '', locked));
    };
    if (p.status !== 'out') {
      if (t) {
        if (g.rebuy.on) tiles.push(tile('p-rebuy', '리바이', rebuyOpen() ? `+${fmt(g.rebuy.chips)}칩 · ${won(g.rebuy.won)}` : '리바이 기간이 끝났어요', 'gold', locked || !rebuyOpen()));
        if (g.addon.on) tiles.push(tile('p-addon', '애드온', `+${fmt(g.addon.chips)}칩 · ${won(g.addon.won)}`, 'gold', locked));
        undoTiles();
      } else tiles.push(tile('p-topup', '추가 바이인', '금액을 정해서 칩 추가', 'gold', locked));
      tiles.push(tile('p-chips', '칩 수정', '잘못된 칩 개수 바로잡기', '', locked));
      tiles.push(tile('p-seat', '자리 이동', p.seat ? p.seat + '번 자리' : '자리 없음', '', locked));
      tiles.push(tile('p-rename', '이름 변경', esc(p.name)));
      if (!t) tiles.push(tile('p-away', p.status === 'away' ? '자리 복귀' : '자리 비움', p.status === 'away' ? '다음 핸드부터 참여' : '핸드에서 잠시 빠지기', '', locked));
      tiles.push(t ? tile('p-out', '탈락 처리', '순위를 기록하고 자리에서 빼기', 'danger', locked) : tile('p-leave', W('정산 후 퇴장', '결과 기록 후 퇴장'), `남은 칩 ≈ ${won(Math.round(p.stack / chipRatio()))}`, 'danger', locked));
    } else {
      if (t && g.rebuy.on && rebuyOpen()) tiles.push(tile('p-reenter', '리엔트리', `+${fmt(g.buyIn.chips)}칩 · ${won(g.buyIn.won)}`, 'gold'));
      tiles.push(tile('p-restore', t ? '탈락 취소' : '다시 참가', t ? '잘못 처리한 탈락 되돌리기' : '새로 바이인하고 앉기'));
      undoTiles();
      tiles.push(tile('p-rename', '이름 변경', esc(p.name)));
    }
    if (!locked) tiles.push(tile('p-delete', '목록에서 삭제', '잘못 추가한 경우', 'danger'));
    const where = p.status === 'out' ? (t ? `${standings().indexOf(p) + 1}위 · 탈락` : '퇴장') : p.seat ? `${p.seat}번 자리${p.status === 'away' ? ' · 자리 비움' : ''}` : '자리 없음';
    const sub = t ? `${where}<br>${countText(p)}` : where;
    const stackSub = t ? `${won(p.invested)} 투자` : `${signed(cashNet(p))}${unit()}`;
    openModal(`<div class="m-head"><span class="avatar lg" style="--c:${p.color}">${esc(initial(p.name))}</span>
        <div><div class="m-name">${esc(p.name)}</div><div class="m-sub">${sub}</div></div>
        <div class="m-stack"><b>${fmt(p.stack)}</b><small>${stackSub}</small></div></div>
      ${locked ? '<p class="hint" style="margin-bottom:12px">핸드 진행 중이라 칩 관련 기능은 핸드가 끝난 뒤 쓸 수 있어요.</p>' : ''}
      <div class="m-grid">${tiles.join('')}</div>
      <div class="m-actions"><button class="btn" data-action="modal-close">닫기</button></div>`);
  }
  function openSeatPicker(id) {
    const p = player(id);
    const btns = [];
    for (let n = 1; n <= MAX_SEATS; n++) {
      const o = seated().find((q) => q.seat === n);
      btns.push(`<button class="${p.seat === n ? 'cur' : ''} ${o && o !== p ? 'taken' : ''}" data-action="seat-pick" data-n="${n}">${n}<span>${o ? esc(o.name) : '빈 자리'}</span></button>`);
    }
    openModal(`<h3 class="m-title">자리 이동</h3><p class="m-body">${esc(p.name)} — 다른 사람 자리를 누르면 서로 바꿔요</p>
      <div class="seat-pick" style="margin-top:14px">${btns.join('')}</div>
      <div class="m-actions"><button class="btn" data-action="modal-close">닫기</button></div>`);
  }
  // 새 플레이어 바이인 입력 (토너먼트: 바이인 1회 안내 / 캐시: 금액 입력) — 추가 · 앉히기 모달 공통
  function npBuyInFields() {
    const g = S.game;
    return isT()
      ? `<p class="hint">바이인 <b>${won(g.buyIn.won)}</b> → <b>${fmt(g.buyIn.chips)}칩</b>${S.handNo > 0 ? ' (레이트 등록)' : ''}</p>`
      : `<div class="field"><label>바이인 ${W('금액', '포인트')} (${unit()})</label><input class="input" id="np-won" type="number" inputmode="numeric" value="${g.buyIn.won}">
         <div class="chips-row">${[10000, 20000, 30000, 50000].map((v) => `<button class="chip-opt" data-action="np-won" data-v="${v}">${fmtMan(v)}</button>`).join('')}</div>
         <p class="hint" id="np-chips">→ ${fmt(g.buyIn.won * chipRatio())}칩</p></div>`;
  }
  function openAddPlayer() {
    const free = freeSeats();
    // 자리가 다 차도 자리 없이 추가할 수 있어요 (10명 넘게 정산 가능)
    UI.npSeat = bestFreeSeat();
    const seatOpts = free.map((n) => `<button class="chip-opt ${n === UI.npSeat ? 'on' : ''}" data-action="np-seat" data-n="${n}">${n}번</button>`).join('')
      + `<button class="chip-opt ${UI.npSeat == null ? 'on' : ''}" data-action="np-seat" data-n="0">자리 없이</button>`;
    openModal(`<h3 class="m-title">플레이어 추가</h3>
      <div class="stack-v" style="margin-top:14px">
        <div class="field"><label>이름</label><input class="input" id="np-name" maxlength="10" placeholder="이름" autofocus></div>
        <div class="field"><label>자리</label><div class="chips-row" style="margin-top:0">${seatOpts}</div>
          ${free.length ? '' : '<p class="hint" style="margin-top:6px">10자리가 모두 찼어요. 자리 없이 추가되고, 자리가 나면 팟 계산 탭에서 앉힐 수 있어요.</p>'}</div>
        ${npBuyInFields()}
      </div>
      <div class="m-actions"><button class="btn" data-action="modal-close">취소</button><button class="btn btn-gold" data-action="np-save">추가</button></div>`);
  }
  // 팟 계산 화면에서 빈 자리를 눌렀을 때: 자리 없는 사람을 앉히거나 새 플레이어를 만들어 앉힌다
  function openSeatAdd(n) {
    UI.npSeat = n;
    const waiting = S.players.filter((p) => !p.seat && p.status !== 'out');
    const list = waiting.length ? `<div class="field"><span class="field-label">자리 없는 플레이어</span>
        <div class="sit-list">${waiting.map((p) => `<button class="pchip" data-action="seat-sit" data-id="${p.id}"><span class="avatar" style="--c:${p.color}">${esc(initial(p.name))}</span>${esc(p.name)}</button>`).join('')}</div></div>
        <div class="or-line"><span>또는 새 플레이어</span></div>` : '';
    openModal(`<h3 class="m-title">${n}번 자리에 앉히기</h3>
      <div class="stack-v" style="margin-top:14px">
        ${list}
        <div class="field"><label>이름</label><input class="input" id="np-name" maxlength="10" placeholder="새 플레이어 이름" ${waiting.length ? '' : 'autofocus'}></div>
        ${npBuyInFields()}
      </div>
      <div class="m-actions"><button class="btn" data-action="modal-close">취소</button><button class="btn btn-gold" data-action="np-save">앉히기</button></div>`);
  }
  async function editLevelsMinutes() {
    const firstLv = levels().find((l) => !l.brk);
    const v = await promptNumber({ title: '레벨 시간 직접 입력', body: '모든 블라인드 레벨의 시간을 바꿔요 (휴식 제외)', value: firstLv ? firstLv.min : 15, min: 1, quick: [['10분', 10], ['12분', 12], ['15분', 15], ['20분', 20]], preview: (m) => (m > 0 ? `레벨당 ${m}분` : '') });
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
      if (S.started && !(await confirmBox({ title: '시작 블라인드를 바꿀까요?', body: '블라인드 구조가 새로 만들어져요. 현재 레벨 번호는 유지돼요.' }))) return;
      S.game.startBB = v;
      S.game.templateName = '';
      if (S.game.preset === 'custom') S.game.preset = 'standard';
      S.game.levels = applyAntes(applyTimes(buildLevels(S.game.preset, S.game.buyIn.chips, v)));
      if (!S.started) resetClock(); else S.clock.level = Math.min(S.clock.level, levels().length - 1);
      save();
      render();
    },
    async preset(d) {
      if (S.started && !(await confirmBox({ title: `${PRESETS[d.k].label} 구조로 바꿀까요?`, body: '지금 블라인드 구조가 새 프리셋으로 바뀌어요. 현재 레벨 번호는 유지돼요.' }))) return;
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
        if (S.started && !(await confirmBox({ title: '앤티 방식을 바꿀까요?', body: '블라인드 구조의 앤티 금액이 새로 계산돼요. 다음 핸드부터 적용돼요.' }))) return;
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
      if (S.started && !(await confirmBox({ title: `앤티를 ${v}레벨부터 받을까요?`, body: '블라인드 구조의 앤티 금액이 새로 계산돼요. 다음 핸드부터 적용돼요.' }))) return;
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
      if (L.filter((l) => !l.brk).length <= 1 && !L[i].brk) return toast('블라인드 레벨은 1개 이상 있어야 해요', 'warn');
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
          if (c.level >= levels().length - 1) return toast('마지막 레벨이에요. 설정에서 레벨을 추가하세요', 'warn');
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
      toast(L.brk ? '휴식 시간' : `LEVEL ${levelNo(S.clock.level)} · ${fmt(L.sb)} / ${fmt(L.bb)}${anteLabel(lvAnte(L)) ? ' · ' + anteLabel(lvAnte(L)) : ''}`);
    },
    'clock-add'(d) { setRemain(clamp(clockRemain() + +d.ms, 0, 6 * 3600000)); save(); updateClock(); },
    async 'clock-goto'(d) {
      const i = +d.i;
      if (i === S.clock.level) return;
      const L = levels()[i];
      if (!(await confirmBox({ title: `${L.brk ? '휴식' : 'LEVEL ' + levelNo(i)}로 이동할까요?`, body: L.brk ? '' : `블라인드 ${fmt(L.sb)} / ${fmt(L.bb)}${anteLabel(lvAnte(L)) ? ' · ' + anteLabel(lvAnte(L)) : ''} · 시간은 처음부터 시작해요` }))) return;
      gotoLevel(i);
      save();
      render();
    },
    'test-sound'() {
      // 세 가지 알림음을 차례로 들려준다
      audio();
      SND.level(); vibrate([300, 120, 300]); toast('① 블라인드 업');
      setTimeout(() => { SND.brk(); toast('② 휴식 시작'); }, 3000);
      setTimeout(() => { SND.resume(); toast('③ 휴식 끝'); }, 6500);
    },

    // 테이블
    'hand-start'() { tap(); startHand(); },
    'random-button'() {
      const el = eligible();
      if (el.length < 2) return;
      S.button = el[Math.floor(Math.random() * el.length)].seat;
      save();
      render();
      toast(`딜러 버튼: ${buttonPlayer().name}`);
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
      if (!(await confirmBox({ title: '이번 핸드를 취소할까요?', body: '모든 칩이 핸드 시작 전으로 돌아가요.', ok: '핸드 취소', danger: true }))) return;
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
      try { E.settle(S.hand, S.hand.sel); } catch (e) { S.hand = JSON.parse(snap); return toast(e.message, 'warn'); }
      S.undo.push(snap);
      save();
      render();
    },
    'hand-next'() { tap(); finishHand(); },
    'hand-revert': revertHand,

    // 탈락 / 칩 소진
    'bust-out'() { const p = player(UI.sheetId); eliminate(p); closeModal(); save(); render(); nextBust(); },
    'bust-rebuy'() { const p = player(UI.sheetId); addRebuy(p); closeModal(); save(); render(); toast(`${p.name} 리바이 +${fmt(S.game.rebuy.chips)}칩`, 'ok'); nextBust(); },
    'bust-away'() { const p = player(UI.sheetId); p.status = 'away'; closeModal(); save(); render(); nextBust(); },
    'bust-leave'() { const p = player(UI.sheetId); cashLeave(p); closeModal(); save(); render(); toast(`${p.name} 퇴장 · ${signed(cashNet(p))}${unit()}`); nextBust(); },
    async 'bust-topup'() {
      const p = player(UI.sheetId);
      closeModal();
      const w = await askTopUp(p);
      if (w) { addTopUp(p, w); save(); render(); toast(`${p.name} 추가 바이인 ${won(w)}`, 'ok'); nextBust(); }
      else showBustModal(p);
    },

    // 플레이어
    'player-sheet'(d) { openPlayerSheet(d.id); },
    'add-player': openAddPlayer,
    'np-seat'(d, el) { UI.npSeat = +d.n || null; $$('[data-action="np-seat"]').forEach((b) => b.classList.toggle('on', b === el)); },
    'np-won'(d) { const inp = $('#np-won'); inp.value = d.v; updateNpChips(); },
    'np-save'() {
      const name = $('#np-name').value.trim();
      if (!name) return toast('이름을 입력하세요', 'warn');
      let w;
      if (!isT()) {
        w = Math.round(Number($('#np-won').value));
        if (!(w > 0)) return toast(`바이인 ${W('금액', '포인트')}를 확인하세요`, 'warn');
      }
      // 고른 자리가 그새 찼으면 자리 없이 추가 (seat null 허용)
      const seat = UI.npSeat && !seated().some((q) => q.seat === UI.npSeat) ? UI.npSeat : null;
      const p = makePlayer(name, seat, w);
      S.players.push(p);
      closeModal();
      save();
      render();
      toast(`${name} 추가 · ${seat ? seat + '번 자리' : '자리 없음'}`, 'ok');
    },
    // 팟 계산: 빈 자리 누르기 (핸드 전에만)
    'seat-add'(d) {
      const n = +d.n;
      if (S.hand) return toast('핸드가 끝난 뒤에 자리에 앉힐 수 있어요', 'warn');
      if (!(n >= 1 && n <= MAX_SEATS) || seated().some((q) => q.seat === n)) return render();
      tap();
      openSeatAdd(n);
    },
    'seat-sit'(d) {
      const p = player(d.id), n = UI.npSeat;
      if (!p || p.seat || p.status === 'out' || !n) return closeModal();
      if (S.hand) return toast('핸드가 끝난 뒤에 자리에 앉힐 수 있어요', 'warn');
      if (seated().some((q) => q.seat === n)) { closeModal(); render(); return toast('이미 다른 사람이 앉은 자리예요', 'warn'); }
      p.seat = n;
      closeModal();
      save();
      render();
      toast(`${p.name} · ${n}번 자리`, 'ok');
    },
    async 'seat-shuffle'() {
      if (S.hand) return toast('핸드가 끝난 뒤에 자리를 섞을 수 있어요', 'warn');
      const list = seated();
      if (list.length < 2) return;
      if (!(await confirmBox({ title: '자리를 랜덤으로 섞을까요?', body: '앉아 있는 사람들을 테이블에 고르게 퍼지도록 무작위로 다시 앉혀요.' }))) return;
      if (S.hand) return;
      const seats = shuffle(spreadSeats(list.length));
      list.forEach((p, i) => { p.seat = seats[i]; });
      S.button = seats[Math.floor(Math.random() * seats.length)];
      save();
      render();
      toast('자리를 섞었어요', 'ok');
    },
    'p-rebuy'() { const p = player(UI.sheetId); addRebuy(p); closeModal(); save(); render(); toast(`${p.name} 리바이 +${fmt(S.game.rebuy.chips)}칩`, 'ok'); },
    'p-addon'() {
      const p = player(UI.sheetId);
      addAddon(p);
      closeModal();
      save();
      render();
      toast(`${p.name} 애드온 +${fmt(S.game.addon.chips)}칩`, 'ok');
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
      toast(`${p.name} 추가 바이인 ${won(w)}`, 'ok');
    },
    async 'p-chips'() {
      const p = player(UI.sheetId);
      closeModal();
      const v = await promptNumber({ title: `${p.name} 칩 수정`, body: '지금 갖고 있는 칩 개수를 입력하세요', value: p.stack, preview: (x) => (Number.isFinite(x) ? `${signed(x - p.stack)}칩` : '') });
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
        if (!p.seat) return toast('자리가 없는 사람과는 바꿀 수 없어요', 'warn');
        if (inHand(o.id)) return toast('핸드 중인 사람과는 바꿀 수 없어요', 'warn');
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
      const v = await promptText({ title: '이름 변경', value: p.name });
      if (!v) return;
      p.name = v;
      save();
      render();
    },
    'p-away'() { const p = player(UI.sheetId); p.status = p.status === 'away' ? 'in' : 'away'; closeModal(); save(); render(); },
    async 'p-out'() {
      const p = player(UI.sheetId);
      closeModal();
      if (!(await confirmBox({ title: `${p.name} 탈락 처리할까요?`, body: `${activePlayers().length}위로 기록되고 자리에서 빠져요. 남은 칩 ${fmt(p.stack)}개는 사라져요.`, ok: '탈락', danger: true }))) return;
      eliminate(p);
      save();
      render();
      checkTournamentEnd();
    },
    async 'p-leave'() {
      const p = player(UI.sheetId);
      closeModal();
      const value = Math.round(p.stack / chipRatio());
      if (!(await confirmBox({ title: `${p.name} ${W('정산 후 퇴장', '결과 기록 후 퇴장')}`, body: `남은 칩 ${fmt(p.stack)}개 = <b>${won(value)}</b><br>총 바이인 ${won(p.invested)} → ${W('손익', '득실')} <b>${signed(Math.round((p.cashout || 0) + value - p.invested))}${unit()}</b>`, ok: '퇴장' }))) return;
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
        const v = await promptNumber({ title: `${p.name} 탈락 취소`, body: '되돌릴 칩 개수를 입력하세요', value: S.game.buyIn.chips, min: 1 });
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
      toast(`${p.name} · ${p.seat ? p.seat + '번 자리로' : '자리 없이'} 복귀`, 'ok');
    },
    async 'p-delete'() {
      const p = player(UI.sheetId);
      closeModal();
      if (!(await confirmBox({ title: `${p.name}을(를) 삭제할까요?`, body: '바이인 · 리바이 기록도 함께 사라지고 되돌릴 수 없어요.', ok: '삭제', danger: true }))) return;
      S.players = S.players.filter((x) => x !== p);
      save();
      render();
    },

    // 정산 화면: 빠른 버튼 (확인창 없이 바로 반영)
    's-rebuy'(d) {
      const p = player(d.id);
      if (!p || p.status === 'out') return render();
      if (inHand(p.id)) return toast('핸드가 끝난 뒤에 리바이할 수 있어요', 'warn');
      if (!S.game.rebuy.on || !rebuyOpen()) { render(); return toast('리바이 기간이 끝났어요', 'warn'); }
      tap();
      addRebuy(p);
      save();
      render();
      toast(`${p.name} 리바이 +${fmt(S.game.rebuy.chips)}칩`, 'ok');
    },
    's-addon'(d) {
      const p = player(d.id);
      if (!p || p.status === 'out') return render();
      if (inHand(p.id)) return toast('핸드가 끝난 뒤에 애드온할 수 있어요', 'warn');
      if (!S.game.addon.on) return render();
      tap();
      addAddon(p);
      save();
      render();
      toast(`${p.name} 애드온 +${fmt(S.game.addon.chips)}칩`, 'ok');
    },
    's-out'(d) {
      const p = player(d.id);
      if (!p || p.status === 'out') return render();
      if (inHand(p.id)) return toast('핸드가 끝난 뒤에 탈락 처리할 수 있어요', 'warn');
      if (activePlayers().length <= 1) return toast('마지막 남은 사람은 탈락 처리할 수 없어요', 'warn');
      tap();
      eliminate(p);   // 토스트 "OO 탈락 · N위"
      save();
      render();
      checkTournamentEnd();
    },
    's-reenter'(d) {
      const p = player(d.id);
      if (!p || p.status !== 'out') return render();
      if (!S.game.rebuy.on || !rebuyOpen()) { render(); return toast('리엔트리 기간이 끝났어요', 'warn'); }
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
      if (!PAY_MODES.some(([k]) => k === mode)) return;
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
      // 비율 · 금액 · 상품 모두 받침이 있어서 '을'
      if (!st.ok) return toast(mode === 'pct' && d.every((x) => x > 0) ? '비율 합계가 100%가 되어야 해요' : `모든 순위에 ${PAY_WORD[mode]}을 입력하세요`, 'warn');
      // 다른 방식의 설정은 그대로 두고 (다시 고르면 이어서 수정) 이번 방식만 바꾼다
      const cur = S.game.payout;
      if (mode === 'fixed') S.game.payout = Object.assign({}, cur, { mode, fixed: d.slice() });
      else if (mode === 'prize') S.game.payout = Object.assign({}, cur, { mode, prizes: d.map(cleanPrize) });
      else S.game.payout = Object.assign({}, cur, { mode, auto: false, pcts: d.slice() });
      UI.payEdit = null;
      save();
      render();
      toast(`시상 ${PAY_WORD[mode]}을 저장했어요`, 'ok');
    },
    'pay-auto'() {
      S.game.payout = Object.assign({}, S.game.payout, { mode: 'pct', auto: true, pcts: [] });
      UI.payEdit = null;
      save();
      render();
      toast('참가 인원에 따라 자동으로 시상해요', 'ok');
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
      toast(`${names.length}명을 추가했어요${noSeat ? ` · ${noSeat}명은 자리 없이` : ''}`, 'ok');
    },
    // 내 블라인드 구조
    'tpl-save': saveTemplate,
    async 'tpl-load'(d) {
      const t = TPL.find((x) => x.id === d.id);
      if (!t) return;
      if (S.started && !(await confirmBox({ title: `지금 블라인드 구조를 '${esc(t.name)}'(으)로 바꿀까요?`, body: '현재 레벨 번호는 유지돼요.' }))) return;
      applyTemplate(t);
    },
    async 'tpl-del'(d) {
      const t = TPL.find((x) => x.id === d.id);
      if (!t) return;
      if (!(await confirmBox({ title: `'${esc(t.name)}' 구조를 삭제할까요?`, body: '저장해 둔 구조만 지워져요. 지금 블라인드 구조는 그대로예요.', ok: '삭제', danger: true }))) return;
      if (!saveTemplates(TPL.filter((x) => x.id !== t.id))) return;
      if (S.game.templateName === t.name) { S.game.templateName = ''; save(); }
      render();
    },

    // 게임 관리
    results: openResults,
    async 'new-game'() {
      closeModal();
      if (!(await confirmBox({ title: '새 게임을 시작할까요?', body: '지금 게임 기록은 지워져요. 설정은 그대로 가져가고, 플레이어 이름 목록은 다음 판에 불러올 수 있게 보관해요.', ok: '새 게임', danger: true }))) return;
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
      title: `${p.name} 추가 바이인`, body: `바이인 ${W('금액', '포인트')}(${unit()})를 입력하세요`, value: base, min: 1,
      quick: [[fmtMan(base), base], [fmtMan(base * 2), base * 2], ['1만', 10000], ['5만', 50000]].filter((q, i, a) => a.findIndex((x) => x[1] === q[1]) === i),
      preview: (w) => (w > 0 ? `→ ${fmt(w * chipRatio())}칩` : ''), ok: '바이인'
    });
  }
  // 플레이어 시트: 리바이 / 애드온 1회 취소
  function sheetUndo(kind) {
    const p = player(UI.sheetId);
    if (!p) return closeModal();
    if (inHand(p.id)) return toast('핸드가 끝난 뒤에 취소할 수 있어요', 'warn');
    closeModal();
    if (!undoBuy(p, kind)) return;
    save();
    render();
    toast(`${p.name} ${kind === 'rebuy' ? '리바이' : '애드온'} 1회 취소`, 'ok');
  }
  // 지금 블라인드 구조를 '내 구조'로 저장 (같은 이름이면 덮어쓰기 확인, 20개가 차면 가장 오래된 것 삭제 확인)
  async function saveTemplate() {
    const g = S.game;
    let def = g.name || '';
    if (!def) { let n = TPL.length + 1; while (TPL.some((t) => t.name === `내 구조 ${n}`)) n++; def = `내 구조 ${n}`; }
    const name = await promptText({ title: '지금 구조 저장', body: '나중에 알아볼 수 있는 이름을 붙여 주세요', value: def, max: 20 });
    if (!name) return;
    let list = TPL.slice();
    const same = list.find((t) => t.name === name);
    if (same) {
      if (!(await confirmBox({ title: `'${esc(name)}'을(를) 덮어쓸까요?`, body: '같은 이름으로 저장된 구조가 지금 구조로 바뀌어요.', ok: '덮어쓰기' }))) return;
    } else if (list.length >= TPL_MAX) {
      const oldest = list.reduce((a, b) => ((a.savedAt || 0) <= (b.savedAt || 0) ? a : b));
      if (!(await confirmBox({ title: `구조는 ${TPL_MAX}개까지 저장돼요`, body: `가장 오래된 '${esc(oldest.name)}'을(를) 지우고 저장할까요?`, ok: '지우고 저장', danger: true }))) return;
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
    toast(`'${name}' 구조를 저장했어요`, 'ok');
  }
  // '내 구조' 불러오기: 시작 전이면 시작 칩까지 복원하고 타이머를 처음으로, 시작 후엔 구조만 바꾸고 레벨 번호 유지
  function applyTemplate(t) {
    const g = S.game, x = t.data || {};
    const L = (x.levels || []).map(cleanLevel).filter(Boolean);   // 새 객체 = 깊은 복사
    if (!L.some((l) => !l.brk)) return toast('저장된 구조가 올바르지 않아요', 'warn');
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
    toast(`'${t.name}' 구조를 불러왔어요`, 'ok');
  }
  function updateNpChips() {
    const w = Number($('#np-won').value);
    $('#np-chips').textContent = w > 0 ? `→ ${fmt(w * chipRatio())}칩` : '';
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
      if (t.value === '' || !Number.isFinite(v) || v < 0) { t.value = getPath(S, path); return toast('올바른 숫자를 입력하세요', 'warn'); }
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
    if (k === 'ante' ? !(v >= 0) : !(v > 0)) { t.value = show(k); return toast('0보다 큰 숫자를 입력하세요', 'warn'); }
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
        b.textContent = other ? `직접 입력 · ${lvMin}분` : '직접 입력';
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
