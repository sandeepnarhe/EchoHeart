const CACHE_NAME = 'cardioshield-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/app.js',
  '/heart_model.onnx',
  'https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4',
  'https://cdn.jsdelivr.net/npm/onnxruntime-web/dist/ort.min.js',
  'https://rawgit.com/meyda/meyda/master/dist/web/meyda.min.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener('fetch', (e) => {
  e.respondWith(caches.match(e.request).then(response => response || fetch(e.request)));
});