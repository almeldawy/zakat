{
  const $ = (id) => document.getElementById(id), Z = window.Zakat, CLE = 'zakat-v1';
  const natif = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const eur = (n) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
  const nb = (n, d = 2) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
  const dateFr = (d) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const MOIS = ['mouharram', 'safar', 'rabîʿ al-awwal', 'rabîʿ ath-thânî', 'joumâdâ al-oûlâ', 'joumâdâ ath-thâniya', 'rajab', 'chaʿbân', 'ramadân', 'chawwâl', 'dhoul-qaʿda', 'dhoul-hijja'];
  const dateH = (d) => { const h = Z.hijri(d); return h.j + ' ' + MOIS[h.m - 1] + ' ' + h.a; };
  const el = (tag, props = {}, ...enfants) => { const e = Object.assign(document.createElement(tag), props); e.append(...enfants); return e; };

  const CHAMPS = ['prixOr', 'prixArgent', 'comptes', 'epargne', 'interets', 'loyers', 'creances', 'recuperees', 'stock', 'revente', 'dettes', 'ovins', 'bovins', 'chameaux', 'miel', 'minerais', 'rikaz', 'personnes', 'foetus', 'debut'];
  const CHOIX = ['bijouxDus', 'deduireDettes', 'nisabOr', 'nisabKg'];
  const TITRES = {
    or: [[1, '24 carats'], [.917, '22 carats (917 ‰)'], [.9, 'Pièce Napoléon, 900 ‰'], [.875, '21 carats (875 ‰)'], [.75, '18 carats (750 ‰)'], [.585, '14 carats (585 ‰)'], [.375, '9 carats (375 ‰)']],
    argent: [[1, 'Pur (999 ‰)'], [.925, '925 ‰'], [.9, '900 ‰'], [.835, '835 ‰'], [.8, '800 ‰']]
  };
  const ESPECES = ['Blé', 'Orge', 'Riz', 'Maïs', 'Millet', 'Dattes', 'Raisins secs', 'Autre grain ou fruit sec'];
  const IRRIG = [[.1, 'Pluie, source, rivière (10 %)'], [.05, 'Irrigation avec frais (5 %)'], [.075, 'Moitié-moitié (7,5 %)']];

  const neuf = () => ({ v: { prixOr: '111,72', prixArgent: '1,356', personnes: '1' }, datePrix: '2026-12-08T09:12:00Z', auto: true, c: { bijouxDus: 'non', deduireDettes: 'non', nisabOr: '85', nisabKg: '900' }, saima: false, metaux: [], recoltes: [], dossiers: [] });
  let S = neuf();
  try { const s = JSON.parse(localStorage.getItem(CLE)); if (s) S = { ...S, ...s, v: { ...S.v, ...s.v }, c: { ...S.c, ...s.c } }; } catch (e) {}
  let R, resume = '', memoire = true;
  const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); memoire = true; } catch (e) { memoire = false; } };

  const val = (id) => { const n = Z.nombre(S.v[id]); $(id).setAttribute('aria-invalid', isNaN(n)); return n; };
  let invalide;
  const num = (id) => { const n = val(id); if (isNaN(n)) { invalide = true; return 0; } return n; };
  const numL = (s) => { const n = Z.nombre(s); if (isNaN(n)) { invalide = true; return 0; } return n; };

  function select(label, options, valeur, quand) {
    const s = el('select'); options.forEach(([v, t]) => s.add(new Option(t, v, false, String(v) === String(valeur))));
    s.onchange = () => { quand(s.value); calculer(); };
    return el('label', {}, label, s);
  }
  function saisie(label, unite, valeur, quand) {
    const i = el('input', { inputMode: 'decimal', autocomplete: 'off', value: valeur });
    i.oninput = () => { quand(i.value); i.setAttribute('aria-invalid', isNaN(Z.nombre(i.value))); calculer(); };
    return el('label', {}, label, el('span', { className: 'champ' }, i, el('i', { textContent: unite })));
  }
  function entete(titre, liste, i, redessiner) {
    const b = el('button', { type: 'button', className: 'second', textContent: 'Retirer' });
    b.onclick = () => { liste.splice(i, 1); redessiner(); calculer(); };
    return el('div', { className: 'entete' }, titre, b);
  }
  function dessinerMetaux() {
    $('metaux').replaceChildren(...S.metaux.map((m, i) => el('div', { className: 'ligne' },
      entete(m.metal === 'or' ? 'Or' : 'Argent', S.metaux, i, dessinerMetaux),
      el('div', { className: 'duo' }, saisie('Poids', 'g', m.g, (v) => { m.g = v; }), select('Titre', TITRES[m.metal], m.titre, (v) => { m.titre = +v; })),
      select('Usage', [['epargne', 'Épargne ou non porté'], ['porte', 'Bijou porté par une femme']], m.usage, (v) => { m.usage = v; }))));
  }
  function dessinerRecoltes() {
    $('recoltes').replaceChildren(...S.recoltes.map((r, i) => el('div', { className: 'ligne' },
      entete('Récolte', S.recoltes, i, dessinerRecoltes),
      el('div', { className: 'duo' }, select('Espèce', ESPECES.map((e) => [e, e]), r.espece, (v) => { r.espece = v; }), saisie('Poids', 'kg', r.kg, (v) => { r.kg = v; })),
      select('Arrosage', IRRIG, r.taux, (v) => { r.taux = +v; }), el('p', { className: 'sortie' }))));
  }

  function anneau(due) {
    let h = '';
    for (let i = 0; i < 40; i++) {
      const a = (i * 9 - 90) * Math.PI / 180, or = i === 0;
      h += `<circle cx="${(120 + 106 * Math.cos(a)).toFixed(1)}" cy="${(120 + 106 * Math.sin(a)).toFixed(1)}" r="${or ? 10 : 5.6}" fill="${or && due ? '#d8b25c' : '#50657f'}"/>`;
    }
    $('anneau').innerHTML = h;
  }

  function calculer() {
    invalide = false;
    const metal = (k) => S.metaux.filter((m) => m.metal === k).map((m) => ({ g: numL(m.g), titre: m.titre, usage: m.usage }));
    const prixOr = num('prixOr'), prixArgent = num('prixArgent'), prixOk = prixOr > 0 && prixArgent > 0;
    const e = { prixOr, prixArgent, nisabOr: +S.c.nisabOr, interets: num('interets'), argentLiquide: num('comptes') + num('epargne') + num('loyers') + num('creances') + num('recuperees'),
      marchandises: num('stock') + num('revente'), or: metal('or'), argent: metal('argent'), bijouxDus: S.c.bijouxDus === 'oui', dettes: num('dettes'), deduireDettes: S.c.deduireDettes === 'oui' };
    R = Z.biens(e); R.date = new Date();
    $('lDettes').hidden = !e.deduireDettes;

    // bétail
    const enNature = [];
    [['ovins', 'Moutons et chèvres', 'rOvins', 40], ['bovins', 'Bovins', 'rBovins', 30], ['chameaux', 'Chameaux', 'rChameaux', 5]].forEach(([id, nom, sortie, seuil]) => {
      const n = num(id), r = S.saima ? Z[id](n) : [];
      $(sortie).textContent = !n ? '' : !S.saima ? 'Cochez la condition ci-dessus si elle est remplie.' : r.length ? 'À donner : ' + r.join(', ou ') : 'Rien à donner : le seuil est de ' + seuil + ' têtes.';
      if (r.length) enNature.push([nom, r.join(', ou ')]);
    });
    // récoltes
    const nk = +S.c.nisabKg, rec = Z.recoltes(S.recoltes.map((r) => ({ espece: r.espece, kg: numL(r.kg), taux: r.taux })), nk);
    document.querySelectorAll('#recoltes .sortie').forEach((p, i) => { const r = rec[i]; p.textContent = !r || !r.kg ? '' : r.due ? 'À donner : ' + nb(r.zakat) + ' kg' : 'Sous le seuil de ' + nk + ' kg pour cette espèce.'; });
    rec.forEach((r) => { if (r.due && r.zakat) enNature.push([r.espece, nb(r.zakat) + ' kg']); });
    const miel = num('miel'), min = num('minerais'), rik = num('rikaz');
    $('rMiel').textContent = !miel ? '' : miel >= 90 ? 'À donner : ' + nb(miel * .1) + ' kg' : 'Sous le seuil de 90 kg.';
    if (miel >= 90) enNature.push(['Miel', nb(miel * .1) + ' kg']);
    const minDu = prixOk && min > 0 && min >= R.nisab;
    $('rMinerais').textContent = !min ? '' : minDu ? 'À donner : ' + eur(min * .025) : 'Sous le seuil de ' + eur(R.nisab) + '.';
    if (minDu) enNature.push(['Minerais', eur(min * .025)]);
    $('rRikaz').textContent = rik ? 'À donner : ' + eur(rik * .2) : '';
    if (rik) enNature.push(['Rikâz', eur(rik * .2)]);
    // fitr
    const p = Math.floor(num('personnes')), f = Math.floor(num('foetus'));
    $('rFitr').textContent = p + f ? nb((p + f) * 3) + ' kg de nourriture, soit ' + (p + f) + ' sâʿ' : '';

    // échéance
    let attente = null; $('rEcheance').textContent = '';
    if (S.v.debut) {
      const [a, m, j] = S.v.debut.split('-').map(Number), d = new Date(a, m - 1, j, 12), auj = new Date();
      if (a > 1950 && a < 2070) {
        const x = Z.echeance(d, auj);
        if (!x.derniere) attente = x.prochaine;
        $('rEcheance').textContent = (x.derniere ? 'Dernière échéance : ' + dateFr(x.derniere) + ' (' + dateH(x.derniere) + '). ' : '') + 'Prochaine : ' + dateFr(x.prochaine) + ' (' + dateH(x.prochaine) + ').';
      }
    }

    // résultat
    const ok = prixOk && !invalide, due = ok && R.due;
    R.ok = due;
    $('montant').textContent = $('barreMontant').textContent = ok ? eur(R.zakat) : '—';
    $('sous').textContent = due ? '1/40 de ' + eur(R.total) : '';
    const v = !prixOk ? 'Indiquez le cours de l\'or et de l\'argent.' : invalide ? 'Un montant saisi n\'est pas un nombre valide.'
      : !R.total ? 'Saisissez vos biens : le seuil est de ' + eur(R.nisab) + ' aujourd\'hui.'
      : due ? (attente ? 'Estimation à ce jour. L\'année sera complète le ' + dateFr(attente) + '.' : S.v.debut ? 'Le seuil est atteint.' : 'Le seuil est atteint. La zakât est due si une année lunaire s\'est écoulée.')
      : R.divergence ? 'Seuil non atteint en comptant chaque bien selon son propre seuil (' + nb(Math.floor(R.part * 100), 0) + ' %). En additionnant les valeurs, il faudrait donner ' + eur(R.zakatParValeur) + '. Interrogez un savant, ou versez par précaution.'
      : 'Le seuil n\'est pas atteint : pas de zakât sur ces biens.';
    $('verdict').textContent = v;
    $('jauge').style.width = (ok ? Math.min(100, R.part * 100) : 0) + '%';
    anneau(due);
    $('barreTxt').textContent = due && attente ? 'Zakât estimée' : 'Zakât due';
    const lignes = [];
    if (R.monnaie) lignes.push(['Argent et commerce', eur(R.monnaie)]);
    if (R.gOr) lignes.push(['Or pur, ' + nb(R.gOr) + ' g', eur(R.vOr)]);
    if (R.gAg) lignes.push(['Argent pur, ' + nb(R.gAg) + ' g', eur(R.vAg)]);
    if (prixOk) lignes.push(['Seuil en euros (' + (R.seuilAg <= R.seuilOr ? '595 g d\'argent' : S.c.nisabOr + ' g d\'or') + ')', eur(R.nisab)], ['Seuil de l\'or (' + S.c.nisabOr + ' g)', eur(R.seuilOr)]);
    enNature.forEach(([a, b]) => lignes.push(['À donner aussi : ' + a, b]));
    $('detail').replaceChildren(...lignes.map(([a, b]) => el('tr', {}, el('td', { textContent: a }), el('td', { textContent: b }))));
    resume = ['Calcul de la zakât, ' + dateFr(new Date()) + ' (' + dateH(new Date()) + ')', 'Zakât : ' + $('montant').textContent, v, ...lignes.map((l) => l.join(' : '))].join('\n');
    sauver();
  }

  // ----- cours -----
  function etatPrix(msg) {
    const d = new Date(S.datePrix), vieux = Date.now() - d > 3 * 864e5;
    $('etatPrix').textContent = (msg ? msg + ' ' : '') + (S.auto ? 'Cours du ' : 'Cours saisis le ') + dateFr(d) + (vieux ? ', à mettre à jour.' : '.');
  }
  async function cours() {
    $('majPrix').disabled = true; $('etatPrix').textContent = 'Recherche des cours…';
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 9000);
    try {
      const r = await fetch('https://xaus.com/api/v1/spot?currency=EUR&unit=gram', { signal: stop.signal });
      const j = await r.json(), or = Number(j.xau.price), ag = or * Number(j.silver_usd_oz) / Number(j.spot_usd_oz);
      // garde-fous : devise, unité et ordre de grandeur
      if (!r.ok || j.xau.currency !== 'EUR' || !/^g/i.test(j.xau.unit) || !(or > 20 && or < 1000) || !(or / ag > 15 && or / ag < 200)) throw 0;
      S.v.prixOr = or.toFixed(2).replace('.', ','); S.v.prixArgent = ag.toFixed(3).replace('.', ',');
      S.datePrix = new Date().toISOString(); S.auto = true;
      $('prixOr').value = S.v.prixOr; $('prixArgent').value = S.v.prixArgent;
      calculer(); etatPrix();
    } catch (e) { etatPrix('Actualisation impossible. Vous pouvez saisir les cours à la main.'); }
    clearTimeout(t); $('majPrix').disabled = false;
  }

  // ----- suivi -----
  function dessinerDossiers() {
    $('dossiers').replaceChildren(...S.dossiers.map((d, i) => {
      const paye = d.v.reduce((t, x) => t + x.m, 0), reste = Math.max(0, d.due - paye);
      const inp = el('input', { inputMode: 'decimal', autocomplete: 'off' }), qui = el('input', { autocomplete: 'off', maxLength: 60 });
      const ajout = el('button', { type: 'button', textContent: 'Ajouter le versement' });
      ajout.onclick = () => { const n = Z.nombre(inp.value); if (!(n > 0)) { inp.setAttribute('aria-invalid', true); inp.focus(); return; } d.v.push({ m: n, q: qui.value.trim(), d: new Date().toISOString() }); sauver(); dessinerDossiers(); };
      const sup = el('button', { type: 'button', className: 'second', textContent: 'Supprimer' }); confirmer(sup, () => { S.dossiers.splice(i, 1); sauver(); dessinerDossiers(); });
      return el('div', { className: 'ligne' }, el('div', { className: 'entete' }, 'Zakât du ' + dateFr(new Date(d.d)), sup),
        el('p', { className: 'grand', textContent: reste > .004 ? 'Reste ' + eur(reste) + ' sur ' + eur(d.due) : 'Entièrement versée : ' + eur(d.due) }),
        ...d.v.map((x, k) => { const b = el('button', { type: 'button', className: 'second', textContent: 'Retirer' }); confirmer(b, () => { d.v.splice(k, 1); sauver(); dessinerDossiers(); }); return el('div', { className: 'entete' }, el('span', { textContent: eur(x.m) + (x.q ? ', ' + x.q : '') + ', ' + dateFr(new Date(x.d)) }), b); }),
        ...(reste > .004 ? [el('div', { className: 'duo' }, el('label', {}, 'Montant versé', el('span', { className: 'champ' }, inp, el('i', { textContent: '€' }))), el('label', {}, 'À qui (facultatif)', el('span', { className: 'champ' }, qui))), ajout] : []));
    }));
  }
  function confirmer(b, action) {
    const txt = b.textContent; let arme = 0;
    b.addEventListener('click', () => {
      if (arme) { clearTimeout(arme); arme = 0; b.textContent = txt; action(); return; }
      b.textContent = 'Confirmer ?'; arme = setTimeout(() => { arme = 0; b.textContent = txt; }, 4000);
    });
  }

  // ----- navigation et réglages -----
  const VUES = ['biens', 'betail', 'terre', 'fitr', 'suivi', 'regles'];
  function vue(n) {
    VUES.forEach((v) => { $('v-' + v).hidden = v !== n; });
    document.querySelectorAll('[data-vue]').forEach((b) => b.setAttribute('aria-selected', b.dataset.vue === n));
  }
  function remplir() {
    CHAMPS.forEach((id) => { $(id).value = S.v[id] || ''; });
    CHOIX.forEach((n) => document.getElementsByName(n).forEach((r) => { r.checked = r.value === S.c[n]; }));
    $('saima').checked = S.saima; dessinerMetaux(); dessinerRecoltes(); dessinerDossiers(); calculer();
  }
  document.querySelectorAll('[data-vue]').forEach((b) => { b.onclick = () => { vue(b.dataset.vue); window.scrollTo(0, 0); }; });
  CHAMPS.forEach((id) => $(id).addEventListener('input', () => {
    S.v[id] = $(id).value;
    if (id.startsWith('prix')) { S.datePrix = new Date().toISOString(); S.auto = false; etatPrix(); }
    calculer();
  }));
  CHOIX.forEach((n) => document.getElementsByName(n).forEach((r) => { r.onchange = () => { S.c[n] = r.value; calculer(); }; }));
  $('saima').onchange = () => { S.saima = $('saima').checked; calculer(); };
  document.querySelectorAll('[data-ajout]').forEach((b) => { b.onclick = () => { S.metaux.push({ metal: b.dataset.ajout, g: '', titre: 1, usage: 'epargne' }); dessinerMetaux(); $('metaux').lastChild.querySelector('input').focus(); calculer(); }; });
  $('ajoutRecolte').onclick = () => { S.recoltes.push({ espece: 'Blé', kg: '', taux: .1 }); dessinerRecoltes(); calculer(); };
  $('majPrix').onclick = cours;
  $('enregistrer').onclick = () => {
    if (!R.ok) { $('msgSuivi').textContent = 'Aucune zakât due à enregistrer. Remplissez d\'abord l\'onglet Biens.'; return; }
    S.dossiers.unshift({ d: new Date().toISOString(), due: Math.round(R.zakat * 100) / 100, v: [] }); sauver(); dessinerDossiers();
    $('msgSuivi').textContent = memoire ? 'Enregistrée sur cet appareil.' : 'Ce navigateur refuse l\'enregistrement : le suivi sera perdu à la fermeture.';
  };
  confirmer($('raz'), () => { const n = neuf(); S = { ...n, v: { ...n.v, prixOr: S.v.prixOr, prixArgent: S.v.prixArgent, debut: S.v.debut }, datePrix: S.datePrix, auto: S.auto, c: S.c, dossiers: S.dossiers }; remplir(); });
  $('copier').onclick = async () => {
    let ok = true; try { await navigator.clipboard.writeText(resume); } catch (e) { ok = false; }
    $('copier').textContent = ok ? 'Résumé copié' : 'Copie refusée'; setTimeout(() => { $('copier').textContent = 'Copier le résumé'; }, 2500);
  };
  $('imprimer').hidden = natif; $('imprimer').onclick = () => window.print();
  const racine = document.documentElement;
  if (!racine.dataset.theme) racine.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const libTheme = () => { $('theme').textContent = racine.dataset.theme === 'dark' ? 'Thème clair' : 'Thème sombre'; };
  $('theme').onclick = () => { racine.dataset.theme = racine.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('zakat-theme', racine.dataset.theme); } catch (e) {} libTheme(); };
  libTheme();
  vue('biens'); remplir(); etatPrix();
  if (S.auto || Date.now() - new Date(S.datePrix) > 3 * 864e5) cours();
  if (!natif && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
