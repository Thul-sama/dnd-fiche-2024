# Fiches D&D 2024

Fiche de personnage pour **Donjons & Dragons 5e, règles 2024**, en français, utilisable sur PC, tablette et smartphone. C'est une PWA : elle s'installe sur l'écran d'accueil et marche hors-ligne à table.

## Fonctionnalités (MVP)

- **Plusieurs personnages**, stockés dans le navigateur (localStorage), avec export/import JSON (un personnage ou tous).
- **Fiche** : identité, 6 caractéristiques, modificateurs, bonus de maîtrise, jets de sauvegarde, compétences (maîtrise / expertise / Touche-à-tout), valeurs passives, maîtrises et langues. La classe pré-remplit dé de vie, sauvegardes et incantation.
- **Combat** : PV actuels / max / temporaires, dégâts (les PV temporaires absorbent d'abord) et soins, CA, initiative, vitesse, dés de vie (lancer automatique), jets contre la mort, états 2024 avec leurs effets, Épuisement (−2 aux d20, −5 ft par niveau), concentration, attaques avec bonus calculé.
- **Sorts** : base des 339 sorts du SRD 5.2.1 (recherche, filtres niveau / école / classe), sorts préparés, emplacements par niveau calculés depuis la classe (lanceur complet, demi-lanceur 2024, magie de pacte), DD et attaque de sort, bouton « Lancer » qui consomme l'emplacement, sorts personnalisés saisis à la main.
- **Capacités** : capacités à usages limités (repos court, long ou manuel), aptitudes, équipement, notes.
- **Repos court / long** selon les règles 2024.

## Développement

```bash
npm install
npm run dev      # serveur de dev
npm test         # tests des règles et du stockage
npm run build    # build de production dans dist/
```

La base de sorts `src/data/srd-spells.json` est générée par `scripts/build-spells.mjs` à partir du jeu de données [bankenichi/srd-5.2.1](https://github.com/bankenichi/srd-5.2.1) (`data/spells/spells-xphb.json`) :

```bash
npm run spells -- /chemin/vers/spells-xphb.json
```

Le site est statique (`dist/`) et peut être hébergé n'importe où (GitHub Pages, Netlify…).

## Licence et attribution

Ce projet contient des éléments du System Reference Document 5.2.1 (« SRD 5.2.1 ») de Wizards of the Coast LLC, disponible sur https://www.dndbeyond.com/srd. Le SRD 5.2.1 est sous licence Creative Commons Attribution 4.0 International : https://creativecommons.org/licenses/by/4.0/legalcode.

Les textes des sorts sont en anglais, comme dans le SRD. Outil non officiel, non affilié à Wizards of the Coast.
