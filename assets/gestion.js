/* LaMano · app Gestion : demander, approuver, encaisser, vendre au showroom, remises, commandes, chiffrage.
   Parle directement au projet Apps Script « Gestion ». Chaque personne ne voit que ce que son rôle permet (gestionInit > droits) ;
   le script refuse de toute façon le reste. Les bons partent d'abord dans une file gardée sur le téléphone : rien n'est perdu
   sans réseau, et la même clé empêche tout doublon. */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycbz1y1qqfKKEFkNZNE4v8jL5wqdL-6aGwCEJzgmF_DGeV1et7g_JWzm7oRr12X3rbPo4pg/exec';
  var CLE = 'lamano_appareil', ODOO = 'https://lamano.odoo.com/odoo/sales/new', SITE_WEB = 'https://showroom.lamano.africa/', PHOTOS = SITE_WEB + 'img/';
  var $ = LM.$, U = null, VUE = 0, DERNIERE = null; // DERNIERE : dernière vente ou dernier chiffrage enregistré (fiche Odoo)
  var url = new URLSearchParams(location.search);
  var SITE = (url.get('site') || '').toUpperCase().replace(/[^A-Z]/g, '');
  var ESSAI = SITE === 'TST' ? (url.get('essai') || LM.lire('lamano_essai')).toLowerCase().replace(/[^a-z]/g, '') : '';

  /* ================= petits outils ================= */
  function h(nom, a) {
    var e = document.createElement(nom);
    Object.keys(a || {}).forEach(function (k) {
      var v = a[k]; if (v === undefined || v === null || v === false) return;
      if (/^on/.test(k)) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) mettre(e, arguments[i]);
    return e;
  }
  function mettre(e, x) { if (x === undefined || x === null || x === false || x === '') return; if (Array.isArray(x)) x.forEach(function (y) { mettre(e, y); }); else e.appendChild(x.nodeType ? x : document.createTextNode(String(x))); }
  function vider(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }
  var IC = {
    home: 'M4 11l8-7 8 7|M6 10v10h12V10|M10 20v-6h4v6', ventes: 'M5 4h14v16l-3-2-2 2-2-2-2 2-2-2-3 2z|M9 9h6M9 13h6',
    sofa: 'M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3|M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z|M6 18v2M18 18v2', wallet: 'M17 8V5H6a2 2 0 0 0 0 4h13v11H6a2 2 0 0 1-2-2V7|M16 14h.01',
    users: 'M9 4.500a3.500 3.500 0 1 0 0 7a3.500 3.500 0 0 0 0-7|M3 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1|M16 5a3.500 3.500 0 0 1 0 6.600M18 14.400a5 5 0 0 1 3 4.600v1',
    doc: 'M14 3v5h5|M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z|M9 13h6M9 17h4', check: 'M5 12l5 5L20 7', x: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', chev: 'M9 6l6 6-6 6', back: 'M15 6l-6 6 6 6',
    calc: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z|M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01', cash: 'M5 7h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z|M12 10a2.500 2.500 0 1 0 0 5a2.500 2.500 0 0 0 0-5',
    lock: 'M7 11h10a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2z|M8 11V8a4 4 0 0 1 8 0v3', truck: 'M3 6h11v10H3z|M14 10h4l3 3v3h-7z|M7 16.200a1.800 1.800 0 1 0 0 3.600a1.800 1.800 0 0 0 0-3.600|M17 16.200a1.800 1.800 0 1 0 0 3.600a1.800 1.800 0 0 0 0-3.600',
    eye: 'M2 12s4-6.500 10-6.500S22 12 22 12s-4 6.500-10 6.500S2 12 2 12z|M12 9.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 0 0 0-5', cloud: 'M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9.500a4.200 4.200 0 0 1 2.500 6.500|M4 4l16 16', photo: 'M4 8h3l2-3h6l2 3h3v11H4z|M12 10a3.500 3.500 0 1 0 0 7a3.500 3.500 0 0 0 0-7'
  };
  function ic(n, t) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    [['width', t || 24], ['height', t || 24], ['viewBox', '0 0 24 24'], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', 1.8], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round'], ['aria-hidden', 'true'], ['class', 'g-svg']].forEach(function (x) { s.setAttribute(x[0], x[1]); });
    IC[n].split('|').forEach(function (d) { var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.appendChild(p); });
    return s;
  }
  function nb(v) { var s = String(v === undefined || v === null ? '' : v).replace(/[\s\u00a0\u202f$]|FC|CDF/gi, ''); if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, ''); var n = parseFloat(s); return isNaN(n) ? 0 : n; }
  function milliers(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); }
  function usd(n) { n = Math.round((Number(n) || 0) * 100) / 100; var a = Math.abs(n), e = Math.floor(a), c = Math.round((a - e) * 100); return (n < 0 ? '−' : '') + milliers(e) + (c ? ',' + ('0' + c).slice(-2) : '') + '\u00a0$'; }
  function fc(n) { n = Math.round(Number(n) || 0); return (n < 0 ? '−' : '') + milliers(Math.abs(n)) + '\u00a0FC'; }
  function argent(n, devise) { return devise === 'CDF' ? fc(n) : usd(n); }
  function pct(x) { return String(Math.round(x * 1000) / 10).replace('.', ',') + '\u00a0%'; }
  function auj() { return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Kinshasa' }); }
  function plusJours(n) { return new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Kinshasa' }); }
  function quand(s) { // « 2026-12-27 09:12 » → « Aujourd'hui, 9 h 12 »
    if (!s) return '';
    var j = String(s).slice(0, 10), m = /(\d{2}):(\d{2})$/.exec(s), t = m ? ', ' + Number(m[1]) + ' h ' + m[2] : '';
    if (j === auj()) return 'Aujourd’hui' + t; if (j === plusJours(-1)) return 'Hier' + t; if (j === plusJours(1)) return 'Demain' + t;
    return j.slice(8) + '/' + j.slice(5, 7) + (j.slice(0, 4) !== auj().slice(0, 4) ? '/' + j.slice(0, 4) : '') + t;
  }
  function jourLong(j) { try { return new Date(j + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return j; } }
  function cle() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  function peut(a) { return !!U && U.droits.indexOf(a) >= 0; }
  function role(r) { return !!U && U.roles.indexOf(r) >= 0; }
  function simple(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  // Rôle Caisse sans pouvoir de décision : toute sortie est une demande.
  function demandeToujours() { return role('CAISSE') && !role('RESPONSABLE_SITE') && !role('DIRECTION') && !role('ASSOCIE'); }

  /* ================= composants ================= */
  function btn(t, f, k, i, a) { return h('button', Object.assign({ type: 'button', class: 'g-btn ' + (k || ''), onclick: f }, a || {}), i && ic(i, 20), t); }
  function lien(t, href, k) { return h('a', { class: 'g-btn ' + (k === undefined ? 'clair' : k), href: href, target: /^http/.test(href) ? '_blank' : null, rel: 'noopener' }, t); }
  function carte() { return h('div', { class: 'g-carte' }, [].slice.call(arguments)); }
  function rang(a, b, c) { return h('div', { class: 'g-rang ' + (c || '') }, a, b); }
  function num(t, c) { return h('span', { class: 'g-num ' + (c || '') }, t); }
  function doux(t) { return h('div', { class: 'g-doux' }, t); }
  function tag(t, c) { return h('span', { class: 'g-tag g-' + c }, t); }
  function duo() { return h('div', { class: 'g-duo' }, [].slice.call(arguments)); }
  function info(titre, texte, c) { return h('div', { class: 'g-info g-' + c }, titre, texte && h('span', {}, texte)); }
  function retour(t, r) { return h('button', { type: 'button', class: 'g-retour', onclick: function () { aller(r); } }, ic('back', 18), t); }
  var noChamp = 0;
  function champ(lib, el, aide) { if (!el.id) el.id = 'g' + (++noChamp); return h('div', { class: 'g-champ' }, h('label', { for: el.id }, lib), el, aide && h('small', {}, aide)); }
  function texte(a) { return h('input', Object.assign({ autocomplete: 'off' }, a || {})); }
  function montant(v, f, petit) { return h('input', { class: petit ? '' : 'gros', inputmode: 'decimal', autocomplete: 'off', value: v === undefined || v === null ? '' : String(v).replace('.', ','), oninput: f }); }
  function liste(options, v, vide, f) {
    var s = h('select', { onchange: f });
    if (vide !== undefined) s.appendChild(new Option(vide, ''));
    options.forEach(function (o) {
      if (o.liste) { s.appendChild(h('optgroup', { label: o.nom }, o.liste.map(function (x) { return new Option(x, x); }))); return; } // rangées par groupe
      s.appendChild(typeof o === 'string' ? new Option(o, o) : new Option(o.t, o.v));
    });
    if (v !== undefined && v !== null) { s.value = v; if (s.selectedIndex < 0) s.selectedIndex = 0; }
    return s;
  }
  // Remplace les choix d'une liste (réponse fraîche arrivée) sans perdre ce que la personne a choisi.
  function remplir(s, options, v) {
    var garde = v || s.value, premier = s.options[0]; s.textContent = ''; s.appendChild(premier);
    options.forEach(function (o) { s.appendChild(new Option(o.t, o.v)); });
    s.value = garde; if (s.selectedIndex < 0) s.selectedIndex = 0;
  }
  // Boutons à choix unique : choix([[valeur, texte]…], valeur, quandChange). La valeur courante est dans .v
  function choix(l, v, f, nom) {
    var z = h('div', { class: 'g-choix', role: 'group', 'aria-label': nom || 'Choix' });
    l.forEach(function (x) { z.appendChild(h('button', { type: 'button', 'data-v': x[0], onclick: function () { z.poser(x[0]); if (f) f(x[0]); } }, x[1])); });
    z.poser = function (n) { z.v = n; [].forEach.call(z.children, function (b) { var on = b.getAttribute('data-v') === n; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); };
    z.poser(v); return z;
  }
  function erreurZone() { return h('div', { class: 'g-err', role: 'alert' }); }
  function toast(t) { var e = h('div', { class: 'g-toast', role: 'status' }, t); document.body.appendChild(e); setTimeout(function () { e.remove(); }, 5000); }
  function attente(t) { return h('p', { class: 'g-attente' }, t || 'Chargement…'); }
  // Un bouton qui lance un envoi : bloqué pendant l'envoi, texte « … ».
  function occupe(b, t, p) {
    var enfants = [].slice.call(b.childNodes); b.disabled = true; vider(b).appendChild(document.createTextNode(t));
    var fin = function () { b.disabled = false; vider(b); enfants.forEach(function (x) { b.appendChild(x); }); };
    return p.then(function (r) { fin(); return r; }, function (e) { fin(); throw e; });
  }

  /* ================= appels au script ================= */
  var vols = []; // écritures parties, sans réponse pour l'instant
  function envoi(action, args, delai, ecrit_) {
    var ctrl = window.AbortController ? new AbortController() : null, m = setTimeout(function () { if (ctrl) ctrl.abort(); }, delai);
    if (ecrit_ && ctrl) vols.push(ctrl);
    var finVol = function () { clearTimeout(m); vols = vols.filter(function (x) { return x !== ctrl; }); };
    var perdu = function () { finVol(); var e = new Error('Pas de connexion internet. Réessaie dans un instant.'); e.reseau = true; throw e; };
    return fetch(API, { method: 'POST', redirect: 'follow', signal: ctrl ? ctrl.signal : undefined, headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ a: action, essai: ESSAI || undefined, args: [LM.lire(CLE)].concat(args) }) })
      .then(function (r) { if (!r.ok) return perdu(); return r.json().then(function (j) { finVol(); return j; }, perdu); }, perdu)
      .then(function (j) { if (!j.ok) { var e = new Error(j.err || 'Erreur'); e.passager = !!j.passager; throw e; } if (ecrit_ && action !== 'dirJustificatifAjouter') ecrit(); return j.r; });
  }
  // Lecture : un appel perdu ne répond jamais. On en relance un 2e à 14 s, un 3e à 32 s ; la première réponse gagne.
  function lecture(action, args) { return doubler(action, args, 14000, 32000, 3, false); }
  // Écriture avec une clé (bon, vente, chiffrage, demande) : même principe, sans risque de doublon, le script reconnaît la clé et
  // rend la première réponse. Avant le 28/12, un envoi perdu bloquait 90 s, puis encore 90 s : 5 à 8 min au retour du réseau.
  // vite : saisie gardée qui repart au retour du réseau (le 1er appel part souvent avant que le réseau marche vraiment).
  function ecritureSure(action, args, vite) { return doubler(action, args, vite ? 6000 : 12000, vite ? 14000 : 28000, 5, true); }
  function doubler(action, args, t2, t3, max, ecrit_) {
    return new Promise(function (ok, ko) {
      var fini = false, lances = 0, echecs = 0;
      function lancer() {
        if (fini || lances >= max) return; lances++;
        envoi(action, args, 45000, ecrit_).then(function (r) { if (!fini) { fini = true; ok(r); } }, function (e) {
          if (fini) return; if (!e.reseau && !e.passager) { fini = true; ko(e); return; }
          echecs++; if (echecs >= max || (navigator.onLine === false && echecs >= lances)) { fini = true; ko(e); } else if (echecs >= lances) setTimeout(lancer, 1500);
        });
      }
      lancer(); setTimeout(lancer, t2); setTimeout(lancer, t3);
    });
  }
  function ecriture(action, args) { return envoi(action, args, 90000).then(function (r) { ecrit(); return r; }); }

  /* Données gardées sur le téléphone : l'écran s'affiche tout de suite, la réponse fraîche suit. */
  function kc(k) { return 'lamano_g1_' + LM.lire(CLE).slice(-8) + '_' + SITE + '_' + ESSAI + '_' + k; }
  function garde(k) { try { return JSON.parse(localStorage.getItem(kc(k)) || 'null'); } catch (e) { return null; } }
  function garder(k, v) { try { localStorage.setItem(kc(k), JSON.stringify({ t: Date.now(), v: v })); } catch (e) {} if (k === 'accueil') pastille(); }
  var SOURCES = { accueil: ['dirAccueilGestion'], prep: ['dirBonPrep'], approuver: ['dirApprobations'], remises: ['dirRemises'], commandes: ['dirCommandes'], catalogue: ['dirCatalogue'], chiffrage: ['dirChiffragePrep'], mesdem: ['dirMesDemandes'], acces: ['dirMatieresAcces'] };
  function oublier() { [].forEach.call(arguments, function (k) { delete ENVOL[k]; try { localStorage.removeItem(kc(k)); } catch (e) {} }); }
  // Lectures demandées au même moment = un seul appel (dirLot). Une lecture déjà en route est partagée, sauf si une écriture est passée entre-temps.
  var ENVOL = {}, LOT = [], ECRITURE = 0;
  function charger(k) {
    var e = ENVOL[k]; if (e && e.apres === ECRITURE) return e.p;
    e = ENVOL[k] = { apres: ECRITURE, qui: ESSAI, site: SITE };
    e.p = new Promise(function (ok, ko) { LOT.push({ k: k, ok: ok, ko: ko }); if (LOT.length === 1) setTimeout(partirLot, 25); }).then(function (r) {
      if (ENVOL[k] === e) delete ENVOL[k]; if (e.qui === ESSAI && e.site === SITE && e.apres === ECRITURE) { garder(k, r); if (k === 'accueil') rappelPhotos(); } return r;
    }, function (x) { if (ENVOL[k] === e) delete ENVOL[k]; throw x; });
    return e.p;
  }
  function partirLot() {
    var l = LOT; LOT = [];
    if (l.length === 1) { lecture(SOURCES[l[0].k][0], [SITE]).then(l[0].ok, l[0].ko); return; }
    lecture('dirLot', [SITE, l.map(function (x) { return SOURCES[x.k][0]; })]).then(function (r) {
      l.forEach(function (x) { var y = r[SOURCES[x.k][0]] || { err: 'Erreur' }; if (y.ok) x.ok(y.r); else { var e = new Error(y.err || 'Erreur'); e.passager = !!y.passager; x.ko(e); } });
    }, function (e) { l.forEach(function (x) { x.ko(e); }); });
  }
  // Une écriture est passée : tout ce qui est gardé date d'avant. Les listes sont rafraîchies derrière, en un appel.
  function ecrit() { ECRITURE = Date.now(); clearTimeout(ecrit.m); ecrit.m = setTimeout(function () { prechauffer(); }, 1200); }
  function heure(t) { return new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ').replace(/^0(\d)/, '$1'); }
  // suivre('commandes', f) : f(données, ancienne?) une ou deux fois, tant que l'écran n'a pas changé.
  function suivre(k, f, ko) {
    var v = VUE, c = garde(k);
    if (c) f(c.v, c.t);
    charger(k).then(function (r) { if (v === VUE) { bande(); f(r, 0); } }, function (e) {
      if (v !== VUE) return;
      if (c) { bande(e.reseau ? 'Pas de réseau, tu peux continuer · données de ' + heure(c.t) : 'Données de ' + heure(c.t) + ' : ' + e.message, e.reseau); return; }
      if (ko) ko(e); else vider($('vue')).appendChild(carte(h('b', {}, 'Impossible de charger'), h('div', {}, e.message), btn('Réessayer', afficher, 'clair')));
    });
  }
  // Pour un formulaire : tout de suite avec ce qu'on a (moins de 12 h), puis « maj(données) » quand la réponse fraîche arrive (une vente
  // faite sur un autre téléphone doit apparaître dans la liste). maj = 0 : attendre la réponse fraîche (prix et statut d'une pièce).
  function une(k, maj) {
    var c = garde(k), v = VUE, frais = charger(k);
    if (maj !== 0 && c && Date.now() - c.t < 12 * 36e5) { frais.then(function (r) { if (maj && v === VUE) maj(r); }, function () {}); return Promise.resolve(c.v); }
    return frais.catch(function (e) { if (c) return c.v; throw e; });
  }
  function bande(t, reseau) { var b = vider($('bande')); if (!t && navigator.onLine === false) { t = 'Pas de réseau, tu peux continuer'; reseau = true; } if (t) b.appendChild(h('div', { class: 'g-bande' }, reseau && ic('cloud', 20), h('span', {}, t))); }

  /* ================= file des saisies (réseau coupé) ================= */
  // IndexedDB : garde aussi les photos. Chaque saisie : { cle, quand, site, essai, action, args, docs: [{nom,type,data,cle,id}], titre, erreur }
  var base = null;
  function db() {
    return base || (base = new Promise(function (ok, ko) {
      var r = indexedDB.open('lamano_gestion', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('file', { keyPath: 'cle' }); };
      r.onsuccess = function () { r.result.onclose = function () { base = null; }; ok(r.result); }; r.onerror = function () { base = null; ko(r.error); };
    }));
  }
  // Un téléphone peut couper cette mémoire quand l'app passe en arrière-plan (réglages, mode avion) : on la rouvre une fois ; MEM (la page) sert
  // de secours. Sans ça, une saisie gardée ne partait qu'après avoir rafraîchi (Alan, 28/12).
  var MEM = {};
  function tx(mode, f) {
    function essai() { return Promise.race([tx1(mode, f), new Promise(function (ok, ko) { setTimeout(function () { ko(new Error('mémoire du téléphone')); }, 4000); })]); }
    return essai().catch(function () { base = null; return essai(); });
  }
  function tx1(mode, f) { return db().then(function (d) { return new Promise(function (ok, ko) { var t = d.transaction('file', mode), q = f(t.objectStore('file')); t.oncomplete = function () { ok(q && q.result); }; t.onerror = t.onabort = function () { ko(t.error); }; }); }); }
  function fileLire() { return tx('readonly', function (s) { return s.getAll(); }).catch(function () { return Object.keys(MEM).map(function (k) { return MEM[k]; }); }).then(function (l) { return (l || []).filter(function (x) { return x.site === SITE && x.essai === ESSAI && x.jeton === LM.lire(CLE).slice(-8); }).sort(function (a, b) { return a.quand - b.quand; }); }, function () { return []; }); }
  function fileMettre(x) { MEM[x.cle] = x; return tx('readwrite', function (s) { return s.put(x); }).catch(function () {}); }
  function fileOter(k) { delete MEM[k]; return tx('readwrite', function (s) { return s.delete(k); }).catch(function () {}); }
  var enCours = {};
  // Envoie une saisie : d'abord ses documents (un par un, gardés dès qu'ils sont partis), puis elle.
  function partir(x, vite) {
    if (enCours[x.cle]) return enCours[x.cle];
    var p = (x.docs || []).reduce(function (suite, d) {
      return suite.then(function () {
        if (d.id) return null;
        return ecritureSure('dirJustificatifAjouter', [SITE, { nom: d.nom, type: d.type, data: d.data, cle: d.cle }]).then(function (r) { d.id = r.id; d.data = ''; return fileMettre(x); });
      });
    }, Promise.resolve()).then(function () {
      if (x.docs && x.docs.length) x.args[1].justificatifs = x.docs.map(function (d) { return d.id; });
      return ecritureSure(x.action, x.args, vite);
    }).then(function (r) { delete enCours[x.cle]; return fileOter(x.cle).then(function () { return r; }); }, function (e) { delete enCours[x.cle]; throw e; });
    return (enCours[x.cle] = p);
  }
  // Saisie d'un formulaire. Réussie → la réponse ; pas de réseau → { gardee: true } et elle part seule plus tard ; refusée → erreur si
  // la personne est encore là pour la corriger (ici()), sinon la saisie reste « À revoir » sur le téléphone. L'écran n'attend pas.
  function saisir(action, args, docs, titre, ici) {
    var vue0 = VUE; ici = ici || function () { return VUE === vue0; };
    var x = { cle: args[1].cle, quand: Date.now(), jeton: LM.lire(CLE).slice(-8), site: SITE, essai: ESSAI, action: action, args: args, docs: docs || [], titre: titre };
    return fileMettre(x).then(function () { return partir(x); }).then(function (r) { if (!ici()) { toast(titre + ' : ' + (r.enAttente ? 'envoyée' : 'enregistré' + (r.numero ? ', bon ' + r.numero : '')) + '.'); rafraichir(); } return r; }, function (e) {
      if (e.reseau || e.passager) { bientot(); return { gardee: true }; }
      if (ici()) return fileOter(x.cle).then(function () { throw e; });
      x.erreur = e.message; return fileMettre(x).then(function () { toast('À revoir : ' + titre + '. ' + e.message); rafraichir(); return { refusee: true }; });
    });
  }
  function rafraichir() { if (/^#?(accueil|caisse|demandes|approuver)?$/.test(location.hash.split('/')[0]) && !/INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) afficher(); }
  // Écran « gardé sur ce téléphone » encore ouvert : il montre l'envoi en cours, puis le résultat. clé → suite(réponse), avec
  // { encours: true } quand la saisie part et { gardee: true } si le réseau manque encore.
  var QUANDPARTIE = {};
  var vidage = 0, tours = 0;
  function viderFile(force) {
    // Certains téléphones disent encore « hors ligne » alors que le réseau est revenu : on essaie quand même un tour sur quatre.
    if ((vidage && Date.now() - vidage < 90000) || !U || (navigator.onLine === false && force !== true && ++tours % 4)) return;
    var moi = vidage = Date.now(), libre = function () { if (vidage === moi) vidage = 0; };
    fileLire().then(function (l) {
      l = l.filter(function (x) { return !x.erreur && Date.now() - x.quand > 1000 && !enCours[x.cle]; });
      return l.reduce(function (s, x) {
        return s.then(function (stop) {
          if (stop) return true;
          var suite = QUANDPARTIE[x.cle]; if (suite && navigator.onLine !== false) suite({ encours: true });
          return partir(x, true).then(function (r) { delete QUANDPARTIE[x.cle]; if (suite) suite(r); toast(x.titre + ' : parti' + (r.numero ? ', bon ' + r.numero : '') + '.'); return false; }, function (e) {
            if (e.reseau || e.passager) { if (suite) suite({ gardee: true }); return true; }
            delete QUANDPARTIE[x.cle]; x.erreur = e.message; return fileMettre(x).then(function () { toast('À revoir : ' + x.titre + '. ' + e.message); if (suite) aller('accueil'); return false; });
          });
        });
      }, Promise.resolve(false)).then(function () { if (l.length) rafraichir(); });
    }).then(libre, libre);
  }
  // Bouton « Envoyer maintenant » d'une saisie gardée : coupe un envoi bloqué et relance.
  function envoyerMaintenant(b) { b.disabled = true; setTimeout(function () { b.disabled = false; }, 4000); vols.slice().forEach(function (c) { c.abort(); }); vidage = 0; viderFile(true); }
  // Au retour du réseau (ou de la personne dans l'app) : les envois bloqués sont coupés et relancés tout de suite, puis toutes les 8 s.
  function bientot() { setTimeout(viderFile, 4000); }
  setInterval(viderFile, 8000);
  window.addEventListener('online', function () { bande(); vols.slice().forEach(function (c) { c.abort(); }); setTimeout(function () { viderFile(true); }, 1200); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) viderFile(true); });
  window.addEventListener('pageshow', function () { viderFile(true); });
  window.addEventListener('offline', function () { bande(); });
  function carteFile(z) {
    fileLire().then(function (l) {
      if (!l.length) return;
      z.appendChild(h('div', { class: 'g-carte' }, h('b', {}, l.length + (l.length > 1 ? ' saisies' : ' saisie') + (l.every(function (x) { return enCours[x.cle]; }) ? ' en cours d’envoi' : l.length > 1 ? ' gardées sur ce téléphone' : ' gardée sur ce téléphone')), l.map(function (x, i) {
        return h('div', { class: i ? 'g-trait' : '' }, x.titre, h('div', { class: x.erreur ? 'g-err' : 'g-doux' }, x.erreur ? 'Refusée : ' + x.erreur : enCours[x.cle] ? 'Envoi en cours…' : heure(x.quand) + ' · partira toute seule'),
          x.erreur && duo(btn('Réessayer', function () { delete x.erreur; fileMettre(x).then(viderFile); }, 'clair'), btn('Supprimer', function () { if (confirm('Supprimer cette saisie ? Elle n’est pas dans la caisse.')) fileOter(x.cle).then(afficher); }, 'rouge')));
      }), doux('Le numéro du bon arrive au retour du réseau. N’efface pas l’app avant.')));
    });
  }

  /* ================= documents joints ================= */
  function lireFichier(f) { return new Promise(function (ok, ko) { var r = new FileReader(); r.onload = function () { ok(String(r.result)); }; r.onerror = function () { ko(new Error('Fichier illisible.')); }; r.readAsDataURL(f); }); }
  // Photo réduite sur le téléphone (1 600 px, JPEG) : 6 Mo → ~300 Ko, envoi possible avec un réseau faible.
  function reduire(f) {
    if (!/^image\//.test(f.type)) return lireFichier(f);
    return new Promise(function (ok, ko) {
      var u = URL.createObjectURL(f), im = new Image();
      im.onload = function () {
        var k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', 0.72));
      };
      im.onerror = function () { URL.revokeObjectURL(u); lireFichier(f).then(ok, ko); };
      im.src = u;
    });
  }
  // Jamais obligatoire, fortement conseillé (Alan, 29/12/2026).
  function zoneDocs(max, aide, titre) {
    var docs = [], z = h('div', { class: 'g-champ' }), l = h('div', { class: 'g-champ' }), err = erreurZone();
    function dessiner() {
      vider(l); docs.forEach(function (d, i) { l.appendChild(h('div', { class: 'g-doc' }, ic('doc', 26), h('span', {}, d.nom, h('br'), h('span', { class: 'g-doux' }, d.taille)), h('button', { type: 'button', 'aria-label': 'Retirer ' + d.nom, onclick: function () { docs.splice(i, 1); dessiner(); } }, ic('x', 20)))); });
    }
    function ajouter(fichiers) {
      err.textContent = '';
      [].slice.call(fichiers).reduce(function (s, f) {
        return s.then(function () {
          if (docs.length >= max) { err.textContent = 'Pas plus de ' + max + ' documents.'; return; }
          var image = /^image\//.test(f.type);
          if (!image && f.type !== 'application/pdf') { err.textContent = '« ' + f.name + ' » : seulement un PDF ou une photo.'; return; }
          return reduire(f).then(function (data) {
            var type = (/^data:([^;,]+)/.exec(data) || [])[1] || f.type, o = Math.round(data.length * 0.75);
            if (o > 6 * 1048576) { err.textContent = '« ' + f.name + ' » est trop lourd (6 Mo au plus).'; return; }
            docs.push({ nom: image && /^image|^img|^\d|^photo/i.test(f.name) ? 'Photo ' + (docs.length + 1) + '.jpg' : f.name, type: type, data: data.replace(/^data:[^,]*,/, ''), cle: cle(), taille: (image ? 'Photo' : 'PDF') + ' · ' + (o > 1048576 ? (o / 1048576).toFixed(1).replace('.', ',') + ' Mo' : Math.max(1, Math.round(o / 1024)) + ' Ko') });
            dessiner();
          }, function (e) { err.textContent = e.message; });
        });
      }, Promise.resolve());
    }
    function entree(a) { var i = h('input', Object.assign({ type: 'file', class: 'hidden' }, a)); i.addEventListener('change', function () { ajouter(i.files); i.value = ''; }); return i; }
    var cam = entree({ accept: 'image/*', capture: 'environment' }), fic = entree({ accept: 'application/pdf,image/*', multiple: true });
    mettre(z, [h('div', { class: 'g-lib' }, titre || 'Photo du papier'), l, duo(btn('Prendre une photo', function () { cam.click(); }, 'clair', 'photo'), btn('Choisir un fichier', function () { fic.click(); }, 'clair', 'doc')), cam, fic, doux(aide || 'Facture, reçu, proforma ou bon signé. Pas obligatoire, mais fortement conseillé : tu peux aussi l’ajouter plus tard.'), err]);
    return { zone: z, docs: docs };
  }
  function ouvrirDoc(id, n, nom, b) { voir(lecture('dirJustificatifLire', [SITE, id, n]), nom, b); }
  function voir(p, nom, b) {
    occupe(b, 'Ouverture…', p).then(function (r) {
      var bin = atob(r.data), t = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) t[i] = bin.charCodeAt(i);
      var u = URL.createObjectURL(new Blob([t], { type: r.type })), v = h('div', { class: 'g-voile', role: 'dialog', 'aria-label': nom });
      mettre(v, [/^image/.test(r.type) ? h('img', { src: u, alt: nom }) : lien('Ouvrir « ' + nom + ' »', u, ''), btn('Fermer', function () { v.remove(); URL.revokeObjectURL(u); }, 'clair')]);
      var a = v.querySelector('a'); if (a) a.target = '_blank'; document.body.appendChild(v);
    }, function (e) { toast(e.message); });
  }

  /* ================= navigation ================= */
  function aller(r) { if (location.hash === '#' + r) afficher(); else location.hash = r; }
  function menu(actif) {
    var l = [['home', 'Accueil', 'accueil']];
    if (role('RESPONSABLE_SITE')) l.push(['users', 'Équipe', 'direction.html?site=' + SITE + '#equipe']);
    if (peut('dirCommandes')) l.push(['ventes', 'Ventes', 'ventes']);
    if (peut('dirCatalogue')) l.push(['sofa', 'Showroom', 'showroom']);
    if (peut('dirCaisse')) l.push(['wallet', peut('dirApprobations') ? 'Argent' : 'Caisse', peut('dirApprobations') ? 'approuver' : 'caisse']);
    if (!peut('dirApprobations') && peut('dirMesDemandes') && (peut('dirBonEnregistrer') || peut('dirMatieresDemander'))) l.push(['doc', 'Demandes', 'demandes']);
    var n = vider($('nav')); n.classList.remove('hidden');
    l.forEach(function (x) { n.appendChild(h('button', { type: 'button', class: x[2] === actif ? 'on' : '', 'aria-current': x[2] === actif ? 'page' : null, onclick: function () { if (/html/.test(x[2])) location.href = x[2]; else aller(x[2]); } }, ic(x[0], 24), x[1])); });
    pastille();
  }
  /* Notification dans l'app (Alan, 29/12/2026) : chiffre rouge sur « Accueil », visible de tous les écrans, tant qu'un bon de la personne n'a pas sa photo ;
     et un message en haut de l'écran, une fois par jour, pour les bons d'avant aujourd'hui. Jamais par-dessus un formulaire. */
  function sansPhoto() { var a = U && garde('accueil'); return ((a && a.v && a.v.papiers) || []).filter(function (x) { var e = ENVOYEES[x.registre + '|' + x.piece]; return !e || e.etat === 'non'; }); }
  function pastille() {
    var b = $('nav').firstChild, n = sansPhoto().length; if (!b) return; var p = b.querySelector('.pastille'); if (p) p.remove();
    if (n) b.appendChild(h('span', { class: 'pastille', 'aria-label': n > 1 ? n + ' bons sans photo' : '1 bon sans photo' }, String(n)));
  }
  function rappelPhotos() {
    var auj = plusJours(0), l = sansPhoto().filter(function (x) { return x.date < auj; }), k = kc('rappel');
    if (!l.length || !/^#?(accueil|caisse|ventes|showroom|approuver|demandes)?$/.test(location.hash.split('/')[0]) || LM.lire(k) === auj || document.querySelector('.g-notif')) return;
    LM.garder(k, auj);
    var n = h('div', { class: 'g-notif', role: 'status' }, h('div', { class: 'g-rang' }, ic('photo', 26), h('div', { style: 'flex:1' }, h('b', {}, l.length > 1 ? l.length + ' bons attendent leur photo' : 'Un bon attend sa photo'), doux(l.slice(0, 3).map(function (x) { return x.piece; }).join(', ') + (l.length > 3 ? '…' : '')))),
      duo(btn('Plus tard', function () { n.remove(); }, 'clair'), btn('Ajouter', function () { n.remove(); aller(l.length > 1 ? 'papiers' : lienPapier(l[0].registre, l[0].piece)); })));
    document.body.appendChild(n);
  }
  // L'app revient au premier plan : le chiffre se met à jour si les données ont plus de 10 min.
  document.addEventListener('visibilitychange', function () { if (document.hidden || !U || !peut('dirAccueilGestion') || navigator.onLine === false) return; var c = garde('accueil'); if (!c || Date.now() - c.t > 10 * 60000) charger('accueil').catch(function () {}); });
  var ECRANS = {};
  // Nouvelle version de l'app en ligne : la page se recharge toute seule au prochain changement d'écran, jamais pendant une saisie.
  var MAVERSION = Number((/gestion\.js\?v=(\d+)/.exec((document.currentScript || {}).src || '') || [])[1] || 0), NOUVELLE = 0, vuVersion = Date.now();
  function chercherVersion() {
    if (!MAVERSION || navigator.onLine === false || Date.now() - vuVersion < 5 * 60000) return; vuVersion = Date.now();
    fetch('gestion.html', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { var n = Number((/gestion\.js\?v=(\d+)/.exec(t) || [])[1] || 0); if (n > MAVERSION) NOUVELLE = n; }).catch(function () {});
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) chercherVersion(); });
  setInterval(chercherVersion, 10 * 60000);
  function recharger(nom) {
    if (!NOUVELLE || vols.length || nom === 'odoo') return false;
    try { if (sessionStorage.getItem('lamano_g_maj') === String(NOUVELLE)) return false; sessionStorage.setItem('lamano_g_maj', String(NOUVELLE)); } catch (e) { return false; } // une seule fois par version : jamais de boucle
    location.replace('gestion.html?site=' + encodeURIComponent(SITE) + '&maj=' + NOUVELLE + location.hash); return true;
  }
  function afficher() {
    if (!U) return;
    var p = location.hash.slice(1).split('/').map(decodeURIComponent), nom = ECRANS[p[0]] ? p[0] : 'accueil', e = ECRANS[nom];
    if (e.droit && !peut(e.droit)) { nom = 'accueil'; e = ECRANS.accueil; }
    if (recharger(nom)) return;
    var nt = document.querySelector('.g-notif'); if (nt && nom !== 'accueil') nt.remove();
    VUE++; bande(); menu(typeof e.menu === 'function' ? e.menu() : e.menu); window.scrollTo(0, 0);
    e.f(vider($('vue')), p[1], p[2]);
  }
  window.addEventListener('hashchange', afficher);
  var ongletArgent = function () { return peut('dirApprobations') ? 'approuver' : 'caisse'; };

  /* ================= 10 à 12. accueils ================= */
  ECRANS.accueil = { menu: 'accueil', f: function (z) {
    var v = VUE, decide = peut('dirApprobations'), file = h('div', { class: 'g-pile' }), zf = h('div', { class: 'g-pile' }), zc = h('div', { class: 'g-pile' }), t = [];
    if (peut('dirBonEnregistrer') && !U.encaisseSeulement) t.push(['cash', demandeToujours() ? 'Demander un paiement' : 'Noter une dépense', 'demander']);
    if (peut('dirVenteShowroom') && U.encaisseSeulement) t.push(['sofa', 'Vendre une pièce', 'showroom']);
    if (peut('dirBonEnregistrer')) t.push(['plus', 'Encaisser un client', 'encaisser']);
    if (peut('dirChiffrageCreer')) t.push(['calc', 'Nouveau chiffrage', 'chiffrage']);
    if (peut('dirVenteShowroom') && !U.encaisseSeulement) t.push(['sofa', 'Vendre une pièce', 'showroom']);
    if (peut('dirMatieresDemander')) t.push(['users', 'Commander au prix matières', 'commander']);
    var compte = h('span', { class: 'g-doux' });
    if (!U.associe && peut('dirMesDemandes') && (peut('dirBonEnregistrer') || peut('dirMatieresDemander'))) t.push(['doc', ['Mes demandes', h('br'), compte], 'demandes']);
    var tuiles = h('div', { class: 'g-tuiles' }, t.map(function (x) { return h('button', { type: 'button', class: 'g-tuile', onclick: function () { aller(x[2]); } }, ic(x[0], 28), h('span', {}, x[1])); }));
    mettre(z, [h('h1', {}, 'Bonjour ' + U.nom), decide ? null : tuiles, file, zf, zc, decide ? [h('h2', {}, 'Nouvelle saisie'), tuiles] : null]);
    if (!t.length) return mettre(zc, doux('Rien à faire ici pour ton rôle.'));
    carteFile(file);
    var D = {};
    function ligne(t2, r) { return h('button', { type: 'button', class: 'g-lig', onclick: function () { aller(r); } }, h('span', {}, t2), ic('chev', 18)); }
    function dessiner() {
      if (v !== VUE) return;
      var l = [], a = D.accueil, M = D.mesdem || {};
      if (decide && D.approuver) {
        var libre = function (x) { return x.peutDecider && !x.vu && !DECISIONS[x.id]; }, mat = D.approuver.matieres || [];
        var bons = D.approuver.bons.filter(libre), rem = D.approuver.remises.filter(function (r) { return libre(r) && !r.moi; }), pm = mat.filter(libre), att = D.approuver.bons.concat(D.approuver.remises, mat).filter(function (x) { return x.vu && x.peutDecider; });
        if (bons.length) l.push(ligne([h('b', {}, bons.length + (bons.length > 1 ? ' demandes' : ' demande')), ' de paiement, ' + usd(bons.reduce(function (s, b) { return s + b.equivalent; }, 0))], bons.length === 1 ? 'bon/' + bons[0].id : 'approuver'));
        if (rem.length) l.push(ligne([h('b', {}, rem.length + (rem.length > 1 ? ' remises' : ' remise')), rem.length > 1 ? ' demandées' : ' demandée par ' + rem[0].par.replace(' (essai)', '')], rem.length === 1 ? 'remise/' + rem[0].id : 'approuver'));
        if (pm.length) l.push(ligne([h('b', {}, pm.length + (pm.length > 1 ? ' commandes' : ' commande')), ' au prix matières ' + (pm.length > 1 ? 'demandées' : 'demandée par ' + pm[0].par.replace(' (essai)', ''))], pm.length === 1 ? 'matiere/' + pm[0].id : 'approuver'));
        if (att.length) l.push(ligne(att.length + ' en attente de ta décision', 'approuver'));
      }
      // Réponses pas encore vues (elles disparaissent d'ici quand la personne ouvre « Mes demandes »), puis ce qui attend encore.
      var toutes = demandesDe(M), neuves = toutes.filter(function (d) { return d.repondue && !dejaVue(d) && d.recu.slice(0, 10) >= plusJours(-10); }), ouvertes = toutes.filter(function (d) { return d.statut === 'En attente'; });
      if (neuves.length) l.push(ligne([h('b', {}, neuves.length > 1 ? neuves.length + ' réponses' : 'Une réponse'), ' à tes demandes : ' + neuves[0].titre + (neuves.length > 1 ? '…' : '')], 'demandes'));
      compte.textContent = ouvertes.length ? ouvertes.length + ' sans réponse' : D.mesdem ? 'Aucune en attente' : '';
      (M.remises || []).filter(function (r) { return r.statut === 'Acceptée' && r.piece && !r.numero && r.recu.slice(0, 10) >= plusJours(-30); }).forEach(function (r) { l.push(ligne('Remise acceptée : ' + usd(r.accepte) + ', ' + r.nom, 'vendre/' + r.piece.replace('SHW-', ''))); });
      if (a && a.papiers && a.papiers.length) l.push(ligne([h('b', {}, a.papiers.length + (a.papiers.length > 1 ? ' bons' : ' bon')), ' sans photo du papier'], a.papiers.length > 1 ? 'papiers' : lienPapier(a.papiers[0].registre, a.papiers[0].piece)));
      if (a && a.pretes) l.push(ligne(a.pretes > 1 ? a.pretes + ' commandes prêtes à partir' : '1 commande prête à partir', 'ventes/pretes'));
      if (a && a.controles && a.controles.length) l.push(h('div', { class: 'g-lig' }, h('span', {}, a.controles.length + (a.controles.length > 1 ? ' contrôles' : ' contrôle') + ' à corriger dans le fichier', h('div', { class: 'g-doux' }, a.controles.map(function (c) { return c.controle; }).join(' · ')))));
      vider(zf); mettre(zf, [h('h2', {}, decide ? 'À décider et à faire' : 'À faire'), l.length ? h('div', { class: 'g-liste' }, l) : doux(a || D.mesdem ? 'Rien pour le moment.' : 'Chargement…')]);
      vider(zc);
      if (a) {
        var c = [], chif = function (n, t2) { return h('div', { class: 'g-chif' }, num(n), h('span', { class: 'g-doux' }, t2)); };
        if (a.caisse) c.push(chif(usd(a.caisse.solde), 'En caisse'), chif(fc(a.caisse.cdf), 'Francs'));
        if (decide && a.banque) c.push(chif(usd(a.banque.solde), 'Banque'));
        if (decide && a.clients) c.push(chif(usd(a.clients.total), 'À encaisser'));
        if (c.length) mettre(zc, [h('h2', {}, decide ? 'Aujourd’hui' : 'Caisse'), h('div', { class: 'g-tuiles' }, c)]);
        if (peut('dirComptage')) mettre(zc, carte(a.comptage && rang('Dernier comptage', h('b', {}, quand(a.comptage.le))), a.comptage && rang('Écart', tag(usd(a.comptage.ecart) + (Math.abs(a.comptage.ecart) <= 0.5 ? ', équilibré' : ''), Math.abs(a.comptage.ecart) <= 0.5 ? 'ok' : 'att')), btn('Compter la caisse', function () { aller('compter'); }, 'clair', 'calc')));
      }
    }
    dessiner();
    [peut('dirAccueilGestion') && 'accueil', decide && 'approuver', !U.associe && peut('dirMesDemandes') && 'mesdem'].filter(Boolean).forEach(function (k) { suivre(k, function (r) { D[k] = r; dessiner(); }, function (e) { if (k === 'accueil') bande(e.message, e.reseau); }); });
    prechauffer(v);
  } };
  // Les listes des autres écrans sont préparées en arrière-plan : ils s'ouvrent ensuite tout de suite.
  function prechauffer(v) {
    var l = [['accueil', 'dirAccueilGestion'], ['prep', 'dirBonPrep'], ['commandes', 'dirCommandes'], ['catalogue', 'dirCatalogue'], ['chiffrage', 'dirChiffragePrep']].filter(function (x) { var c = garde(x[0]); return peut(x[1]) && (!c || c.t < ECRITURE || Date.now() - c.t > 5 * 60000); });
    setTimeout(function () { if ((v && v !== VUE) || !l.length || navigator.onLine === false || !U) return; l.forEach(function (x) { charger(x[0]).catch(function () {}); }); }, v ? 1200 : 0);
  }
  // Paiements, remises et prix matières : une seule liste, la plus récente d'abord.
  function demandesDe(M) {
    return [].concat((M.paiements || []).map(function (x) { return { genre: 'paiement', x: x, id: x.id, recu: x.recu, statut: x.statut, titre: x.designation, repondue: x.statut !== 'En attente' }; }),
      (M.remises || []).map(function (x) { return { genre: 'remise', x: x, id: x.id, recu: x.recu, statut: x.statut, titre: x.nom, repondue: x.statut !== 'En attente' }; }),
      (M.matieres || []).map(function (x) { return { genre: 'matieres', x: x, id: x.id, recu: x.recu, statut: x.statut, titre: x.meuble, repondue: x.statut !== 'En attente' }; })).sort(function (a, b) { return a.recu < b.recu ? 1 : -1; });
  }
  function dejaVue(d) { return (LM.lire('lamano_vues') + ' ').indexOf(d.id + ';') >= 0; }
  var DECISIONS = {}, REFUS = {}; // décisions en cours d'envoi, et celles que le script a refusées

  /* ================= 1. demander un paiement / noter une dépense ================= */
  ECRANS.demander = { menu: ongletArgent, droit: 'dirBonEnregistrer', f: function (z) {
    var v = VUE, dem = demandeToujours(); if (U.encaisseSeulement) return aller('accueil');
    mettre(z, [rang(h('h1', {}, dem ? 'Demander un paiement' : 'Noter une dépense'), !U.associe && h('button', { type: 'button', class: 'lien', onclick: function () { aller('demandes'); } }, 'Mes demandes')), attente()]);
    var frais, enListe = function (P) { return P.commandes.map(function (c) { return { v: c.libelle, t: c.libelle }; }); };
    une('prep', function (P) { if (frais) frais(P); }).then(function (P) {
      if (v !== VUE) return; z.lastChild.remove();
      var k = cle(), eq = doux(''), err = erreurZone(), docs = zoneDocs(P.maxDocuments || 10);
      var mt = montant('', maj), dev = choix([['USD', '$'], ['CDF', 'FC']], 'USD', maj, 'Devise');
      function maj() { var n = nb(mt.value); vider(eq).textContent = dev.v === 'CDF' && P.tauxMoyen ? '≈ ' + usd(n / P.tauxMoyen) + ' au taux de la caisse (' + milliers(P.tauxMoyen) + ')' : ''; }
      var salaire = h('div', { class: 'hidden' }), mois = h('input', { type: 'month', value: plusJours(-new Date().getDate()).slice(0, 7) });
      mettre(salaire, champ('Mois travaillé', mois));
      var cat = liste(P.groupesSorties || P.sorties, '', 'Choisir…', function () { salaire.classList.toggle('hidden', (P.salaires || []).indexOf(cat.value) < 0); });
      var des = texte({ placeholder: 'Ce qui est payé' }), tiers = texte({ placeholder: 'Nom ou magasin' }), date = h('input', { type: 'date', value: auj(), max: plusJours(1) });
      var change = montant('', null, true), papier = texte({ placeholder: P.prochains.BS }), reg = choix([['Caisse', 'Caisse'], ['Banque', 'Banque']], 'Caisse', null, 'Payé avec');
      var cmds = liste(enListe(P), '', 'Aucune en particulier'); frais = function (N) { remplir(cmds, enListe(N)); };
      var b = btn(dem ? 'Envoyer la demande' : 'Enregistrer', envoyer, 'haut');
      mettre(z, [
        h('div', { class: 'g-champ' }, h('label', { for: (mt.id = 'dMt') }, 'Montant'), h('div', { class: 'g-montant' }, mt, dev), eq),
        champ('Pour quoi ?', cat), h('div', { class: 'g-champ' }, h('label', { for: (des.id = 'dDes') }, 'Désignation'), des), salaire, champ('Payé à qui ?', tiers), docs.zone,
        h('details', { class: 'g-plus' }, h('summary', {}, 'Autres précisions'), !dem && h('div', { class: 'g-champ' }, h('div', { class: 'g-lib' }, 'Payé avec'), reg), champ('Date', date), champ('Pour quelle commande ?', cmds), champ('Change reçu en francs (FC)', change, 'Seulement si tu paies en dollars et qu’on te rend des francs.'), !dem && champ('N° du bon papier', papier, 'Vide : l’app donne le numéro suivant.')),
        err, b]);
      function envoyer() {
        err.textContent = '';
        var n = nb(mt.value), bon = { cle: k, registre: dem ? 'Caisse' : reg.v, sens: 'Sortie', date: date.value || auj(), categorie: cat.value, montant: String(n), devise: dev.v, designation: des.value.trim(), court: true, tiers: tiers.value.trim(), commande: cmds.value, change: change.value ? String(nb(change.value)) : '', piece: dem ? '' : papier.value.trim(), moisConcerne: salaire.classList.contains('hidden') ? '' : mois.value };
        var m = !(n >= 1) ? 'Écris le montant.' : !bon.categorie ? 'Choisis pour quoi.' : !bon.designation ? 'Écris ce qui est payé.' : '';
        if (m) { err.textContent = m; return; }
        // L'écran suivant s'affiche tout de suite, l'envoi continue derrière ; un refus ramène au formulaire, tel quel.
        var formulaire = [].slice.call(z.childNodes);
        fini({ encours: true }, dem, n, dev.v, bon.designation);
        saisir('dirBonEnregistrer', [SITE, bon], docs.docs, (dem ? 'Demande de ' : 'Dépense de ') + argent(n, dev.v) + ', ' + bon.designation).then(function (r) { oublier('mesdem', 'accueil'); charger('prep').catch(function () {}); fini(r, dem || r.enAttente, n, dev.v, bon.designation); if (r.gardee) QUANDPARTIE[k] = function (x) { if (!x.encours && !x.gardee) oublier('mesdem', 'accueil'); fini(x, dem || x.enAttente, n, dev.v, bon.designation); }; }, function (e) { if (v !== VUE) return; vider(z); formulaire.forEach(function (x) { z.appendChild(x); }); err.textContent = e.message; err.scrollIntoView({ block: 'center' }); });
      }
      var zPhoto = docs.docs;
      function fini(r, dem2, n, d, t) {
        if (v !== VUE) return; vider(z); if (r.encours) window.scrollTo(0, 0);
        mettre(z, [h('h1', {}, r.encours ? (dem2 ? 'Demande en route' : 'Dépense notée') : r.gardee ? 'Gardé sur ce téléphone' : (r.enAttente ? 'Demande envoyée' : 'Dépense enregistrée')),
          carte(rang(num(argent(n, d), 'grand'), tag(r.encours ? 'Envoi en cours…' : r.gardee ? 'Partira toute seule' : (r.enAttente ? 'Envoyée' : 'Enregistrée'), r.encours ? 'neutre' : r.gardee ? 'att' : (r.enAttente ? 'bleu' : 'ok'))), h('div', {}, t), r.encours && doux('Tu peux continuer : l’envoi se termine tout seul.'), r.numero && h('div', { class: 'g-bon' }, 'N° à écrire sur le bon papier', num(r.numero, 'petit')), r.note && r.numero && doux(r.note), r.numero && !r.enAttente && btnPhoto(r.registre || 'Caisse', r.numero, zPhoto),
            r.gardee ? [doux('Pas de réseau : la saisie part dès qu’il revient. Laisse l’app ouverte.'), btn('Envoyer maintenant', function () { envoyerMaintenant(this); }, 'clair')] : (r.enAttente ? doux('On te prévient dès qu’une décision est prise. Ne paie rien avant.') : null)),
          duo(btn('Nouvelle saisie', function () { afficher(); }, 'clair', 'plus'), btn(dem2 ? 'Mes demandes' : 'Voir la caisse', function () { aller(dem2 ? 'demandes' : 'caisse'); }))]);
      }
    }, function (e) { if (v === VUE) { z.lastChild.remove(); mettre(z, carte(h('div', {}, e.message), btn('Réessayer', afficher, 'clair'))); } });
  } };

  /* ================= 2. mes demandes : paiements, remises, prix matières ================= */
  ECRANS.demandes = { menu: function () { return peut('dirApprobations') ? 'accueil' : 'demandes'; }, droit: 'dirMesDemandes', f: function (z) {
    var file = h('div', { class: 'g-pile' }), l = h('div', { class: 'g-pile' }, attente()), n = [];
    if (peut('dirBonEnregistrer') && !U.encaisseSeulement) n.push(['Demander un paiement', 'demander']);
    if (peut('dirRemiseDemander')) n.push(['Demander une remise (choisir la pièce)', 'showroom']);
    if (peut('dirMatieresDemander')) n.push(['Commander au prix matières', 'commander']);
    mettre(z, [h('h1', {}, 'Mes demandes'), file, l, n.length && h('h2', {}, 'Nouvelle demande'), n.length && h('div', { class: 'g-liste' }, n.map(function (x) { return h('button', { type: 'button', class: 'g-lig', onclick: function () { aller(x[1]); } }, x[0], ic('chev', 18)); }))]); carteFile(file);
    function etat(x, ok, non) { return tag(ok ? (x.statut === 'Approuvé' ? 'Approuvé' : 'Acceptée') : non ? x.statut : x.vu ? 'En attente' : 'Envoyée', ok ? 'ok' : non ? 'non' : x.vu ? 'att' : 'bleu'); }
    suivre('mesdem', function (M, vieux) {
      vider(l); var d = demandesDe(M);
      if (!d.length) mettre(l, doux('Aucune demande pour le moment.'));
      d.slice(0, 40).forEach(function (o) {
        var x = o.x, ok = /^(Approuvé|Acceptée)$/.test(x.statut), non = /^Refus/.test(x.statut), par = x.par && o.genre === 'paiement' ? x.par : x.decidePar, corps;
        if (o.genre === 'paiement') { var change = ok && x.montantApprouve && Math.abs(x.montantApprouve - x.montant) > 0.5; corps = [rang(num(argent(ok ? x.montantApprouve || x.montant : x.montant, x.devise)), etat(x, ok, non)), h('div', {}, x.designation), change && doux('Tu avais demandé ' + argent(x.montant, x.devise) + '.'), ok && x.numero && h('div', { class: 'g-bon' }, 'N° du bon', num(x.numero, 'petit')), ok && (M.papiers || []).some(function (y) { return y.piece === x.numero; }) && btnPhoto('Caisse', x.numero)]; }
        else if (o.genre === 'remise') corps = [rang(h('b', {}, 'Remise : ' + x.nom), etat(x, ok, non)), h('div', {}, usd(x.prix) + ' → ' + usd(ok ? x.accepte : x.demande) + (x.client ? ' · ' + x.client : '')), ok && x.piece && !x.numero && btn('Vendre à ' + usd(x.accepte), function () { aller('vendre/' + x.piece.replace('SHW-', '')); }), ok && x.numero && peut('dirFicheOdoo') && btn('Fiche Odoo ' + x.numero, function () { aller('odoo/' + x.numero); }, 'clair')];
        else corps = [rang(h('b', {}, x.meuble), etat(x, ok, non)), h('div', { class: 'g-doux' }, descr(x)), ok && x.numero && h('div', { class: 'g-bon' }, 'Commande ' + x.numero, h('b', {}, x.statutCommande || '')), ok && x.numero && (x.aPayer > 0 ? rang('À payer (matières)', h('b', {}, usd(x.aPayer) + (x.paye > 0 ? ' · payé ' + usd(x.paye) : ''))) : doux('Le montant arrive quand les matières sont comptées.'))];
        l.appendChild(carte(corps, doux([{ paiement: 'Paiement', remise: 'Remise', matieres: 'Prix matières' }[o.genre], quand(x.recu), ok && par && (o.genre === 'paiement' ? 'approuvé par ' : 'acceptée par ') + par].filter(Boolean).join(' · ')),
          non && doux((x.motif ? '« ' + x.motif + ' » ' : '') + '(' + par + ')'), !ok && !non && x.vu && doux('Vue par ' + x.vu.par + ', ' + quand(x.vu.le).toLowerCase() + (x.vu.note ? ' : « ' + x.vu.note + ' »' : ''))));
      });
      if (!vieux) LM.garder('lamano_vues', d.filter(function (o) { return o.repondue; }).slice(0, 80).map(function (o) { return o.id + ';'; }).join('')); // vues : plus de rappel à l'accueil
    });
  } };
  ECRANS.remises = ECRANS.demandes; // ancien lien

  /* ================= 3. à approuver ================= */
  ECRANS.approuver = { menu: 'approuver', droit: 'dirApprobations', f: function (z) {
    var file = h('div', { class: 'g-pile' }), l = h('div', { class: 'g-pile' }, attente());
    mettre(z, [rang(h('h1', {}, 'À approuver'), !U.associe && h('button', { type: 'button', class: 'lien', onclick: function () { aller('demandes'); } }, 'Mes demandes')), l, file, h('h2', {}, 'Caisse'), duo(btn('Voir la caisse', function () { aller('caisse'); }, 'clair', 'wallet'), btn('Noter une dépense', function () { aller('demander'); }, 'clair', 'cash')), (U.associe || role('DIRECTION')) && h('h2', {}, 'Réglages'), (U.associe || role('DIRECTION')) && btn('Sécurité', function () { aller('securite'); }, 'clair', 'lock'), U.associe && btn('Limites d’approbation', function () { aller('limites'); }, 'clair', 'calc'),  peut('dirMatieresAcces') && btn('Qui peut commander au prix matières', function () { aller('acces'); }, 'clair', 'users')]); carteFile(file);
    suivre('approuver', function (A) {
      vider(l);
      var tout = A.bons.map(function (b) { return { b: b }; }).concat(A.remises.map(function (r) { return { r: r }; }), (A.matieres || []).map(function (m) { return { m: m }; }));
      var fait = function (x) { var o = x.b || x.r || x.m; return !o.peutDecider || (x.r && o.moi && !U.associe); };
      var aDecider = tout.filter(function (x) { return !fait(x) && !(x.b || x.r || x.m).vu; }), att = tout.filter(function (x) { return !fait(x) && (x.b || x.r || x.m).vu; }), infos = tout.filter(fait);
      function c(x, i) {
        var o = x.b || x.r || x.m, qui = String(o.par).replace(' (essai)', '');
        if (DECISIONS[o.id]) return carte(rang(h('b', {}, o.designation || o.nom || o.meuble), tag('Envoi…', 'neutre')), doux(DECISIONS[o.id]));
        var refus = REFUS[o.id] && h('div', { class: 'g-err' }, REFUS[o.id]);
        if (x.m) return carte(rang(h('b', {}, o.meuble), tag(i === 2 ? 'Ta demande' : i ? 'Vue' : 'Prix matières', i === 2 ? 'bleu' : i ? 'att' : 'vio')), h('div', { class: 'g-doux' }, qui + ' · ' + quand(o.recu) + (o.vu && o.vu.note ? ' · note : « ' + o.vu.note + ' »' : '')), refus, i < 2 && btn(i ? 'Reprendre' : 'Voir et décider', function () { aller('matiere/' + o.id); }, i ? 'clair' : ''));
        if (x.b) return carte(rang(num(argent(o.montant, o.devise)), i === 2 ? tag(o.moi ? 'Ta demande' : 'Transmise', 'bleu') : i === 1 ? tag('Vue ' + quand(o.vu.le).split(',')[0].toLowerCase(), 'att') : tag(o.documents.length ? o.documents.length + (o.documents.length > 1 ? ' documents' : ' document') : 'Sans document', o.documents.length ? 'bleu' : 'neutre')),
          h('div', {}, o.designation, h('div', { class: 'g-doux' }, qui + ' · ' + quand(o.recu) + (o.vu && o.vu.note ? ' · note : « ' + o.vu.note + ' »' : '') + (i === 2 ? ' · rien à faire' : ''))), refus,
          i < 2 && btn(i ? 'Reprendre' : 'Voir et décider', function () { aller('bon/' + o.id); }, i ? 'clair' : ''));
        return carte(rang(h('b', {}, 'Remise : ' + o.nom), tag(i === 2 ? (o.moi ? 'Ta demande' : 'Transmise') : i ? 'Vue' : 'Remise', i === 2 ? 'bleu' : i ? 'att' : 'rose')),
          h('div', {}, usd(o.prix) + ' → ' + usd(o.demande), h('div', { class: 'g-doux' }, qui + ' · ' + quand(o.recu) + (o.vu && o.vu.note ? ' · note : « ' + o.vu.note + ' »' : ''))), refus,
          i < 2 && btn(i ? 'Reprendre' : 'Voir et répondre', function () { aller('remise/' + o.id); }, i ? 'clair' : ''));
      }
      if (A.solde) mettre(l, h('div', { class: 'g-carte serre' }, rang('En caisse maintenant', num(usd(A.solde.usd), 'grand')), doux('et ' + fc(A.solde.cdf))));
      mettre(l, [h('h2', {}, 'À décider'), aDecider.length ? aDecider.map(function (x) { return c(x, 0); }) : doux('Rien à décider pour le moment.')]);
      if (att.length) mettre(l, [h('h2', {}, 'En attente'), att.map(function (x) { return c(x, 1); })]);
      if (infos.length) mettre(l, [h('h2', {}, 'Pour information'), infos.map(function (x) { return c(x, 2); })]);
    });
  } };
  function chercher(k, f, id, z, titre, dessiner) { // un élément d'une liste gardée, sinon la liste fraîche
    var v = VUE, c = garde(k), x = c && f(c.v).filter(function (o) { return o.id === id; })[0];
    mettre(z, [retour('À approuver', 'approuver'), x ? null : attente()]);
    if (x) dessiner(x, c.v);
    if (!x) charger(k).then(function (r) { if (v !== VUE) return; z.lastChild.remove(); var y = f(r).filter(function (o) { return o.id === id; })[0]; if (y) dessiner(y, r); else mettre(z, carte(h('b', {}, titre), h('div', {}, 'Cette demande a déjà une réponse.'))); }, function (e) { if (v === VUE) { z.lastChild.remove(); mettre(z, carte(e.message, btn('Réessayer', afficher, 'clair'))); } });
  }
  // La liste revient tout de suite ; la décision part derrière. Un refus du script (argent manquant…) s'affiche sur la demande.
  function decider(id, action, args, texteFait, texteAttente) {
    delete REFUS[id]; DECISIONS[id] = texteAttente || 'Ta réponse part.'; aller('approuver');
    var fin = function () { delete DECISIONS[id]; if (/^#(approuver|accueil)?$/.test(location.hash) || !location.hash) afficher(); };
    ecriture(action, args).then(function (r) { oublier('accueil', 'prep', 'mesdem', 'remises', 'commandes'); var c = garde('approuver'); if (c && !/attente/i.test(action + JSON.stringify(args))) { ['bons', 'remises', 'matieres'].forEach(function (k) { c.v[k] = (c.v[k] || []).filter(function (x) { return x.id !== id; }); }); garder('approuver', c.v); } toast(typeof texteFait === 'function' ? texteFait(r) : texteFait); fin(); },
      function (e) { REFUS[id] = e.reseau ? 'Pas de réponse du réseau. Si la demande est encore ici dans une minute, recommence.' : e.message; toast(REFUS[id]); fin(); });
  }

  /* ================= 4. décider un paiement ================= */
  ECRANS.bon = { menu: 'approuver', droit: 'dirApprouver', f: function (z, id) {
    chercher('approuver', function (r) { return r.bons; }, id, z, 'Demande de paiement', function (b, A) {
      var qui = b.par.replace(' (essai)', ''), solde = A.solde ? (b.devise === 'CDF' ? A.solde.cdf : A.solde.usd) : null, err = erreurZone(), alerte = h('div', { class: 'g-err' });
      var mt = montant(b.montant, maj), note = doux(''), moins = num('', 'petit'), reste = num(''), mo = texte();
      function maj() {
        var n = nb(mt.value); note.textContent = qui + ' a demandé ' + argent(b.montant, b.devise) + '.' + (Math.abs(n - b.montant) > 0.001 ? ' Le changement sera noté.' : '');
        if (solde === null) return; moins.textContent = argent(-n, b.devise); reste.textContent = argent(solde - n, b.devise);
        alerte.textContent = b.registre === 'Caisse' && solde - n < 0 ? 'Pas assez d’argent en caisse.' : '';
      }
      var ok = btn('Approuver', function () { if (!(nb(mt.value) >= 1)) { err.textContent = 'Écris le montant approuvé.'; return; } decider(id, 'dirApprouver', [SITE, id, String(nb(mt.value)), true], function (r) { return 'Approuvé. Bon ' + r.numero + ' créé, ' + qui + ' reçoit la réponse.'; }, 'Approuvé : ' + argent(nb(mt.value), b.devise) + '. Le bon se crée.'); }, 'vert haut', 'check');
      var att = btn('En attente', function () { decider(id, 'dirAttente', [SITE, id, mo.value.trim()], qui + ' sait que tu as vu la demande.'); }, 'clair', 'eye');
      var non = btn('Refuser', function () { if (mo.value.trim().length < 3) { err.textContent = 'Écris pourquoi, dans la note.'; mo.focus(); return; } decider(id, 'dirRefuser', [SITE, id, mo.value.trim()], 'Refusé. ' + qui + ' reçoit la réponse.'); }, 'rouge', 'x');
      mettre(z, [h('h1', {}, b.designation), doux('Demandé par ' + qui + ', ' + quand(b.recu).toLowerCase() + ' · ' + b.categorie + (b.projet ? ' · ' + b.projet : '') + (b.registre === 'Banque' ? ' · Banque' : '')),
        b.documents.length ? h('div', { class: 'g-champ' }, b.documents.map(function (d, i) { var x = h('button', { type: 'button', class: 'g-doc' }, ic('doc', 24), h('span', {}, d, h('br'), h('span', { class: 'g-doux' }, 'Touche pour ouvrir'))); x.addEventListener('click', function () { ouvrirDoc(id, i, d, x); }); return x; })) : info('Aucun document joint', 'Tu peux demander une facture ou une proforma avec « En attente » et une note.', 'neutre'),
        b.vu && info('Déjà vue par ' + b.vu.par + ', ' + quand(b.vu.le).toLowerCase(), b.vu.note, 'att'),
        h('div', { class: 'g-champ' }, h('label', { for: (mt.id = 'bMt') }, 'Montant approuvé (' + (b.devise === 'CDF' ? 'FC' : '$') + ')'), mt, note),
        solde !== null && b.registre === 'Caisse' && carte(rang('En caisse avant', num(argent(solde, b.devise), 'petit')), rang('Ce paiement', moins), rang(h('b', {}, 'Il restera'), reste, 'g-trait')), alerte,
        champ('Note pour ' + qui, mo, 'Obligatoire pour refuser.'), err, ok, duo(att, non), doux('Approuver crée le bon avec son numéro. En attente : ' + qui + ' sait que la demande est vue, la décision vient plus tard.')]);
      maj();
    });
  } };

  /* ================= 5 et 13. caisse ================= */
  ECRANS.caisse = { menu: ongletArgent, droit: 'dirCaisse', f: function (z, registre) {
    var v = VUE, reg = registre === 'Banque' ? 'Banque' : 'Caisse', decide = peut('dirApprobations'), file = h('div', { class: 'g-pile' }), l = h('div', { class: 'g-pile' }, attente()), mois = '', seules = false;
    mettre(z, [decide && retour('À approuver', 'approuver'), h('h1', {}, reg), !demandeToujours() && choix([['Caisse', 'Caisse'], ['Banque', 'Banque']], reg, function (x) { aller('caisse/' + x); }, 'Registre'), file, l]); carteFile(file);
    function lire(m) {
      var k = 'caisse_' + reg + '_' + m, c = garde(k); if (c) dessiner(c.v, c.t);
      lecture('dirCaisse', [SITE, reg, m]).then(function (r) { garder(k, r); if (v === VUE) { bande(); dessiner(r, 0); } }, function (e) { if (v !== VUE) return; if (c) bande('Pas de réseau, tu peux continuer', true); else { vider(l); mettre(l, carte(e.message, btn('Réessayer', function () { lire(m); }, 'clair'))); } });
    }
    function dessiner(r, vieux) {
      vider(l); mois = r.mois;
      mettre(l, h('div', { class: 'g-carte' }, h('div', {}, rang(vieux ? 'Solde à ' + heure(vieux) : (reg === 'Banque' ? 'En banque' : 'En caisse maintenant'), num(usd(r.soldeActuel), 'grand')), r.cdf && doux('et ' + fc(r.soldeActuelCdf)), vieux && navigator.onLine !== false ? doux('Mise à jour…') : null), duo(btn('Encaisser', function () { aller('encaisser'); }, 'clair', 'plus'), btn(demandeToujours() ? 'Demander' : 'Dépense', function () { aller('demander'); }, '', 'cash'))));
      var s = liste(r.moisDispo.map(function (m) { return { v: m, t: new Date(m + '-15').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) }; }), mois, undefined, function () { lire(s.value); }); s.setAttribute('aria-label', 'Mois');
      var T = r.totaux, bilan = T && !r.lignes.some(function (x) { return x.reservee; }) && carte(rang('Entrées du mois', num('+' + usd(T.entree), 'petit')), rang('Sorties du mois', num('−' + usd(T.sortie), 'petit')), (T.entreeCdf || T.sortieCdf) ? rang('Francs', h('span', {}, '+' + fc(T.entreeCdf) + ' / −' + fc(T.sortieCdf))) : null, r.tauxMoyen ? doux('Change moyen : ' + fc(r.tauxMoyen) + ' pour 1 $') : null);
      var sans = r.lignes.filter(function (x) { return x.sansPhoto; }).length, vues = seules && sans ? r.lignes.filter(function (x) { return x.sansPhoto; }) : r.lignes;
      var tri = sans ? choix([['', 'Tous les bons'], ['sans', 'Sans photo (' + sans + ')']], seules && sans ? 'sans' : '', function (x) { seules = x === 'sans'; dessiner(r, vieux); }, 'Bons affichés') : null;
      mettre(l, [s, bilan, tri, r.lignes.length > 0 && doux('Touche un bon pour voir ou ajouter sa photo.'), h('div', { class: 'g-liste' }, vues.length ? vues.map(function (x) {
        if (x.reservee) return h('div', { class: 'g-lig gris' }, h('span', { class: 'g-rang' }, ic('lock', 20), h('span', {}, 'Opération réservée', h('div', { class: 'g-doux' }, quand(x.date) + ' · au responsable'))));
        var m = [x.entree && '+' + usd(x.entree), x.sortie && '−' + usd(x.sortie), x.entreeCdf && '+' + fc(x.entreeCdf), x.sortieCdf && '−' + fc(x.sortieCdf), x.stock && 'stock ' + usd(x.stock)].filter(Boolean).join(' · ');
        return h('button', { type: 'button', class: 'g-lig', onclick: function () { LIGNES[reg + '|' + x.piece] = x; aller(lienPapier(reg, x.piece)); } }, h('span', {}, x.designation || x.cat, h('div', { class: 'g-doux' }, [quand(x.date), x.piece, x.tiers].filter(Boolean).join(' · ')), (x.photos || []).length ? h('span', { class: 'g-pj' }, ic('photo', 16), x.photos.length > 1 ? x.photos.length + ' photos' : 'Photo') : x.sansPhoto && h('span', { class: 'g-pj manque' }, ic('photo', 16), 'Sans photo')), h('span', { class: 'droite' }, h('b', { style: 'color:' + (x.entree || (x.entreeCdf && !x.sortie) ? '#0b6b50' : '#96190f') }, m), h('div', { class: 'g-doux' }, usd(x.solde))));
      }) : h('div', { class: 'g-lig' }, 'Rien ce mois-ci.')),
        reg === 'Caisse' && peut('dirComptage') && btn('Compter la caisse', function () { aller('compter'); }, 'clair', 'calc'),
        peut('dirBonAnnuler') ? lien('Change, dépôt, annuler ou corriger un bon', 'direction.html?site=' + SITE + '#argent/caisse') : doux('Annuler ou corriger un bon : demande à ton responsable.')]);
    }
    lire('');
  } };

  /* ================= photo du papier d'un bon (Alan, 29/12/2026) ================= */
  var LIGNES = {}, ENVOYEES = {}; // ligne touchée dans la caisse ; photos en route : 'Caisse|B.S. 27-004' → { n, etat }
  function lienPapier(registre, piece) { return 'papier/' + registre + '/' + encodeURIComponent(piece); }
  // Le N° vient d'être donné : c'est le moment de l'écrire sur le papier et de le prendre en photo.
  function btnPhoto(registre, piece, deja) { return btn(deja && deja.length ? 'Ajouter une autre photo' : 'Ajouter la photo du papier', function () { aller(lienPapier(registre, piece)); }, 'clair', 'photo'); }
  ECRANS.papiers = { menu: 'accueil', droit: 'dirPapierAjouter', f: function (z) {
    var l = h('div', { class: 'g-pile' }, attente()); mettre(z, [h('h1', {}, 'Bons sans photo'), doux('Le papier dans le classeur, la photo dans l’app.'), l]);
    suivre('accueil', function (a, vieux) {
      var p = a.papiers || []; vider(l); if (vieux && !p.length) return mettre(l, attente());
      mettre(l, p.length ? h('div', { class: 'g-liste' }, p.map(function (x) { return h('button', { type: 'button', class: 'g-lig', onclick: function () { aller(lienPapier(x.registre, x.piece)); } }, h('span', {}, x.designation, h('div', { class: 'g-doux' }, [quand(x.date), x.piece, argent(x.montant, x.devise)].join(' · '))), ic('photo', 22)); })) : info('Tout est là', 'Chaque bon a sa photo.', 'ok'));
    });
  } };
  ECRANS.papier = { menu: function () { return peut('dirCaisse') ? ongletArgent() : 'accueil'; }, droit: 'dirPapierAjouter', f: function (z, registre, piece) {
    var v = VUE, reg = registre === 'Banque' ? 'Banque' : 'Caisse', id = reg + '|' + piece, tete = h('div', { class: 'g-pile' }), corps = h('div', { class: 'g-pile' });
    mettre(z, [peut('dirCaisse') ? retour(reg, 'caisse/' + reg) : retour('Accueil', 'accueil'), h('h1', {}, 'Bon ' + piece), tete, corps]);
    function mien() { var a = garde('accueil'), x = a && (a.v.papiers || []).filter(function (y) { return y.piece === piece && y.registre === reg; })[0]; return x && { designation: x.designation, date: x.date, montant: argent(x.montant, x.devise), photos: [] }; }
    function deLigne(x) { return { designation: x.designation || x.cat, cat: x.cat, date: x.date, tiers: x.tiers, projet: x.projet, photos: x.photos || [], montant: [x.entree && '+' + usd(x.entree), x.sortie && '−' + usd(x.sortie), x.entreeCdf && '+' + fc(x.entreeCdf), x.sortieCdf && '−' + fc(x.sortieCdf), x.stock && 'stock ' + usd(x.stock)].filter(Boolean).join(' · ') }; }
    function detail(x) {
      vider(tete); if (!x) return;
      mettre(tete, carte(rang(h('b', {}, x.designation), num(x.montant, 'petit')), doux([quand(x.date), x.cat, x.tiers, x.projet].filter(Boolean).join(' · '))));
      if (x.photos.length) mettre(tete, h('div', { class: 'g-champ' }, h('div', { class: 'g-lib' }, x.photos.length > 1 ? 'Photos' : 'Photo'), x.photos.map(function (nom, i) { var b = h('button', { type: 'button', class: 'g-doc' }, ic('photo', 24), h('span', {}, nom, h('br'), h('span', { class: 'g-doux' }, 'Touche pour ouvrir'))); b.addEventListener('click', function () { voir(lecture('dirPapierLire', [SITE, reg, piece, i]), nom, b); }); return b; })));
    }
    function dessiner(x) {
      vider(corps); var e = ENVOYEES[id], docs = zoneDocs(10 - Math.min(9, (x ? x.photos.length : 0)), 'Écris d’abord le numéro ' + piece + ' sur le papier. Prends toute la feuille, bien à plat, avec de la lumière.', x && x.photos.length ? 'Ajouter une autre photo' : ''), err = erreurZone();
      if (e) mettre(corps, [info({ encours: 'La photo part…', ok: 'Photo ajoutée', gardee: 'Photo gardée sur ce téléphone', non: 'Photo pas ajoutée' }[e.etat], { encours: 'Tu peux continuer : l’envoi se termine tout seul.', ok: 'Range maintenant le papier dans le classeur.', gardee: 'Pas de réseau : elle part dès qu’il revient. Laisse l’app ouverte.', non: e.err }[e.etat], { encours: 'neutre', ok: 'ok', gardee: 'att', non: 'non' }[e.etat]), e.etat === 'gardee' && btn('Envoyer maintenant', function () { envoyerMaintenant(this); }, 'clair')]);
      if (e && e.etat !== 'non') { mettre(corps, duo(btn('Autre photo', function () { delete ENVOYEES[id]; afficher(); }, 'clair', 'plus'), btn(peut('dirCaisse') ? 'Voir la caisse' : 'Accueil', function () { aller(peut('dirCaisse') ? 'caisse/' + reg : 'accueil'); }))); return; }
      mettre(corps, [docs.zone, err, btn('Enregistrer la photo', function () {
        if (!docs.docs.length) { err.textContent = 'Prends d’abord la photo.'; return; }
        var k = cle(), s = { n: docs.docs.length, etat: 'encours' }; ENVOYEES[id] = s;
        var montre = function () { return location.hash === '#' + lienPapier(reg, piece); };
        var arrive = function (r) {
          s.etat = r.encours ? 'encours' : r.gardee ? 'gardee' : 'ok'; if (r.gardee) QUANDPARTIE[k] = arrive;
          if (s.etat === 'ok') { delete LIGNES[id]; oublier('mesdem', 'prep'); var a = garde('accueil'); if (a && a.v.papiers) { a.v.papiers = a.v.papiers.filter(function (y) { return !(y.piece === piece && y.registre === reg); }); garder('accueil', a.v); } }
          if (montre()) afficher();
        };
        saisir('dirPapierAjouter', [SITE, { cle: k, registre: reg, piece: piece }], docs.docs, 'Photo du bon ' + piece, function () { return true; }).then(arrive, function (er) { s.etat = 'non'; s.err = er.message; if (montre()) afficher(); else toast('Photo pas ajoutée (' + piece + ') : ' + er.message); });
        afficher();
      }, 'haut', 'check')]);
    }
    var x = LIGNES[id] ? deLigne(LIGNES[id]) : mien(); detail(x); dessiner(x);
    // Les photos déjà jointes se lisent dans la caisse ; la photo en train d'être prise n'est jamais effacée.
    if (!LIGNES[id] && peut('dirCaisse')) lecture('dirCaisse', [SITE, reg, x ? String(x.date).slice(0, 7) : '']).then(function (r) { if (v !== VUE) return; var y = r.lignes.filter(function (k) { return k.piece === piece; })[0]; if (y) { LIGNES[id] = y; detail(deLigne(y)); } }, function () {});
  } };

  ECRANS.compter = { menu: ongletArgent, droit: 'dirComptage', f: function (z) {
    var u = montant(''), c = montant(''), n = texte({ placeholder: 'Si quelque chose est à expliquer' }), err = erreurZone(), b = btn('Comparer avec la caisse', function () {
      if (u.value.trim() === '' || c.value.trim() === '') { err.textContent = 'Écris les deux montants (0 s’il n’y en a pas).'; return; }
      occupe(b, 'Envoi…', ecriture('dirComptage', [SITE, { usd: String(nb(u.value)), cdf: String(nb(c.value)), note: n.value.trim() }])).then(function (r) {
        var e = r.ecart, bon = e.statut === 'Équilibré'; vider(z);
        mettre(z, [h('h1', {}, 'Comptage enregistré'), info(bon ? 'Le compte est juste' : e.total < 0 ? 'Il manque ' + usd(-e.total) : 'Il y a ' + usd(e.total) + ' en trop', bon ? '' : 'Dollars : ' + usd(e.usd) + ' · francs : ' + fc(e.cdf), bon ? 'ok' : 'non'),
          carte(rang('Compté', h('b', {}, usd(r.compte.usd) + ' et ' + fc(r.compte.cdf))), rang('Dans l’app', h('b', {}, usd(r.solde.usd) + ' et ' + fc(r.solde.cdf)))), btn('Voir la caisse', function () { aller('caisse'); })]);
      }, function (e) { err.textContent = e.message; });
    }, 'haut');
    mettre(z, [retour('Caisse', 'caisse'), h('h1', {}, 'Compter la caisse'), champ('Dollars comptés ($)', u), champ('Francs comptés (FC)', c), champ('Note', n), err, b, doux('Compte à deux, avant de regarder le solde.')]);
  } };

  /* ================= encaisser un client ================= */
  ECRANS.encaisser = { menu: function () { return peut('dirCaisse') ? ongletArgent() : 'accueil'; }, droit: 'dirBonEnregistrer', f: function (z, numero) {
    var v = VUE, frais; mettre(z, [h('h1', {}, 'Encaisser un client'), attente()]);
    var enListe = function (P) { return P.commandes.map(function (c) { return { v: c.numero, t: c.libelle + (c.reste !== null ? ' · reste ' + usd(c.reste) : '') }; }); };
    une('prep', function (P) { if (frais) frais(P); }).then(function (P) {
      if (v !== VUE) return; z.lastChild.remove();
      var k = cle(), err = erreurZone(), eq = h('div'), docs = zoneDocs(P.maxDocuments || 10, 'Reçu signé ou preuve de paiement. Pas obligatoire, mais fortement conseillé : tu peux aussi l’ajouter quand le numéro est écrit dessus.'), sel = liste(enListe(P), numero || '', 'Choisir la commande…', maj), mt = montant('', maj), papier = texte({ placeholder: P.prochains.BE }), date = h('input', { type: 'date', value: auj(), max: plusJours(1) });
      function cmd() { return P.commandes.filter(function (c) { return c.numero === sel.value; })[0]; }
      function maj() { var c = cmd(), n = nb(mt.value); vider(eq); if (c && c.reste !== null) eq.appendChild(carte(rang('Reste à payer', num(usd(c.reste), 'petit')), n > 0 && rang(h('b', {}, 'Il restera'), num(usd(c.reste - n)), 'g-trait'), n > c.reste + 0.5 && h('div', { class: 'g-err' }, 'C’est plus que ce que le client doit.'))); }
      var b = btn('Encaisser', function () {
        var c = cmd(), n = nb(mt.value); err.textContent = '';
        if (!c) { err.textContent = 'Choisis la commande.'; return; } if (!(n >= 1)) { err.textContent = 'Écris le montant reçu.'; return; }
        var solde = c.reste !== null && n >= c.reste - 0.5, bon = { cle: k, registre: 'Caisse', sens: 'Entrée', date: date.value || auj(), categorie: 'Paiement client', montant: String(n), devise: 'USD', commande: c.numero, tiers: c.client, designation: (solde ? 'Solde ' : 'Acompte ') + c.numero, court: true, piece: papier.value.trim() };
        if (peut('dirCommandes')) return payer(bon, n, c, docs.docs);
        occupe(b, 'Envoi…', saisir('dirBonEnregistrer', [SITE, bon], docs.docs, 'Encaissement de ' + usd(n) + ', ' + c.libelle)).then(function (r) {
          charger('prep').catch(function () {}); if (v !== VUE) return; vider(z); window.scrollTo(0, 0);
          mettre(z, [h('h1', {}, r.gardee ? 'Gardé sur ce téléphone' : 'Paiement encaissé'), carte(rang(num(usd(n), 'grand'), tag(r.gardee ? 'Partira tout seul' : 'Encaissé', r.gardee ? 'att' : 'ok')), h('div', {}, c.libelle), r.numero && h('div', { class: 'g-bon' }, 'N° à écrire sur le bon papier', num(r.numero, 'petit')), r.numero && btnPhoto('Caisse', r.numero, docs.docs), r.reste !== null && r.reste !== undefined && rang('Reste à payer', num(usd(r.reste), 'petit')), r.gardee && doux('Le numéro du bon arrive au retour du réseau.')),
            duo(btn('Autre client', function () { aller('encaisser'); }, 'clair', 'plus'), btn('Accueil', function () { aller('accueil'); }))]);
        }, function (e) { err.textContent = e.message; });
      }, 'vert haut', 'check');
      mettre(z, [champ('Commande', sel), champ('Montant reçu ($)', mt, P.tauxMoyen ? 'S’il paie en francs, convertis d’abord : 1 $ = ' + milliers(P.tauxMoyen) + ' FC à la caisse.' : ''), eq, docs.zone,
        h('details', { class: 'g-plus' }, h('summary', {}, 'Autres précisions'), champ('Date', date), champ('N° du bon papier', papier, 'Vide : l’app donne le numéro suivant.')), err, b]);
      maj(); frais = function (N) { P = N; remplir(sel, enListe(N), sel.value || numero); maj(); };
    }, function (e) { if (v === VUE) { z.lastChild.remove(); mettre(z, carte(e.message, btn('Réessayer', afficher, 'clair'))); } });
  } };

  // Encaissé → la commande du client, tout de suite, avec le paiement en haut (Alan, 28/12) ; l'envoi continue derrière.
  var PAYES = {}; // N° de commande → { montant, etat, bon, reste, err }
  function payer(bon, n, c, docs) {
    var p = PAYES[c.numero] = { montant: n, etat: 'encours', docs: docs }, montre = function () { return location.hash === '#commande/' + c.numero; };
    aller('commande/' + c.numero);
    var arrive = function (r) {
      if (r.gardee) QUANDPARTIE[bon.cle] = arrive;
      if (r.encours || r.gardee) { p.etat = r.encours ? 'encours' : 'gardee'; if (montre()) afficher(); return; }
      p.etat = 'ok'; p.bon = r.numero; p.reste = r.reste; oublier('prep', 'accueil');
      var g = garde('commandes'), x = g && g.v.liste.filter(function (y) { return y.numero === c.numero; })[0];
      if (x && !r.gardee && r.totalPaye !== null && r.totalPaye !== undefined) { x.paye = r.totalPaye; x.reste = r.reste; x.vendue = true; x.avantDepart = Math.min(x.avantDepart === undefined ? r.reste : x.avantDepart, r.reste); garder('commandes', g.v); }
      if (montre()) afficher(); else toast('Encaissé : ' + usd(n) + (r.numero ? ', bon ' + r.numero : '') + '.');
    };
    saisir('dirBonEnregistrer', [SITE, bon], docs, 'Encaissement de ' + usd(n) + ', ' + c.libelle, function () { return true; }).then(arrive, function (e) { p.etat = 'non'; p.err = e.message; if (montre()) afficher(); else toast('Paiement non enregistré (' + c.numero + ') : ' + e.message); });
  }
  function cartePaye(numero) {
    var p = PAYES[numero]; if (!p) return null;
    return carte(rang(h('span', {}, 'Paiement de ', h('b', {}, usd(p.montant))), tag({ encours: 'Envoi en cours…', ok: 'Encaissé', gardee: 'Partira tout seul', non: 'Pas enregistré' }[p.etat], { encours: 'neutre', ok: 'ok', gardee: 'att', non: 'non' }[p.etat])),
      p.bon && h('div', { class: 'g-bon' }, 'N° du bon', num(p.bon, 'petit')), p.bon && btnPhoto('Caisse', p.bon, p.docs), p.err && h('div', { class: 'g-err' }, p.err), p.etat === 'gardee' && btn('Envoyer maintenant', function () { envoyerMaintenant(this); }, 'clair'), p.etat === 'non' && btn('Recommencer', function () { delete PAYES[numero]; aller('encaisser/' + numero); }, 'clair'));
  }

  /* ================= 6. showroom ================= */
  function photo(p) { var d = h('div', { class: 'g-photo' }); if (/^\d{2}$/.test(p.id)) { var i = h('img', { alt: p.nom, loading: 'lazy', src: PHOTOS + p.id + '.jpg' }); i.onerror = function () { vider(d).textContent = 'Pas de photo'; }; d.appendChild(i); } else d.textContent = 'Pas de photo'; return d; }
  function descr(p) { return [p.dimensions, p.couleurs].filter(Boolean).map(function (x) { return h('div', {}, x); }); }
  ECRANS.showroom = { menu: 'showroom', droit: 'dirCatalogue', f: function (z) {
    var filtre = 'Toutes', l = h('div', { class: 'g-pile' }, attente()), pieces = null, puces = h('div', { class: 'g-puces' });
    ['Toutes', 'En vente', 'Réservée', 'Vendue'].forEach(function (f) { puces.appendChild(h('button', { type: 'button', class: f === filtre ? 'on' : '', onclick: function () { filtre = f; [].forEach.call(puces.children, function (b, i) { b.classList.toggle('on', ['Toutes', 'En vente', 'Réservée', 'Vendue'][i] === f); }); dessiner(); } }, { Toutes: 'Toutes', 'En vente': 'En vente', 'Réservée': 'Réservées', Vendue: 'Vendues' }[f])); });
    mettre(z, [rang(h('h1', {}, 'Showroom'), h('a', { class: 'lien', href: SITE_WEB, target: '_blank', rel: 'noopener' }, 'Voir le site')), puces, l]);
    function dessiner() {
      if (!pieces) return; vider(l); var x = pieces.filter(function (p) { return filtre === 'Toutes' || p.statut === filtre; });
      if (!x.length) mettre(l, doux('Aucune pièce ici.'));
      x.forEach(function (p) {
        var c = { 'En vente': 'ok', 'Réservée': 'vio', Vendue: 'rose' }[p.statut], pour = /\(pour (.+)\)/.exec(p.modifiePar || '');
        var act = p.statut === 'Vendue' ? null : [duo(btn('Vendre', function () { aller('vendre/' + p.id); }), p.statut === 'Réservée' ? btn('Remettre en vente', function () { reserver(p, false, this); }, 'clair') : btn('Réserver', function () { reserver(p, true, this); }, 'clair')), btn('Demander une remise', function () { aller('demander-remise/' + p.id); }, 'clair')];
        l.appendChild(carte(h('div', { style: 'display:flex;gap:12px' }, photo(p), h('div', { style: 'flex:1;min-width:0;display:flex;flex-direction:column;gap:4px' }, h('b', {}, p.nom), h('div', {}, tag(p.statut, c)), num(usd(p.prix)), p.prixUnite > 0 && doux('Une seule : ' + usd(p.prixUnite)), h('div', { class: 'g-doux' }, descr(p)), /^\d{2}$/.test(p.id) && h('a', { class: 'lien', href: SITE_WEB + p.id + '/', target: '_blank', rel: 'noopener' }, 'Page de la pièce'))),
          p.statut === 'Réservée' && pour && doux('Pour ' + pour[1] + ', ' + quand(p.modifieLe).toLowerCase()), act));
      });
    }
    function reserver(p, oui, b) {
      var pour = ''; if (oui) { pour = prompt('Réserver « ' + p.nom + ' » pour qui ?'); if (!pour) return; }
      occupe(b, 'Envoi…', ecriture('dirCatalogueReserver', [SITE, p.id, { reserver: oui, pour: pour }])).then(function (r) { garder('catalogue', r); pieces = r.pieces; dessiner(); toast(oui ? 'Réservée pour ' + pour + '.' : 'De nouveau en vente.'); }, function (e) { toast(e.message); });
    }
    suivre('catalogue', function (r) { pieces = r.pieces; dessiner(); });
  } };

  /* Téléphone : le pays (indicatif) puis le numéro. Le nombre de chiffres et le début dépendent du pays (liste donnée par le script, qui
     contrôle aussi). lire() rend « +243812345678 » ou lève une erreur claire. Un numéro collé avec son indicatif choisit le pays. */
  function zoneTel(pays) {
    pays = pays || [{ code: '243', nom: 'RD Congo', chiffres: [9], debut: '[89]', exemple: '812 345 678' }];
    var ind = liste(pays.map(function (p) { return { v: p.code, t: '+' + p.code + ' ' + p.nom }; }).concat([{ v: '', t: 'Autre pays' }]), '243', undefined, function () { montrer(false); }), n = texte({ type: 'tel', inputmode: 'tel' }), aide = doux('');
    ind.setAttribute('aria-label', 'Pays'); n.id = 'g' + (++noChamp);
    function p() { return pays.filter(function (x) { return x.code === ind.value; })[0]; }
    function nettoyer() {
      var s = n.value.replace(/[^\d+]/g, ''), plus = /^(\+|00)/.test(s), c = s.replace(/^00/, '').replace(/\D/g, ''), q = p();
      if (plus) { var t = pays.filter(function (x) { return c.indexOf(x.code) === 0; }).sort(function (a, b) { return b.code.length - a.code.length; })[0]; if (t) { ind.value = t.code; c = c.slice(t.code.length); } else ind.value = ''; }
      else if (q && c.indexOf(q.code) === 0 && q.chiffres.indexOf(c.length - q.code.length) >= 0 && q.chiffres.indexOf(c.length) < 0) c = c.slice(q.code.length);
      q = p(); if (q && c.charAt(0) === '0' && q.chiffres.indexOf(c.length) < 0 && q.chiffres.indexOf(c.length - 1) >= 0) c = c.slice(1);
      return c;
    }
    function faute(c) {
      var q = p(); if (!c) return 'Écris le téléphone du client.';
      if (!q) return c.length < 9 || c.length > 15 ? 'Numéro complet avec l’indicatif du pays (9 à 15 chiffres).' : '';
      if (q.chiffres.indexOf(c.length) < 0) return q.nom + ' : ' + q.chiffres.join(' ou ') + ' chiffres, tu en as mis ' + c.length + '.';
      return q.debut && !new RegExp('^' + q.debut).test(c) ? 'Ce numéro n’existe pas en ' + q.nom + '. Exemple : ' + q.exemple + '.' : '';
    }
    function groupes(c) { return c.length > 9 ? c.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1 $2 $3') : c.replace(/(\d{3})(?=\d)/g, '$1 '); }
    function montrer(fin) {
      var c = nettoyer(), q = p(), f = faute(c); n.placeholder = q ? q.exemple : 'Indicatif + numéro';
      if (fin && c) n.value = groupes(c);
      aide.className = c && f && fin ? 'g-err' : 'g-doux'; aide.textContent = !c ? (q ? q.chiffres.join(' ou ') + ' chiffres' + (q.code === '243' ? ', sans le premier 0.' : '.') : 'Le numéro complet, avec l’indicatif.') : f ? (fin ? f : c.length + ' chiffres') : 'Numéro complet : +' + (q ? q.code + ' ' : '') + groupes(c);
    }
    n.addEventListener('input', function () { montrer(false); }); n.addEventListener('blur', function () { montrer(true); });
    var z = h('div', { class: 'g-champ' }, h('label', { for: n.id }, 'Téléphone'), h('div', { class: 'g-tel' }, ind, n), aide);
    z.lire = function () { var c = nettoyer(), f = faute(c); montrer(true); if (f) { n.focus(); throw new Error('Téléphone : ' + f); } return '+' + (p() ? p().code : '') + c; };
    montrer(false); return z;
  }

  /* Choix du client, commun à la vente et au chiffrage : nouveau (nom, téléphone, source) ou déjà client. */
  function zoneClient(C, source) {
    var z = h('div', { class: 'g-pile' }), corps = h('div', { class: 'g-pile' }), choisi = null, nom = texte({ placeholder: 'Nom et prénom' }), soc = texte({ placeholder: 'Facultatif' }), tel = zoneTel(C.pays), src = liste(C.sources, source || '', 'Choisir…');
    var q = texte({ placeholder: 'Nom ou téléphone' }), res = h('div', { class: 'g-liste g-suggest' });
    function chercherC() {
      vider(res); var t = simple(q.value), ch = q.value.replace(/\D/g, '');
      var l = C.clients.filter(function (k) { return !t || simple(k.nom + ' ' + k.societe + ' ' + k.numero).indexOf(t) >= 0 || (ch.length > 2 && String(k.telephone).replace(/\D/g, '').indexOf(ch) >= 0); }).slice(0, 30);
      l.forEach(function (k) { res.appendChild(h('button', { type: 'button', class: 'g-lig', onclick: function () { choisi = k; montrer('ancien'); } }, h('span', {}, k.nom + (k.societe ? ' (' + k.societe + ')' : ''), h('div', { class: 'g-doux' }, k.numero + (k.telephone ? ' · ' + k.telephone : ''))), ic('chev', 18))); });
      if (!l.length) res.appendChild(h('div', { class: 'g-lig' }, 'Aucun client trouvé.'));
    }
    q.addEventListener('input', chercherC);
    function montrer(m) {
      vider(corps);
      if (m === 'nouveau') mettre(corps, [champ('Nom', nom), champ('Société', soc), tel, champ('Comment nous a-t-il connus ?', src)]);
      else if (choisi) mettre(corps, carte(rang(h('b', {}, choisi.nom), tag(choisi.numero, 'bleu')), choisi.telephone && doux(choisi.telephone), btn('Changer', function () { choisi = null; montrer('ancien'); }, 'clair court')));
      else { mettre(corps, [champ('Chercher', q), res]); chercherC(); }
    }
    var ch2 = choix([['nouveau', 'Nouveau'], ['ancien', 'Déjà client']], 'nouveau', montrer, 'Client'); mettre(z, [ch2, corps]); montrer('nouveau');
    return { zone: z, lire: function () {
      if (ch2.v === 'ancien') { if (!choisi) throw new Error('Choisis le client.'); return { client: choisi.numero, nom: choisi.nom }; }
      if (nom.value.trim().length < 2) throw new Error('Écris le nom du client.');
      var numeroTel = tel.lire();
      if (!src.value) throw new Error('Indique comment le client nous a connus.');
      return { nouveauClient: { nom: nom.value.trim(), societe: soc.value.trim(), telephone: numeroTel, source: src.value }, nom: nom.value.trim() };
    } };
  }

  /* ================= 7. vendre une pièce et encaisser ================= */
  ECRANS.vendre = { menu: 'showroom', droit: 'dirVenteShowroom', f: function (z, ref) {
    var v = VUE, frais, neuf, id = String(ref || '').slice(0, 2), veutUnite = /U$/.test(ref || ''); mettre(z, [retour('Showroom', 'showroom'), attente('Préparation de la vente…')]);
    Promise.all([une('catalogue', function (N) { if (neuf) neuf(N, null); }), une('chiffrage', function (N) { if (frais) frais(N); }), peut('dirRemises') ? une('remises', function (N) { if (neuf) neuf(null, N); }).catch(function () { return { remises: [] }; }) : { remises: [] }]).then(function (R) {
      if (v !== VUE) return; z.lastChild.remove();
      var p = R[0].pieces.filter(function (x) { return x.id === id; })[0]; if (!p) return mettre(z, carte('Pièce introuvable.'));
      if (p.statut === 'Vendue') return mettre(z, carte(h('b', {}, p.nom), 'Cette pièce est déjà vendue.'));
      var k = cle(), err = erreurZone(), prixZ = h('div', { class: 'g-carte serre' }), tot = h('div'), mt = montant('', maj), encaisse = peut('dirBonEnregistrer');
      var unite = p.prixUnite > 0 ? choix([['', 'La paire'], ['U', 'Une seule']], veutUnite ? 'U' : '', function () { maj(); }, 'Quantité') : { v: '' };
      var cli = zoneClient(R[1], (R[1].sources.filter(function (s) { return /^Showroom/.test(s); })[0]));
      frais = function (N) { R[1].clients = N.clients; };
      // Prix, statut et remises : affichés tout de suite avec ce que le téléphone connaît, corrigés quand la réponse fraîche arrive.
      neuf = function (cat, rem) {
        if (rem) R[2] = rem;
        if (cat) { var q = cat.pieces.filter(function (x) { return x.id === id; })[0]; if (!q || q.statut === 'Vendue') { vider(z); mettre(z, [retour('Showroom', 'showroom'), carte(h('b', {}, p.nom), 'Cette pièce vient d’être vendue.')]); return; } if (q.prix !== p.prix || q.prixUnite !== p.prixUnite) toast('Le prix de cette pièce a changé.'); p = q; }
        maj();
      };
      var dep = choix([['emporte', 'Il l’emporte'], ['livraison', 'On livre'], ['retrait', 'Il revient la chercher']], '', maj, 'Départ'), zd = h('div', { class: 'g-pile' });
      var jour = h('input', { type: 'date', min: auj(), value: plusJours(1) }), hr = texte({ placeholder: '10 h à 12 h' }), adr = texte({ placeholder: 'Quartier, avenue, numéro' }), rf = texte({ placeholder: 'Près de… (école, pharmacie, arrêt)' }), fr = montant('', maj, true);
      function remise() { return R[2].remises.filter(function (r) { return r.statut === 'Acceptée' && !r.numero && r.piece === 'SHW-' + id + unite.v && r.recu.slice(0, 10) >= plusJours(-29); })[0]; }
      function calc() { var r = remise(), px = r ? r.accepte : (unite.v ? p.prixUnite : p.prix), f = dep.v === 'livraison' ? nb(fr.value) : 0; return { r: r, prix: px, plein: unite.v ? p.prixUnite : p.prix, frais: f, total: px + f, recu: encaisse ? nb(mt.value) : 0 }; }
      var ancien = null;
      function maj() {
        var c = calc(); vider(prixZ); mettre(prixZ, [rang('Prix', num(usd(c.prix), 'grand')), c.r && doux('Remise acceptée par ' + c.r.decidePar + ' (prix annoncé ' + usd(c.plein) + ')'), h('div', { class: 'g-doux' }, descr(p)), !c.r && doux('Pour un autre prix : « Demander une remise » d’abord.')]);
        if (dep.v !== ancien) { ancien = dep.v; vider(zd); if (dep.v && dep.v !== 'emporte') mettre(zd, duo(champ('Jour', jour), champ('Heure', hr))); if (dep.v === 'livraison') mettre(zd, [champ('Adresse', adr), champ('Référence', rf), champ('Frais de livraison, payés par le client ($)', fr)]); }
        vider(tot); mettre(tot, carte(rang(c.frais ? 'Pièce + livraison' : 'Pièce', num(usd(c.total), 'petit')), rang(h('b', {}, 'Reste à payer'), num(usd(Math.max(0, c.total - c.recu)))), dep.v && c.recu < c.total - 0.5 && (dep.v === 'emporte' ? h('div', { class: 'g-err' }, 'Pour emporter la pièce, il paie tout : il manque ' + usd(c.total - c.recu) + '.') : doux('Tout doit être payé avant ' + (dep.v === 'livraison' ? 'la livraison.' : 'le retrait.')))));
        vider(b); mettre(b, [ic('check', 20), c.recu > 0 ? 'Vendre et encaisser ' + usd(c.recu) : 'Vendre sans encaisser']);
      }
      var b = btn('', envoyer, 'vert haut');
      mettre(z, [h('h1', {}, 'Vendre : ' + p.nom), unite.nodeType && unite, prixZ, h('h2', {}, 'Le client'), cli.zone, h('h2', {}, 'Comment part la pièce ?'), dep, zd, encaisse && h('h2', {}, 'Il paie maintenant'), encaisse && champ('Montant reçu ($)', mt), tot, err, b, doux('La vente crée la commande, le bon d’entrée et la fiche à copier dans Odoo.')]);
      maj();
      function envoyer() {
        err.textContent = ''; var c = calc(), d;
        try {
          d = cli.lire();
          if (!dep.v) throw new Error('Choisis comment part la pièce.');
          if (dep.v !== 'emporte' && !jour.value) throw new Error('Choisis le jour.');
          if (dep.v === 'livraison' && adr.value.trim().length < 3) throw new Error('Écris l’adresse de livraison.');
          if (dep.v === 'livraison' && fr.value.trim() === '') throw new Error('Écris les frais de livraison (0 si offerts).');
          if (dep.v === 'emporte' && c.recu < c.total - 0.5) throw new Error('Rien ne part avant le paiement complet : il manque ' + usd(c.total - c.recu) + '. Encaisse tout, ou choisis « On livre » ou « Il revient la chercher ».');
          if (c.recu > c.total + 0.5) throw new Error('C’est plus que le total.');
        } catch (e) { err.textContent = e.message; return; }
        var x = { cle: k, piece: id, unite: !!unite.v, client: d.client, nouveauClient: d.nouveauClient, date: auj(), remise: c.r ? c.r.id : undefined, depart: { mode: dep.v, jour: jour.value, heure: hr.value.trim(), adresse: adr.value.trim(), reference: rf.value.trim(), frais: String(c.frais) }, paiement: c.recu > 0 ? { montant: String(c.recu) } : undefined };
        occupe(b, 'Enregistrement…', ecritureSure('dirVenteShowroom', [SITE, x])).then(function (r) {
          ['catalogue', 'prep', 'remises', 'commandes', 'chiffrage'].forEach(function (q) { try { localStorage.removeItem(kc(q)); } catch (e) {} });
          DERNIERE = { r: r, titre: 'Vente enregistrée', cle: k, client: d.nom }; aller('odoo/' + r.numero);
        }, function (e) { err.textContent = e.reseau ? 'Pas de réponse. Appuie encore une fois sur le bouton : la vente ne sera pas enregistrée deux fois.' : e.message; });
      }
    }, function (e) { if (v === VUE) { z.lastChild.remove(); mettre(z, carte(e.message, btn('Réessayer', afficher, 'clair'))); } });
  } };

  /* ================= 9. la fiche à copier dans Odoo ================= */
  ECRANS.odoo = { menu: 'ventes', droit: 'dirFicheOdoo', f: function (z, numero) {
    var v = VUE, r = DERNIERE && DERNIERE.r.numero === numero ? DERNIERE.r : null;
    if (r && r.fiche) return dessiner(r.fiche, r);
    mettre(z, [retour('Commande ' + numero, 'commande/' + numero), attente()]);
    lecture('dirFicheOdoo', [SITE, numero]).then(function (f) { if (v === VUE) { vider(z); dessiner(f, null); } }, function (e) { if (v === VUE) { vider(z); mettre(z, carte(e.message, btn('Réessayer', afficher, 'clair'))); } });
    function dessiner(f, r) {
      var faits = {}, compte = doux(''), cases = [['Client' + (f.client.nouveau ? ' (nouveau contact à créer)' : ''), f.client.nom + (f.client.societe ? ' (' + f.client.societe + ')' : '')], ['Téléphone', f.client.telephone], ['Email', f.client.email], ['Langue des mails', f.client.langue === 'en' ? 'English' : 'Français'], ['Document d’origine', f.origine]];
      f.lignes.forEach(function (l, i) { var n = f.lignes.length > 1 ? ' ' + (i + 1) : ''; cases.push(['Produit' + n + (l.generique ? ' (fiche la plus proche)' : ''), l.produit], ['Description' + n, l.description], ['Quantité' + n, String(l.quantite)], ['Prix' + n, String(l.prix).replace('.', ',')]); if (l.manque.length) cases.push(['⚠️ À compléter avant d’envoyer' + (n ? ' (produit' + n + ')' : ''), l.manque.join(' et '), true]); });
      cases = cases.filter(function (c) { return c[1]; });
      function maj() { compte.textContent = Object.keys(faits).length + ' sur ' + cases.filter(function (c) { return !c[2]; }).length; }
      var l = h('div', { class: 'g-liste' }, cases.map(function (c, i) {
        var b = !c[2] && btn('Copier', function () { copier(c[1]).then(function () { faits[i] = 1; b.textContent = 'Copié'; b.style.cssText = 'background:#CDEFE2;border-color:#CDEFE2;color:#04342C;flex:none;min-width:92px'; maj(); }, function () { toast('Copie impossible : garde le doigt sur le texte.'); }); }, 'clair court', null, { style: 'flex:none;min-width:92px', 'aria-label': 'Copier : ' + c[0] });
        return h('div', { class: 'g-lig' }, h('span', {}, h('span', { class: 'g-doux' }, c[0]), h('br'), h('b', {}, c[1])), b);
      }));
      var rattrape = r && r.paiementErreur && r.paye === 0 ? carte(h('b', {}, 'Le paiement n’est pas noté'), h('div', {}, r.paiementErreur), btn('Encaisser maintenant', function () { aller('encaisser/' + r.numero); }, 'vert')) : null;
      mettre(z, [r ? h('h1', {}, DERNIERE.titre) : [retour('Commande ' + f.origine, 'commande/' + f.origine), h('h1', {}, 'Proforma ' + f.origine)], rattrape,
        r && carte(rang('Commande', num(r.numero)), r.bon && rang('Bon d’entrée', num(r.bon)), r.bon && btnPhoto('Caisse', r.bon), r.reste !== undefined && rang('Reste à payer', num(usd(r.reste))), r.depart && rang('Départ', h('b', {}, r.depart))),
        rang(h('h2', {}, 'À copier dans Odoo'), compte), l, lien('Ouvrir une proforma Odoo', ODOO, ''), doux('Les cases copiées changent de couleur : rien n’est oublié. La fiche reste dans la commande.'), r && btn('Voir la commande du client', function () { aller('commande/' + f.origine); }, 'clair')]);
      maj();
    }
  } };
  function copier(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
    return new Promise(function (ok, ko) { var a = h('textarea', { value: t, style: 'position:fixed;opacity:0' }); document.body.appendChild(a); a.select(); var r = document.execCommand('copy'); a.remove(); if (r) ok(); else ko(); });
  }

  /* ================= 8. demander une remise ================= */
  ECRANS['demander-remise'] = { menu: function () { return 'showroom'; }, droit: 'dirRemiseDemander', f: function (z, ref) {
    var v = VUE, piece = /^\d{2}U?$/.test(ref || ''); mettre(z, attente());
    une(piece ? 'catalogue' : 'commandes', 0).then(function (R) {
      if (v !== VUE) return; vider(z);
      var o, retourVers = piece ? ['Showroom', 'showroom'] : ['Commande', 'commande/' + ref.replace(/-\d+$/, '')], unite = { v: '' };
      if (piece) { var p = R.pieces.filter(function (x) { return x.id === ref.slice(0, 2); })[0]; if (p) o = { nom: p.nom, prix: p.prix, unite: p.prixUnite, d: descr(p) }; }
      else R.liste.forEach(function (c) { c.articles.forEach(function (a) { if (a.numArt === ref) o = { nom: a.nom, prix: a.prixAnnonce || a.prixCalcule, client: c.client, d: descr(a) }; }); });
      mettre(z, retour(retourVers[0], retourVers[1])); if (!o) return mettre(z, carte('Introuvable.'));
      var k = cle(), err = erreurZone(), px = montant('', maj), cl = texte({ placeholder: 'Nom du client' }), pq = texte({ placeholder: 'Ce que dit le client' }), res = h('div'), pr = h('div');
      if (o.unite > 0) unite = choix([['', 'La paire'], ['U', 'Une seule']], '', maj, 'Quantité');
      function prix() { return unite.v ? o.unite : o.prix; }
      function maj() { var n = nb(px.value), P = prix(); vider(pr); mettre(pr, carte(rang('Prix annoncé', num(usd(P))), h('div', { class: 'g-doux' }, o.d))); vider(res); if (n > 0) mettre(res, n >= P ? info('Pas de remise à demander', 'C’est le prix annoncé ou plus.', 'neutre') : info('Remise de ' + pct(1 - n / P), 'La réponse arrive ici et sur Telegram.', 'att')); }
      var b = btn('Envoyer la demande', function () {
        var n = nb(px.value); err.textContent = !(n > 0) ? 'Écris le prix que le client propose.' : n >= prix() ? 'Le prix proposé doit être plus bas que le prix annoncé.' : pq.value.trim().length < 3 ? 'Écris pourquoi.' : ''; if (err.textContent) return;
        occupe(b, 'Envoi…', saisir('dirRemiseDemander', [SITE, { cle: k, piece: piece ? ref.slice(0, 2) : undefined, unite: !!unite.v, article: piece ? undefined : ref, client: cl.value.trim(), prix: String(n), raison: pq.value.trim() }], [], 'Remise demandée, ' + o.nom + ' à ' + usd(n))).then(function (r) { oublier('remises', 'mesdem'); toast(r.gardee ? 'Pas de réseau : la demande partira toute seule.' : r.enAttente ? 'Demande envoyée.' : 'Remise acceptée.'); aller(U.associe ? retourVers[1] : 'demandes'); }, function (e) { err.textContent = e.message; });
      }, 'haut');
      mettre(z, [h('h1', {}, 'Demander une remise'), h('div', {}, h('b', {}, o.nom), o.client && ' · ' + o.client), unite.nodeType && unite, pr, champ('Prix que le client propose ($)', px), res, piece && champ('Client', cl), champ('Pourquoi ?', pq), err, b, doux('Ne promets rien au client avant la réponse.')]); maj();
    }, function (e) { if (v === VUE) { vider(z); mettre(z, carte(e.message, btn('Réessayer', afficher, 'clair'))); } });
  } };
  /* ================= 8 bis. répondre à une remise ================= */
  ECRANS.remise = { menu: 'approuver', droit: 'dirRemiseDecider', f: function (z, id) {
    chercher('approuver', function (r) { return r.remises; }, id, z, 'Demande de remise', function (r) {
      var qui = r.par.replace(' (essai)', ''), err = erreurZone(), px = montant(r.demande, maj), n = texte(), res = h('div'), cout = r.margePct !== undefined ? r.demande * (1 - r.margePct) : 0;
      function maj() { var x = nb(px.value), bas = r.prixMinimum && x < r.prixMinimum - 0.5; vider(res); if (x > 0) mettre(res, info(x >= r.prix ? 'Pas de remise' : 'Remise de ' + pct(1 - x / r.prix) + (cout > 0 ? ', marge ' + Math.round((1 - cout / x) * 100) + ' %' : ''), bas ? 'Sous le prix minimum : possible, et noté.' : '', bas ? 'att' : 'ok')); vider(ok); mettre(ok, [ic('check', 20), 'Accepter ' + usd(x)]); }
      var ok = btn('', function () { var x = nb(px.value); if (!(x > 0) || x > r.prix) { err.textContent = 'Le prix accordé doit être plus bas que le prix annoncé.'; return; } decider(id, 'dirRemiseDecider', [SITE, id, { decision: 'accepter', prix: String(x) }], 'Remise acceptée à ' + usd(x) + '. ' + qui + ' reçoit la réponse.'); }, 'vert haut');
      var att = btn('En attente', function () { decider(id, 'dirRemiseDecider', [SITE, id, { decision: 'attente', note: n.value.trim() }], qui + ' sait que tu as vu la demande.'); }, 'clair', 'eye');
      var non = btn('Refuser', function () { if (n.value.trim().length < 3) { err.textContent = 'Écris pourquoi, dans la note.'; n.focus(); return; } decider(id, 'dirRemiseDecider', [SITE, id, { decision: 'refuser', motif: n.value.trim() }], 'Remise refusée. ' + qui + ' reçoit la réponse.'); }, 'rouge', 'x');
      mettre(z, [h('h1', {}, 'Remise : ' + r.nom), doux('Demandée par ' + qui + ', ' + quand(r.recu).toLowerCase() + (r.client ? ' · client : ' + r.client : '') + (r.numArt ? ' · ' + r.numArt : '')),
        carte(rang('Prix annoncé', num(usd(r.prix))), r.prixMinimum && rang('Prix minimum (repère)', num(usd(r.prixMinimum))), rang('Le client propose', num(usd(r.demande))), h('div', { class: 'g-trait' }, '« ' + r.raison + ' »')),
        r.vu && info('Déjà vue par ' + r.vu.par, r.vu.note, 'att'), champ('Prix accordé ($)', px), res, champ('Note pour ' + qui, n, 'Obligatoire pour refuser.'), err, ok, duo(att, non)]); maj();
    });
  } };

  /* ================= ventes : commandes ================= */
  function tagStatut(c) { return h('span', { class: 'g-tag', style: 'background:' + (c.couleur || '#EFEFEF') + ';color:' + (c.couleurTexte || '#2C2C2C') }, c.statut || 'À chiffrer'); }
  // Rien ne part avant le paiement complet, frais de livraison compris (même règle dans le script : exigerToutPaye_).
  // Le script calcule « avantDepart » (sans les travaux sur place, qui n'ont rien à livrer).
  function aPayer(c) { return c.avantDepart !== undefined ? c.avantDepart : c.type === 'Interne' ? 0 : c.vendue ? c.reste || 0 : Math.max(0, c.total - c.paye); }
  function auPrixMatieres(c) { return c.articles.some(function (a) { return a.type === 'Prix matières'; }); }
  function cachee(c) { return !!c.privee && c.total === undefined; } // montants gardés par le script : seul le statut est vu
  function prete(c) { return /^Pr[eê]t/.test(c.statut); }
  function finie(c) { return /^(Livrée|Refusée\/Perdue|Au showroom|En stock)$/.test(c.statut); }
  ECRANS.ventes = { menu: 'ventes', droit: 'dirCommandes', f: function (z, quoi) {
    var F = [['cours', 'En cours'], ['pretes', 'Prêtes'], ['pipeline', 'Proformas'], ['tout', 'Toutes']], f = quoi === 'pretes' ? 'pretes' : 'cours', q = texte({ placeholder: 'Client, article ou N°', type: 'search', 'aria-label': 'Chercher une commande' }), l = h('div', { class: 'g-pile' }, attente()), D = null;
    var puces = h('div', { class: 'g-puces' }, F.map(function (x) { return h('button', { type: 'button', class: x[0] === f ? 'on' : '', onclick: function () { f = x[0]; [].forEach.call(puces.children, function (b, i) { b.classList.toggle('on', F[i][0] === f); }); dessiner(); } }, x[1]); }));
    q.addEventListener('input', dessiner);
    mettre(z, [rang(h('h1', {}, 'Ventes'), btn('Chiffrage', function () { aller('chiffrage'); }, 'court', 'plus')), q, puces, l]);
    function dessiner() {
      if (!D) return; vider(l); var t = simple(q.value);
      var x = D.liste.filter(function (c) {
        if (c.type === 'Interne') return false;
        if (t) return simple([c.numero, c.client, c.proforma].concat(c.articles.map(function (a) { return a.nom; })).join(' ')).indexOf(t) >= 0;
        return f === 'tout' || (f === 'pretes' ? prete(c) : f === 'pipeline' ? !c.vendue && !c.privee && !finie(c) : (c.vendue || c.privee) && (!finie(c) || c.reste > 0.5));
      });
      if (!x.length) mettre(l, doux(t ? 'Rien trouvé.' : 'Aucune commande ici.'));
      x.forEach(function (c) {
        l.appendChild(h('button', { type: 'button', class: 'g-carte', style: 'text-align:left;font:inherit;cursor:pointer;color:inherit', onclick: function () { aller('commande/' + c.numero); } }, rang(h('b', {}, c.numero + ' · ' + c.client), tagStatut(c)), doux(c.articles.map(function (a) { return a.nom; }).join(' · ')),
          c.privee && doux(cachee(c) ? 'Commande de l’équipe' : 'Commande de l’équipe, au prix matières'), c.total > 0 && rang(c.vendue ? (prete(c) && aPayer(c) > 0.5 ? 'À payer avant le départ' : 'Reste à payer') : 'Montant', num(usd(c.vendue ? c.reste || 0 : c.total), 'petit')), c.departJour && doux((c.depart === 'Livraison' ? 'Livraison ' : 'Retrait ') + jourLong(c.departJour) + (c.departHeure ? ', ' + c.departHeure : ''))));
      });
    }
    suivre('commandes', function (r) { D = r; dessiner(); });
  } };
  ECRANS.commande = { menu: 'ventes', droit: 'dirCommandes', f: function (z, numero) {
    mettre(z, [retour('Ventes', 'ventes'), cartePaye(numero), attente()]); var touche = false;
    suivre('commandes', function (R, vieux) {
      if (touche) return; var c = R.liste.filter(function (x) { return x.numero === numero; })[0]; vider(z); mettre(z, retour('Ventes', 'ventes'));
      if (!c) return mettre(z, vieux ? attente() : carte('Commande introuvable.'));
      var err = erreurZone(), st = liste(R.statuts.map(function (s) { return s.nom; }), c.statut, c.statut ? undefined : 'Choisir…', function () { touche = true; }), no = h('textarea', { value: c.notes, oninput: function () { touche = true; } }), lieu0 = (c.articles[0] || {}).emplacement || '', pro0 = c.proforma || '',
        lieu = liste((R.emplacements || []).concat(lieu0 && (R.emplacements || []).indexOf(lieu0) < 0 ? [lieu0] : []), lieu0, 'Choisir…', function () { touche = true; }), pro = texte({ value: pro0, placeholder: 'KIN-260112', oninput: function () { touche = true; } });
      var b = btn('Enregistrer', function () { err.textContent = ''; if (/^Livrée/.test(st.value) && st.value !== c.statut && c.bloquee) { err.textContent = 'Il reste un montant à régler : demande à la Direction avant de la laisser partir.'; return; } if (/^Livrée/.test(st.value) && st.value !== c.statut && aPayer(c) > 0.5) { err.textContent = 'Rien ne part avant le paiement complet : il reste ' + usd(aPayer(c)) + ' à encaisser.'; return; }
        occupe(b, 'Envoi…', ecriture('dirCommandeMaj', [SITE, { numero: c.numero, statut: st.value === c.statut ? undefined : st.value, notes: no.value.trim() === c.notes ? undefined : no.value.trim(), emplacement: lieu.value && lieu.value !== lieu0 ? lieu.value : undefined, proforma: pro.value.trim() === pro0 ? undefined : pro.value.trim() }])).then(function (r) { try { localStorage.removeItem(kc('commandes')); } catch (e) {} toast(r.modifie ? 'Enregistré.' : 'Rien à changer.'); touche = false; afficher(); }, function (e) { err.textContent = e.message; }); });
      mettre(z, [rang(h('h1', {}, c.numero), tagStatut(c)), h('div', {}, h('b', {}, c.client), c.telephone && doux(c.telephone)), cartePaye(c.numero), auPrixMatieres(c) && !cachee(c) && doux('Commande de l’équipe, au prix matières : aucune main-d’œuvre, aucun bénéfice.'),
        cachee(c) ? info('Commande de l’équipe', 'Suis seulement son statut. Les montants sont vus par la Direction.', 'neutre') : c.total > 0 ? carte(rang('Total' + (c.frais ? ' (livraison ' + usd(c.frais) + ' comprise)' : ''), num(usd(c.total), 'petit')), rang('Payé', num(usd(c.paye), 'petit')), c.vendue && rang(h('b', {}, 'Reste à payer'), num(usd(c.reste)), 'g-trait'), prete(c) && aPayer(c) > 0.5 && h('div', { class: 'g-err' }, 'À encaisser avant le départ : rien ne sort avant.'), U.voitCouts && !auPrixMatieres(c) && c.marge !== null && c.marge !== undefined && rang('Marge', h('span', {}, usd(c.marge) + (c.margePct !== null && c.margePct !== undefined ? ' · ' + pct(c.margePct) : '')))) : info('Pas encore de prix', auPrixMatieres(c) ? 'Note les matières ci-dessous : le montant à payer se calcule.' : 'Le prix arrive avec la proforma Odoo.', 'neutre'),
        c.depart && carte(rang(h('b', {}, c.depart), c.departJour && h('span', {}, jourLong(c.departJour))), c.departHeure && doux(c.departHeure), c.departAdresse && h('div', {}, c.departAdresse)),
        c.type !== 'Interne' && !cachee(c) && duo(peut('dirBonEnregistrer') && c.statut !== 'Refusée/Perdue' && !(c.vendue && c.reste <= 0) && c.total > 0 ? btn('Encaisser', function () { aller('encaisser/' + c.numero); }, 'vert', 'plus') : null, !auPrixMatieres(c) && btn('Fiche Odoo', function () { aller('odoo/' + c.numero); }, 'clair', 'doc')),
        h('h2', {}, c.articles.length > 1 ? c.articles.length + ' articles' : 'Article'), c.articles.map(function (a) { return article(c, a); }),
        !finie(c) && c.type !== 'Interne' && !c.privee && peut('dirChiffrageCreer') && btn('Ajouter un article', function () { aller('chiffrage/' + c.numero); }, 'clair', 'plus'), champ('Statut', st, c.articles.length > 1 ? 'Ses articles suivent.' : ''), champ('Où est la commande ?', lieu), c.type !== 'Interne' && !auPrixMatieres(c) && champ('N° proforma Odoo', pro, 'Se remplit tout seul quand la proforma est envoyée.'), champ('Notes', no), err, b]);
    });
    function article(c, a) {
      var dim = texte({ value: a.dimensions, placeholder: '120 × 80 × 45 cm' }), cou = texte({ value: a.couleurs, placeholder: 'Bois naturel, tissu vert olive' }), e = erreurZone(), prix = a.prixVendu || a.prixAnnonce || a.prixCalcule;
      var b = btn('Enregistrer la description', function () { e.textContent = ''; occupe(b, 'Envoi…', ecriture('dirCommandeMaj', [SITE, { article: a.numArt, dimensions: dim.value.trim(), couleurs: cou.value.trim() }])).then(function () { try { localStorage.removeItem(kc('commandes')); } catch (x) {} toast('Description enregistrée.'); afficher(); }, function (x) { e.textContent = x.message; }); }, 'clair');
      return carte(rang(h('b', {}, a.nom), cachee(c) ? null : num(usd(prix), 'petit')), doux([a.numArt, a.type === 'Travail sur place' && 'travail sur place', a.essence, a.statut !== c.statut && a.statut].filter(Boolean).join(' · ')), a.prixVendu && a.prixAnnonce && a.prixVendu < a.prixAnnonce && doux('Remise de ' + pct(1 - a.prixVendu / a.prixAnnonce) + ' (prix annoncé ' + usd(a.prixAnnonce) + ')'),
        a.dimensions && a.couleurs ? h('div', { class: 'g-doux' }, descr(a)) : null,
        h('details', { class: 'g-plus', open: !(a.dimensions && a.couleurs) && !finie(c) }, h('summary', {}, a.dimensions && a.couleurs ? 'Changer la description' : 'Compléter la description'), champ('Dimensions (L × P × H)', dim), champ('Couleur(s) et finition', cou), e, b),
        a.type === 'Prix matières' && U.voitCouts && !finie(c) && zoneMatieres(c, a),
        peut('dirRemiseDemander') && a.type !== 'Prix matières' && !finie(c) && !c.soldee && prix > 0 && c.type !== 'Interne' && btn('Demander une remise', function () { aller('demander-remise/' + a.numArt); }, 'clair'));
    }
  } };

  /* ================= commandes au prix matières ================= */
  function champsMatieres(essences, x) { // bois, essence, autres : montant recalculé pendant la frappe
    var bo = montant(x.bois || '', maj, true), es = liste(essences.map(function (e) { return e.nom; }), x.essence || '', 'Choisir…', maj), au = montant(x.autres || '', maj, true), tot = h('div');
    function maj() { var p = (essences.filter(function (e) { return e.nom === es.value; })[0] || {}).prix || 0, t = nb(bo.value) * p + nb(au.value); vider(tot); if (t > 0) mettre(tot, rang('À payer (matières seulement)', num(usd(t)))); }
    maj(); return { zone: [duo(champ('Essence', es), champ('Bois acheté (m³)', bo)), champ('Autres matières ($)', au, 'Quincaillerie, tissu, mousse, vernis…'), tot], lire: function () { return { bois: bo.value.trim() ? String(nb(bo.value)) : '', essence: es.value, autres: au.value.trim() ? String(nb(au.value)) : '' }; } };
  }
  function zoneMatieres(c, a) {
    var z = h('details', { class: 'g-plus', open: !(c.total > 0) }, h('summary', {}, 'Matières à payer')), e = erreurZone();
    une('chiffrage', function () {}).then(function (P) {
      var m = champsMatieres(P.essences, a), b = btn('Enregistrer les matières', function () {
        e.textContent = ''; occupe(b, 'Envoi…', ecriture('dirCommandeMaj', [SITE, { numero: c.numero, matieres: m.lire() }])).then(function () { oublier('commandes', 'prep'); toast('Matières notées, le montant suit.'); afficher(); }, function (x) { e.textContent = x.message; });
      }, 'clair'); mettre(z, [m.zone, e, b]);
    }, function (x) { mettre(z, doux(x.message)); });
    return z;
  }
  ECRANS.commander = { menu: 'accueil', droit: 'dirMatieresDemander', f: function (z) {
    var v = VUE; mettre(z, [h('h1', {}, 'Commander au prix matières'), attente()]);
    une('mesdem', function () {}).then(function (M) {
      if (v !== VUE) return; z.lastChild.remove();
      var k = cle(), err = erreurZone(), C = { meuble: texte({ placeholder: 'Commode 4 tiroirs' }), dimensions: texte({ placeholder: '120 × 50 × 80 cm' }), couleurs: texte({ placeholder: 'Bois naturel verni' }), notes: h('textarea', { placeholder: 'Ce qu’il faut savoir (facultatif)' }) }, es = M.essences || [];
      var m = U.voitCouts ? champsMatieres(es, {}) : null, bois = m ? null : liste(es.map(function (e) { return e.nom; }), '', 'Pas de préférence');
      var b = btn(U.associe ? 'Créer la commande' : 'Envoyer la demande', function () {
        var d = m ? m.lire() : { essence: bois.value }; Object.keys(C).forEach(function (x) { d[x] = C[x].value.trim(); }); d.cle = k;
        err.textContent = d.meuble.length < 3 ? 'Écris le nom du meuble.' : d.dimensions.length < 3 ? 'Écris les dimensions.' : d.couleurs.length < 3 ? 'Écris la ou les couleurs.' : nb(d.bois) > 0 && !d.essence ? 'Choisis l’essence du bois.' : ''; if (err.textContent) return;
        occupe(b, 'Envoi…', saisir('dirMatieresDemander', [SITE, d], [], 'Commande au prix matières, ' + d.meuble)).then(function (r) { if (v !== VUE) return; oublier('mesdem', 'commandes', 'chiffrage'); toast(r.gardee ? 'Pas de réseau : elle partira toute seule.' : r.enAttente ? 'Demande envoyée.' : 'Commande ' + r.numero + ' créée.'); aller(r.numero && U.associe ? 'commande/' + r.numero : 'demandes'); }, function (e) { err.textContent = e.message; });
      }, 'haut');
      mettre(z, [doux('Pour toi : tu paies seulement la matière première, ni main-d’œuvre ni bénéfice.' + (U.associe ? '' : role('DIRECTION') ? ' Alan ou Sakinah répond à chaque demande.' : ' La Direction répond à chaque demande.')), champ('Meuble', C.meuble), champ('Dimensions (L × P × H)', C.dimensions), champ('Couleur(s) et finition', C.couleurs), bois && champ('Bois souhaité', bois), champ('Précisions', C.notes),
        m && h('h2', {}, 'Matières'), m && doux('Si tu ne les connais pas encore, laisse vide : on les note plus tard dans la commande.'), m && m.zone, !m && doux('Le montant est calculé ensuite, quand les matières sont comptées.'), err, b, doux('Tout est payé avant que le meuble parte.')]);
    }, function (e) { if (v === VUE) { z.lastChild.remove(); mettre(z, carte(e.message, btn('Réessayer', afficher, 'clair'))); } });
  } };
  ECRANS.matiere = { menu: 'approuver', droit: 'dirMatieresDecider', f: function (z, id) {
    chercher('approuver', function (r) { return r.matieres || []; }, id, z, 'Commande au prix matières', function (m) {
      var qui = m.par.replace(' (essai)', ''), err = erreurZone(), n = texte();
      function rep(decision, texteFait) { var x = { decision: decision, note: n.value.trim(), motif: n.value.trim() }; if (decision === 'refuser' && x.motif.length < 3) { err.textContent = 'Écris pourquoi, dans la note.'; n.focus(); return; } decider(id, 'dirMatieresDecider', [SITE, id, x], texteFait); }
      mettre(z, [h('h1', {}, m.meuble), doux('Demandé par ' + qui + ', ' + quand(m.recu).toLowerCase() + ' · prix matières'), carte(h('div', {}, m.dimensions), h('div', {}, m.couleurs), m.essence && rang('Bois', h('b', {}, m.essence + (m.bois ? ', ' + String(m.bois).replace('.', ',') + ' m³' : ''))), m.autres > 0 && rang('Autres matières', h('b', {}, usd(m.autres))), m.notes && h('div', { class: 'g-trait' }, '« ' + m.notes + ' »'), !m.bois && !m.autres && doux('Matières pas encore comptées : à noter ensuite dans la commande.')),
        m.vu && info('Déjà vue par ' + m.vu.par, m.vu.note, 'att'), champ('Note pour ' + qui, n, 'Obligatoire pour refuser.'), err, btn('Accepter', function () { rep('accepter', function (r) { return 'Commande ' + r.numero + ' créée pour ' + qui + '.'; }); }, 'vert haut', 'check'),
        duo(btn('En attente', function () { rep('attente', qui + ' sait que tu as vu la demande.'); }, 'clair', 'eye'), btn('Refuser', function () { rep('refuser', 'Refusé. ' + qui + ' reçoit la réponse.'); }, 'rouge', 'x')), doux('Accepter crée la commande au nom de ' + qui + '. L’équipe ne voit que son statut, jamais les montants.')]);
    });
  } };
  ECRANS.acces = { menu: 'approuver', droit: 'dirMatieresAcces', f: function (z) {
    var l = h('div', { class: 'g-pile' }, attente()); mettre(z, [retour('À approuver', 'approuver'), h('h1', {}, 'Prix matières'), doux('Qui peut demander une commande au prix matières. Chaque demande passe ensuite par toi ou Sakinah.'.replace(/toi ou Sakinah/, /Sakinah/.test(U.nom) ? 'toi ou Alan' : 'toi ou Sakinah')), l]);
    function dessiner(R) {
      vider(l); mettre(l, h('div', { class: 'g-liste' }, R.personnes.map(function (p) {
        var b = p.toujours ? tag('Toujours', 'bleu') : btn(p.autorise ? 'Retirer' : 'Autoriser', function () { occupe(b, '…', ecriture('dirMatieresAutoriser', [SITE, p.matricule, !p.autorise])).then(function (x) { garder('acces', x); dessiner(x); toast(p.autorise ? p.nom + ' ne peut plus demander.' : p.nom + ' peut maintenant demander.'); }, function (e) { toast(e.message); }); }, p.autorise ? 'clair court' : 'court', null, { style: 'flex:none' });
        return h('div', { class: 'g-lig' }, h('span', {}, p.nom, h('div', { class: 'g-doux' }, p.toujours ? 'Demande, comme les autres' : p.autorise ? 'Autorisé par ' + p.par + ', ' + quand(p.le) : 'Pas autorisé')), b);
      })));
      if (!R.personnes.length) mettre(l, doux('Aucun compte sur ce site.'));
    }
    suivre('acces', dessiner);
  } };

  /* ================= nouveau chiffrage ================= */
  ECRANS.chiffrage = { menu: 'ventes', droit: 'dirChiffrageCreer', f: function (z, numero) {
    var v = VUE, frais; mettre(z, [h('h1', {}, 'Nouveau chiffrage'), attente()]);
    var enListe = function (P) { return P.commandes.filter(function (c) { return c.type !== 'Interne'; }).map(function (c) { return { v: c.numero, t: c.numero + ' · ' + c.client }; }); };
    une('chiffrage', numero ? 0 : function (N) { if (frais) frais(N); }).then(function (P) {
      if (v !== VUE) return; z.lastChild.remove();
      var k = cle(), err = erreurZone(), res = h('div', { class: 'g-pile' }), cli = zoneClient(P), zp = h('div', { class: 'g-pile' }), cmd = liste(enListe(P), numero || '', 'Choisir…'), dq = texte({ placeholder: 'Nom du client' });
      frais = function (N) { P.clients = N.clients; P.commandes = N.commandes; remplir(cmd, enListe(N)); };
      var pour = choix([['nouvelle', 'Nouvelle commande'], ['ajout', 'Ajouter à une commande'], ['demande', 'Simple demande de prix']], numero ? 'ajout' : 'nouvelle', function (x) { vider(zp); mettre(zp, x === 'nouvelle' ? cli.zone : x === 'ajout' ? champ('Commande', cmd) : champ('Client', dq)); }, 'Pour');
      mettre(zp, numero ? champ('Commande', cmd) : cli.zone);
      var C = { description: texte({ placeholder: 'Table à manger 8 places' }), dimensions: texte({ placeholder: '200 × 90 × 75 cm' }), couleurs: texte({ placeholder: 'Bois naturel verni, pieds noirs' }), taille: liste(P.tailles.map(function (t) { return t.nom; }), '', 'Choisir…'), essence: liste(P.essences.map(function (t) { return t.nom; }), '', 'Choisir…'), notes: texte() };
      ['bois', 'chutes', 'autres', 'pg', 'pm', 'pp', 'f', 'jours'].forEach(function (x) { C[x] = montant('', null, true); });
      var prixFixe = montant('', perime), aide = doux(''), zPrix = h('div'), cas = choix([['', 'Normal'], ['surplace', 'Travail sur place']].concat(U.prixMatieres ? [['matieres', 'Prix matières']] : []), '', function (x) {
        aide.textContent = x === 'surplace' ? 'Main-d’œuvre chez le client (pose, finitions, réparation), rien à livrer. Peut être terminé avant le paiement.' : x === 'matieres' ? 'Seules les matières sont payées, ni main-d’œuvre ni bénéfice. Écris les vraies matières.' : '';
        zTaille.classList.toggle('hidden', x === 'matieres');
        vider(zPrix); if (x === 'surplace' && U.voitCouts) zPrix.appendChild(champ('Prix du travail ($)', prixFixe, 'Vide : prix calculé avec la taille et les matières.')); perime();
      }, 'Cas');
      Object.keys(C).forEach(function (x) { C[x].addEventListener('input', perime); C[x].addEventListener('change', perime); });
      function perime() { vider(res); }
      var zTaille = champ('Taille de commande', C.taille);
      function lire() {
        var d = { date: auj() }; Object.keys(C).forEach(function (x) { d[x] = /^(bois|chutes|autres|pg|pm|pp|f|jours)$/.test(x) ? (C[x].value.trim() === '' ? '' : String(nb(C[x].value))) : C[x].value.trim(); });
        d.cas = cas.v || undefined; if (cas.v === 'surplace' && U.voitCouts && prixFixe.value.trim()) d.prix = String(nb(prixFixe.value));
        if (d.description.length < 3) throw new Error(cas.v === 'surplace' ? 'Écris le travail à faire.' : 'Écris le nom du meuble.');
        if (cas.v !== 'surplace' && d.dimensions.length < 3) throw new Error('Écris les dimensions.');
        if (cas.v !== 'surplace' && d.couleurs.length < 3) throw new Error('Écris la ou les couleurs.');
        if (cas.v === 'matieres') d.taille = ''; else if (!d.taille && !d.prix) throw new Error('Choisis la taille de commande.');
        return d;
      }
      var calc = btn('Calculer le prix', function () {
        err.textContent = ''; var d; try { d = lire(); } catch (e) { err.textContent = e.message; return; }
        occupe(calc, 'Calcul…', lecture('dirChiffrageCalculer', [SITE, d])).then(function (r) {
          vider(res); var ch = r.comparatif.filter(function (x) { return x.choisi; })[0] || r.comparatif[0];
          mettre(res, [ch.matieres !== undefined ? h('div', { class: 'g-carte' }, rang('À payer (matières)', num(usd(ch.matieres), 'grand')), doux('Si les matières changent en cours de route, le prix suit.')) : h('div', { class: 'g-carte' }, rang('Prix à annoncer', num(usd(ch.affiche), 'grand')), ch.minimum !== undefined && !d.prix && rang('Prix minimum (repère)', num(usd(ch.minimum), 'petit')), ch.cout !== undefined && !d.prix && rang('Coût', num(usd(ch.cout), 'petit'))),
            r.comparatif.length > 1 && !d.cas && h('div', { class: 'g-liste' }, r.comparatif.map(function (x) { return h('button', { type: 'button', class: 'g-lig' + (x.choisi ? ' gris' : ''), onclick: function () { C.essence.value = x.nom; perime(); calc.click(); } }, h('span', {}, x.nom + (x.choisi ? ' (choisi)' : '')), h('b', {}, usd(x.affiche))); })), ok]);
        }, function (e) { err.textContent = e.message; });
      }, 'clair haut', 'calc');
      var ok = btn('Enregistrer le chiffrage', function () {
        err.textContent = ''; var d; try { d = lire(); d.cle = k; if (pour.v === 'nouvelle') { var c = cli.lire(); d.client = c.client; d.nouveauClient = c.nouveauClient; d.type = 'Client'; } else if (pour.v === 'ajout') { if (!cmd.value) throw new Error('Choisis la commande.'); d.commande = cmd.value; } else { if (dq.value.trim().length < 2) throw new Error('Écris le nom du client.'); d.demande = true; d.clientTexte = dq.value.trim(); } } catch (e) { err.textContent = e.message; return; }
        occupe(ok, 'Enregistrement…', ecritureSure('dirChiffrageCreer', [SITE, d])).then(function (r) {
          ['commandes', 'chiffrage', 'prep'].forEach(function (q) { try { localStorage.removeItem(kc(q)); } catch (e) {} });
          if (r.fiche) { DERNIERE = { r: r, titre: 'Chiffrage enregistré' }; aller('odoo/' + r.numero); } else if (r.numero) { toast('Commande ' + r.numero + ' enregistrée.'); aller('commande/' + r.numero); } else { toast('Demande de prix enregistrée.'); aller('ventes'); }
        }, function (e) { err.textContent = e.reseau ? 'Pas de réponse. Appuie encore une fois : rien ne sera enregistré deux fois.' : e.message; });
      }, 'vert haut', 'check');
      mettre(z, [h('h2', {}, 'Pour qui ?'), pour, zp, h('h2', {}, 'Quel cas ?'), cas, aide, h('h2', {}, 'Le meuble ou le travail'), champ('Nom du meuble ou du travail', C.description), zPrix, champ('Dimensions (L × P × H)', C.dimensions), champ('Couleur(s) et finition', C.couleurs), zTaille, h('h2', {}, 'Matières'), duo(champ('Essence', C.essence), champ('Bois acheté (m³)', C.bois)), champ('Autres matières ($)', C.autres),
        h('details', { class: 'g-plus' }, h('summary', {}, 'Portes, fauteuils, chutes, délai'), duo(champ('Portes grandes', C.pg), champ('moyennes', C.pm), champ('petites', C.pp)), duo(champ('Fauteuils', C.f), champ('Chutes (m³)', C.chutes), champ('Jours estimés', C.jours)), champ('Notes', C.notes)), err, calc, res]);
    }, function (e) { if (v === VUE) { z.lastChild.remove(); mettre(z, carte(e.message, btn('Réessayer', afficher, 'clair'))); } });
  } };

  /* ================= limites d'approbation (associés) ================= */
  ECRANS.limites = { menu: 'approuver', droit: 'dirPlafond', f: function (z) {
    var l = h('div', { class: 'g-pile' }, attente()); mettre(z, [retour('À approuver', 'approuver'), h('h1', {}, 'Limites d’approbation'), doux('Visible par Alan et Sakinah seulement. Au-dessus de la limite de la Direction, c’est vous deux.'), l]);
    suivre('approuver', function (A, vieux) {
      if (vieux) return; vider(l);
      [['CAISSE', 'Caisse', A.plafondCaisse, '0 = toute sortie est une demande.'], ['', 'Responsable de site', A.plafond, 'Ses dépenses et celles qu’il approuve.'], ['DIRECTION', 'Direction', A.plafondDirection, 'Ses dépenses et celles qu’elle approuve.']].forEach(function (x) {
        var m = montant(x[2], null, true), e = erreurZone(), b = btn('Changer', function () { e.textContent = ''; occupe(b, 'Envoi…', ecriture('dirPlafond', [SITE, String(nb(m.value)), x[0]])).then(function () { toast('Limite changée.'); afficher(); }, function (y) { e.textContent = y.message; }); }, 'clair court');
        l.appendChild(carte(champ(x[1] + ' ($)', m, x[3]), e, b));
      });
    });
  } };

  /* ================= sécurité : téléphones, codes (SE1, 30/12). Parle au Pointage (LM.api), qui garde les comptes ================= */
  function pointage(a) { return LM.api.apply(null, [a, LM.lire(CLE)].concat([].slice.call(arguments, 1))).catch(function (e) { throw new Error(LM.erreurTexte(e)); }); }
  ECRANS.securite = { menu: 'approuver', droit: 'dirApprobations', f: function (z) {
    var l = h('div', { class: 'g-pile' }, attente()), moi = h('div', { class: 'g-pile' }), v = VUE, ouvert = ''; // « moi » n'est dessiné qu'une fois : des codes de secours affichés ne disparaissent pas
    mettre(z, [retour('À approuver', 'approuver'), h('h1', {}, 'Sécurité'), l, moi]);
    if (ESSAI) { vider(l); mettre(l, doux('Pas disponible quand tu essaies comme quelqu’un d’autre.')); return; }
    function agir(b, p, action, tel, fait) { occupe(b, '…', pointage('dirPersonnelAction', SITE, p.matricule, action, tel)).then(function (r) { fait(r); }, function (e) { toast(e.message); }); }
    function personne(p, R) {
      var n = p.tels.length, vu = p.tels.map(function (x) { return x.vu; }).sort().pop(), zone = h('div', { class: 'g-carte' }), res = h('div', {});
      var tete = h('button', { type: 'button', class: 'g-lig', style: 'padding:0;min-height:44px', 'aria-expanded': ouvert === p.matricule ? 'true' : 'false', onclick: function () { ouvert = ouvert === p.matricule ? '' : p.matricule; dessiner(R); } },
        h('span', {}, h('b', {}, p.nom), h('div', { class: 'g-doux' }, n ? n + (n > 1 ? ' appareils' : ' appareil') + (vu ? ', vu ' + quand(vu).toLowerCase() : '') : 'Aucun téléphone connecté')), p.bloque ? tag('Bloqué', 'non') : ic('chev', 18));
      mettre(zone, tete); if (ouvert !== p.matricule) return zone;
      p.tels.forEach(function (x) {
        var b = p.gerer && !x.ici && btn('Retirer', function () { if (confirm('Retirer cet appareil ? Il faudra se reconnecter dessus.')) agir(b, p, 'retirerTelephone', x.id, function () { toast('Appareil retiré.'); charge(); }); }, 'clair court', null, { style: 'flex:none' });
        mettre(zone, rang(h('span', {}, x.type || 'Appareil', h('div', { class: 'g-doux' }, [x.ici ? 'Celui-ci' : '', x.ajoute ? 'ajouté ' + quand(x.ajoute).toLowerCase() : '', x.vu ? 'vu ' + quand(x.vu).toLowerCase() : ''].filter(Boolean).join(', '))), b || (x.ici && tag('Ici', 'ok')), 'g-trait'));
      });
      if (!p.gerer) return zone;
      var tous = n > 0 && btn('Déconnecter tous les téléphones', function () {
        if (!confirm(p.moi ? 'Déconnecter tous TES appareils, celui-ci compris ?' : 'Déconnecter tous les téléphones de ' + p.nom + ' ?')) return;
        agir(tous, p, 'oublierTelephone', '', function () { toast('Tout est déconnecté.'); if (p.moi) { LM.garder(CLE, ''); U = null; demarrer(); } else charge(); });
      }, 'rouge');
      var code = !p.moi && btn('Donner un nouveau code', function () {
        if (!confirm('Nouveau code pour ' + p.nom + ' ? L’ancien ne marchera plus.')) return;
        agir(code, p, 'nouveauCode', '', function (r) { vider(res); mettre(res, h('div', { class: 'g-info g-bleu' }, 'Nouveau code : ' + r.pin, h('span', {}, 'À donner de vive voix.' + (p.responsable ? ' Il ne sera plus jamais affiché.' : '')))); });
      }, 'clair');
      var voir = !p.responsable && btn('Voir le code', function () {
        agir(voir, p, 'voirCode', '', function (r) { vider(res); mettre(res, h('div', { class: 'g-info g-bleu' }, 'Code de ' + p.nom + ' : ' + r.pin, h('span', {}, 'À donner de vive voix.'))); });
      }, 'clair');
      var deb = p.bloque && btn('Débloquer', function () { agir(deb, p, 'debloquer', '', function () { toast(p.nom + ' peut réessayer.'); charge(); }); }, 'clair');
      var part = !p.moi && h('details', { class: 'g-plus' }, h('summary', {}, 'Cette personne quitte LaMano'), depart(p));
      mettre(zone, [res, deb, voir, code, tous, part]); return zone;
    }
    // Départ : la liste à suivre ; l'accès à l'app se ferme ici d'un coup, le reste se fait à la main.
    var DEPART = [['Avant le dernier jour', ['Dernière fiche de paie validée et payée, solde de tout compte signé', 'Badge, clés, téléphone, machines et outils rendus', 'Fichiers et contacts clients remis à un collègue']],
      ['Le dernier jour', ['Telegram : retirer la personne de chaque groupe', 'WhatsApp : la retirer des groupes, reprendre le numéro LaMano', 'Mail @lamano.africa : suspendre le compte, envoyer ses mails à un collègue', 'Drive : la retirer de chaque dossier et drive partagé', 'Odoo, Instagram, Canva : fermer son accès']],
      ['La semaine d’après', ['Mots de passe partagés qu’elle connaissait : les changer', 'Drive et Telegram : vérifier qu’il ne reste rien à son nom']]];
    function depart(p) {
      var b = btn('Fermer son accès à l’app', function () {
        if (!confirm('Fermer l’accès de ' + p.nom + ' ? Code, téléphones et badge ne marcheront plus, et la personne sort de la paie des mois suivants. À faire seulement quand sa dernière paie est validée.')) return;
        agir(b, p, 'depart', '', function () { toast('Accès fermé.'); charge(); });
      }, 'rouge');
      return [DEPART.map(function (d) { return [h('b', { style: 'display:block;margin-top:12px' }, d[0]), d[1].map(function (x) { return h('label', { class: 'g-coche' }, h('input', { type: 'checkbox' }), h('span', {}, x)); })]; }), doux('Les coches ne sont pas gardées. Quand tout est fait :'), b];
    }
    function codesEquipe() { // tous les codes de l'équipe changés d'un coup, imprimés en bandes à découper
      var res = h('div', { class: 'g-impr' }), b = btn('Donner un nouveau code à toute l’équipe', function () {
        if (!confirm('Changer le code de toute l’équipe ? Les anciens ne marcheront plus. Les téléphones déjà connectés le restent.')) return;
        occupe(b, 'Création…', pointage('dirNouveauxCodes', SITE)).then(function (r) {
          vider(res); mettre(res, btn('Imprimer les bandes', function () { window.print(); }, ''));
          r.codes.forEach(function (c) { mettre(res, h('div', { class: 'g-bande' }, h('span', {}, h('b', {}, c.nom), h('div', { class: 'g-doux' }, c.matricule + ' · Garde ce code pour toi. Il sert seulement à connecter un nouveau téléphone.')), h('b', { class: 'g-code' }, c.code))); });
        }, function (e) { toast(e.message); });
      }, 'clair');
      return carte(h('b', {}, 'Codes de l’équipe'), doux('Une bande par personne, à découper et à donner en main propre. Personne n’est déconnecté.'), b, res);
    }
    function monCompte(R) {
      var a = h('input', { type: 'password', class: 'pin', inputmode: 'numeric', maxlength: 6, autocomplete: 'off' }), n1 = a.cloneNode(), n2 = a.cloneNode(), err = erreurZone(), res = h('div', {});
      var b = btn('Changer mon code', function () {
        err.textContent = ''; if (n1.value !== n2.value) { err.textContent = 'Les deux nouveaux codes ne sont pas pareils.'; return; }
        occupe(b, 'Envoi…', pointage('monCode', a.value, n1.value)).then(function () { a.value = n1.value = n2.value = ''; toast('Code changé.'); }, function (e) { err.textContent = e.message; });
      });
      var s = btn(R.secours ? 'Refaire mes codes de secours' : 'Créer mes codes de secours', function () {
        if (R.secours && !confirm('Les anciens codes de secours ne marcheront plus. Continuer ?')) return;
        occupe(s, 'Création…', pointage('mesCodesSecours')).then(function (r) { vider(res); mettre(res, h('div', { class: 'g-info g-bleu' }, 'Recopie ou imprime ces 8 codes maintenant', h('span', {}, 'Ils ne seront plus jamais affichés. Chacun marche une seule fois.'), h('span', { style: 'font:600 20px/1.7 var(--serif);font-variant-numeric:tabular-nums;column-count:2;margin-top:8px' }, r.codes.map(function (c) { return h('div', {}, c.slice(0, 4) + ' ' + c.slice(4)); })))); }, function (e) { toast(e.message); });
      }, 'clair');
      return [h('h2', {}, 'Mon compte'), h('details', { class: 'g-plus' }, h('summary', {}, 'Changer mon code secret'), champ('Code actuel', a), champ('Nouveau code (' + R.longueur + ' chiffres)', n1), champ('Nouveau code, encore une fois', n2), err, b),
        carte(h('b', {}, 'Codes de secours'), doux('Pour connecter un nouveau téléphone quand Telegram ne marche pas. ' + (R.secours ? 'Il en reste ' + R.secours + '.' : 'Tu n’en as pas encore.')), s, res), R.copie && copies(R.copie)];
    }
    function copies(c) { // Alan seul : la clé qui ouvre les copies chiffrées déposées hors de Google
      var code = h('input', { type: 'password', class: 'pin', inputmode: 'numeric', maxlength: 6, autocomplete: 'off' }), err = erreurZone(), res = h('div', { class: 'g-impr' });
      var b = btn('Afficher la clé', function () {
        err.textContent = ''; occupe(b, 'Vérification…', pointage('cleCopie', code.value)).then(function (r) {
          code.value = ''; vider(res); mettre(res, h('div', { class: 'g-info g-bleu' }, 'Clé des copies LaMano', h('span', { style: 'font:600 20px/1.7 ui-monospace,monospace' }, r.cle), h('span', {}, 'Imprime-la ou recopie-la sur papier, en deux exemplaires. Sans elle, les copies ne s’ouvrent pas.')));
          mettre(res, btn('Imprimer', function () { window.print(); }, 'clair', null, { class: 'g-btn clair sans-impr' }));
        }, function (e) { err.textContent = e.message; });
      }, 'clair');
      return h('details', { class: 'g-plus' }, h('summary', {}, 'Copies hors de Google'), doux('Chaque dimanche, une copie chiffrée des fichiers part dans GitHub. ' + (c.date ? 'Dernière copie complète : ' + quand(c.date).toLowerCase() + '.' : 'Aucune copie complète pour le moment.')), champ('Mon code secret', code), err, b, res);
    }
    function dessiner(R) {
      vider(l); var d = R.personnes.filter(function (p) { return p.responsable; }), e = R.personnes.filter(function (p) { return !p.responsable; });
      mettre(l, [doux('Un téléphone jamais utilisé pendant 30 jours (Direction) ou 90 jours (équipe) se déconnecte seul.'), h('h2', {}, R.associe ? 'Direction' : 'Mes appareils'), d.map(function (p) { return personne(p, R); }), e.length > 0 && h('h2', {}, 'Équipe'), e.map(function (p) { return personne(p, R); })]); if (!moi.firstChild) mettre(moi, [e.length > 0 && codesEquipe(), monCompte(R)]);
    }
    function charge() { pointage('dirTelephones', SITE).then(function (R) { if (v === VUE) dessiner(R); }, function (e) { if (v !== VUE) return; vider(l); mettre(l, carte(e.message, btn('Réessayer', afficher, 'clair'))); }); }
    charge();
  } };

  /* ================= ouverture ================= */
  function connexion() {
    var z = vider($('vue')), m = texte({ inputmode: 'numeric', maxlength: 3, placeholder: '005' }), p = h('input', { type: 'password', class: 'pin', inputmode: 'numeric', maxlength: 6 }), err = erreurZone();
    var b = btn('Se connecter', function () {
      var mat = m.value.replace(/\D/g, ''), code = p.value.replace(/\D/g, ''); if (!mat || !LM.codeValable(code)) { err.textContent = 'Matricule, et code à 4 ou 6 chiffres.'; return; }
      err.textContent = ''; occupe(b, 'Connexion…', LM.connexion(mat, code)).then(function (r) { if (!r.ok) { err.textContent = r.msg; return; } LM.garder(CLE, r.appareil); demarrer(); }, function (e) { err.textContent = LM.erreurTexte(e); });
    }, 'haut');
    mettre(z, [h('h1', {}, 'Connexion'), doux('Une seule fois sur ce téléphone. Même matricule et même code que pour le pointage.'), champ('Matricule (LM…)', m), champ('Code secret', p), err, b]);
  }
  function barreEssai() {
    var z = vider($('essai')); if (!U || SITE !== 'TST') return;
    var s = liste([{ v: '', t: 'moi-même' }].concat((U.essais || []).map(function (e) { return { v: e.cle, t: e.nom }; })), ESSAI, undefined, function () { ESSAI = s.value; LM.garder('lamano_essai', ESSAI); try { history.replaceState(null, '', 'gestion.html?site=TST#accueil'); } catch (e) {} U = null; demarrer(); });
    z.appendChild(h('div', { class: 'g-essai' }, (U.essais || []).length ? [h('label', { for: (s.id = 'essaiQui') }, 'Essai comme'), s] : h('span', {}, 'Site d’essai'), h('a', { href: 'direction.html?site=TST' }, 'Direction')));
  }
  function pret(u) {
    // Avant la bascule, le fichier visé est une copie de test : jamais montré comme le vrai.
    if (u.test && u.site !== 'TST') {
      vider($('vue')); $('nav').classList.add('hidden'); mettre($('vue'), [h('h1', {}, 'Pas encore en service'), carte(h('div', {}, 'Cette partie de l’app est en préparation. Rien ne change pour le moment : continue avec l’app habituelle.'), u.sites.indexOf('TST') >= 0 && lien('Ouvrir le site d’essai', 'gestion.html?site=TST', ''), lien('App habituelle', 'index.html'))]); return false;
    }
    U = u; SITE = u.site; $('qui').textContent = ''; mettre($('qui'), [u.nom, h('br'), u.siteNom.replace(/\s*\(.*\)/, '')]); barreEssai(); return true;
  }
  function demarrer(encore) {
    if (!LM.lire(CLE)) { $('nav').classList.add('hidden'); connexion(); return; }
    var c = garde('init'), deja = c && pret(c.v); if (deja) { SITE = c.v.site; afficher(); } else if (!c) { vider($('vue')).appendChild(attente()); }
    lecture('gestionInit', [SITE]).then(function (u) { garder('init', u); var change = !deja || JSON.stringify(u) !== JSON.stringify(c.v); if (change && pret(u)) afficher(); viderFile(); }, function (e) {
      if (/non reconnu/i.test(e.message) && !encore) { setTimeout(function () { demarrer(true); }, 3000); return; } // jamais déconnecté sur un seul refus
      if (/non reconnu/i.test(e.message)) { LM.garder(CLE, ''); U = null; $('nav').classList.add('hidden'); connexion(); return; }
      if (deja) { bande(e.reseau ? 'Pas de réseau, tu peux continuer' : e.message, e.reseau); return; }
      vider($('vue')); mettre($('vue'), carte(h('b', {}, 'Impossible d’ouvrir l’app'), h('div', {}, e.message), btn('Réessayer', function () { demarrer(); }, 'clair'), ESSAI && btn('Revenir à moi-même', function () { ESSAI = ''; LM.garder('lamano_essai', ''); demarrer(); }, 'clair')));
    });
  }
  // Clavier ouvert : la barre du bas ne cache pas le champ (comme direction.html).
  (function () { var vv = window.visualViewport, n = $('nav'); if (!vv) return; function caler() { var a = document.activeElement, cl = vv.height < window.innerHeight * 0.72 && a && /INPUT|SELECT|TEXTAREA/.test(a.tagName); n.style.visibility = cl ? 'hidden' : ''; } vv.addEventListener('resize', caler); window.addEventListener('focusin', caler); window.addEventListener('focusout', function () { setTimeout(caler, 300); }); })();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw-gestion.js', { scope: './gestion.html' }).catch(function () {});
  LM.surveillerVersion('banniere');
  demarrer();
})();
