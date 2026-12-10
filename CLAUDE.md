# Règles pour modifier l'app (app.lamano.africa)

## Mise en ligne : toujours en deux temps

GitHub Pages peut servir l'ancien fichier pendant environ 10 minutes après une mise en ligne. Si une page appelle un
nouveau `assets/app.js?v=N` avant que ce fichier soit en place, l'ancien contenu reste en mémoire sous ce nouveau
numéro : le bandeau « Mettre à jour » revient alors en boucle (c'est arrivé le 10/12/2026).

1. **Premier envoi : `assets/app.js` seul** (avec sa nouvelle `VERSION`). Ne pas toucher aux pages ni à `version.json`.
2. Attendre que le déploiement GitHub Pages de ce commit soit terminé (`gh run list -R Alshiimi/lamano-app`).
3. Vérifier que le nouveau fichier est bien servi : ouvrir `https://app.lamano.africa/assets/app.js?v=N` (N = le
   nouveau numéro) sans cache et contrôler la `VERSION`. Passer par le navigateur si le shell n'a pas accès au site.
4. **Second envoi : les pages** (`index.html`, `direction.html`, `bureau.html` avec `app.js?v=N`) **et `version.json`**
   (même valeur que `VERSION` dans app.js).
5. Après le déploiement, recharger une page en ligne et vérifier que `LM.VERSION` = `version.json` et qu'aucun bandeau
   de mise à jour ne s'affiche.

Si seules les pages changent (pas app.js), un seul envoi suffit, mais `version.json` part en dernier.

## Autres règles

- Ce dépôt est public : jamais de scripts Apps Script, de données, d'identifiants de fichiers ni de mots de passe.
  Les scripts sont dans le dépôt privé `Alshiimi/lamano-scripts`.
- Quand une modification de l'app dépend d'une modification du script, pousser d'abord le script, vérifier que
  l'action « Envoyer dans Apps Script » a réussi, puis seulement l'app.
- Avant d'envoyer : vérifier la syntaxe des scripts des pages (`node --check`).
