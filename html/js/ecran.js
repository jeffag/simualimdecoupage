/**
 * Oscillogrammes sur 4 périodes de découpage, de haut en bas :
 * commande de T, tension découpée u_X, courant dans la bobine iₗ, tension de sortie U_s.
 * Les phases sont rappelées par un fond coloré (1 : T fermé, 2 : la bobine se vide par D).
 */
import { si, propre } from './format.js';

function couleurs() {
  const s = getComputedStyle(document.documentElement);
  const v = (n) => s.getPropertyValue(n).trim();
  return { fond: v('--ecran-fond'), grille: v('--ecran-grille'), axe: v('--ecran-axe'), texte: v('--ecran-texte'), c1: v('--c1'), c2: v('--c2'), c3: v('--c3'), accent: v('--accent') };
}

/** Graduation « ronde » couvrant [0, max]. */
function echelle(max) {
  const m = Math.max(max, 1e-6) * 1.12;
  const p = 10 ** Math.floor(Math.log10(m / 6));
  for (const k of [1, 2, 2.5, 5, 10]) {
    const pas = k * p;
    if (Math.ceil(m / pas) <= 6) return { haut: Math.ceil(m / pas) * pas, pas };
  }
  return { haut: 10 * p * 6, pas: 10 * p };
}

/** etat : { sim, idx, ue, zoom } */
export function dessiner(canvas, etat) {
  const dpr = window.devicePixelRatio || 1;
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const c = couleurs();
  ctx.fillStyle = c.fond;
  ctx.fillRect(0, 0, W, H);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const { sim, idx } = etat;
  const x0 = 64;
  const x1 = W - 22;
  const xDe = (i) => x0 + (i / sim.n) * (x1 - x0);
  const poids = [0.55, 1, 1, 1];
  const utile = H - 30;
  const tot = poids.reduce((a, b) => a + b);
  let haut = 4;

  // fond des phases (sur toute la hauteur utile)
  let debut = 0;
  for (let i = 1; i <= sim.n + 1; i++) {
    if (i === sim.n + 1 || sim.phase[i] !== sim.phase[debut]) {
      const ph = sim.phase[debut];
      ctx.fillStyle = ph === 1 ? c.c1 : ph === 2 ? c.c2 : c.c3;
      ctx.globalAlpha = 0.07;
      ctx.fillRect(xDe(debut), 0, xDe(i - 1) - xDe(debut), utile);
      ctx.globalAlpha = 1;
      debut = i;
    }
  }

  const panneau = (p, titre, unite, coul, tab, bas, hautV, pas, refs = []) => {
    const h = (utile * poids[p]) / tot;
    const yH = haut + 18;
    const yB = haut + h - 6;
    const yDe = (v) => yB - ((v - bas) / (hautV - bas)) * (yB - yH);
    ctx.strokeStyle = c.grille;
    ctx.lineWidth = 1;
    ctx.font = '10.5px system-ui, sans-serif';
    ctx.fillStyle = c.texte;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    if (pas) {
      for (let v = bas; v <= hautV + 1e-9; v += pas) {
        ctx.beginPath();
        ctx.moveTo(x0, yDe(v));
        ctx.lineTo(x1, yDe(v));
        ctx.stroke();
        ctx.fillText(propre(v, 3), x0 - 6, yDe(v));
      }
    }
    for (let q = 1; q <= 16; q++) {
      const x = x0 + (q / 16) * (x1 - x0);
      ctx.beginPath();
      ctx.moveTo(x, yH);
      ctx.lineTo(x, yB);
      ctx.stroke();
    }
    ctx.strokeStyle = c.axe;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x0, yH - 8);
    ctx.lineTo(x0, yB);
    ctx.lineTo(x1, yB);
    ctx.stroke();
    // références (pointillés)
    for (const [v, txt, col] of refs) {
      ctx.strokeStyle = col;
      ctx.setLineDash([7, 5]);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x0, yDe(v));
      ctx.lineTo(x1, yDe(v));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = col;
      ctx.font = '600 11.5px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(txt, x1 - 4, yDe(v) - 2);
    }
    // courbe : en pointillés pâles sur toute la fenêtre, pleine jusqu'à l'instant courant
    const trace = (a, b, w) => {
      ctx.beginPath();
      for (let i = a; i <= b; i++) {
        const x = xDe(i);
        const y = yDe(tab[i]);
        i === a ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.lineWidth = w;
      ctx.stroke();
    };
    ctx.strokeStyle = coul;
    ctx.globalAlpha = 0.35;
    ctx.setLineDash([5, 4]);
    trace(0, sim.n, 1.4);
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    if (idx > 0) trace(0, idx, 2.5);
    ctx.fillStyle = coul;
    ctx.beginPath();
    ctx.arc(xDe(idx), yDe(tab[idx]), 4.5, 0, 2 * Math.PI);
    ctx.fill();
    // titre
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = coul;
    ctx.font = '600 12.5px system-ui, sans-serif';
    ctx.fillText(titre, x0 + 8, yH - 4);
    const lg = ctx.measureText(titre).width;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = c.texte;
    ctx.fillText(unite, x0 + 8 + lg + 6, yH - 4);
    haut += h;
    return yDe;
  };

  // 1. commande
  const yCmd = panneau(0, 'Commande de T', '(1 = fermé, 0 = ouvert)', c.axe, sim.cmd, -0.15, 1.25, 0);
  ctx.fillStyle = c.texte;
  ctx.font = '10.5px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('fermé', x0 - 6, yCmd(1));
  ctx.fillText('ouvert', x0 - 6, yCmd(0));

  // 2. tension découpée
  let e = echelle(Math.max(etat.ue, sim.usMax));
  panneau(1, 'Tension découpée uₓ', '(V) — au point X', c.c1, sim.ux, 0, e.haut, e.pas);

  // 3. courant dans la bobine
  e = echelle(sim.ilMax);
  panneau(2, 'Courant dans la bobine iₗ', '(A) — augmente quand L stocke, diminue quand L restitue', c.c3, sim.il, 0, e.haut, e.pas, [[sim.ilMoy, `I moy = ${propre(sim.ilMoy, 3)} A`, c.c3]]);

  // 4. tension de sortie
  if (etat.zoom) {
    const m = sim.usMoy;
    const d = Math.max(sim.dUs, m * 0.002) * 1.6;
    panneau(3, 'Tension de sortie Uₛ', '(V) — zoom sur l’ondulation', c.c2, sim.us, m - d, m + d, 0, [[sim.usMoy, `Uₛ moy = ${propre(sim.usMoy, 3)} V`, c.c2]]);
  } else {
    e = echelle(Math.max(etat.ue, sim.usMax));
    panneau(3, 'Tension de sortie Uₛ', '(V)', c.c2, sim.us, 0, e.haut, e.pas, [[etat.ue, `Uₑ = ${propre(etat.ue, 3)} V`, c.c1]]);
  }

  // repère de l'instant
  ctx.strokeStyle = c.texte;
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.moveTo(xDe(idx), 4);
  ctx.lineTo(xDe(idx), utile);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // base de temps
  ctx.fillStyle = c.texte;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textBaseline = 'top';
  for (let q = 1; q <= 4; q++) {
    const x = x0 + (q / 4) * (x1 - x0);
    ctx.textAlign = q === 4 ? 'right' : 'center';
    ctx.fillText(`${q === 1 ? '' : q}T · ${si(q * sim.T, 's')}`, x, utile + 6);
  }
}
