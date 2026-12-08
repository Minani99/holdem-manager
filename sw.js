// 오프라인 지원: 네트워크 우선, 실패하면 캐시
const CACHE = 'holdem-manager-v6';
// 언어 사전(js/i18n/*.js)을 추가하면 여기에도 넣고 CACHE 버전을 올리세요
const I18N_FILES = ['./js/i18n.js', './js/i18n/ko.js', './js/i18n/en.js',
  './js/i18n/ja.js', './js/i18n/zh-CN.js', './js/i18n/zh-TW.js', './js/i18n/es.js', './js/i18n/pt-BR.js', './js/i18n/de.js', './js/i18n/fr.js', './js/i18n/vi.js'];
const ASSETS = ['./', './index.html', './privacy.html', './css/style.css', './js/engine.js', './js/app.js', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png'].concat(I18N_FILES);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // 폰트(CDN)는 버전이 고정돼 있으니 한 번 받으면 캐시에서 바로 사용
  if (e.request.url.startsWith('https://cdn.jsdelivr.net/')) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    })));
    return;
  }
  if (!e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html')))
  );
});
