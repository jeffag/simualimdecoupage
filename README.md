# SimuAlimDecoupage

Démonstration d'une alimentation à découpage pour le Bac Pro CIEL : abaisseur (step-down, « buck »)
et élévateur (step-up, « boost »). Pas d'exercice : un schéma animé, des oscillogrammes et des
explications simples.

D'après la page « Les alimentations à découpage » du site Électronique 3D
(<https://www.electronique-3d.fr/Les_alimentations_a_decoupage.html>), dans la même présentation que
SimuOscillo, SimuOTDR, SimuFresnel et SimuRedressement.

Site statique en HTML/CSS/JavaScript (modules ES), sans construction ni dépendance.
Les fichiers doivent être servis par un serveur web (les modules ne se chargent pas en `file://`) :

```bash
cd html
python -m http.server 8793
```

puis http://localhost:8793/

## Ce que contient l'application

- **Schéma de principe**, volontairement simplifié : source *U*ₑ, circuit de commande (MLI) en un seul
  bloc, interrupteur électronique *T* (MOSFET) qui s'ouvre et se ferme, bobine *L*, diode *D*,
  condensateur *C*, charge *R*. Le trajet du courant est animé : phase 1 en bleu (*T* fermé, la bobine
  stocke), phase 2 en orange (*T* ouvert, la bobine restitue par *D*), en vert le condensateur qui
  alimente seul la charge. Avec la régulation, le retour de mesure de *U*ₛ vers la commande est dessiné.
- **Oscillogrammes** sur 4 périodes de découpage : commande de *T*, tension découpée *u*ₓ, courant
  dans la bobine *i*ₗ (valeur moyenne), tension de sortie *U*ₛ (comparée à *U*ₑ, zoom possible sur
  l'ondulation). Le fond indique la phase en cours.
- **Réglages** : abaisseur ou élévateur, *U*ₑ (5 → 24 V), *R* (10 → 100 Ω), fréquence de découpage
  (20 → 200 kHz), rapport cyclique *α*, régulation automatique avec consigne de *U*ₛ, lecture / pause,
  curseur du temps, vitesse (le temps est très ralenti). Clavier : barre d'espace, ← →.
- **Explications** : phase en cours décrite en une phrase, mesures (*U*ₛ mesurée et théorique,
  durées *T* fermé / ouvert, courant dans la bobine, ondulation, valeurs de *L* et *C*), et quatre
  cartes : le principe en deux phases, abaisseur ou élévateur, la régulation, pourquoi découper.

Modèle : composants parfaits, simulation pas à pas jusqu'au régime établi, puis enregistrement de
4 périodes. La conduction discontinue (bobine vide avant la fin de la période, « phase 3 ») est prise
en compte. *L* = 12,5/*f* et *C* = 0,2/*f* : les courbes gardent la même allure à toutes les fréquences.
La régulation cherche le rapport cyclique qui donne la consigne (dichotomie).

## Organisation

Le dépôt reprend la structure de `/var/www/simualimdecoupage/` sur SRV-WEB-CIEL (7.22.0.20, Apache) :

```
html/    ->  /var/www/simualimdecoupage/html/   DocumentRoot du vhost simualimdecoupage.eetaae.fr (contenu copié tel quel)
logs/    ->  /var/www/simualimdecoupage/logs/   error.log et access.log d'Apache (vide dans le dépôt)
```

- `html/index.html`, `html/css/style.css`, `html/icons/` — page, apparence, icône.
- `html/js/modele.js` — simulation (sans DOM) : abaisseur, élévateur, mesures, régulation.
- `html/js/schema.js` — schéma de principe (SVG), interrupteur, trajet du courant.
- `html/js/ecran.js` — oscillogrammes (canvas).
- `html/js/app.js` — commandes, animation, mesures, texte des phases.
- `html/js/format.js` — nombres à la française (commun aux simulateurs).
- `deploiement/deployer.sh` — mise à jour sur le serveur nginx du labo (comme SimuOscillo).
- `deploiement/deployer-ciel.sh` — copie de `html/` sur SRV-WEB-CIEL (à lancer seulement sur demande).
