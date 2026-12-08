/* Moteur de calcul de la zakât (aucun affichage ici). Testé par tests/calcul.test.js */
(function (root) {
  'use strict';
  const TAUX = 0.025, NISAB_ARGENT = 595;

  // « 1 234,56 », « 1.234,56 » ou « 1234.56 » → 1234.56 ; vide → 0 ; invalide → NaN
  function nombre(v) {
    let s = String(v == null ? '' : v).replace(/[\s  €]/g, '');
    if (!s) return 0;
    if (s.includes(',')) s = s.replace(/\.(?=.*,)/g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3}){2,}$/.test(s)) s = s.replace(/\./g, '');
    return /^(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : NaN;
  }

  /* e : { prixOr, prixArgent (€/g de métal pur), nisabOr (85|92), argentLiquide, interets, marchandises,
           or:[{g,titre,usage}], argent:[{g,titre,usage}], bijouxDus, dettes, deduireDettes }
     titre = part de métal pur (0 à 1) ; usage = 'epargne' | 'porte' */
  function biens(e) {
    const pur = (l) => l.reduce((t, x) => t + (x.usage === 'porte' && !e.bijouxDus ? 0 : x.g * x.titre), 0);
    let gOr = pur(e.or), gAg = pur(e.argent);
    let monnaie = Math.max(0, e.argentLiquide - e.interets) + e.marchandises;
    if (e.deduireDettes && e.dettes > 0) {
      const metal = gOr * e.prixOr + gAg * e.prixArgent;
      const reste = Math.max(0, e.dettes - monnaie);
      monnaie = Math.max(0, monnaie - e.dettes);
      const k = metal > 0 ? Math.max(0, 1 - reste / metal) : 0;
      gOr *= k; gAg *= k;
    }
    const seuilOr = e.nisabOr * e.prixOr, seuilAg = NISAB_ARGENT * e.prixArgent;
    const nisab = Math.min(seuilOr, seuilAg); // le plus avantageux pour les pauvres
    const vOr = gOr * e.prixOr, vAg = gAg * e.prixArgent, total = monnaie + vOr + vAg;
    // Chaque bien compte pour la fraction de SON seuil : 50 g d'or seuls ne sont pas imposables,
    // même si leur prix dépasse le seuil de l'argent.
    const part = gOr / e.nisabOr + gAg / NISAB_ARGENT + (nisab > 0 ? monnaie / nisab : 0);
    const due = total > 0 && part >= 1 - 1e-9;
    const sortes = [gOr, gAg, monnaie].filter((x) => x > 0).length;
    const divergence = !due && sortes > 1 && total >= nisab;
    return { gOr, gAg, vOr, vAg, monnaie, total, nisab, seuilOr, seuilAg, part, due, divergence,
      zakat: due ? total * TAUX : 0, zakatParValeur: total * TAUX };
  }

  // Toutes les façons d'atteindre n avec a×pa + b×pb
  function combinaisons(n, pa, pb) {
    const r = [];
    for (let b = 0; b * pb <= n; b++) if ((n - b * pb) % pa === 0) r.push([(n - b * pb) / pa, b]);
    return r;
  }
  const choix = (n, pa, na, pb, nb) => combinaisons(n, pa, pb).map(([a, b]) =>
    [a ? a + ' ' + na : '', b ? b + ' ' + nb : ''].filter(Boolean).join(' + '));

  function chameaux(n) {
    n = Math.floor(n);
    if (n < 5) return [];
    if (n < 25) return [Math.floor(n / 5) + ' × brebis'];
    if (n < 36) return ['1 × bint makhâd', '1 × ibn labûn (à défaut de bint makhâd)'];
    if (n < 46) return ['1 × bint labûn'];
    if (n < 61) return ['1 × hiqqah'];
    if (n < 76) return ['1 × jadhaʿah'];
    if (n < 91) return ['2 × bint labûn'];
    if (n < 121) return ['2 × hiqqah'];
    return choix(Math.floor(n / 10) * 10, 40, '× bint labûn', 50, '× hiqqah');
  }
  function bovins(n) {
    n = Math.floor(n);
    if (n < 30) return [];
    if (n < 40) return ['1 × tabîʿ ou tabîʿah'];
    if (n < 60) return ['1 × musinnah'];
    return choix(Math.floor(n / 10) * 10, 30, '× tabîʿ ou tabîʿah', 40, '× musinnah');
  }
  function ovins(n) {
    n = Math.floor(n);
    const k = n < 40 ? 0 : n < 121 ? 1 : n < 201 ? 2 : n < 400 ? 3 : Math.floor(n / 100);
    return k ? [k + ' × brebis ou chèvre'] : [];
  }

  // lignes : [{espece, kg, taux}] ; même espèce = additionnée ; « autre » = chaque ligne à part
  function recoltes(lignes, nisabKg) {
    const tot = {};
    lignes.forEach((l, i) => { l.cle = l.espece === 'Autre grain ou fruit sec' ? l.espece + i : l.espece; tot[l.cle] = (tot[l.cle] || 0) + l.kg; });
    return lignes.map((l) => ({ ...l, due: tot[l.cle] >= nisabKg, zakat: tot[l.cle] >= nisabKg ? l.kg * l.taux : 0 }));
  }

  // ----- calendrier hégirien (Umm al-Qurâ) -----
  const F = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' });
  function hijri(d) {
    const p = {}; F.formatToParts(d).forEach((x) => { p[x.type] = parseInt(x.value, 10); });
    return { j: p.day, m: p.month, a: p.year };
  }
  const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
  // même jour hégirien, k années plus tard (30 inexistant → 1er du mois suivant)
  function anniversaire(d, k) {
    const h = hijri(d), a = h.a + k;
    let x = plus(d, Math.floor(k * 354.367) - 4);
    for (let i = 0; i < 12; i++, x = plus(x, 1)) {
      const y = hijri(x);
      if (y.a * 12 + y.m > a * 12 + h.m || (y.a === a && y.m === h.m && y.j >= h.j)) return x;
    }
    return x;
  }
  function echeance(debut, auj) {
    let k = 1, derniere = null, x = anniversaire(debut, 1);
    while (x <= auj && k < 100) { derniere = x; x = anniversaire(debut, ++k); }
    return { derniere, prochaine: x };
  }

  const api = { TAUX, NISAB_ARGENT, nombre, biens, chameaux, bovins, ovins, recoltes, hijri, anniversaire, echeance };
  if (typeof module !== 'undefined') module.exports = api; else root.Zakat = api;
})(this);
