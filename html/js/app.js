/**
 * SimuAlimDecoupage — démonstration : commandes, animation ralentie, schéma, oscillogrammes, mesures.
 */
import { simuler, regler, usTheorique, composants, FREQUENCES, CHARGES, PERIODES } from './modele.js';
import { construire, majSchema } from './schema.js';
import { dessiner } from './ecran.js';
import { nombre, propre, si, clamp } from './format.js';

const $ = (id) => document.getElementById(id);

const etat = {
  type: 'buck',
  ue: 12,
  res: 1,
  fi: 1,
  alpha: 0.5,
  regul: false,
  consigne: { buck: 5, boost: 24 },
  frac: 0,
  lecture: true,
  vitesse: 1,
  zoom: false,
};
let sim = null;
const svg = $('schema');
const canvas = $('ecran');

const alphaMax = () => (etat.type === 'buck' ? 0.9 : 0.8);
const bornesConsigne = () => (etat.type === 'buck' ? [1, etat.ue - 0.5] : [etat.ue + 0.5, Math.min(4 * etat.ue, 60)]);
const parametres = () => ({ type: etat.type, ue: etat.ue, alpha: etat.alpha, f: FREQUENCES[etat.fi], R: CHARGES[etat.res] });

function recalculer() {
  if (etat.regul) {
    const [lo, hi] = bornesConsigne();
    etat.consigne[etat.type] = clamp(etat.consigne[etat.type], lo, hi);
    etat.alpha = regler(parametres(), etat.consigne[etat.type]);
  }
  sim = simuler(parametres());
}

const indice = () => clamp(Math.round((etat.frac / PERIODES) * sim.n), 0, sim.n);

const PHASES = {
  1: ['Phase 1 — T fermé', { buck: 'La source alimente la bobine et la charge. Le courant dans L augmente : la bobine stocke de l’énergie.', boost: 'La source alimente seulement la bobine (T court-circuite la sortie). Le courant dans L augmente : elle stocke de l’énergie. C alimente seul la charge.' }],
  2: ['Phase 2 — T ouvert', { buck: 'Le courant de la bobine ne peut pas s’arrêter : il passe par la diode D. La bobine restitue son énergie à la charge ; son courant diminue.', boost: 'La bobine restitue son énergie : sa tension s’ajoute à celle de la source et recharge C à travers D. La sortie dépasse l’entrée.' }],
  3: ['Phase 3 — bobine vide', { buck: 'La bobine a rendu toute son énergie avant la fin de la période : plus de courant dans L. C alimente seul la charge (conduction discontinue).', boost: 'La bobine a rendu toute son énergie avant la fin de la période : C alimente seul la charge (conduction discontinue).' }],
};

function rendu() {
  const i = indice();
  dessiner(canvas, { sim, idx: i, ue: etat.ue, zoom: etat.zoom });
  majSchema(svg, { phase: sim.phase[i], ferme: !!sim.cmd[i], regulation: etat.regul });
}

function majTextes() {
  const i = indice();
  const ust = usTheorique(etat.type, etat.ue, etat.alpha);
  const { L, C } = composants(FREQUENCES[etat.fi]);
  $('pMontage').textContent = etat.type === 'buck' ? 'abaisseur' : 'élévateur';
  $('pUe').textContent = `${etat.ue} V`;
  $('pAlpha').textContent = `${Math.round(etat.alpha * 100)} %`;
  $('pUs').textContent = `${nombre(sim.usMoy, 2)} V`;

  $('ueVal').textContent = `${etat.ue} V`;
  $('resVal').textContent = si(CHARGES[etat.res], 'Ω');
  $('alphaVal').textContent = `${Math.round(etat.alpha * 100)} %`;
  $('consigneVal').textContent = `${nombre(etat.consigne[etat.type], 1)} V`;
  $('vitesseVal').textContent = `× ${propre(etat.vitesse)}`;

  const m = (nom, val, cl = '') => `<div><span>${nom}</span><b class="${cl}">${val}</b></div>`;
  let h = m('Sortie U<sub>s</sub> (moyenne)', `${nombre(sim.usMoy, 2)} V`, 'r');
  h += m(etat.type === 'buck' ? 'Théorie α × U<sub>e</sub>' : 'Théorie U<sub>e</sub> / (1 − α)', `${nombre(ust, 2)} V`);
  h += m('T fermé / T ouvert', `${si(sim.tOn, 's')} / ${si(sim.tOff, 's')}`);
  h += m('Courant bobine I<sub>moy</sub> (ΔI)', `${nombre(sim.ilMoy, 2)} A (${nombre(sim.dIl, 2)})`);
  h += m('Ondulation ΔU<sub>s</sub>', `${si(sim.dUs, 'V')}`, 'r');
  h += `<div><span>Composants</span><b style="font-size:16px">L = ${si(L, 'H')}<br>C = ${si(C, 'F')}</b></div>`;
  $('mesuresBloc').innerHTML = h;

  $('tTexte').textContent = `t = ${si(sim.t[i], 's', 3)}`;
  const ph = sim.phase[i];
  $('phase').innerHTML = `<span class="ph p${ph}">${PHASES[ph][0]}</span><span class="ex">${PHASES[ph][1][etat.type]}</span>` +
    (sim.discontinu ? '<span class="ex" style="color:var(--discret);font-size:12.5px">Conduction discontinue : la formule théorique ne s’applique plus exactement.</span>' : '');
  $('temps').value = etat.frac;
  $('lire').textContent = etat.lecture ? '⏸' : '▶';
}

function majCommandes() {
  for (const r of document.querySelectorAll('input[name="type"]')) r.checked = r.value === etat.type;
  $('ue').value = etat.ue;
  $('res').value = etat.res;
  $('freq').value = String(etat.fi);
  $('alpha').max = alphaMax();
  $('alpha').value = etat.alpha;
  $('alpha').disabled = etat.regul;
  $('regul').checked = etat.regul;
  const [lo, hi] = bornesConsigne();
  $('consigne').min = lo;
  $('consigne').max = hi;
  $('consigne').value = etat.consigne[etat.type];
  $('consigne').disabled = !etat.regul;
  $('vitesse').value = etat.vitesse;
  $('zoom').checked = etat.zoom;
}

function tout(recalcul = true) {
  if (recalcul) recalculer();
  majCommandes();
  majTextes();
  rendu();
}

/* ---------------------------------------------------------------- commandes */
const lier = (el, evt, fn, recalcul = true) => el.addEventListener(evt, (e) => { fn(e.target); tout(recalcul); });
for (const r of document.querySelectorAll('input[name="type"]'))
  lier(r, 'change', (el) => {
    etat.type = el.value;
    etat.alpha = Math.min(etat.alpha, alphaMax());
    construire(svg, etat.type);
  });
lier($('ue'), 'input', (el) => (etat.ue = +el.value));
lier($('res'), 'input', (el) => (etat.res = +el.value));
lier($('freq'), 'change', (el) => (etat.fi = +el.value));
lier($('alpha'), 'input', (el) => (etat.alpha = +el.value));
lier($('regul'), 'change', (el) => (etat.regul = el.checked));
lier($('consigne'), 'input', (el) => (etat.consigne[etat.type] = +el.value));
lier($('vitesse'), 'input', (el) => (etat.vitesse = +el.value), false);
lier($('zoom'), 'change', (el) => (etat.zoom = el.checked), false);
lier($('temps'), 'input', (el) => { etat.frac = +el.value; etat.lecture = false; }, false);
lier($('lire'), 'click', () => (etat.lecture = !etat.lecture), false);
lier($('zero'), 'click', () => (etat.frac = 0), false);

document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, select, textarea, button')) return;
  if (e.code === 'Space') {
    e.preventDefault();
    etat.lecture = !etat.lecture;
  } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    etat.lecture = false;
    etat.frac = clamp(etat.frac + (e.key === 'ArrowRight' ? 1 : -1) / 40, 0, PERIODES);
  } else return;
  majTextes();
  rendu();
});

/* ---------------------------------------------------------------- animation */
let avant = performance.now();
function boucle(maintenant) {
  const dt = Math.min(0.1, (maintenant - avant) / 1000);
  avant = maintenant;
  if (etat.lecture) {
    etat.frac += (dt * etat.vitesse) / 2.5; // une période de découpage en 2,5 s à la vitesse × 1
    if (etat.frac >= PERIODES) etat.frac -= PERIODES;
    majTextes();
    rendu();
  }
  requestAnimationFrame(boucle);
}

/* ---------------------------------------------------------------- thème, plein écran, taille */
$('theme').addEventListener('click', () => {
  const t = document.documentElement.dataset.theme === 'sombre' ? 'clair' : 'sombre';
  document.documentElement.dataset.theme = t;
  localStorage.setItem('theme', t);
  rendu();
});
$('pleinEcran').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else $('scene').requestFullscreen?.();
});
function taille() {
  const w = canvas.clientWidth;
  canvas.style.height = `${Math.round(w < 600 ? w * 1.1 : clamp(w * 0.55, 380, 520))}px`;
  rendu();
}
new ResizeObserver(taille).observe($('ecranCadre'));
document.addEventListener('fullscreenchange', taille);

/* ---------------------------------------------------------------- démarrage */
construire(svg, etat.type);
tout();
taille();
requestAnimationFrame(boucle);
