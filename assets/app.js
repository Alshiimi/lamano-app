/* LaMano – fonctions communes aux pages de l'app (appel du serveur, stockage, caméra QR) */
(function () {
  var VERSION = '2026-12-30.1';   // à changer à chaque mise à jour, en même temps que version.json
  var URL_API = 'https://script.google.com/macros/s/AKfycbzo_GcNMnj7b6nxwlvsta3MBiZt7F3v09b5mHvrapVtUwd1XgoVBX6H5BHBxwj0bfE8/exec';

  // Lectures sans effet : si la demande se perd en route (elle n'arrive parfois jamais au serveur Google), on la renvoie
  // une fois, au bout de 20 s, au lieu d'attendre 45 s et d'afficher « pas de réseau ». Les enregistrements ne sont jamais renvoyés.
  var RELIRE = { terrainInit: 1, monEspace: 1, monDocument: 1, bureauEtat: 1, dirInit: 1, dirAccueil: 1, dirStatsShowroom: 1, dirCatalogue: 1, dirHistorique: 1, dirCaisse: 1,
    dirClients: 1, dirCommandes: 1, dirJournee: 1, dirMessages: 1, dirPaie: 1, dirPaieJours: 1, dirPersonnel: 1, dirPrePaie: 1,
    dirBonPrep: 1, dirChiffragePrep: 1, dirEspaceDe: 1, dirDocumentDe: 1, dirTelephones: 1 };

  // Appelle une fonction du script Pointage. Renvoie une promesse : résultat, ou erreur (message lisible).
  function api(action) {
    var args = Array.prototype.slice.call(arguments, 1);
    if (!RELIRE[action]) return envoi(action, args, 45000);
    // Lecture « doublée » : un appel perdu reste bloqué sans jamais répondre (vu le 10/12/2026, plus de 2 min).
    // On ne coupe pas l'appel lent : on en relance un 2e à 12 s, un 3e à 30 s ; la première réponse gagne.
    return new Promise(function (ok, ko) {
      var fini = false, lances = 0, echecs = 0, MAX = 3;
      function lancer() {
        if (fini || lances >= MAX) return;
        lances++;
        envoi(action, args, 40000).then(function (r) { if (!fini) { fini = true; ok(r); } }, function (e) {
          if (fini) return;
          if (e.serveur) { fini = true; ko(e); return; }
          echecs++;
          if (echecs >= MAX) { fini = true; ko(e); } else if (echecs >= lances) lancer();
        });
      }
      lancer(); setTimeout(lancer, 12000); setTimeout(lancer, 30000);
    });
  }
  function envoi(action, args, delai) {
    var ctrl = window.AbortController ? new AbortController() : null;
    var minuteur = setTimeout(function () { if (ctrl) ctrl.abort(); }, delai);
    return fetch(URL_API, {
      method: 'POST', redirect: 'follow', signal: ctrl ? ctrl.signal : undefined,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ a: action, args: args })
    }).then(function (r) {
      clearTimeout(minuteur);
      if (!r.ok) throw new Error('reseau');
      return r.json();
    }, function () { clearTimeout(minuteur); throw new Error('reseau'); }).then(function (rep) {
      if (!rep.ok) { var e = new Error(rep.err || 'Erreur'); e.serveur = true; throw e; }
      return rep.r;
    });
  }

  function lire(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function garder(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
  function $(id) { return document.getElementById(id); }
  function msg(el, texte, classe) { el.textContent = texte || ''; el.className = 'msg ' + (texte ? (classe || '') : ''); }
  function el(tag, texte, classe) { var e = document.createElement(tag); if (texte !== undefined && texte !== null) e.textContent = texte; if (classe) e.className = classe; return e; }
  function icone(nom) { var i = document.createElement('i'); i.className = 'ti ti-' + nom; i.setAttribute('aria-hidden', 'true'); return i; }
  function erreurTexte(e) { return e && e.serveur ? e.message : 'Pas de connexion internet. Réessayez dans un instant.'; }

  function horloge(idH, idD) {
    function tic() {
      var d = new Date();
      if ($(idH)) $(idH).textContent = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kinshasa' });
      if (idD && $(idD)) $(idD).textContent = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Kinshasa' });
    }
    tic(); setInterval(tic, 5000);
  }

  // Lecture de QR en direct avec la caméra arrière. onCode(texte) est appelé une fois par lecture.
  function Scanner(video) {
    this.video = video; this.flux = null; this.actif = false; this.dernier = ''; this.quand = 0;
    this.canvas = document.createElement('canvas');
    this.detecteur = null;
    try { if ('BarcodeDetector' in window) this.detecteur = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) {}
  }
  Scanner.prototype.demarrer = function (onCode) {
    var s = this;
    s.onCode = onCode;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('camera'));
    return navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false })
      .then(function (flux) {
        s.flux = flux; s.video.srcObject = flux; s.video.setAttribute('playsinline', ''); s.video.muted = true;
        return s.video.play();
      }).then(function () { s.actif = true; s.boucle(); });
  };
  Scanner.prototype.boucle = function () {
    var s = this;
    if (!s.actif) return;
    var suite = function () { if (s.actif) setTimeout(function () { s.boucle(); }, 220); };
    var v = s.video;
    if (!v.videoWidth) return suite();
    var trouve = function (texte) {
      if (!texte) return;
      var t = Date.now();
      if (texte === s.dernier && t - s.quand < 4000) return;
      s.dernier = texte; s.quand = t;
      if (navigator.vibrate) try { navigator.vibrate(80); } catch (e) {}
      s.onCode(texte);
    };
    if (s.detecteur) {
      s.detecteur.detect(v).then(function (codes) { if (codes && codes.length) trouve(codes[0].rawValue); suite(); }, function () { s.detecteur = null; suite(); });
      return;
    }
    if (typeof window.jsQR === 'function') {
      var k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight));
      var c = s.canvas; c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
      var ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(v, 0, 0, c.width, c.height);
      var r = window.jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' });
      if (r && r.data) trouve(r.data);
    }
    suite();
  };
  Scanner.prototype.arreter = function () {
    this.actif = false;
    if (this.flux) this.flux.getTracks().forEach(function (t) { t.stop(); });
    this.flux = null; this.video.srcObject = null;
  };

  // Lecture d'un QR sur une photo (secours quand la caméra en direct est refusée).
  function lirePhoto(fichier) {
    return new Promise(function (ok, ko) {
      if (typeof window.jsQR !== 'function') return ko(new Error('lecteur'));
      var url = URL.createObjectURL(fichier), img = new Image();
      img.onload = function () {
        var lu = '';
        [1600, 1200, 900, 700, 500, 350].some(function (taille) {
          var k = Math.min(1, taille / Math.max(img.width, img.height));
          var c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          var ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, c.width, c.height);
          var r = window.jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'attemptBoth' });
          lu = r && r.data ? r.data : '';
          return !!lu;
        });
        URL.revokeObjectURL(url); ok(lu);
      };
      img.onerror = function () { ko(new Error('photo')); };
      img.src = url;
    });
  }

  var charge = Date.now(), cache = 0;
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') cache = Date.now();
    else if (cache && Date.now() - cache > 20 * 60000 && !document.querySelector('video[src], video.actif')) location.reload();
  });

  // Mises à jour : compare la version de cette page avec version.json sur le serveur.
  // mode 'banniere' (Direction) : bandeau avec un bouton « Mettre à jour ».
  // mode 'auto' (ouvriers, téléphone bureau) : recharge tout seul dès que peutRecharger() dit oui.
  function nouvelleVersion() {
    return fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); })
      .then(function (j) { return j && j.v && j.v !== VERSION ? j.v : ''; }, function () { return ''; });
  }
  // Une mise à jour déjà tentée pour cette version il y a moins de 15 min n'est plus proposée : juste après une mise en
  // ligne, le serveur de pages peut encore servir l'ancien fichier quelques minutes, et le bandeau revenait en boucle.
  function dejaTentee(v) {
    try { var t = JSON.parse(localStorage.getItem('lamano_maj') || 'null'); return t && t.v === v && Date.now() - t.quand < 15 * 60000; } catch (e) { return false; }
  }
  function mettreAJour(v) {
    if (typeof v === 'string') try { localStorage.setItem('lamano_maj', JSON.stringify({ v: v, quand: Date.now() })); } catch (e) {}
    var u = location.pathname + '?maj=' + Date.now() + location.hash;
    location.replace(u);
  }
  function surveillerVersion(mode, peutRecharger) {
    function verifier() {
      nouvelleVersion().then(function (v) {
        if (!v || dejaTentee(v)) return;
        if (mode === 'auto') {
          var essai = setInterval(function () { if (!peutRecharger || peutRecharger()) { clearInterval(essai); mettreAJour(v); } }, 5000);
          return;
        }
        if (document.getElementById('bandeauMaj')) return;
        var b = document.createElement('div'); b.id = 'bandeauMaj'; b.className = 'bandeau-maj';
        b.appendChild(document.createTextNode('Nouvelle version de l\'app disponible.'));
        var bt = document.createElement('button'); bt.textContent = 'Mettre à jour'; bt.addEventListener('click', function () { mettreAJour(v); });
        b.appendChild(bt);
        document.body.insertBefore(b, document.body.firstChild.nextSibling);
      });
    }
    verifier();
    setInterval(verifier, 30 * 60000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') verifier(); });
  }

  // Choix d'un projet en deux temps : le type (commandes clients, commandes internes, autres travaux), puis le projet.
  // Moins de défilement qu'une seule longue liste. Renvoie un <span> qui se comporte comme un <select> :
  // .value (lire / écrire), évènement « change », .focus(), dataset.
  // o = { vide: texte du choix vide, autre: true pour proposer « Autre / je ne sais pas » }
  var NOMS_GROUPES = { 'Commandes': 'Commandes clients', 'Ordres internes': 'Commandes internes', 'Catégories': 'Autres travaux' };
  var AUTRE = 'Autre (à attribuer)';
  function choixProjet(projets, valeur, o) {
    o = o || {};
    projets = projets || [];
    var w = document.createElement('span'); w.className = 'choix-projet';
    var ty = document.createElement('select'), pr = document.createElement('select');
    ty.className = 'cp-type'; pr.className = 'cp-projet';
    ty.setAttribute('aria-label', 'Type de travail'); pr.setAttribute('aria-label', 'Projet');
    var groupes = [];
    projets.forEach(function (x) { if (groupes.indexOf(x.groupe) < 0) groupes.push(x.groupe); });
    var extra = []; // valeurs hors liste (ancien projet, saisie libre)
    function remplirTypes() {
      ty.innerHTML = '';
      ty.appendChild(new Option(o.vide || 'Choisir…', ''));
      groupes.forEach(function (g) { ty.appendChild(new Option((NOMS_GROUPES[g] || g) + ' (' + projets.filter(function (x) { return x.groupe === g; }).length + ')', g)); });
      if (o.autre || extra.length) ty.appendChild(new Option(o.autre ? 'Autre / je ne sais pas' : 'Autre', '__autre'));
    }
    function remplirProjets(g, v) {
      pr.innerHTML = '';
      if (!g) { pr.classList.add('hidden'); return; }
      pr.classList.remove('hidden');
      var liste = g === '__autre' ? (o.autre ? [AUTRE] : []).concat(extra.filter(function (x) { return x !== AUTRE; }))
        : projets.filter(function (x) { return x.groupe === g; }).map(function (x) { return x.valeur; });
      if (liste.length !== 1) pr.appendChild(new Option('Choisir le projet…', ''));
      liste.forEach(function (x) { pr.appendChild(new Option(x === AUTRE ? 'À attribuer plus tard' : x, x)); });
      pr.value = v && liste.indexOf(v) >= 0 ? v : (liste.length === 1 ? liste[0] : '');
    }
    function groupeDe(v) {
      var x = projets.filter(function (p) { return p.valeur === v; })[0];
      return x ? x.groupe : '__autre';
    }
    function poser(v) {
      v = v || '';
      if (v && groupeDe(v) === '__autre' && v !== AUTRE && extra.indexOf(v) < 0) extra.push(v);
      remplirTypes();
      var g = v ? groupeDe(v) : '';
      ty.value = g; remplirProjets(g, v);
    }
    ty.addEventListener('change', function () { remplirProjets(ty.value, ''); if (pr.options.length > 1) try { pr.focus(); } catch (e) { /* rien */ } });
    w.appendChild(ty); w.appendChild(pr);
    Object.defineProperty(w, 'value', { get: function () { return ty.value ? pr.value : ''; }, set: poser });
    w.focus = function () { ty.focus(); };
    poser(valeur);
    return w;
  }

  // Choix du travail à la sortie (téléphone de l'ouvrier et téléphone bureau) : 1 à 3 projets par demi-journée,
  // et le projet des heures sup. quand la sortie est au moins 30 min après l'horaire.
  // o = { plan: [{ demi, prevu }], projets: [{ valeur, groupe }], fin: 'HH:MM', hs: { projet, heures } | null, heure: 'HH:MM', libelle(demi) }
  function travail(box, o) {
    box.innerHTML = '';
    // Mémo : ce qui a été choisi avant de scanner le QR est gardé sur le téléphone et réaffiché après le scan.
    var memo = {}; try { memo = o.memo ? JSON.parse(lire(o.memo) || '{}') : {}; } catch (e) { memo = {}; }
    var noter = function () { if (!o.memo) return; var v = {}; lignes.forEach(function (l) { v[l.demi] = l.sels.map(function (s) { return s.value; }).filter(Boolean).join(' + '); }); if (hsSel) v.hs = hsSel.value; garder(o.memo, JSON.stringify(v)); };
    function choix(v) { return choixProjet(o.projets, v, { autre: true }); }
    var lignes = [];
    (o.plan || []).forEach(function (p) {
      box.appendChild(el('label', o.libelle ? o.libelle(p.demi) : p.demi));
      var zone = el('div', '', 'travail-demi'); box.appendChild(zone);
      var sels = [], plus = el('button', '+ Ajouter un projet', 'lien'); plus.type = 'button'; zone.appendChild(plus);
      function ajouter(v) { var s = choix(v); s.dataset.demi = p.demi; s.addEventListener('change', noter); zone.insertBefore(s, plus); sels.push(s); plus.classList.toggle('hidden', sels.length >= 3); return s; }
      plus.addEventListener('click', function () { ajouter('').focus(); });
      var vals = String(memo[p.demi] || p.prevu || '').split(' + ').filter(Boolean);
      (vals.length ? vals : ['']).forEach(ajouter);
      lignes.push({ demi: p.demi, sels: sels });
    });
    var hsSel = null, mn = function (hm) { var x = String(hm || '').split(':'); return Number(x[0]) * 60 + Number(x[1] || 0); };
    var heure = o.heure || new Date().toTimeString().slice(0, 5);
    if (o.fin && mn(heure) - mn(o.fin) >= 30) {
      box.appendChild(el('label', 'Heures sup. (après ' + o.fin + ') : sur quel projet ?'));
      var dernier = lignes.length ? lignes[lignes.length - 1].sels[0].value : '';
      hsSel = choix(memo.hs || (o.hs ? o.hs.projet : dernier)); hsSel.addEventListener('change', noter); box.appendChild(hsSel);
      if (o.hs) box.appendChild(el('p', 'Prévu par le responsable : ' + String(o.hs.heures).replace('.', ',') + ' h sur ' + o.hs.projet + '.', 'doux'));
    }
    return {
      valeur: function () {
        var c = {}, manque = false;
        lignes.forEach(function (l) { var v = l.sels.map(function (s) { return s.value; }).filter(Boolean); if (!v.length) manque = true; c[l.demi] = v.join(' + '); }); // texte « A + B » : compris aussi par un ancien script
        return manque ? null : { confirm: c, hsProjet: hsSel ? hsSel.value : '' };
      }
    };
  }

  /* Connexion (module SE1, 30/12/2026), commune à toutes les pages. Un membre de la Direction ou un responsable confirme un NOUVEAU
     téléphone avec un code reçu dans Telegram (ou un code de secours). Rend la même réponse que « terrainConnexion » : { ok, appareil } ou { ok: false, msg }. */
  function typeAppareil() { var u = navigator.userAgent; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(u) ? 'Android' : 'Ordinateur'; }
  function codeValable(c) { return /^\d{4}$|^\d{6}$/.test(c); }
  function connexion(matricule, code) {
    return api('terrainConnexion', matricule, code, typeAppareil()).then(function (r) { return r.confirmer ? confirmer(r) : r; });
  }
  function confirmer(d) {
    return new Promise(function (ok) {
      var fond = el('div'), b = el('form'), t = el('h2', 'Confirmer ce téléphone'), p = el('p', d.msg), lab = el('label', 'Code reçu (ou code de secours)'), i = el('input'), m = el('div', '', 'msg'), go = el('button', 'Valider', 'btn'), non = el('button', 'Annuler', 'btn clair');
      fond.style.cssText = 'position:fixed;inset:0;z-index:1000;background:rgba(31,42,54,.55);display:flex;align-items:center;justify-content:center;padding:16px';
      b.style.cssText = 'background:#fff;color:#1f2a36;border-radius:16px;padding:20px;width:100%;max-width:400px;display:flex;flex-direction:column;gap:12px;max-height:90vh;overflow:auto';
      t.style.margin = p.style.margin = '0'; fond.setAttribute('role', 'dialog'); fond.setAttribute('aria-modal', 'true'); fond.setAttribute('aria-label', 'Confirmer ce téléphone');
      i.id = 'lmConfirme'; lab.htmlFor = i.id; i.inputMode = 'numeric'; i.maxLength = 8; i.autocomplete = 'one-time-code'; i.style.cssText = 'font-size:26px;text-align:center;letter-spacing:6px;width:100%;box-sizing:border-box';
      go.type = 'submit'; non.type = 'button'; m.setAttribute('role', 'alert');
      [go, non].forEach(function (x) { x.style.cssText += ';width:100%;min-height:48px'; }); if (document.body.classList.contains('ge')) { go.className = 'g-btn'; non.className = 'g-btn clair'; }
      [t, p, lab, i, m, go, non].forEach(function (x) { b.appendChild(x); }); fond.appendChild(b); document.body.appendChild(fond); i.focus();
      function finir(r) { fond.remove(); ok(r); }
      non.addEventListener('click', function () { finir({ ok: false, msg: 'Connexion annulée.' }); });
      b.addEventListener('submit', function (e) {
        e.preventDefault(); var c = i.value.replace(/\D/g, ''); if (c.length !== 6 && c.length !== 8) return msg(m, 'Le code a 6 chiffres (8 pour un code de secours).', 'err');
        go.disabled = true; msg(m, 'Vérification…', 'info');
        api('terrainConfirmer', d.ticket, c).then(function (r) { go.disabled = false; if (r.ok || r.fini) return finir(r); i.value = ''; i.focus(); msg(m, r.msg, 'err'); }, function (x) { go.disabled = false; msg(m, erreurTexte(x), 'err'); });
      });
    });
  }

  window.LM = { connexion: connexion, codeValable: codeValable, VERSION: VERSION, nouvelleVersion: nouvelleVersion, mettreAJour: mettreAJour, surveillerVersion: surveillerVersion, api: api, lire: lire, garder: garder, $: $, msg: msg, el: el, icone: icone, erreurTexte: erreurTexte, horloge: horloge, Scanner: Scanner, lirePhoto: lirePhoto, travail: travail, choixProjet: choixProjet };
})();
