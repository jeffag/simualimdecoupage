/**
 * Modèle (sans DOM) d'une alimentation à découpage idéale : abaisseur (buck) ou élévateur (boost).
 * Interrupteur T et diode D parfaits, bobine L et condensateur C sans pertes.
 * On simule jusqu'au régime établi puis on enregistre 4 périodes de découpage.
 * Les valeurs de L et C suivent la fréquence (L = 12,5/f, C = 0,2/f) : les courbes gardent la même
 * allure quelle que soit la fréquence choisie.
 */

export const FREQUENCES = [20e3, 50e3, 100e3, 200e3];
export const CHARGES = [10, 22, 47, 100];
export const PERIODES = 4;
const PAS = 400; // pas de calcul par période

export const composants = (f) => ({ L: 12.5 / f, C: 0.2 / f });

/** Tension de sortie théorique en conduction continue. */
export const usTheorique = (type, ue, a) => (type === 'buck' ? a * ue : ue / (1 - a));

/** p : { type: 'buck'|'boost', ue, alpha, f, R } */
export function simuler(p, enregistrer = true) {
  const T = 1 / p.f;
  const { L, C } = composants(p.f);
  const dt = T / PAS;
  const tOn = p.alpha * T;
  const buck = p.type === 'buck';
  // départ proche du régime établi
  let v = usTheorique(p.type, p.ue, p.alpha);
  let il = buck ? v / p.R : (v * v) / p.R / p.ue;
  const chauffe = 150;
  const n = PERIODES * PAS;
  const r = enregistrer
    ? { t: new Float64Array(n + 1), cmd: new Uint8Array(n + 1), ux: new Float64Array(n + 1), il: new Float64Array(n + 1), us: new Float64Array(n + 1), phase: new Uint8Array(n + 1) }
    : null;
  let somme = 0, sommeI = 0, vmin = Infinity, vmax = -Infinity, imin = Infinity, imax = -Infinity;

  for (let k = -chauffe * PAS; k <= n; k++) {
    const tp = (((k % PAS) + PAS) % PAS) * dt;
    const on = tp < tOn;
    let ux;
    let phase;
    let ic;
    if (buck) {
      if (on) {
        il += ((p.ue - v) / L) * dt;
        ux = p.ue;
        phase = 1;
      } else if (il > 0) {
        il = Math.max(0, il - (v / L) * dt);
        ux = 0;
        phase = 2;
      } else {
        il = 0;
        ux = v;
        phase = 3;
      }
      ic = il - v / p.R;
    } else {
      if (on) {
        il += (p.ue / L) * dt;
        ux = 0;
        phase = 1;
        ic = -v / p.R;
      } else if (il > 0) {
        il = Math.max(0, il + ((p.ue - v) / L) * dt);
        ux = v;
        phase = 2;
        ic = il - v / p.R;
      } else {
        il = 0;
        ux = p.ue;
        phase = 3;
        ic = -v / p.R;
      }
    }
    v += (ic / C) * dt;
    if (k >= 0) {
      if (r) {
        r.t[k] = k * dt;
        r.cmd[k] = on ? 1 : 0;
        r.ux[k] = ux;
        r.il[k] = il;
        r.us[k] = v;
        r.phase[k] = phase;
      }
      somme += v;
      sommeI += il;
      vmin = Math.min(vmin, v);
      vmax = Math.max(vmax, v);
      imin = Math.min(imin, il);
      imax = Math.max(imax, il);
    }
  }
  return {
    ...r, n, T, L, C, tOn, tOff: T - tOn,
    usMoy: somme / (n + 1),
    ilMoy: sommeI / (n + 1),
    dUs: vmax - vmin,
    dIl: imax - imin,
    ilMax: imax,
    usMax: vmax,
    discontinu: imin <= 1e-9,
  };
}

/** Rapport cyclique qui donne la tension de sortie voulue (régulation), par dichotomie. */
export function regler(p, consigne) {
  let lo = 0.05;
  let hi = p.type === 'buck' ? 0.95 : 0.8;
  for (let i = 0; i < 18; i++) {
    const m = (lo + hi) / 2;
    const s = simuler({ ...p, alpha: m }, false);
    if (s.usMoy < consigne) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}
