/**
 * Schéma de principe (SVG 960 × 300), volontairement simplifié :
 * source U_e, circuit de commande (MLI), interrupteur électronique T (MOSFET),
 * bobine L, diode D, condensateur C, charge R. Trajet du courant animé selon la phase.
 */

function diode(id, x1, y1, x2, y2, lx, ly) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const a = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return `<g class="diode" id="${id}">
    <path class="fil" d="M${x1} ${y1} L${x2} ${y2}" />
    <g transform="translate(${mx} ${my}) rotate(${a})">
      <path class="tri" d="M-11 -11 L10 0 L-11 11 Z" />
      <line x1="11" y1="-11" x2="11" y2="11" />
    </g>
    <text x="${lx}" y="${ly}" text-anchor="middle">D</text>
  </g>`;
}

/** Bobine horizontale de x0 à x0 + 120, spires vers le haut. */
const bobine = (x0, y) => {
  let d = `M${x0} ${y}`;
  for (let k = 0; k < 4; k++) d += ' a15 15 0 0 1 30 0';
  return `<path class="fil" d="${d}" />
    <text class="math" x="${x0 + 60}" y="${y - 24}" text-anchor="middle" fill="var(--ecran-texte)">L</text>`;
};

/** Interrupteur électronique entre (x, y) et (x + 80, y), tourné de « rot » degrés autour de (x, y). */
const interrupteur = (x, y, rot, lx, ly) => `
  <g class="inter" id="T">
    <g transform="rotate(${rot} ${x} ${y})">
      <rect class="boite-t" x="${x + 6}" y="${y - 30}" width="68" height="44" rx="6" />
      <path class="fil" d="M${x} ${y} H${x + 18} M${x + 62} ${y} H${x + 80}" />
      <circle cx="${x + 18}" cy="${y}" r="3.5" fill="var(--fil)" />
      <circle cx="${x + 62}" cy="${y}" r="3.5" fill="var(--composant-fond)" stroke="var(--fil)" stroke-width="2" />
      <line class="levier" id="levier" x1="${x + 18}" y1="${y}" x2="${x + 62}" y2="${y}"
        style="transform-origin: ${x + 18}px ${y}px" />
    </g>
    <text x="${lx}" y="${ly}" text-anchor="middle">T (MOSFET)</text>
  </g>`;

const noeud = (x, y) => `<circle class="noeud" cx="${x}" cy="${y}" r="3.6" />`;
const borne = (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="var(--composant-fond)" stroke="var(--fil)" stroke-width="2" />`;

const commun = `
  <defs>
    <marker id="pointeUe" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="var(--c1)" /></marker>
    <marker id="pointeUs" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="var(--c2)" /></marker>
  </defs>
  <style>@keyframes defile { to { stroke-dashoffset: -32; } } #schema .courant { animation: defile .7s linear infinite; }</style>
  <!-- source -->
  <path class="fil" d="M70 70 V139 M70 151 V240" />
  <line x1="50" y1="139" x2="90" y2="139" stroke="var(--fil)" stroke-width="2.6" />
  <line x1="60" y1="151" x2="80" y2="151" stroke="var(--fil)" stroke-width="5" />
  <text class="texte" x="96" y="134" font-weight="700">+</text>
  <g class="fleche-us" style="stroke: var(--c1); fill: var(--c1)">
    <line x1="30" y1="225" x2="30" y2="85" stroke-width="2.4" marker-end="url(#pointeUe)" />
    <text class="math" x="10" y="160" stroke="none">U<tspan dy="5" font-size="13">e</tspan></text>
  </g>
  <!-- condensateur, charge, sortie -->
  <path class="fil" d="M600 70 V146 M600 160 V240" />
  <line x1="580" y1="146" x2="620" y2="146" stroke="var(--fil)" stroke-width="3" />
  <rect x="580" y="155" width="40" height="7" fill="var(--fil)" />
  <text class="texte" x="626" y="141" font-weight="700">+</text>
  <text class="math" x="572" y="162" text-anchor="end" fill="var(--ecran-texte)">C</text>
  <path class="fil" d="M720 70 V120 M720 190 V240" />
  <rect class="composant" x="708" y="120" width="24" height="70" rx="3" />
  <text class="math" x="702" y="160" text-anchor="end" fill="var(--ecran-texte)">R</text>
  ${noeud(600, 70)}${noeud(600, 240)}${noeud(720, 70)}${noeud(720, 240)}${noeud(800, 70)}
  ${borne(860, 70)}${borne(860, 240)}
  <g class="fleche-ur">
    <line x1="890" y1="230" x2="890" y2="82" stroke-width="2.4" marker-end="url(#pointeUs)" />
    <text class="math" x="898" y="160">U<tspan dy="5" font-size="13">s</tspan></text>
  </g>
  <text class="titre-cmp" x="70" y="24" text-anchor="middle">SOURCE</text>
  <text class="titre-cmp" x="600" y="24" text-anchor="middle">RÉSERVOIR</text>
  <text class="titre-cmp" x="720" y="24" text-anchor="middle">CHARGE</text>`;

const blocCommande = (x, y, sortieX, sortieY, gx, gy, retourX) => `
  <rect class="bloc-cmd" x="${x}" y="${y}" width="140" height="64" rx="10" />
  <text class="commande-txt" x="${x + 70}" y="${y + 20}" text-anchor="middle">CIRCUIT DE COMMANDE</text>
  <path d="M${x + 22} ${y + 50} h12 v-16 h22 v16 h12 v-16 h22 v16 h12 v-16 h22" fill="none" stroke="var(--accent)" stroke-width="2" />
  <path class="commande" d="M${sortieX} ${sortieY} L${gx} ${gy}" />
  <g id="retour">
    <path class="commande" d="M800 70 V280 H${retourX} V${y + 64}" />
    <text class="commande-txt" x="520" y="295" text-anchor="middle">mesure de Uₛ → la commande ajuste le rapport cyclique (régulation)</text>
  </g>`;

const buck = `
  ${commun}
  <text class="titre-cmp" x="250" y="24" text-anchor="middle">DÉCOUPAGE</text>
  <text class="titre-cmp" x="450" y="24" text-anchor="middle">STOCKAGE</text>
  <path class="fil" d="M70 70 H210 M290 70 H390 M510 70 H860 M70 240 H860" />
  ${interrupteur(210, 70, 0, 250, 106)}
  ${bobine(390, 70)}
  ${diode('D', 360, 240, 360, 70, 382, 160)}
  ${noeud(360, 70)}${noeud(360, 240)}
  <text class="texte" x="352" y="62" text-anchor="end">X</text>
  ${blocCommande(170, 140, 250, 140, 250, 96, 240)}
  <path class="courant p1 cache" id="i1" d="M70 151 V70 H720 V240 H70 V158" />
  <path class="courant p2 cache" id="i2" d="M360 240 V70 H720 V240 H360" />
  <path class="courant pc cache" id="iC" d="M600 146 V70 H720 V240 H600 V162" />`;

const boost = `
  ${commun}
  <text class="titre-cmp" x="170" y="24" text-anchor="middle">STOCKAGE</text>
  <text class="titre-cmp" x="330" y="24" text-anchor="middle">DÉCOUPAGE</text>
  <text class="titre-cmp" x="430" y="48" text-anchor="middle">AIGUILLAGE</text>
  <path class="fil" d="M70 70 H110 M230 70 H330 M470 70 H860 M70 240 H860 M330 70 V115 M330 195 V240" />
  ${bobine(110, 70)}
  ${diode('D', 330, 70, 470, 70, 400, 100)}
  ${interrupteur(330, 115, 90, 410, 160)}
  ${noeud(330, 70)}${noeud(330, 240)}
  <text class="texte" x="322" y="62" text-anchor="end">X</text>
  ${blocCommande(130, 140, 270, 155, 318, 155, 215)}
  <path class="courant p1 cache" id="i1" d="M70 151 V70 H330 V240 H70 V158" />
  <path class="courant p2 cache" id="i2" d="M70 151 V70 H720 V240 H70 V158" />
  <path class="courant pc cache" id="iC" d="M600 146 V70 H720 V240 H600 V162" />`;

export function construire(svg, type) {
  svg.innerHTML = type === 'buck' ? buck : boost;
}

/** e : { phase: 1|2|3, ferme, regulation } */
export function majSchema(svg, e) {
  const q = (id) => svg.querySelector('#' + id);
  q('T').classList.toggle('ferme', e.ferme);
  q('levier').style.transform = e.ferme ? '' : 'rotate(-28deg)';
  q('D').classList.toggle('passante', e.phase === 2);
  q('i1').classList.toggle('cache', e.phase !== 1);
  q('i2').classList.toggle('cache', e.phase !== 2);
  // le condensateur alimente seul la charge quand la bobine ne lui envoie rien
  const boost = !!svg.querySelector('#i1[d^="M70 151 V70 H330"]');
  q('iC').classList.toggle('cache', !(e.phase === 3 || (boost && e.phase === 1)));
  q('retour').style.display = e.regulation ? '' : 'none';
}
