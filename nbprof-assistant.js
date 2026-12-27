/*!
 * Assistant NBProf — niveau 1 : recherche dans les cours, avec ou sans connexion.
 * Aucune IA générative : chaque réponse est un extrait des pages du site, avec son lien.
 * Tout se passe dans le navigateur ; la question de l'étudiant n'est envoyée nulle part.
 *
 * AJOUTER UN COURS : ajoutez une ligne dans COURS ci-dessous, c'est tout.
 */
(function () {
  'use strict';
  if (window.NBProfAssistant) return;

  /* ============ 1. RÉGLAGES ============ */
  // [fichier, code affiché, titre, identifiant du quiz (facultatif)]
  var COURS = [
    ['amso-m231-audit-marketing-strategique.html', 'M231', 'Audit & Marketing stratégique', 'm231'],
    ['amso-m233-risques-conformite.html', 'M233', 'Gestion des risques et conformité', 'm233'],
    ['amso-m235-ia-decision-strategique.html', 'M235', 'IA & décision stratégique', 'm235'],
    ['amso-m236-audit-management-qualite.html', 'M236', 'Audit et Management de la Qualité', 'm236'],
    ['amso-module1.html', 'S2 · 01', 'Méthodologie en Sciences de Gestion', 's2-01'],
    ['amso-module2.html', 'S2 · 02', 'Diagnostic stratégique et performance', 's2-02'],
    ['module2-diagnostic-strategique-resume-netflix.html', 'S2 · 02', 'Diagnostic stratégique : cas Netflix', 's2-02'],
    ['amso-module3.html', 'S2 · 03', 'Management des Ressources Humaines', 's2-03'],
    ['amso-module4.html', 'S2 · 04', 'Modélisation des données', 's2-04'],
    ['module4-systeme-information-gestion-merise.html', 'S2 · 04', 'Système d’information et Merise', 's2-04'],
    ['amso-module5-ch1.html', 'S2 · 05', 'Contrôle de gestion : introduction', 's2-05'],
    ['amso-module5-ch2.html', 'S2 · 05', 'Contrôle de gestion : calcul des coûts', 's2-05'],
    ['amso-module5-ch3.html', 'S2 · 05', 'Gestion budgétaire et approche ABC', 's2-05'],
    ['amso-module5-ch4.html', 'S2 · 05', 'Le métier du contrôleur de gestion', 's2-05'],
    ['amso-module5-ch5.html', 'S2 · 05', 'Tableau de bord prospectif', 's2-05'],
    ['controle-de-gestion-chapitre1-complet.html', 'S2 · 05', 'Contrôle de gestion : chapitre 1 complet', 's2-05'],
    ['amso-module6.html', 'S2 · 06', 'Audit comptable et financier', 's2-06'],
    ['audit-cycles.html', 'S2 · 06', 'Audit comptable : TD par cycle', 's2-06'],
    ['amso-module7-ch1.html', 'S2 · 07', 'Culture, innovation et entrepreneuriat', 's2-07'],
    ['amso-resume-examens.html', 'S2 · 07', 'Fiches de révision', 's2-07'],
    ['amso-comptabilite-avancee.html', 'S1 · 08', 'Comptabilité financière avancée', 's1-08'],
    ['amso-droit-affaires.html', 'S1 · 10', 'Droit des affaires et fiscalité', 's1-10'],
    ['amso-management-strategique-fr.html', 'S1 · 11', 'Management stratégique', 's1-11'],
    ['amso-data-analytics.html', 'S1 · 13', 'Data Analytics et modélisation', 's1-13'],
    ['amso-audit-interne-controle-interne.html', 'S1 · 14', 'Audit interne et contrôle interne', 's1-14'],
    ['articles/analyse-swot-methode-erreurs.html', 'Article', 'L’analyse SWOT'],
    ['articles/audit-organisationnel-scolaire.html', 'Article', 'Audit organisationnel scolaire'],
    ['articles/comprendre-ne-suffit-pas-pour-retenir.html', 'Article', 'Comprendre ne suffit pas pour retenir'],
    ['articles/culture-entreprise-motivation-performance.html', 'Article', 'Culture d’entreprise et motivation'],
    ['articles/erreurs-fatales-memoire-master.html', 'Article', 'Les erreurs fatales du mémoire'],
    ['articles/ia-transformer-ecole-marocaine.html', 'Article', 'L’IA et l’école marocaine'],
    ['articles/methode-prisma-2020-guide-complet.html', 'Article', 'La méthode PRISMA 2020']
  ];
  var EXEMPLES = ['C’est quoi le risque résiduel ?', 'Les 5 forces de Porter', 'Différence entre correction et action corrective', 'Que signifie SPICA ?'];
  // Pages où le bouton flottant n'apparaît pas
  var SANS_BOUTON = /\/(assistant|concours|confidentialite|mentions-legales)(\.html)?$|\/dashboard\//;
  var SYNONYMES = {
    kpi: 'indicateur performance', bsc: 'tableau bord prospectif', tbp: 'tableau bord prospectif',
    smq: 'systeme management qualite', nc: 'non conformite', rh: 'ressources humaines', grh: 'ressources humaines',
    mcv: 'marge cout variable', sr: 'seuil rentabilite', dcg: 'controle gestion', cdg: 'controle gestion',
    sig: 'systeme information', ia: 'intelligence artificielle', roue: 'pdca', deming: 'pdca',
    '6m': 'ishikawa', '5m': 'ishikawa', ci: 'controle interne', schema: 'modele', formule: 'calcul'
  };
  var DUREE_INDEX = 24 * 3600 * 1000;           // l'index est refait au plus une fois par jour
  var CACHE_PAGES = 'nbprof-pages-v1', CACHE_INDEX = 'nbprof-index-v1', VERSION = 1;

  var script = document.currentScript;
  var RACINE = script && script.src ? new URL('.', script.src).href : location.origin + '/';
  var ICI = location.href.split(/[?#]/)[0].replace(RACINE, '');

  /* ============ 2. LANGUE : mots, racines, fautes de frappe ============ */
  var VIDES = {};
  ('a au aux avec ce ces cet cette ca cela c d dans de des du elle elles en entre est et etre eu fait faire il ils je j l la le les leur leurs lui m ma me mes moi mon n ne nos notre nous on ont ou par pas plus pour qu que quel quelle quelles quels qui quoi s sa se ses si son sont sur t ta te tes toi ton tu un une vos votre vous y ' +
   'est-ce comment pourquoi quand combien donner donne donnez moi expliquer explique expliquez definir definis definissez definition definitions signifie signifier signifient signification veut dire difference differences distinguer distinguez distinction cours svp stp merci bonjour salut peux peut peuvent dis parle parler sais savoir sert servir quoi chose exactement comparer compare comparaison versus vs liste lister citer citez cite resume resumer simplement').split(' ')
    .forEach(function (m) { VIDES[m] = 1; });
  var NOMBRES = { deux: '2', trois: '3', quatre: '4', cinq: '5', six: '6', sept: '7', huit: '8', neuf: '9', dix: '10', douze: '12' };

  function plat(s) {
    return s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function racine(m) {
    if (/\d/.test(m) || m.length < 4) return m;
    m = m.replace(/aux$/, 'al').replace(/(s|x)$/, '');
    if (m.length > 7) m = m.replace(/(issement|ement|ation|ition|ateur|atrice|atif|ative)$/, '');
    else if (m.length > 5) m = m.replace(/(ation|ement)$/, '');
    if (m.length > 5) m = m.replace(/(er|ee|es|ite|if|ive)$/, '');
    m = m.replace(/e$/, '').replace(/(.)\1$/, '$1');
    return m;
  }
  function mots(s, garder) {
    var r = [], l = plat(s).match(/[a-z0-9]+/g) || [];
    for (var i = 0; i < l.length; i++) {
      var m = NOMBRES[l[i]] || l[i];
      if (!garder && (VIDES[l[i]] || (m.length < 2 && !/\d/.test(m)))) continue;
      r.push(racine(m));
    }
    return r;
  }
  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return 9;
    var p = [], c, i, j;
    for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) {
      c = [i]; var mini = i;
      for (j = 1; j <= b.length; j++) {
        c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (c[j] < mini) mini = c[j];
      }
      if (mini > max) return 9;
      p = c;
    }
    return p[b.length];
  }

  /* ============ 3. LECTURE DES PAGES : page HTML → passages ============ */
  var BLOCS = 'p,div,ul,ol,li,table,section,article,details,summary,figure,figcaption,blockquote,dl,dt,dd,h1,h2,h3,h4,h5,h6,pre';
  var RETIRER = 'script,style,noscript,template,nav,header nav,footer,aside,form,iframe,svg,button,label,select,.toolbar,.pager,.check,.howto,.qz-link,.source,.src,.refnote,.crumbs,.meta,.breadcrumb,.ad,ins,.quiz,.s-tag,.num,.flow .n,.step-num,.idx,.progress,.related,.author-line,.metrics,.group-members';

  function texte(n) {                          // texte sans mots collés entre deux balises
    var t = '', gras = false;
    (function lire(x) {
      for (var e = x.firstChild; e; e = e.nextSibling) {
        if (e.nodeType === 3) ajouter(e.nodeValue);
        else if (e.nodeType === 1) { if (e.tagName === 'BR') t += ' '; else { lire(e); if (/^(B|STRONG)$/.test(e.tagName)) gras = true; } }
      }
    })(n);
    function ajouter(v) {
      if (t && v && /[\p{L}\p{N}→%)»]$/u.test(t) && /^[\p{L}\p{N}→«]/u.test(v)) {
        t += (gras || /[A-ZÉÈÀ]{3}$/.test(t)) && /^[A-ZÉÈÀ]/.test(v) ? ' : ' : ' ';
      }
      t += v; if (v) gras = false;
    }
    return t.replace(/\s+/g, ' ').trim();
  }
  function lirePage(html, numero) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var corps = doc.querySelector('main') || doc.body, passages = [], h2 = '', cur = null;
    // Leçons écrites en JSON dans un script : LESSONS=[{"title":…,"objective"|"body":…,"parts":[[…]]}]
    var lecons = [];
    doc.querySelectorAll('script:not([src])').forEach(function (e) {
      var s = e.textContent, m = /(?:const|let|var)\s+lessons\s*=\s*\[/i.exec(s);
      if (!m) return;
      var debut = m.index + m[0].length - 1, n = 0, chaine = false, i = debut;
      for (; i < s.length; i++) {              // trouver le crochet fermant, en ignorant les textes
        if (chaine) { if (s[i] === '\\') i++; else if (s[i] === '"') chaine = false; }
        else if (s[i] === '"') chaine = true;
        else if (s[i] === '[') n++;
        else if (s[i] === ']' && --n === 0) break;
      }
      try { lecons = lecons.concat(JSON.parse(s.slice(debut, i + 1))); } catch (x) {}
    });
    function propre(v) { var d = doc.createElement('div'); d.innerHTML = String(v); return texte(d); }
    // Pages dont le cours est réparti hors de <main> : on lit tout le corps
    if (corps !== doc.body && texte(doc.body).length > 3 * texte(corps).length) corps = doc.body;
    corps.querySelectorAll(RETIRER).forEach(function (e) { e.remove(); });

    function ancre(e) { var a = e.closest('[id]'); return a && a !== doc.body ? a.id : ''; }
    function ouvrir(titre, e) {
      cur = { c: numero, h: h2, t: titre, a: ancre(e), u: [] };
      passages.push(cur);
    }
    function unite(o, e) {
      if (!cur) ouvrir('', e);
      if (o.x.length > 2) cur.u.push(o);
    }
    function lignes(table) {
      var entete = [], g = -1;
      table.querySelectorAll('tr').forEach(function (tr) {
        var cells = [].slice.call(tr.children), v = cells.map(texte);
        if (cells.length && cells.every(function (c) { return c.tagName === 'TH'; })) {
          entete = v;
          if (v.length === 2 && v[0]) { unite({ k: 't', x: v.filter(Boolean).join(' → ') }, table); g = cur.u.length - 1; }
          return;
        }
        if (!v.join('').trim()) return;
        var reste = [];
        for (var i = 1; i < v.length; i++) if (v[i]) reste.push(v.length > 2 && entete[i] ? entete[i] + ' : ' + v[i] : v[i]);
        var o = { k: 'r', d: v[0], x: v[0] + (reste.length ? ' : ' + reste.join(' · ') : '') };
        if (g >= 0) o.g = g;
        unite(o, table);
      });
    }
    function visiter(n) {
      var tampon = [];
      function vider() {
        if (!tampon.length) return;
        var s = doc.createElement('span');
        tampon.forEach(function (x) { s.appendChild(x.cloneNode(true)); });
        tampon = [];
        var x = texte(s); if (x) unite({ k: n.tagName === 'LI' ? 'l' : 'p', x: x }, n);
      }
      [].slice.call(n.childNodes).forEach(function (e) {
        if (e.nodeType === 3) { tampon.push(e); return; }
        if (e.nodeType !== 1) return;
        var tag = e.tagName;
        if (!e.matches(BLOCS) && !e.querySelector(BLOCS)) { tampon.push(e); return; }
        vider();
        if (tag === 'H1') return;
        if (tag === 'H2') { h2 = texte(e); ouvrir('', e); return; }
        if (tag === 'H3' || e.matches('.card-title')) { ouvrir(texte(e), e); return; }
        if (tag === 'TABLE') { lignes(e); return; }
        if (tag === 'DETAILS') {
          var s = e.querySelector('summary'), q = s ? texte(s) : ''; if (s) s.remove();
          if (/\?|^\d+[.)]|^«/.test(q)) {
            var r = texte(e); if (r) {                           // chaque question corrigée devient un passage à elle seule
              var avant = cur; q = q.replace(/^\d+[.)]\s*/, '');
              ouvrir(q, e); cur.q = 1; unite({ k: 'q', d: q, x: r }, e);
              cur = avant; if (avant) { ouvrir(avant.t, e); cur.a = avant.a; }
            }
            return;
          }
          if (q) unite({ k: 't', x: q }, e);
          visiter(e); return;
        }
        if (/^H[4-6]$/.test(tag)) {            // « titre + paragraphe » dans une carte = une définition
          var suite = e.nextElementSibling;
          if (suite && suite.tagName === 'P') { suite.setAttribute('data-titre', texte(e)); return; }
          unite({ k: 't', x: texte(e) }, e); return;
        }
        if (!e.querySelector(BLOCS)) {
          var x = texte(e), d = e.getAttribute('data-titre');
          if (d) { unite({ k: 'r', d: d, x: d + ' : ' + x }, e); return; }
          if (!x) return;
          var gras = e.querySelector('strong,b'), g = gras ? texte(gras) : '';
          var o = { k: tag === 'LI' ? 'l' : 'p', x: x };
          if (g && g.length < 60 && /^(l['’]\s?|les? |la |une? )?$/i.test(x.slice(0, Math.max(0, x.indexOf(g)))) && x.indexOf(g) >= 0) o.d = g.replace(/\s*:$/, '');
          unite(o, e); return;
        }
        visiter(e);
      });
      vider();
    }
    visiter(corps);
    lecons.forEach(function (l) {
      if (!l || !l.title) return;
      var p = { c: numero, h: 'Leçon', t: propre(l.title), a: doc.getElementById('module') ? 'module' : '', u: [] };
      ['objective', 'body'].forEach(function (k) { if (l[k]) p.u.push({ k: 'p', x: propre(l[k]) }); });
      (Array.isArray(l.parts) ? l.parts : []).forEach(function (x) {
        if (Array.isArray(x) && x[1]) p.u.push({ k: 'r', d: propre(x[0]), x: propre(x[0]) + ' : ' + propre(x[1]) });
      });
      if (typeof l.example === 'string') p.u.push({ k: 'p', d: 'Exemple', x: 'Exemple : ' + propre(l.example) });
      passages.push(p);
    });
    return passages.filter(function (p) { return p.u.length; });
  }

  /* ============ 4. MOTEUR DE RECHERCHE (BM25 + titres + définitions) ============ */
  var M = null;
  function preparer(passages) {
    var df = Object.create(null), total = 0;
    var docs = passages.map(function (p) {
      var tf = Object.create(null), n = 0;
      function compter(s, poids) { mots(s).forEach(function (m) { tf[m] = (tf[m] || 0) + poids; n++; }); }
      var titre = COURS[p.c][2] + ' ' + p.h;
      compter(titre, 1); compter(p.t, 3);
      p.u.forEach(function (u) { compter((u.k === 'q' ? u.d + ' ' : '') + u.x, 1); });
      for (var m in tf) df[m] = (df[m] || 0) + 1;
      total += n;
      return { p: p, tf: tf, n: n, titre: mots(p.t || p.h), haut: mots(p.h) };
    });
    M = { docs: docs, df: df, N: docs.length, moy: total / Math.max(1, docs.length), vocab: Object.keys(df) };
  }
  function idf(m) { return Math.log(1 + (M.N - (M.df[m] || 0) + 0.5) / ((M.df[m] || 0) + 0.5)); }

  function analyser(q) {
    var termes = [], vus = {}, corr = [];
    var bruts = plat(q).match(/[a-z0-9]+/g) || [];
    bruts.forEach(function (b) {
      if (VIDES[b]) return;
      var m = NOMBRES[b] || b;
      if (m.length < 2 && !/\d/.test(m)) return;
      var r = racine(m);
      if (vus[r]) return; vus[r] = 1;
      var formes = Object.create(null), connu = !!M.df[r]; formes[r] = 1;
      if (SYNONYMES[b]) mots(SYNONYMES[b]).forEach(function (s, _, t) { formes[s] = 0.9 / t.length; });
      if (!connu && !/\d/.test(r) && r.length > 3) {
        var best = null, max = r.length > 8 ? 2 : 1, dmin = 9;
        M.vocab.forEach(function (v) {
          if (v.length > 3 && v[0] === r[0]) {
            var d = distance(r, v, max);
            if (r.length > 4 && v.length > r.length && v.indexOf(r) === 0) d = Math.min(d, 1);
            if (v.length > 5 && r.indexOf(v) === 0) d = Math.min(d, 1);
            if (d < dmin || (d === dmin && best && M.df[v] > M.df[best])) { if (d <= max) { dmin = d; best = v; } }
          }
        });
        if (best) { formes[best] = 0.75; corr.push(b); }
      }
      var poids = connu ? idf(r) : 0;
      for (var f in formes) if (M.df[f]) poids = Math.max(poids, idf(f) * (formes[f] > 0.5 ? 1 : 0.7));
      termes.push({ b: b, formes: formes, poids: poids || Math.log(1 + M.N) });
    });
    return termes;
  }
  function presence(termes, tf) {              // part de la question couverte par un texte
    var s = 0, t = 0;
    termes.forEach(function (q) {
      t += q.poids; var c = 0, somme = 0;
      for (var f in q.formes) if (tf[f]) { c = Math.max(c, q.formes[f]); somme += q.formes[f]; }
      s += q.poids * Math.min(1, Math.max(c, somme));
    });
    return t ? s / t : 0;
  }
  function sac(l) { var o = Object.create(null); l.forEach(function (m) { o[m] = 1; }); return o; }

  function chercher(q) {
    var module = (plat(q).match(/\bm\s?(23\d)\b/) || [])[1];
    var termes = analyser(q.replace(/\bm\s?23\d\b/i, ' '));
    if (!termes.length) return { termes: [], res: [], sur: false };
    var defin = /(c.?est quoi|qu.?est.?ce|defini|signifi|veut dire|c quoi|^\s*\S+(\s+\S+){0,3}\s*\??$)/.test(plat(q));
    var compare = /(differen|distingu|compar|\bvs\b|versus|\bou\b)/.test(plat(q));
    var liste = /(etapes|phases|principes|types|composantes|familles|niveaux|lignes|criteres|piliers|objectifs|perspectives|quels sont|quelles sont|liste|citer?|enumer)/.test(plat(q)) || /\b(les|quels|quelles)\s+([2-9]|1\d|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)\b/.test(plat(q));
    var calcul = /(calcul|formule)/.test(plat(q));
    var res = [];
    M.docs.forEach(function (d) {
      var s = 0;
      termes.forEach(function (t) {
        var best = 0;
        for (var f in t.formes) {
          var tf = d.tf[f]; if (!tf) continue;
          best = Math.max(best, t.formes[f] * tf * 2.2 / (tf + 1.2 * (0.35 + 0.65 * d.n / M.moy)));
        }
        s += best * t.poids;
      });
      if (!s) return;
      var c = presence(termes, d.tf), tt = presence(termes, sac(d.titre));
      // précision du titre : un titre court entièrement couvert par la question vaut plus
      var inv = d.titre.length ? d.titre.filter(function (m) { return termes.some(function (t) { return t.formes[m]; }); }).length / d.titre.length : 0;
      var meilleures = d.p.u.map(function (u, i) {
        var tete = u.d ? mots(u.d) : [], v = presence(termes, sac(mots((u.k === 'q' ? u.d + ' ' : '') + u.x)));
        var h = tete.length ? presence(termes, sac(tete)) : 0;
        var pr = tete.length ? tete.filter(function (m) { return termes.some(function (t) { return t.formes[m]; }); }).length / tete.length : 0;
        return { i: i, v: v, note: v + (h * pr) * (defin ? 1.1 : 0.5) + (u.k === 'q' ? 0.5 * h : 0) + (u.k === 't' ? -0.5 : 0) + (calcul && /\s=\s/.test(u.x) ? 0.6 : 0) };
      }).sort(function (a, b) { return b.note - a.note; });
      var m0 = meilleures[0] ? meilleures[0].note : 0;
      s *= (0.25 + c * c) * (defin ? 1 + 1.4 * tt * (0.1 + 0.9 * inv) : 1 + 0.9 * tt * (0.4 + 0.6 * inv)) * (1 + 0.55 * m0);
      if (defin && /(definition|qu.?est.?ce)/.test(plat(d.p.t))) s *= 1.9;
      if (defin && !d.p.q && /(cas pratique|exercice|quiz|qcm)/.test(plat(d.p.h + ' ' + d.p.t))) s *= 0.55;
      if (module && COURS[d.p.c][1] === 'M' + module) s *= 2;
      if (COURS[d.p.c][0] === ICI) s *= 1.2;
      if (COURS[d.p.c][1] === 'Article') s *= 0.85;
      res.push({ d: d, s: s, c: c, tt: tt, inv: inv, u: meilleures });
    });
    res.sort(function (a, b) { return b.s - a.s; });
    return { termes: termes, res: res, sur: res.length > 0 && res[0].c >= 0.62, compare: compare, liste: liste };
  }
  function extrait(r, compare, demandeListe) { // les lignes à montrer, dans l'ordre du cours
    var u = r.d.p.u, entier = u.reduce(function (n, x) { return n + x.x.length; }, 0);
    if (r.u[0] && u[r.u[0].i].k === 'q' && r.u[0].v > 0.7) return [r.u[0].i];
    if ((r.tt * (0.4 + 0.6 * r.inv) > 0.55 || compare)) {
      if (entier < 900 || u.length <= 7) return u.map(function (_, i) { return i; });
      var debut = [], n = 0;                   // le titre répond déjà à la question : on lit depuis le début
      u.some(function (x, i) { debut.push(i); n += x.x.length; return n > 700 || debut.length >= 10; });
      return debut;
    }
    var liste = r.tt > 0.45 && (demandeListe ? u.length > 2 : r.tt > 0.6 && u.filter(function (x) { return x.k === 'l' || x.k === 'r'; }).length > 2);
    var max = liste ? (demandeListe ? 12 : 8) : 4, choisis = [], taille = 0, seuil = liste ? -1 : (r.u[0] ? r.u[0].note * 0.6 : 0);
    (liste ? u.map(function (_, i) { return { i: i, note: 1 }; }) : r.u).forEach(function (x) {
      if (choisis.length < max && x.note >= seuil && (taille < (demandeListe ? 1100 : 700) || !choisis.length)) { choisis.push(x.i); taille += u[x.i].x.length; }
    });
    choisis.slice().forEach(function (i) {      // un sous-titre isolé appelle la ligne qui le suit
      if (u[i].g >= 0 && choisis.indexOf(u[i].g) < 0) choisis.push(u[i].g);   // garder l'en-tête du tableau
      if (u[i].k === 't' && u[i + 1] && choisis.indexOf(i + 1) < 0) choisis.push(i + 1);
    });
    return choisis.sort(function (a, b) { return a - b; });
  }

  /* ============ 5. DONNÉES : réseau, cache, index ============ */
  var pret = null, SYN_EXT = null, etat = { pages: 0, total: COURS.length, horsLigne: false };
  function normaliserSyn(t) {
    return String(t || '').toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/['’`\-–—]/g, ' ')
      .replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/[?؟!.,;:()\[\]«»"]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function expandQuery(question) {
    if (!SYN_EXT || !SYN_EXT.notions) return { query: question, notion: null, origine: question, ar: false };
    var q = ' ' + normaliserSyn(question) + ' ';
    var estArabe = /[\u0600-\u06ff]/.test(question);
    var meilleure = null, longueur = 0;
    for (var i = 0; i < SYN_EXT.notions.length; i++) {
      var n = SYN_EXT.notions[i];
      var liste = estArabe ? (n.mots_cles_ar || []) : (n.synonymes_fr || []);
      for (var j = 0; j < liste.length; j++) {
        var m = normaliserSyn(liste[j]);
        if (m && q.indexOf(' ' + m + ' ') > -1 && m.length > longueur) { meilleure = n; longueur = m.length; }
      }
    }
    if (!meilleure) return { query: question, notion: null, origine: question, ar: estArabe };
    return { query: meilleure.cible, notion: meilleure.notion, origine: question, ar: estArabe };
  }
  function chargerSynonymes() {
    var url = RACINE + 'synonymes-assistant-nbprof.json';
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (d) {
      if (d && Array.isArray(d.notions)) {
        SYN_EXT = d;
        return ouvrirCache(CACHE_INDEX).then(function (c) {
          if (c) return c.put(RACINE + '__synonymes', new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json' } }));
        }).catch(function () {});
      }
    }).catch(function () {
      return ouvrirCache(CACHE_INDEX).then(function (c) {
        return c ? c.match(RACINE + '__synonymes') : null;
      }).then(function (r) { return r ? r.json() : null; }).then(function (d) {
        if (d && Array.isArray(d.notions)) SYN_EXT = d;
      }).catch(function () {});
    });
  }
  function ouvrirCache(n) { return window.caches ? caches.open(n).catch(function () { return null; }) : Promise.resolve(null); }

  function lireIndex() {
    return ouvrirCache(CACHE_INDEX).then(function (c) {
      return c ? c.match(RACINE + '__index') : null;
    }).then(function (r) { return r ? r.json() : null; }).then(function (i) {
      var signature = COURS.map(function (x) { return x[0]; }).join();
      return i && i.v === VERSION && i.sig === signature ? i : null;
    }).catch(function () { return null; });
  }
  function construire(suivi) {
    var passages = [], lus = 0, k = 0, total = COURS.length, garde = true, par = [];
    return ouvrirCache(CACHE_PAGES).then(function (cache) {
      if (!cache) garde = false;
      function suivante() {
        if (k >= total) return Promise.resolve();
        var n = k++, url = RACINE + COURS[n][0];
        return fetch(url, { cache: 'no-cache' }).then(function (r) {
          if (!r.ok) throw new Error(r.status);
          if (cache && !r.redirected) return cache.put(url, r.clone()).catch(function () { garde = false; }).then(function () { return r.text(); });
          return r.text();
        }).catch(function () {
          return cache ? cache.match(url).then(function (r) { return r ? r.text() : null; }) : null;
        }).then(function (h) {
          if (h) { par[n] = lirePage(h, n); lus++; }
          if (suivi) suivi(lus, total);
        }).then(suivante);
      }
      return Promise.all([suivante(), suivante(), suivante(), suivante()]);
    }).then(function () {
      par.forEach(function (p) { passages = passages.concat(p); });
      if (!lus) throw new Error('hors-ligne');
      var index = { v: VERSION, sig: COURS.map(function (x) { return x[0]; }).join(), date: Date.now(), lus: lus, garde: garde, p: passages };
      return ouvrirCache(CACHE_INDEX).then(function (c) {
        if (c) return c.put(RACINE + '__index', new Response(JSON.stringify(index), { headers: { 'Content-Type': 'application/json' } }));
      }).catch(function () { index.garde = false; }).then(function () { return index; });
    });
  }
  function serviceWorker() {
    if (!('serviceWorker' in navigator)) return Promise.resolve(false);
    return navigator.serviceWorker.register(RACINE + 'sw.js').then(function () {
      return Promise.race([navigator.serviceWorker.ready, new Promise(function (_, non) { setTimeout(non, 20000); })]);
    }).then(function () { return true; }).catch(function () { return false; });
  }
  function charger(suivi) {
    if (pret) return pret;
    var sw = serviceWorker();
    var syn = chargerSynonymes();
    function adopter(i) { preparer(i.p); etat.pages = i.lus; etat.garde = i.garde; }
    pret = lireIndex().then(function (i) {
      if (i) {
        adopter(i);
        if ((Date.now() - i.date > DUREE_INDEX || i.lus < COURS.length) && navigator.onLine !== false)
          construire().then(function (j) { if (j.lus >= i.lus) adopter(j); }).catch(function () {});
        return;
      }
      return construire(suivi).then(adopter);
    }).then(function () {
      return Promise.all([sw, syn]).then(function (res) { etat.horsLigne = res[0] && !!etat.garde && etat.pages === etat.total; });
    });
    pret.catch(function () { pret = null; });
    return pret;
  }

  /* ============ 6. INTERFACE ============ */
  var CSS = ':host{all:initial}*{box-sizing:border-box}' +
    '.z{--bg:#07111f;--c:#102137;--c2:#0c1a2c;--l:#29405a;--cyan:#04e0ed;--gold:#e8c46d;--mut:#aebdd1;--text:#f0f5fc;font:16px/1.6 Arial,sans-serif;color:var(--text)}' +
    'button,textarea,a{font:inherit}button:focus-visible,a:focus-visible,textarea:focus-visible{outline:2px solid var(--cyan);outline-offset:2px}' +
    '.fab{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:9990;display:flex;align-items:center;gap:9px;min-height:48px;padding:0 18px;border-radius:14px;border:1px solid var(--gold);background:#102137;color:var(--gold);font-weight:700;font-size:15px;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.45)}' +
    '.fab svg{width:19px;height:19px}.fab[hidden]{display:none}' +
    '.boite{display:flex;flex-direction:column;background:var(--bg);color:var(--text);overflow:hidden}' +
    '.flot{position:fixed;z-index:9991;right:16px;bottom:16px;width:430px;height:min(690px,calc(100vh - 32px));border:1px solid var(--l);border-radius:16px;box-shadow:0 24px 70px rgba(0,0,0,.6)}' +
    '.flot[hidden]{display:none}.page{height:100%}' +
    '@media(max-width:560px){.flot{inset:0;width:auto;height:100vh;height:100dvh;border:0;border-radius:0}}' +
    '.tete{display:flex;align-items:center;gap:12px;padding:13px 16px;background:var(--c);border-bottom:1px solid var(--l)}' +
    '.tete div{flex:1;min-width:0}.tete b{display:block;color:var(--gold);font-size:17px;line-height:1.25}.etat{font-size:13px;color:var(--mut);line-height:1.35}.etat.ok{color:#62e4ba}' +
    '.x{width:44px;height:44px;border:1px solid var(--l);border-radius:10px;background:#183047;color:#fff;font-size:20px;line-height:1;cursor:pointer;flex:none}' +
    '.fil{flex:1;overflow-y:auto;padding:16px;overscroll-behavior:contain}.page .fil>*{max-width:760px;margin-left:auto;margin-right:auto}' +
    '.q{display:table;margin:20px 0 12px auto;max-width:88%;background:#183047;border:1px solid var(--l);border-radius:14px 14px 4px 14px;padding:9px 14px;overflow-wrap:anywhere}' +
    '.page .fil>.q{margin-right:auto;width:100%;max-width:760px;display:block}' +
    '.r{margin-bottom:22px}.intro{color:var(--mut);margin:0 0 12px}.intro strong{color:var(--text)}' +
    '.carte{background:var(--c);border:1px solid var(--l);border-radius:14px;padding:16px}' +
    '.carte .mod{color:var(--cyan);font-size:13px;font-weight:700;margin:0 0 3px}.carte h3{margin:0 0 10px;color:var(--gold);font-size:18px;line-height:1.35}' +
    '.carte p{margin:0 0 9px;color:var(--mut);overflow-wrap:anywhere}.carte p strong{color:var(--text)}.carte p.st{color:var(--cyan);font-weight:700;margin-top:12px}.carte p.li{padding-left:15px;position:relative}.carte p.li:before{content:"";position:absolute;left:2px;top:.68em;width:5px;height:5px;border-radius:50%;background:var(--gold)}' +
    'mark{background:rgba(232,196,109,.22);color:var(--text);border-radius:3px;padding:0 1px}' +
    '.act{display:flex;flex-wrap:wrap;gap:8px;margin-top:13px}.b{display:inline-flex;align-items:center;min-height:44px;padding:6px 14px;border-radius:10px;border:1px solid var(--l);background:#183047;color:#fff;text-decoration:none;font-size:14.5px;cursor:pointer;text-align:left}.b.p{background:var(--cyan);border-color:var(--cyan);color:#05131e;font-weight:700}' +
    '.aussi{margin:14px 0 6px;color:var(--mut);font-size:14px}.lien{display:block;padding:10px 14px;margin-bottom:7px;border:1px solid var(--l);border-radius:10px;background:var(--c2);color:var(--text);text-decoration:none;font-size:15px;line-height:1.4}.lien small{display:block;color:var(--cyan);font-size:13px}.lien:hover,.b:hover{border-color:var(--cyan)}' +
    '.ex{display:grid;gap:8px;margin-top:12px}' +
    '.saisie{display:flex;gap:9px;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:var(--c);border-top:1px solid var(--l)}.page .saisie{justify-content:center}.page .saisie textarea{max-width:680px}' +
    'textarea{flex:1;min-width:0;resize:none;height:48px;padding:11px 13px;border-radius:10px;border:1px solid var(--l);background:var(--c2);color:var(--text)}textarea::placeholder{color:#8fa1b8}' +
    '.go{min-width:92px;height:48px;border:0;border-radius:10px;background:var(--cyan);color:#05131e;font-weight:700;cursor:pointer}.go:disabled{opacity:.45;cursor:default}' +
    '.barre{height:6px;border-radius:9px;background:#183047;overflow:hidden;margin-top:10px}.barre i{display:block;height:100%;width:0;background:var(--gold);transition:width .2s}' +
    '@media(prefers-reduced-motion:reduce){*{transition:none!important}}';

  function el(tag, cl, tx) { var e = document.createElement(tag); if (cl) e.className = cl; if (tx != null) e.textContent = tx; return e; }
  function lienPassage(p) {
    var f = COURS[p.c][0], t = (p.t || p.h).replace(/^[^\p{L}\p{N}«]+/u, '');
    var frag = t ? ':~:text=' + encodeURIComponent(t).replace(/-/g, '%2D') : '';
    return RACINE + f + (p.a || frag ? '#' + p.a + frag : '');
  }
  function titreDe(p) { return (/^«/.test(p.t) ? 'Vrai ou faux ? ' : '') + (p.t || p.h || COURS[p.c][2]); }
  function surligner(p, s, formes, d) {
    if (d && s.indexOf(d) === 0) { p.appendChild(el('strong', '', d)); s = s.slice(d.length); }
    s.split(/([\p{L}\p{N}]+)/u).forEach(function (m, i) {
      if (i % 2 && m.length > 2 && formes[racine(plat(m))]) p.appendChild(el('mark', '', m));
      else p.appendChild(document.createTextNode(m));
    });
  }
  function suivre(e, d) { try { if (window.nbTrack) window.nbTrack(e, d); } catch (x) {} }

  function creer(hote, plein) {
    var R = hote.attachShadow({ mode: 'open' }), st = el('style', '', CSS), z = el('div', 'z');
    R.appendChild(st); R.appendChild(z);
    if (plein) z.style.height = '100%';
    var boite = el('div', 'boite ' + (plein ? 'page' : 'flot')), fab;
    boite.setAttribute('role', plein ? 'region' : 'dialog'); boite.setAttribute('aria-label', 'Assistant NBProf');
    var tete = el('div', 'tete'), td = el('div'), statut = el('span', 'etat', 'Recherche dans les cours');
    td.appendChild(el('b', '', 'Assistant NBProf')); td.appendChild(statut); tete.appendChild(td);
    var fil = el('div', 'fil'); fil.setAttribute('aria-live', 'polite');
    var f = el('form', 'saisie'), ta = el('textarea'), go = el('button', 'go', 'Chercher');
    ta.rows = 1; ta.placeholder = 'Votre question sur les cours'; ta.setAttribute('aria-label', 'Votre question sur les cours'); ta.maxLength = 300; ta.enterKeyHint = 'search';
    f.appendChild(ta); f.appendChild(go); go.type = 'submit'; go.disabled = true;
    boite.appendChild(tete); boite.appendChild(fil); boite.appendChild(f); z.appendChild(boite);

    /* accueil */
    var acc = el('div', 'r'), ai = el('p', 'intro', 'Posez une question : je cherche le passage exact dans les cours AMSO et les articles du site, et je vous y conduis.');
    acc.appendChild(ai);
    var barre = el('div', 'barre'), bi = el('i'); barre.appendChild(bi); acc.appendChild(barre);
    fil.appendChild(acc);

    function majEtat() {
      var off = navigator.onLine === false;
      statut.className = 'etat' + (etat.horsLigne ? ' ok' : '');
      statut.textContent = etat.horsLigne ? (off ? 'Hors connexion : vos cours sont enregistrés' : 'Prêt, même sans internet')
        : (M ? etat.pages + ' pages de cours consultables' : 'Recherche dans les cours');
    }
    var lance = false;
    function demarrer() {
      if (lance) return; lance = true;
      charger(function (n, t) {
        bi.style.width = (n / t * 100) + '%'; statut.textContent = 'Enregistrement des cours : ' + n + ' sur ' + t;
      }).then(function () {
        barre.remove(); go.disabled = !ta.value.trim(); majEtat();
        var ex = el('div', 'ex');
        EXEMPLES.forEach(function (q) { var b = el('button', 'b', q); b.type = 'button'; b.onclick = function () { demander(q); }; ex.appendChild(b); });
        acc.appendChild(ex);
        var q = plein && new URLSearchParams(location.search).get('q'); if (q) demander(q.slice(0, 300));
      }).catch(function () {
        lance = false; bi.style.width = 0; statut.textContent = 'Cours non enregistrés';
        ai.textContent = 'Les cours ne sont pas encore enregistrés sur cet appareil. Connectez-vous à internet une première fois, puis réessayez.';
        if (!acc.querySelector('.b')) { var b = el('button', 'b p', 'Réessayer'); b.type = 'button'; b.onclick = function () { b.remove(); demarrer(); }; acc.appendChild(b); }
      });
    }
    window.addEventListener('online', majEtat); window.addEventListener('offline', majEtat);

    function lien(p) {
      var a = el('a', 'lien'); a.href = lienPassage(p); brancher(a, p);
      a.appendChild(el('small', '', COURS[p.c][1] + ' · ' + COURS[p.c][2])); a.appendChild(document.createTextNode(titreDe(p)));
      return a;
    }
    function brancher(a, p) {
      a.addEventListener('click', function (ev) {
        suivre('assistant_ouvrir_cours', { cours: COURS[p.c][1] });
        if (COURS[p.c][0] !== ICI || plein) return;
        var titre = (p.t || p.h), cible = [].slice.call(document.querySelectorAll('h2,h3,.card-title')).filter(function (h) {
          return plat(h.textContent).replace(/[^a-z0-9]/g, '').indexOf(plat(titre).replace(/[^a-z0-9]/g, '')) > -1;
        })[0] || document.getElementById(p.a);
        if (!cible || !cible.getClientRects().length) return;
        ev.preventDefault(); fermer(); cible.scrollIntoView({ block: 'center' });
      });
    }
    function rendu(boite, r, idx, formes) {
      idx.forEach(function (i) {
        var u = r.d.p.u[i], p;
        if (u.k === 'q') { p = el('p'); surligner(p, u.x, formes); boite.appendChild(p); return; }
        p = el('p', u.k === 't' ? 'st' : (u.k === 'l' || u.k === 'r' ? 'li' : ''));
        surligner(p, u.x, u.k === 't' ? {} : formes, u.d); boite.appendChild(p);
      });
    }
    function demander(q) {
      q = q.trim(); if (!q || !M) return;
      ta.value = ''; go.disabled = true;
      var ex = acc.querySelector('.ex'); if (ex) ex.remove();
      var bulle = el('div', 'q', q); fil.appendChild(bulle);
      var r = el('div', 'r'); fil.appendChild(r);
      function dire(t) { r.appendChild(el('p', 'intro', t)); }
      function fin() { fil.scrollTop = bulle.offsetTop - fil.offsetTop - 12; if (plein || matchMedia('(min-width:561px)').matches) ta.focus(); else ta.blur(); }
      var exp = expandQuery(q);
      var arSeul = /[\u0600-\u06ff]/.test(q) && !/[a-z]{3}/i.test(q);
      if (arSeul && !exp.notion) {
        var ar = el('p', 'intro', 'الدروس مكتوبة بالفرنسية. اكتب سؤالك أو الكلمة المفتاح بالفرنسية من فضلك.'); ar.dir = 'rtl'; ar.lang = 'ar'; r.appendChild(ar);
        return fin();
      }
      var s = chercher(exp.notion ? exp.query : q);
      if (exp.notion && !arSeul && (!s.res.length || (!s.sur && exp.query !== q))) {
        var sOrig = chercher(q);
        if (sOrig.sur || (!s.sur && sOrig.res.length > s.res.length) || !s.res.length) { s = sOrig; exp.notion = null; }
      }
      if (exp.notion && s.res.length) {
        var note = el('p', 'intro', arSeul ? ('بحثتُ في الدروس عن: « ' + exp.query + ' »') : ('Recherche élargie avec : « ' + exp.query + ' »'));
        if (arSeul) { note.dir = 'rtl'; note.lang = 'ar'; }
        r.appendChild(note);
      }
      if (!s.termes.length) {
        dire(/merci/i.test(q) ? 'Avec plaisir. Bonne révision !' : 'Écrivez une notion ou une question précise, par exemple « matrice d’Ansoff » ou « à quoi sert un KRI ? ».');
        return fin();
      }
      var formes = {}; s.termes.forEach(function (t) { for (var k in t.formes) if (M.df[k]) formes[k] = 1; });
      suivre('assistant_question', { reponse_trouvee: s.sur ? 'oui' : 'non', cours: s.sur ? COURS[s.res[0].d.p.c][1] : '' });
      if (!s.sur) {
        dire('Je n’ai pas trouvé de réponse à cette question dans les cours.');
        var proches = s.res.filter(function (x) { return x.c > 0.3; }).slice(0, 3);
        if (proches.length) { r.appendChild(el('p', 'aussi', 'Passages contenant certains de vos mots')); proches.forEach(function (x) { r.appendChild(lien(x.d.p)); }); }
        return fin();
      }
      var x = s.res[0], p = x.d.p, idx = extrait(x, s.compare, s.liste), c = el('div', 'carte'), corps = el('div');
      c.appendChild(el('p', 'mod', COURS[p.c][1] + ' · ' + COURS[p.c][2]));
      c.appendChild(el('h3', '', titreDe(p))); c.appendChild(corps); rendu(corps, x, idx, formes);
      var act = el('div', 'act'), a = el('a', 'b p', 'Ouvrir dans le cours'); a.href = lienPassage(p); brancher(a, p); act.appendChild(a);
      if (idx.length < p.u.length) {
        var tout = el('button', 'b', 'Tout le passage'); tout.type = 'button';
        tout.onclick = function () { corps.textContent = ''; rendu(corps, x, p.u.map(function (_, i) { return i; }), formes); tout.remove(); }; act.appendChild(tout);
      }
      if (COURS[p.c][3]) { var qz = el('a', 'b', 'Quiz du module'); qz.href = RACINE + 'quiz.html?m=' + COURS[p.c][3]; act.appendChild(qz); }
      c.appendChild(act); r.appendChild(c);
      var vus = {}, autresQ = 0; vus[p.t + p.h] = 1;
      var autres = s.res.slice(1).filter(function (y) {
        var k = y.d.p.t + y.d.p.h; if (vus[k] || (y.d.p.q && x.d.p.q && autresQ++ > 0) || y.c < 0.6 || y.s < x.s * 0.35) return false; vus[k] = 1; return true;
      }).slice(0, 3);
      if (autres.length) { r.appendChild(el('p', 'aussi', 'À voir aussi')); autres.forEach(function (y) { r.appendChild(lien(y.d.p)); }); }
      fin();
    }
    f.addEventListener('submit', function (e) { e.preventDefault(); demander(ta.value); });
    ta.addEventListener('input', function () { go.disabled = !M || !ta.value.trim(); });
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); demander(ta.value); } });

    function ouvrirBoite() { boite.hidden = false; fab.hidden = true; fab.setAttribute('aria-expanded', 'true'); demarrer(); ta.focus(); suivre('assistant_ouvert', {}); }
    function fermer() { if (plein) return; boite.hidden = true; fab.hidden = false; fab.setAttribute('aria-expanded', 'false'); fab.focus({ preventScroll: true }); }
    if (plein) demarrer();
    else {
      fab = el('button', 'fab'); fab.type = 'button'; fab.setAttribute('aria-haspopup', 'dialog');
      fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>';
      fab.appendChild(document.createTextNode('Chercher dans les cours')); z.appendChild(fab);
      boite.hidden = true; fab.onclick = ouvrirBoite;
      var x = el('button', 'x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Fermer l’assistant'); x.onclick = fermer; tete.appendChild(x);
      boite.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermer(); });
    }
    return { demander: demander };
  }

  window.NBProfAssistant = { chercher: function (q) { return charger().then(function () { var s = chercher(q); s.extrait = s.res[0] ? extrait(s.res[0], s.compare, s.liste) : []; return s; }); }, cours: COURS };

  function installer() {
    var page = document.getElementById('nbprof-assistant');
    if (page) { creer(page, true); return; }
    if (SANS_BOUTON.test(location.pathname)) return;
    var h = el('div'); h.id = 'nbprof-assistant-flottant'; h.setAttribute('lang', 'fr'); h.setAttribute('dir', 'ltr');
    document.body.appendChild(h); creer(h, false);
    var imp = el('style', '', '@media print{#nbprof-assistant-flottant{display:none}}'); document.head.appendChild(imp);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installer); else installer();
})();
