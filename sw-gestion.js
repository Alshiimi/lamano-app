/* App Gestion : ouvre la page sans réseau (Kinshasa, coupures). Portée limitée à gestion.html : les autres pages de l'app ne
   passent jamais par ici. La page : réseau d'abord, copie gardée après 2,5 s. Les fichiers avec un N° (?v=) et les polices : la copie gardée tout de
   suite (l'app s'ouvre sans attendre le réseau), remplacée derrière pour la prochaine ouverture : un mauvais contenu ne peut pas rester. */
var CACHE = 'lamano-gestion-2';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (l) { return Promise.all(l.filter(function (k) { return /^lamano-gestion-/.test(k) && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || /version\.json$/.test(u.pathname)) return;
  var ici = u.origin === location.origin, police = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!ici && !police) return;
  // La page est gardée une seule fois, quels que soient ?site= et ?maj=.
  var cle = ici && /gestion\.html$/.test(u.pathname) ? u.origin + u.pathname : r.url;
  if (police || /[?&]v=\d+/.test(u.search) || /\.woff2$/.test(u.pathname)) {
    e.respondWith(caches.open(CACHE).then(function (c) {
      return c.match(cle).then(function (x) {
        var frais = fetch(r).then(function (rep) { if (rep && (rep.ok || rep.type === 'opaque')) c.put(cle, rep.clone()); return rep; });
        if (x) { frais.catch(function () {}); return x; }
        return frais;
      });
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(function (c) {
    return new Promise(function (ok, ko) {
      var fini = false, secours = function () { return c.match(cle).then(function (x) { if (!fini && x) { fini = true; ok(x); } return !!x; }); };
      var t = setTimeout(secours, 2500);
      fetch(r).then(function (rep) {
        clearTimeout(t);
        if (rep && (rep.ok || rep.type === 'opaque')) c.put(cle, rep.clone());
        if (!fini) { fini = true; ok(rep); }
      }, function (err) { clearTimeout(t); secours().then(function (x) { if (!x && !fini) { fini = true; ko(err); } }); });
    });
  }));
});
