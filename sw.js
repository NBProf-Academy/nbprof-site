/* NBProf — lecture hors connexion. Installé seulement quand un visiteur ouvre l'assistant.
 * En ligne : la version du site est toujours prioritaire. Sans réseau : la copie enregistrée.
 * Publicités, statistiques et autres sites ne passent jamais par ici.
 */
var PAGES = 'nbprof-pages-v2';
var BASE = ['assistant.html', 'nbprof-assistant.js', 'synonymes-assistant-nbprof.json', 'nbprof-assistant.webmanifest', 'nbprof-assistant-192.png', 'nbprof-analytics.js', 'amso2026.html', 'quiz.html', 'quiz-data.js'];
var ATTENTE = 6000;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(PAGES).then(function (c) {
    return Promise.all(BASE.map(function (f) {
      return fetch(new URL(f, self.registration.scope), { cache: 'no-cache' }).then(function (r) { if (r.ok && !r.redirected) return c.put(r.url, r); }).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return /^nbprof-pages-/.test(k) && k !== PAGES; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  var page = r.mode === 'navigate';
  if (!page && !/\.(html|js|css|json|webmanifest)$/.test(u.pathname) && !/nbprof-assistant-\d+\.png$/.test(u.pathname)) return;
  var cle = u.origin + u.pathname;
  e.respondWith(caches.open(PAGES).then(function (cache) {
    var reseau = fetch(r).then(function (rep) {
      if (rep.ok && !rep.redirected && rep.type === 'basic') cache.put(cle, rep.clone()).catch(function () {});
      return rep;
    });
    var secours = function () { return cache.match(cle); };
    // Réseau trop lent : on affiche la copie si elle existe, sinon on continue d'attendre
    var lent = new Promise(function (ok) { setTimeout(function () { secours().then(function (c) { if (c) ok(c); }); }, ATTENTE); });
    return Promise.race([reseau, lent]).catch(function () {
      return secours().then(function (c) { return c || (page ? absente() : Response.error()); });
    });
  }));
});
function absente() {
  return new Response('<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hors connexion | NBProf</title><body style="margin:0;background:#07111f;color:#f0f5fc;font:17px/1.6 Arial,sans-serif;padding:15vh 24px"><div style="max-width:520px;margin:auto"><h1 style="color:#e8c46d;font-size:28px;line-height:1.2">Cette page n’est pas enregistrée sur votre appareil</h1><p>Elle s’ouvrira dès le retour d’internet. Les cours, eux, restent consultables.</p><p><a style="display:inline-block;background:#04e0ed;color:#05131e;font-weight:700;padding:12px 18px;border-radius:10px;text-decoration:none" href="/assistant.html">Chercher dans les cours</a></p></div>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
