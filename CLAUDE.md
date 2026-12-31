# Règles pour modifier l'app (app.lamano.africa)

## Mise en ligne : toujours en deux temps

GitHub Pages peut servir l'ancien fichier pendant environ 10 minutes après une mise en ligne. Si une page appelle un
nouveau `assets/app.js?v=N` avant que ce fichier soit en place, l'ancien contenu reste en mémoire sous ce nouveau
numéro : le bandeau « Mettre à jour » revient alors en boucle (c'est arrivé le 10/12/2026).

1. **Premier envoi : `assets/app.js` seul** (avec sa nouvelle `VERSION`). Ne pas toucher aux pages ni à `version.json`.
2. Attendre que le déploiement GitHub Pages de ce commit soit terminé (`gh run list -R Alshiimi/lamano-app`).
3. Vérifier que le nouveau fichier est bien servi : ouvrir `https://app.lamano.africa/assets/app.js?v=N` (N = le
   nouveau numéro) sans cache et contrôler la `VERSION`. Passer par le navigateur si le shell n'a pas accès au site.
   Depuis le 12/12/2026, Alan a autorisé les sites `*.lamano.africa` dans les réglages réseau : le shell peut vérifier
   avec `curl`. Un refus « 403 connect_rejected » du proxy veut dire que la session a été ouverte avant ce réglage :
   passer alors par le navigateur.
4. **Second envoi : les pages** (`index.html`, `direction.html`, `bureau.html` avec `app.js?v=N`) **et `version.json`**
   (même valeur que `VERSION` dans app.js).
5. Après le déploiement, recharger une page en ligne et vérifier que `LM.VERSION` = `version.json` et qu'aucun bandeau
   de mise à jour ne s'affiche.

Si seules les pages changent (pas app.js) : un seul envoi, **sans toucher à `version.json`**. Le bandeau compare
`version.json` à la `VERSION` écrite dans app.js : changer l'un sans l'autre fait proposer une mise à jour qui ne
s'arrête jamais. La nouvelle page arrive d'elle-même à la prochaine ouverture de l'app (au plus ~10 min).

## Autres règles

- Toujours repartir du dépôt à jour (`git pull`) juste avant de modifier, même en milieu de conversation : une autre
  conversation a pu pousser entre-temps. Jamais de version tirée d'une conversation, même de celle-ci.
- Jamais de `git push --force` : si l'envoi est refusé, récupérer d'abord les changements distants et les garder.
- Ne jamais donner à Alan un fichier complet à coller dans Apps Script : passer par le dépôt. Un fichier ancien collé
  dans Apps Script serait repris par le dépôt la nuit (« Récupérer depuis Apps Script ») et effacerait le travail récent.

- Ce dépôt est public : jamais de scripts Apps Script, de données, d'identifiants de fichiers ni de mots de passe.
  Les scripts sont dans le dépôt privé `Alshiimi/lamano-scripts`.
- Quand une modification de l'app dépend d'une modification du script, pousser d'abord le script, vérifier que
  l'action « Envoyer dans Apps Script » a réussi, puis seulement l'app.
- Avant d'envoyer : vérifier la syntaxe des scripts des pages (`node --check`).
- Après un changement visible, vérifier le rendu en ligne dans le navigateur (largeur téléphone, environ 390 px).

## Règle permanente : écrire ce qu'on apprend

Chaque fois qu'une erreur, une surprise ou une décision montre qu'il faut travailler d'une certaine manière, la règle
est écrite tout de suite, dans la même session, sans attendre qu'Alan le demande : technique de l'app → ce fichier ;
technique des scripts → `CLAUDE.md` de `Alshiimi/lamano-scripts` ; travail avec Alan ou décision métier → mémoire du
projet LaMano. Une règle devenue fausse est corrigée ou supprimée. Dire à Alan ce qui a été écrit.

## Leçons

- 31/12/2026 · **App Gestion v17, écran Sécurité** : « Donner un nouveau code à toute l'équipe » (bandes à découper) et « Cette personne quitte LaMano » (liste de départ, puis fermeture de l'accès).
  Une impression qui peut dépasser une page : `position: absolute`, jamais `fixed` (coupée à la 1re page) ; vérifier avec un PDF de 30 lignes (`page.pdf`), pas avec une capture d'écran de téléphone.
  Une nouvelle application donnée à l'équipe (Canva, autre) s'ajoute à la liste `DEPART` de `gestion.js`.

- 30/12/2026 · **Connexion (SE1, app.js 2026-12-30.1, gestion v14)** : une page ne se connecte que par `LM.connexion(matricule, code)` (jamais `LM.api('terrainConnexion')`) : elle envoie le type d'appareil et
  ouvre la case du code reçu dans Telegram pour la Direction. Code valable : `LM.codeValable` (4 chiffres équipe, 6 Direction). « Voir le code » : pour l'équipe seulement (Boris, Alan, Sakinah ; décision d'Alan le 30/12), jamais pour la Direction ni un responsable.
  - Écran `#securite` de `gestion.html` (Argent > À approuver > Réglages) : téléphones de chacun, retrait, nouveau code, codes de secours. Il parle au Pointage (`pointage(...)` = `LM.api`), pas à Gestion.
  - Un code affiché une seule fois ne doit jamais être effacé par un écran qui se redessine : zone à part (`moi`), dessinée une fois.

- 31/12/2026 · **App Gestion v16, « Copies hors de Google »** (écran Sécurité, Alan seul : `R.copie` n'est envoyé qu'à lui) : la clé s'affiche après son code. Impression : seule la zone `.g-impr` sort sur le papier
  (règle `@media print` de gestion.css) ; mettre cette classe sur toute autre zone à imprimer, une seule à la fois par écran.
- Essai local d'un écran : la réponse simulée du script a la forme `{ ok: true, r: … }` et `gestionInit` doit contenir `droits` et `roles`.

- 29/12/2026 · **App Gestion v13, notification dans l'app** : `pastille()` (chiffre rouge sur « Accueil », bons de la personne sans photo) se redessine à chaque `garder('accueil', …)` ; `rappelPhotos()`
  (message en haut, une fois par jour et par personne, bons d'avant aujourd'hui) seulement après une réponse fraîche, et jamais par-dessus un formulaire (liste d'écrans dans la fonction). Une autre notification
  passe par ces deux fonctions, pas par un nouveau bandeau. L'app fermée ne sonne pas : c'est Telegram qui prévient. Un changement ici = refaire la page 5 du guide de la caisse.
- 29/12/2026 · **App Gestion v12, photo du papier** : écran `papier/<registre>/<N° du bon>` (`lienPapier`), liste `papiers`, bouton `btnPhoto` partout où un N° de bon vient d'être donné (c'est à ce moment
  que le N° s'écrit sur le papier). Tout nouvel écran qui crée un bon met ce bouton. La photo passe par `saisir` : elle part aussi au retour du réseau.
  Un écran qui dit « tout est fait » ne se fie jamais aux données gardées sur le téléphone (`vieux`) : il attend la réponse fraîche (la v11 affichait « Tout est là » à tort pendant quelques secondes).
- 28/12/2026 · **Site du showroom** : l'app y mène (« Voir le site », « Page de la pièce »). L'adresse est écrite UNE fois dans `gestion.js` (`SITE_WEB`) et 5 fois dans `direction.html` (`grep showroom.lamano`) : à changer
  là le jour où il rejoint lamano.africa. Un guide ou une aide dans l'app est signé « Direction LaMano », jamais un nom de personne.
- 28/12/2026 · **Passage à l'app unique sans rien réinstaller** : `index.html` devra renvoyer vers l'app unique (même domaine, donc la clé du téléphone suit). Ne jamais supprimer `index.html` ni changer
  le domaine : l'icône déjà posée sur les téléphones des ouvriers l'ouvre. À essayer sur un Android et un iPhone d'abord.

- 28/12/2026 · **App unique (décision d'Alan, plan section 4k)** : une seule app, chacun ses accès, sur téléphone. Aucun nouvel écran dans `direction.html`, `index.html` ou une
  nouvelle page : tout nouvel écran va dans `gestion.html`, qui devient l'app unique. Dans les anciennes pages, seulement des corrections. Garder les noms d'actions du serveur.

- 28/12/2026 · **App Direction après la bascule** (trouvé en testant chaque écran, pas seulement chaque appel) :
  - `D.gestion` (dirInit, Pointage 5.4) = le site a basculé. Alors **un seul endroit par tâche** : commandes, chiffrage, encaissement et demandes dans
    `gestion.html` (`lienGestion(r)`, classes `vers-ge` / `sans-ge`, attribut `data-ge`, `aller('ge', route)`). Case vidée dans Config = anciens écrans de retour.
  - Pourquoi : l'ancien chiffrage envoyait le client en texte libre (refusé), l'ancien écran Commandes comptait le paiement entier sur chaque article,
    « Encaisser » visait l'ancienne catégorie, « Paiement client » ne demandait pas la commande, et le secours « formulaire Google » n'était relié à rien.
    Un relais qui répond « ok » ne prouve pas que l'écran marche : après un changement de format, remplir chaque formulaire de l'ancienne page sur TST.
  - Restent dans Direction seulement : équipe, présences, planning, absences, messages, paie, personnel, téléphones bureau, change / dépôt / retrait, annuler ou
    corriger un bon, prix et visites du showroom, relance WhatsApp d'un client, catégories de travail.
  - Prix minimum affiché pendant la saisie d'un prix : `mini(x)`, même règle que `prixMinimumDe_` du script, à changer ensemble.
  - Si `curl` est refusé vers app.lamano.africa, vérifier le fichier servi par le navigateur AVANT le second envoi.

- 28/12/2026 · **App Gestion v6, essais d'Alan sur téléphone** (« vraiment très lent », 5 à 8 min pour partir au retour du réseau) :
  - **L'écran n'attend jamais un envoi** : `saisir()` affiche la suite tout de suite, l'envoi finit derrière ; un refus rouvre le formulaire tel quel,
    ou reste « À revoir » si la personne est partie ailleurs. Une décision passe par `decider(id, …)` (la liste revient, « Envoi… »).
  - **Toute écriture avec une clé passe par `ecritureSure`** (2e appel à 12 s, 3e à 28 s, le script reconnaît la clé). Sans clé (décision, statut) :
    `ecriture`, jamais doublée. Au retour du réseau, les envois bloqués sont coupés (`vols`) et relancés ; la file repasse toutes les 8 s.
    `navigator.onLine` peut rester faux alors que le réseau est revenu : ne jamais s'y fier seul.
  - Un écran « Gardé sur ce téléphone » se met à jour seul quand la saisie part : `QUANDPARTIE[clé]` (rempli par l'écran, lu par `viderFile`).
    Tout nouvel écran qui affiche une saisie gardée fait pareil, sinon il annonce « Partira toute seule » alors que c'est déjà parti.
  - Écrans préparés en arrière-plan depuis l'accueil (`prechauffer`). Un formulaire s'ouvre avec les données gardées, puis se corrige (`neuf`, `frais`).
  - Après un paiement : la commande du client (`payer`, `cartePaye`), jamais l'accueil. « Mes demandes » = un seul écran (`mesdem`), onglet du bas
    pour ceux qui n'approuvent pas. Pas de bouton « C'est écrit » : une réponse est vue quand l'écran est ouvert.
  - Téléphone : `zoneTel(pays)`, liste des pays donnée par le script (`PAYS`, Ventes.gs) ; ne pas la recopier dans la page.
  - Commande au prix matières : si `cachee(c)`, aucun montant n'est arrivé du script ; ne rien calculer, montrer le statut.
  - Déconnexion seulement après deux refus « non reconnu » de suite (un refus passager a été vu le 28/12).
  - `details` : l'espace entre les champs se fait par `margin-top` (flex + gap ne marche plus dans Chrome récent).

- 28/12/2026 · **App Gestion v8** (Alan : 15 s au retour du réseau et « j'ai dû rafraîchir » ; vitesse « mieux, pas encore le top ») :
  - **Une saisie gardée montre toujours ce qui se passe** : `QUANDPARTIE` reçoit `{ encours: true }` au départ, `{ gardee: true }` si le réseau manque encore,
    puis la réponse. Avant, l'écran disait « Partira toute seule » pendant tout l'envoi de la photo. Bouton « Envoyer maintenant » (`envoyerMaintenant`).
  - **La mémoire du téléphone (IndexedDB) peut se couper** quand l'app passe en arrière-plan (réglages, mode avion) : `tx` la rouvre une fois, limite 4 s,
    et `MEM` garde les saisies dans la page. `vidage` est une heure, pas un oui/non : un tour bloqué ne bloque plus la file. Reproduit en local en cassant
    `IDBDatabase.transaction`.
  - **Lectures groupées** : `charger(k)` réunit les demandes faites au même moment en un appel `dirLot`, et partage une lecture déjà en route. Après chaque
    écriture (`ecrit()`), les listes gardées sont rafraîchies derrière. Une nouvelle liste passe par `SOURCES` + `charger`, jamais par `lecture` en direct.
  - **Service worker** : fichiers `?v=` et polices servis depuis le téléphone, remplacés derrière ; la page, réseau d'abord (2,5 s). Donc **toujours changer le `?v=`**.
  - **Mise à jour** : `gestion.html` est relu toutes les 5 à 10 min ; si son `gestion.js?v=` a augmenté, la page se recharge au prochain changement d'écran,
    une seule fois par version.

- 27/12/2026 · **App Gestion (`gestion.html`, `assets/gestion.js`, `assets/gestion.css`, `sw-gestion.js`)**, module C2.5 :
  - Parle directement au projet Gestion (pas de relais par le Pointage). Les écrans viennent des `droits` renvoyés par `gestionInit` : ne
    jamais écrire une règle de rôle qui n'existe pas aussi dans le script.
  - Changer `gestion.js` ou `gestion.css` : augmenter `?v=` dans `gestion.html`, pousser d'abord les fichiers `assets/`, attendre
    qu'ils soient servis, puis la page. `version.json` ne bouge pas (il suit `app.js`).
  - Le service worker ne couvre que `gestion.html` (portée limitée). Ne jamais élargir sa
    portée aux autres pages : le bandeau de mise à jour ne marcherait plus.
  - Formulaire : `une(k, maj)` affiche tout de suite les données gardées sur le téléphone puis appelle `maj` avec la réponse fraîche. Toujours
    donner `maj` (listes de commandes, clients) ou `0` (attendre : prix et statut d'une pièce, remise). Sans ça, une vente faite sur un autre
    téléphone n'apparaissait pas dans « Encaisser un client » (vu à l'essai en ligne le 27/12).
  - Une saisie d'argent passe par `saisir()` : gardée sur le téléphone (IndexedDB, photos comprises) avant l'envoi, même clé à chaque
    essai. La vente au showroom et le chiffrage demandent le réseau (N° de commande), mais se renvoient sans doublon.
  - Reste à payer avant un départ : toujours `aPayer(c)`, qui lit `c.avantDepart` calculé par le script (un « Travail sur place » n'y compte pas).
    Ne jamais refaire « total − payé » dans la page. « Prix matières » n'est proposé que si `gestionInit.prixMatieres` est vrai.
  - Kinshasa est en service depuis le 28/12/2026 : `gestion.html?site=KIN` écrit dans le vrai fichier. Tout essai se fait avec `?site=TST`, jamais sur KIN.
    La page refuse encore un site dont le fichier est une copie de test (`gestionInit.test`), sauf TST.
  - Essai local : le vrai code du script tourne derrière la page avec le faux classeur des tests (Playwright, 390 px, réseau coupé
    compris). Pour essayer en ligne comme une autre personne : `gestion.html?site=TST`, liste « Essai comme ».

- 26/12/2026 · Lieu d'une personne (`g.lieuJ`, script v5.2) : `g.absence` contient aussi « Mission (…) ». Pour savoir si quelqu'un est
  vraiment absent, utiliser `absent(g)`, jamais `g.absence` seul : une équipe affectée à un chantier travaille (elle doit rester dans le
  planning, les heures sup. et les « Pas encore arrivé »). Le lieu de base (`base: true`) = atelier ; nom affiché par `nomLieu(code)`.
  Tester une page sans connexion : Playwright avec un faux `dirInit` (requêtes vers script.google.com interceptées), largeur 390 px.
- 10/12/2026 · Bandeau de mise à jour en boucle : cause = pages poussées en même temps que app.js (voir plus haut).
  Garde-fou ajouté dans app.js : une mise à jour déjà tentée pour la même version n'est plus proposée pendant 15 min.
- 10/12/2026 · Certains appels au script se perdent : la requête reste bloquée sans jamais répondre (mesuré : plus de
  2 min, alors qu'un appel normal prend 6 à 8 s). Les lectures (liste `RELIRE` dans app.js) sont donc doublées : 2e
  appel à 12 s, 3e à 30 s, sans couper le premier ; la première réponse gagne. Toute nouvelle fonction de lecture doit
  y être ajoutée ; jamais un enregistrement (risque de doublon).
- 10/12/2026 · L'Accueil Direction doit rester court : préférer une ligne compacte à une carte pour les petites infos.
- 10/12/2026 · Onglets d'un espace : sur téléphone, tous visibles sans défilement caché (classes `.sous.c3` / `.sous.c4`
  = grille 3 ou 4 colonnes sous 640 px). Au-delà de 4 onglets : `c3` (2 lignes). Ne pas remettre de barre qui défile.
- 10/12/2026 · Tester l'app Direction dans le navigateur : le formulaire de connexion (matricule + code) n'est pas pris
  par la connexion sécurisée du navigateur ; Alan doit se connecter lui-même dans le panneau navigateur.

- 10/12/2026 · `direction.html` est long et partagé entre conversations : avant d'ajouter un `id` ou une variable,
  vérifier qu'il n'existe pas déjà (`grep -n 'id="xxx"'`). Exemple : `mCat` servait déjà aux Catégories, le catalogue
  du showroom utilise `mPrx` / `catCorps` / `CAT`.

- 12/12/2026 · Les icônes (`assets/icones.css` + `icones.woff2`) sont un sous-ensemble de Tabler : une icône absente ne
  s'affiche pas (vide, sans erreur). Avant d'utiliser `ti-xxx`, vérifier qu'elle existe : `grep -c 'ti-xxx' assets/icones.css`.
  Exemple : `ti-share` n'existe pas, le bouton « Envoyer le lien » utilise `ti-brand-whatsapp`.

- 13/12/2026 · `appelVite` : le bandeau « Pas de réseau » restait affiché après une réponse réussie, et masquait aussi
  les erreurs du serveur (une erreur 404 de GoatCounter s'affichait « Pas de réseau »). Désormais : « Pas de réseau »
  seulement pour le réseau, l'erreur du serveur sinon, et le bandeau est retiré dès qu'une réponse fraîche arrive.
