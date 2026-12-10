'use strict';

/* =====================================================
   Catalogue : domaines et habitudes proposées
   h = heures par fois, w = fois par semaine
   ===================================================== */

const CAT = {
  etudes:  { name: `Études`,  habits: [{ n: `Session de travail focus`, h: 1, w: 5 }, { n: `Révision légère`, h: .5, w: 4 }, { n: `Devoirs et rendus`, h: 1, w: 3 }] },
  sport:   { name: `Sport`,   habits: [{ n: `Marche ou activité douce`, h: .5, w: 4 }, { n: `Séance de sport`, h: 1, w: 2 }, { n: `Étirements ou yoga`, h: .25, w: 4 }] },
  sommeil: { name: `Sommeil`, habits: [{ n: `Nuit de sommeil`, h: 8, w: 7 }, { n: `Sieste`, h: .5, w: 3 }] },
  social:  { name: `Social`,  habits: [{ n: `Voir des proches`, h: 2, w: 2 }, { n: `Appeler quelqu'un`, h: .5, w: 2 }, { n: `Sortie entre amis`, h: 3, w: 1 }] },
  repos:   { name: `Repos`,   habits: [{ n: `Pause sans écran`, h: .5, w: 5 }, { n: `Soirée tranquille`, h: 2, w: 2 }, { n: `Lecture ou musique`, h: 1, w: 3 }] },
  projets: { name: `Projets`, habits: [{ n: `Avancer sur mon projet`, h: 1.5, w: 3 }, { n: `Explorer, créer`, h: .5, w: 3 }, { n: `Apprendre une compétence`, h: 1, w: 2 }] },
  ecrans:  { name: `Écrans`,  habits: [{ n: `Réseaux sociaux`, h: 1, w: 7 }, { n: `Séries ou vidéos`, h: 1, w: 4 }, { n: `Jeux vidéo`, h: 1.5, w: 3 }] },
  obligations: { name: `Obligations`, habits: [{ n: `Préparer à manger`, h: .5, w: 5 }, { n: `Ménage et rangement`, h: .5, w: 3 }, { n: `Courses`, h: .75, w: 2 }, { n: `Papiers et administratif`, h: .5, w: 1 }] },
};
// Écrans et obligations : la mesure est un plafond. En faire moins n'est jamais un manque.
const CEIL = ['ecrans', 'obligations'];
const ORDER = Object.keys(CAT);

// Pour un·e jeune actif·ve, « Études » devient « Travail »
const WORK = { label: `Travail`, names: { 'Session de travail focus': `Travail concentré`, 'Révision légère': `Apprendre un peu` } };

const DOMAIN_PICKS = [
  ['etudes', `Études ou travail`, `Apprendre, avancer, produire`],
  ['sport', `Sport`, `Bouger, se dépenser`],
  ['sommeil', `Sommeil`, `Des nuits qui tiennent`],
  ['social', `Social`, `Les gens qui comptent`],
  ['repos', `Repos`, `Souffler, déconnecter`],
  ['projets', `Projets perso`, `Ce qui est à toi`],
];

const STATUS = [
  ['etudiant', `Étudiant·e`, `Cours, examens, rythme scolaire`],
  ['apprenti', `Apprenti·e`, `Entre école et entreprise`],
  ['actif', `Jeune actif·ve`, `Travail, horaires, vie à côté`],
];

const RHYTHMS = [
  ['calme', `Calme`, `Peu de pression en ce moment`],
  ['normal', `Normal`, `Une semaine ordinaire`],
  ['charge', `Chargé`, `Examens, rush, période dense`],
];

// Le rythme déplace la mesure, il ne la juge pas.
const RHYTHM_K = {
  calme:  { sport: 1.2, projets: 1.2, social: 1.2 },
  normal: {},
  charge: { etudes: 1.3, sport: .7, social: .7, projets: .5 },
};

/* =====================================================
   État
   ===================================================== */

const KEY = 'metron.v2';
const PREVIEW = new URLSearchParams(location.search).get('screen');   // aperçu pour le labo : ne rien lire ni écrire
const DAY = 864e5;
const EASE = t => 1 - Math.pow(1 - t, 4);


function emptyDraft() { return { status: null, domains: [], habits: [], touched: [], rhythm: 'normal', neuro: [] }; }

// On arrive directement sur un tableau de bord déjà rempli : une habitude par domaine.
function starter() {
  return {
    profile: { starter: true, status: null, domains: ORDER.slice() },
    habits: ORDER.map(id => { const t = CAT[id].habits[0]; return { id: uid(), domain: id, name: t.n, h: t.h, w: t.w }; }),
    logs: [], rhythm: 'normal', labels: {}, start: Date.now(),
  };
}
let firstOpen = true;                    // vrai tant que rien n'a jamais été enregistré
function load() {
  if (PREVIEW) return starter();
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.profile) { firstOpen = false; return s; } } catch (e) {}
  return starter();
}
function save() { if (PREVIEW) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

const $ = s => document.querySelector(s);

/* =====================================================
   Accessibilité : la base est toujours là (formes + noms en plus des couleurs, contrastes, focus visible),
   et le mode accessibilité va plus loin : texte plus grand, contraste renforcé, moins d'animations, noms partout
   ===================================================== */
const A11Y_DEFAULT = { text: 0, contrast: false, motion: false, labels: false };
const a11y = () => Object.assign({}, A11Y_DEFAULT, S.a11y || {});
const reduced = () => a11y().motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
function applyA11y() {
  const a = a11y(), r = document.documentElement;
  r.dataset.text = String(a.text); r.dataset.contrast = a.contrast ? 'high' : 'normal';
  r.dataset.motion = a.motion ? 'off' : 'on'; r.dataset.labels = a.labels ? 'on' : 'off';
  r.style.setProperty('--z', [1, 1.14, 1.3][a.text] || 1);
}
const uid = () => Math.random().toString(36).slice(2, 9);
const dayKey = d => new Date(d).toLocaleDateString('sv-SE');
const today = () => dayKey(Date.now());
const dname = id => S.labels[id] || CAT[id].name;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = h => (Math.round(h * 100) / 100).toString().replace('.', ',');
// Chrono : affichage mm:ss ou h:mm:ss
const fmtClock = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
const CHRONO_PLAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>`;
const CHRONO_STOP = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/></svg>`;
const fmtDur = h => h < 1 ? `${Math.round(h * 60)} min` : (h % 1 === 0 ? `${h} h` : `${Math.floor(h)} h ${Math.round((h % 1) * 60)}`);

let S = load();                         // données persistées
let ui = { onboarding: firstOpen, obMin: 0, animCurve: true, filter: 'all', show: 'all', day: dayKey(Date.now()), period: 7, periodOpen: false, step: 0, dir: 'fwd', sheet: null, draft: emptyDraft() };

/* =====================================================
   Génération automatique des habitudes
   ===================================================== */

// Ses habitudes actuelles deviennent son tracker. Un domaine important
// sans aucune habitude cochée reçoit une première habitude douce.
function generate(d) {
  const work = d.status === 'actif';
  const mk = (id, t) => ({ id: uid(), domain: id, name: (work && WORK.names[t.n]) || t.n, h: t.h, w: t.w });
  const habits = [], added = [];
  const inc = includedHabits(d);
  ORDER.forEach(id => {
    const picked = CAT[id].habits.filter((t, i) => inc.includes(`${id}:${i}`));
    if (picked.length) picked.forEach(t => habits.push(mk(id, t)));
    else if (d.domains.includes(id)) { habits.push(mk(id, CAT[id].habits[0])); added.push(id); }
  });
  return { habits, added };
}

/* =====================================================
   Mesure : un seul langage (0–.4 dessous, .4–.7 dans la mesure, .7–1 dessus)
   ===================================================== */

const pos = (v, t) =>
  v < t.min ? .4 * (v / t.min)
  : v <= t.max ? .4 + .3 * (v - t.min) / (t.max - t.min)
  : Math.min(1, .7 + .3 * (v - t.max) / (t.max * .5));

const WORDS = { obs: `en observation`, low2: `un coup de pouce ?`, low: `tu peux y revenir`, in: `dans ta mesure`, high: `tu peux lever le pied` };
const FOCUS_TITLE = { low: n => `${n} : tu peux y revenir`, low2: n => `${n} : un coup de pouce ?`, high: n => `${n} : tu peux lever le pied` };
const COLORS = { obs: 'var(--muted)', low2: 'var(--low)', low: 'var(--low)', in: 'var(--band-ink)', high: 'var(--high)' };

/* ---------- Identité : le poussin, le ö, le mot ---------- */
// Le « ö » : deux points bruns en quart de disque. Le visage : un ovale jaune et un bec doré.
const CHAR = `<svg class="char" viewBox="30 60 640 540" aria-hidden="true">
  <ellipse class="face" cx="350" cy="330" rx="315" ry="262" fill="var(--brand-yellow)"/>
  <path class="eye" d="M105 124Q105 102 127 102H245V127A140 140 0 0 1 105 267Z" fill="var(--brand-brown)"/>
  <path class="eye" d="M601 124Q601 102 579 102H461V127A140 140 0 0 0 601 267Z" fill="var(--brand-brown)"/>
  <path class="beak" d="M245 280Q353 180 462 280Q353 378 245 280Z" fill="var(--brand-gold)"/>
</svg>`;
const TILE = `<svg class="tile" viewBox="0 0 100 100" aria-hidden="true">
  <rect width="100" height="100" rx="26" fill="var(--brand-blue)"/>
  <g transform="translate(50 52) scale(.125) translate(-350 -330)">
    <ellipse class="face" cx="350" cy="330" rx="315" ry="262" fill="var(--brand-yellow)"/>
    <path class="eye" d="M105 124Q105 102 127 102H245V127A140 140 0 0 1 105 267Z" fill="var(--brand-brown)"/>
    <path class="eye" d="M601 124Q601 102 579 102H461V127A140 140 0 0 0 601 267Z" fill="var(--brand-brown)"/>
    <path class="beak" d="M245 280Q353 180 462 280Q353 378 245 280Z" fill="var(--brand-gold)"/>
  </g></svg>`;
const WORD = `<span class="word">Metr<span class="uml">o</span>n</span>`;

function daysActive(at = Date.now()) {
  const a = new Date(S.start); a.setHours(0, 0, 0, 0);
  const b = new Date(at); b.setHours(0, 0, 0, 0);
  return Math.round((b - a) / DAY) + 1;
}
const inWindow = (day, n = 7, at = Date.now()) => day >= dayKey(at - (n - 1) * DAY) && day <= dayKey(at);

// Mesure à une date donnée, sur une fenêtre glissante de n jours
function measure(at = Date.now(), n = ui.period) {
  const da = daysActive(at);
  const factor = Math.min(1, da / n);
  const k = RHYTHM_K[S.rhythm] || {};
  const doms = ORDER.filter(id => S.habits.some(h => h.domain === id));
  return doms.map(id => {
    const planned = S.habits.filter(h => h.domain === id).reduce((a, h) => a + h.h * h.w, 0) * (k[id] || 1) * (n / 7) * factor;
    const v = S.logs.filter(l => l.domain === id && inWindow(l.day, n, at)).reduce((a, l) => a + l.h, 0);
    const t = neuroWide() ? { min: planned * .7, max: planned * 1.3 } : { min: planned * .8, max: planned * 1.2 };
    if (CEIL.includes(id)) t.min = 0;            // plafond : de 0 jusqu'au haut de la mesure
    let s;
    if (v < t.min) s = v < t.min * .6 ? 'low2' : 'low';
    else s = v > t.max ? 'high' : 'in';
    if (da < 4) s = 'obs';                       // premiers jours : on observe
    else if (da < n && s === 'high') s = 'in';   // en avance : pas un défaut
    if (ui.fakeStatus && ui.fakeStatus[id]) { s = ui.fakeStatus[id]; return { id, name: dname(id), v, t, p: s === 'high' ? .92 : .55, s }; }
    return { id, name: dname(id), v, t, p: pos(v, t), s };
  });
}

// Courbe d'évolution : pour chaque jour de la période, où en était chaque domaine
// sur la semaine glissante qui se terminait ce jour-là.
function history() {
  const span = ui.period, pts = [];
  for (let i = span - 1; i >= 0; i--) {
    const at = Date.now() - i * DAY;
    if (daysActive(at) < 1) { pts.push(null); continue; }   // avant ton premier jour
    pts.push({ at, m: measure(at, 7) });
  }
  return pts;
}

function headline(m) {
  if (daysActive() < 4) return [``, ``];            // premiers jours : aucun message, on observe en silence
  const inN = m.filter(x => x.s === 'in').length;
  if (inN === m.length) return [`Tu es dans ta mesure.`, `Rien à corriger. Continue sans en faire plus.`];
  const off = m.filter(x => x.s !== 'in').map(x => x.name.toLowerCase()).slice(0, 3).join(`, `);
  return [`${inN} domaine${inN > 1 ? 's' : ''} sur ${m.length} dans ta mesure.`, `À regarder si tu en as envie : ${off}.`];
}

/* =====================================================
   Rendu général
   ===================================================== */

// Texte lisible sur une couleur : blanc ou brun foncé, selon le meilleur contraste
function onColor(cssVar) {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim();
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return '#FFFDF2';
  const lum = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
  const white = 1.05 / (lum + .05), brown = (lum + .05) / .0647;          // contraste avec blanc #FFFDF2, avec brun #2B1D17
  return white >= 4.5 || white >= brown ? '#FFFDF2' : '#2B1D17';        // le blanc s'il est assez lisible, sinon le plus lisible des deux
}

// Sur un domaine, tout l'écran prend sa couleur : --accent (vive) et --accent-on (texte dessus)
function applyFocusTheme(phone) {
  const f = ui.filter;
  if (!ui.onboarding && f !== 'all' && (ui.tab || 'today') === 'today') {   // la couleur du domaine seulement sur le journal
    phone.classList.add('focused');
    phone.style.setProperty('--accent', `var(--dom-${f}-focus)`);
    phone.style.setProperty('--accent-on', onColor(`--dom-${f}-focus`));
  } else {
    phone.classList.remove('focused');
    phone.style.removeProperty('--accent'); phone.style.removeProperty('--accent-on');
  }
}

function render() {
  applyA11y();
  const screen = $('#screen');
  const phone = $('#phone');
  applyFocusTheme(phone);
  document.body.classList.toggle('onboarding', !!ui.onboarding);
  renderIsland();
  renderTabbar();
  if (ui.onboarding) {
    const bg = ui.generating ? GEN_COLOR : OB_COLORS[ui.step];
    phone.classList.add('ob-mode');
    phone.classList.remove('dark-ob');
    const key = ui.generating ? 'gen' : OB_KEYS[ui.step];                  // chaque page a ses couleurs : fond, texte, opacité
    phone.style.setProperty('--obbg', bg);
    phone.style.setProperty('--obink', `var(--ob-${key}-ink)`);
    phone.style.setProperty('--obop', `var(--ob-${key}-op)`);
    screen.innerHTML = ui.generating ? viewGenerating() : viewOnboarding();
    return;
  }
  phone.classList.remove('ob-mode', 'dark-ob');
  phone.style.removeProperty('--obbg'); phone.style.removeProperty('--obink'); phone.style.removeProperty('--obop');
  const st = screen.scrollTop;
  screen.innerHTML = `<div class="pad ${ui.noAnim ? '' : 'rise'}">${viewDashboard()}</div>`;
  screen.scrollTop = st;
  // La pastille du domaine choisi reste visible dans sa ligne
  const pk = $('.dom-pick'), ch = pk && pk.querySelector('[aria-pressed="true"]'); if (ch) pk.scrollLeft = Math.max(0, ch.offsetLeft - 24);
  // Une carte demandée (démo, lien) : on descend jusqu'à elle
  if (ui.slideName) { const el = document.querySelector(`[data-card="${ui.slideName}"]`); ui.slideName = null; if (el) requestAnimationFrame(() => el.scrollIntoView({ block: 'start' })); }
  ui.noAnim = false; ui.animCurve = false;
  drawRadar(measure());
  updateIcon();
  if (ui.sheet === 'tracker') renderSheet();
}

/* ---------- Barre du bas : Aujourd'hui · Équilibre · Réglages ---------- */
const TAB_ICONS = {
  today: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/></svg>`,
  balance: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8.5 6.2-3.2 10H6.7l-3.2-10z"/><path d="M12 8l4 3-1.5 4.5h-5L8 11z"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>`,
};
function renderTabbar() {
  const bar = $('#tabbar');
  bar.hidden = !!ui.onboarding || isNight();
  if (bar.hidden) return;
  const tab = ui.tab || 'today';
  bar.setAttribute('aria-label', 'Navigation');
  bar.innerHTML = [['today', `Aujourd'hui`, 'tab'], ['balance', `Équilibre`, 'tab'], ['settings', `Réglages`, 'tab']].map(([id, n, act]) =>
    `<button data-act="${act}" data-v="${id}"${act === 'tab' ? ` aria-current="${tab === id}"` : ``}>${TAB_ICONS[id]}<span>${n}</span></button>`).join('');
}
// Assez de recul pour la vue sur 30 jours ?
const fullMonth = () => daysActive() >= 30;

/* ---------- Onboarding : trois pages plein écran ---------- */

// Question facultative : élargit la mesure (repères moins serrés). « non » exclut les autres.
const NEURO = [['tdah', `TDAH`], ['tsa', `TSA`], ['dys', `Dys`], ['autre', `Autre`], ['non', `Je préfère ne pas répondre`]];
const neuroWide = () => (S.profile?.neuro || []).some(x => x !== 'non');
const STEPS = 6;                                   // 0 bienvenue · 1 explication · 2 statut · 3 domaines · 4 rythme · 5 habitudes
const OB_KEYS = ['1', '2', '3', '4', 'r', '5'];     // la page de chaque étape dans les couleurs (--ob-1 … --ob-r … --ob-5)
const OB_COLORS = OB_KEYS.map(k => `var(--ob-${k})`);
const GEN_COLOR = 'var(--ob-gen)';

// Habitudes suggérées : la première de chaque domaine choisi, tant qu'on n'y a pas touché.
// Elles s'affichent à mi-chemin entre « non choisi » et « choisi » ; un tap les confirme, un second tap les retire.
// Dès qu'une habitude du domaine est choisie, la suggestion de ce domaine disparaît : c'est plus clair.
const sugKeys = d => d.domains.filter(id => !d.habits.some(k => k.startsWith(id + ':'))).map(id => `${id}:0`).filter(k => !d.touched.includes(k));
const includedHabits = d => [...new Set([...d.habits, ...sugKeys(d)])];

/* ---------- Le poussin de l'accueil : il évolue avec tes réponses ---------- */
const STATUS_ACC = { etudiant: 'toque', apprenti: 'chantier', actif: 'lunettes' };
const RHYTHM_LOOK = { calme: { acc: 'the', mood: 'closed', dur: '3.4s' }, normal: { acc: 'none', mood: 'open', dur: '2s' }, charge: { acc: 'livre', mood: 'wide', dur: '.9s' } };
// Toi en poussin : l'accessoire de ton statut, l'humeur de ton rythme
function buddyOpts(status, rhythm) {
  const r = RHYTHM_LOOK[rhythm] || RHYTHM_LOOK.normal;
  return { acc: status && STATUS_ACC[status] ? [STATUS_ACC[status]] : [], mood: status ? r.mood : 'open' };
}
function viewBuddy(d) {
  // Des badges : un petit poussin par domaine choisi, dès qu'on le touche (aux habitudes : les domaines où il y en a)
  const doms = ui.step >= 5 ? [...new Set(includedHabits(d).map(k => k.split(':')[0]))] : d.domains;
  const badges = ui.step >= 3 ? `<span class="ob-badges" aria-hidden="true">${ORDER.filter(id => doms.includes(id)).map(id => `<i title="${esc(CAT[id].name)}">${miniChick({ acc: [DOM_ACC[id]], pal: id })}</i>`).join('')}</span>` : ``;
  const tip = ui.step === 2 && !ui.buddyTipDone ? `<span class="ob-tip" role="note">C’est toi. Il change avec tes réponses.</span>` : ``;
  if (ui.step > 2) ui.buddyTipDone = true;
  return `<span class="ob-buddy" style="--bd:${(RHYTHM_LOOK[d.rhythm] || RHYTHM_LOOK.normal).dur}" aria-hidden="true"><i>${chick({ ...buddyOpts(d.status, ui.step >= 4 ? d.rhythm : 'normal'), look: [0, 0], deco: true })}</i>${badges}${tip}</span>`;
}
// Une mascotte dans chaque choix, qui fait son geste
const pillChick = (o, dur = '2.2s') => `<span class="pm" style="--bd:${dur}" aria-hidden="true">${chick({ look: [0, 0], deco: true, ...o })}</span>`;

function viewOnboarding() {
  const d = ui.draft, i = ui.step;
  const lab = id => (d.status === 'actif' && id === 'etudes') ? WORK.label : CAT[id].name;
  const picked = includedHabits(d), sugN = sugKeys(d).length;
  const defs = [
    {
      q: `Bienvenue sur ${WORD}.`, sub: `Une app pour trouver ta juste mesure, pas pour faire plus.`,
      body: `<div class="hero-mark">${CHAR}</div>`,
      ok: true, cta: `Découvrir`, skip: true,
    },
    {
      q: `Comment ça marche ?`, sub: `Trois gestes, et c'est tout.`,
      body: `<ol class="how"><span class="hop" aria-hidden="true">${chick({ mood: 'happy', look: [0, 0], deco: true })}</span>
        <li><span>1</span><div><b>Tu te racontes en 3 questions</b><small>Ce qui compte pour toi, puis ce que tu fais vraiment au quotidien.</small></div></li>
        <li><span>2</span><div><b>Metrön compose ton tracker</b><small>Tes habitudes, rangées par domaine de vie. Tu peux tout modifier.</small></div></li>
        <li><span>3</span><div><b>Tu coches, tu vois ton équilibre</b><small>Pas de score, pas d'échec : seulement si tu es dans ta mesure.</small></div></li>
      </ol>`,
      ok: true, cta: `C'est parti`,
    },
    {
      q: `Qu'est-ce que tu fais dans la vie ?`, sub: `Pour parler ta langue, pas celle d'un formulaire.`,
      body: `<div class="big">${STATUS.map(([id, n, s]) =>
        `<button class="pill with-pm" data-act="pick-status" data-v="${id}" aria-pressed="${d.status === id}"><b>${n}</b><small>${s}</small>${pillChick({ acc: [STATUS_ACC[id]] })}</button>`).join('')}</div>`,
      ok: !!d.status,
    },
    {
      q: `Qu'est-ce qui compte pour toi ?`, sub: `Ce que tu aimes, sur le long terme. Choisis au moins 3 domaines.`,
      body: `<div class="big two">${DOMAIN_PICKS.map(([id, n, s]) =>
        `<button class="pill chk with-pm" data-act="pick-domain" data-v="${id}" aria-pressed="${d.domains.includes(id)}"><b>${n}</b>${pillChick({ acc: [DOM_ACC[id]], pal: id })}</button>`).join('')}</div>`,
      ok: d.domains.length >= 3,
      count: `${d.domains.length} sélectionné${d.domains.length > 1 ? 's' : ''} sur 6`,
    },
    {
      q: `Et en ce moment ?`, sub: `Examens, rush ou semaine tranquille : ça règle ta mesure. Tu pourras le changer.`,
      body: `<div class="big">${RHYTHMS.map(([id, n, s]) =>
        `<button class="pill chk with-pm" data-act="pick-rhythm" data-v="${id}" aria-pressed="${d.rhythm === id}"><b>${n}</b><small>${s}</small>${pillChick({ acc: RHYTHM_LOOK[id].acc === 'none' ? [] : [RHYTHM_LOOK[id].acc], mood: RHYTHM_LOOK[id].mood }, RHYTHM_LOOK[id].dur)}</button>`).join('')}</div>
        <p class="grp">Ton fonctionnement <small>(facultatif)</small></p>
        <p class="neuro-note">Si tu as un TDAH, un TSA ou un trouble dys, ta mesure sera plus large. Ta réponse reste sur ton téléphone.</p>
        <div class="wrap">${NEURO.map(([id, n]) => `<button class="pill sm chk" data-act="pick-neuro" data-v="${id}" aria-pressed="${(d.neuro || []).includes(id)}">${n}</button>`).join('')}</div>`,
      ok: !!d.rhythm,
    },
    {
      q: `Et au quotidien, tu fais quoi ?`, sub: `Ce que tu fais déjà, même hors de tes priorités. Ce n’est pas une liste de choses à faire.`,
      body: [...ORDER.filter(id => d.domains.includes(id)), ...ORDER.filter(id => !d.domains.includes(id))].map((id, n) => `
        ${n === d.domains.length ? `<p class="grp grp-other">Autres domaines</p>` : ``}<p class="grp">${esc(lab(id))}</p>
        <div class="wrap">${CAT[id].habits.map((t, k) => {
          const key = `${id}:${k}`, on = d.habits.includes(key), sug = !on && sugKeys(d).includes(key);
          return `<button class="pill sm chk${sug ? ' sug' : ''}" data-act="pick-habit" data-v="${key}" aria-pressed="${on}" ${sug ? 'data-sug="1"' : ''}>${esc((d.status === 'actif' && WORK.names[t.n]) || t.n)}</button>`;
        }).join('')}</div>`).join(''),
      ok: picked.length > 0,
      count: picked.length ? `${picked.length} habitude${picked.length > 1 ? 's' : ''}${sugN ? ` · ${sugN} suggérée${sugN > 1 ? 's' : ''}` : ''} · tout est modifiable` : `Au moins une, même petite`,
    },
  ];
  const s = defs[i];
  return `
  <div class="ob">
    <div class="ob-top">
      <button class="back" data-act="back" ${i === 0 ? 'disabled' : ''} aria-label="Retour">‹</button>
      ${i >= 2 ? viewBuddy(d) : ``}
      <div class="bar"><i style="width:${((i + 1) / STEPS) * 100}%"></i></div>
    </div>
    <div class="ob-body ${ui.dir}">
      <h1 class="q">${s.q}</h1>
      <p class="q-sub">${s.sub}</p>
      ${s.body}
    </div>
    <div class="ob-foot">
      <p class="count">${s.count || ''}</p>
      <button class="cta" data-act="next" ${s.ok ? '' : 'disabled'}>${s.cta || (i === STEPS - 1 ? `Créer mon tracker` : `Continuer`)}</button>
      ${s.skip ? `<button class="skip" data-act="skip-ob">Passer, voir le tableau de bord</button>` : ``}
    </div>
  </div>`;
}

const GEN_LINES = [`Je lis ce que tu m'as dit…`, `Je range tes habitudes par domaine…`, `Je règle ta juste mesure…`, `Voilà.`];
function viewGenerating() {
  const d = ui.draft;
  return `<div class="gen"><div class="hero-mark thinking"><span class="bubbles" aria-hidden="true"><i></i><i></i><i></i></span>${chick({ ...buddyOpts(d.status, d.rhythm), mood: 'focus', look: [0, 0], deco: true })}</div><p id="gen-line">${GEN_LINES[0]}</p></div>`;
}
let genTimer = 0;
function startGenerating() {
  ui.generating = true; render();
  let i = 0;
  genTimer = setInterval(() => {
    i++;
    const el = $('#gen-line'); if (el && GEN_LINES[i]) el.textContent = GEN_LINES[i];
    if (i >= GEN_LINES.length) { clearInterval(genTimer); finishOnboarding(); }
  }, 750);
}
function finishOnboarding() {
  const d = ui.draft;
  const { habits, added } = generate(d);
  S = {
    profile: { status: d.status, domains: d.domains, neuro: d.neuro || [] },
    habits, logs: [], rhythm: d.rhythm || 'normal', start: Date.now(),
    labels: d.status === 'actif' ? { etudes: WORK.label } : {},
  };
  save();
  ui.animCurve = true; ui.generating = false; ui.onboarding = false; ui.filter = "all"; ui.day = today(); prevShape = []; prevMark = {};
  render();
  toast(added.length
    ? `Ton tracker est prêt. J'ai ajouté une première habitude pour ${added.map(dname).join(` et `).toLowerCase()}.`
    : `Ton tracker est prêt. Tu pourras tout modifier.`, 2200);
}

/* ---------- Tableau de bord ---------- */

function weekCount(hid) { return S.logs.filter(l => l.habit === hid && inWindow(l.day)).length; }
const doneOn = (hid, day) => S.logs.some(l => l.habit === hid && l.day === day);
const lastDays = () => Array.from({ length: 7 }, (_, i) => dayKey(Date.now() - (6 - i) * DAY));

const FILTER = `<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/></svg>`;
const PEN = `<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>`;
// Roue dentée dont le centre est occupé par deux petits yeux (les pupilles suivent le regard)
const GEAR = `<svg class="set-eyes" viewBox="0 0 24 24"><g class="sclera"><circle cx="10.3" cy="12" r="1.75"/><circle cx="13.7" cy="12" r="1.75"/></g><g class="pupils"><circle class="pupil" cx="10.3" cy="12" r=".85"/><circle class="pupil" cx="13.7" cy="12" r=".85"/></g><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;

/* ---------- Courbe d'évolution ---------- */

function viewCurve() {
  const pts = history(), span = pts.length;
  const W = 320, H = 170, L = 8, R = 8, T = 10, B = 26, iw = W - L - R, ih = H - T - B;
  const x = i => L + (span === 1 ? 0 : i / (span - 1)) * iw;
  const y = p => T + (1 - p) * ih;
  const f = n => n.toFixed(1);
  const only = ui.filter !== 'all' ? ui.filter : null;

  // Une série = suite de positions (null avant ton premier jour)
  const mean = pt => pt.m.reduce((a, d) => a + d.p, 0) / pt.m.length;
  const dom = id => pts.map(pt => { const d = pt && pt.m.find(z => z.id === id); return d ? d.p : null; });
  const global = pts.map(pt => pt ? mean(pt) : null);
  const ids = ORDER.filter(id => S.habits.some(h => h.domain === id));

  const path = (s, cls, style = '') => {
    let d = '', prev = null;
    s.forEach((p, i) => {
      if (p == null) { prev = null; return; }
      if (prev == null) d += `M${f(x(i))} ${f(y(p))}`;
      else { const mx = (x(prev.i) + x(i)) / 2; d += `C${f(mx)} ${f(y(prev.p))} ${f(mx)} ${f(y(p))} ${f(x(i))} ${f(y(p))}`; }
      prev = { i, p };
    });
    return d ? `<path class="${cls}${ui.animCurve ? ' draw' : ''}" pathLength="1" style="${style}" d="${d}"/>` : ``;
  };
  const lastDot = (s, fill) => { const i = s.map(v => v != null).lastIndexOf(true); return i < 0 ? `` : `<circle class="c-dot" cx="${f(x(i))}" cy="${f(y(s[i]))}" r="${only ? 6 : 4.5}" style="fill:${fill}"/>`; };
  const nowM = measure(), balancedNow = nowM.length > 0 && nowM.every(z => z.s === 'in');       // tout est dans la mesure : turquoise
  const mainColor = only ? `var(--dom-${only}-focus)` : balancedNow ? 'var(--dom-balance)' : 'currentColor';

  const main = only ? dom(only) : global;
  const fmtD = at => new Date(at).toLocaleDateString('fr-CH', { day: 'numeric', month: 'short' });
  const labels = [0, Math.floor((span - 1) / 2), span - 1].filter((v, i, a) => a.indexOf(v) === i)
    .map((i, k, a) => `<text x="${f(x(i))}" y="${H - 6}" text-anchor="${k === 0 ? 'start' : k === a.length - 1 ? 'end' : 'middle'}">${i === span - 1 ? `Auj.` : fmtD(Date.now() - (span - 1 - i) * DAY)}</text>`).join('');

  // Tendance : on se rapproche ou on s'éloigne de la juste mesure (centre = .55)
  const dist = pt => pt.m.reduce((a, d) => a + Math.abs(d.p - .55), 0) / pt.m.length;
  const real = pts.filter(Boolean);
  let note = `La courbe se dessine au fil des jours.`;
  if (real.length >= 4 && daysActive() >= 4) {
    const d = dist(real[real.length - 1]) - dist(real[0]);
    note = d < -.04 ? `Tu te rapproches de ta mesure.` : d > .04 ? `Tu t'éloignes un peu de ta mesure. Rien de grave.` : `Ton équilibre est stable.`;
  }

  return `<div class="card slide-card curve-card sl" ${slStyle('curve')}>
    <p class="chart-q">Évolution${only ? ` · ${esc(dname(only))}` : ``}</p>
    <h3 class="chart-say">${note}</h3>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution de ton équilibre sur ${span} jours">
      <rect class="c-band" x="${L}" y="${f(y(.7))}" width="${iw}" height="${f(y(.4) - y(.7))}" rx="8"/>
      <text class="c-tag" x="${W - L - 6}" y="${f(y(.55) + 3)}" text-anchor="end">ta mesure</text>
      ${path(main, 'c-main' + (only ? ' hot' : ''), `stroke:${mainColor}`)}${lastDot(main, mainColor)}
      ${labels}
    </svg>
    <p class="chart-how">La ligne, c'est toi jour après jour. Dans la bande jaune, tu es dans ta mesure.</p>
  </div>`;
}

/* ---------- Graphiques : un par aspect, à faire glisser ---------- */

const fmt1 = n => (Math.round(n * 10) / 10).toString().replace('.', ',');
const plural = n => n >= 2 ? 's' : '';

// Équilibre : où tu en es sur chaque domaine
function viewBalanceCard(m) {
  // Une barre par domaine : la bande jaune = ta mesure, le point = toi. Même échelle que partout (0,4–0,7 = dans la mesure).
  const inN = m.filter(z => z.s === 'in').length;
  return `<div class="card slide-card bal-card sl" ${slStyle('balance')}>
    <p class="chart-q">Ton équilibre</p>
    <h3 class="chart-say">${inN} domaine${plural(inN)} sur ${m.length} dans ta mesure</h3>
    <p class="bal-legend"><i class="bal-zone-key" aria-hidden="true"></i>ta mesure <i class="bal-dot-key" aria-hidden="true"></i>toi</p>
    <ul class="bal-rows">${m.map(z => `<li><button data-act="focus" data-v="${z.id}" aria-label="${esc(z.name)} : ${fmt1(z.v)} h, ${WORDS[z.s]}">
      <span class="bal-name"><i class="ddot sh-${z.id}" style="background:var(--dom-${z.id})" aria-hidden="true"></i>${esc(z.name)}</span>
      <span class="bal-track" aria-hidden="true"><i class="bal-zone"></i><i class="mark bal-dot" data-id="${z.id}" data-p="${z.p}" style="left:${(prevMark[z.id] ?? 0) * 100}%;background:var(--dom-${z.id}-focus)"></i></span>
    </button></li>`).join('')}</ul>
    <p class="chart-how">Le point, c'est toi. La bande jaune, c'est là où tu es bien. Touche un domaine pour le voir.</p></div>`;
}
// Régularité : combien d'habitudes cochées chaque jour
function viewRegularity() {
  const span = ui.period, startKey = dayKey(S.start);
  const days = Array.from({ length: span }, (_, i) => dayKey(Date.now() - (span - 1 - i) * DAY));
  const counts = days.map(d => d < startKey ? null : new Set(S.logs.filter(l => l.day === d).map(l => l.habit)).size);
  const real = counts.filter(c => c != null), active = real.filter(c => c > 0).length;
  const avg = real.length ? real.reduce((a, c) => a + c, 0) / real.length : 0;
  const planned = S.habits.reduce((a, h) => a + h.w, 0) / 7;
  const W = 320, H = 170, L = 8, R = 8, T = 14, B = 26, iw = W - L - R, ih = H - T - B;
  const max = Math.max(S.habits.length, ...real, 1), bw = iw / span;
  const y = v => T + (1 - v / max) * ih, f = n => n.toFixed(1);
  const bars = counts.map((c, i) => c == null ? `` :
    `<rect class="r-bar${c === 0 ? ' zero' : ''}" x="${f(L + i * bw + bw * .16)}" y="${f(y(c))}" width="${f(bw * .68)}" height="${f(Math.max(c === 0 ? 2.5 : 0, ih * c / max))}" rx="${f(Math.min(4, bw * .3))}"/>`).join('');
  const fmtD = at => new Date(at).toLocaleDateString('fr-CH', { day: 'numeric', month: 'short' });
  const note = real.length
    ? `${active} jour${plural(active)} actif${plural(active)} sur ${real.length}. En moyenne ${fmt1(avg)} habitude${plural(avg)} par jour, pour ${fmt1(planned)} prévue${plural(planned)}.`
    : `La régularité se dessine au fil des jours.`;
  return `<div class="card slide-card curve-card sl" ${slStyle('regular')}>
    <p class="chart-q">Régularité</p>
    <h3 class="chart-say">${real.length ? `Actif ${active} jour${plural(active)} sur ${real.length}` : `Ça se dessine au fil des jours`}</h3>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Habitudes cochées chaque jour sur ${span} jours">
      <line class="r-plan" x1="${L}" x2="${W - R}" y1="${f(y(planned))}" y2="${f(y(planned))}"/>
      <text class="c-tag" x="${W - R}" y="${f(y(planned) - 4)}" text-anchor="end">prévu</text>
      ${bars}
      <text x="${L}" y="${H - 6}" text-anchor="start">${fmtD(Date.now() - (span - 1) * DAY)}</text>
      <text x="${W - R}" y="${H - 6}" text-anchor="end">Auj.</text>
    </svg>
    <p class="chart-how">Une barre = un jour : plus elle est haute, plus tu as noté d'activités. La ligne = ce que tu avais prévu.</p>
  </div>`;
}

// Répartition : où va ton temps éveillé
function viewShare() {
  const n = ui.period;
  const ids = ORDER.filter(id => id !== 'sommeil' && S.habits.some(h => h.domain === id));
  const hrs = ids.map(id => S.logs.filter(l => l.domain === id && inWindow(l.day, n)).reduce((a, l) => a + l.h, 0));
  const tot = hrs.reduce((a, b) => a + b, 0);
  let body;
  if (!tot) body = `<p class="empty">Rien de noté pour l'instant.</p>`;
  else {
    const r = 52, C = 2 * Math.PI * r;
    let acc = 0;
    const segs = ids.map((id, i) => {
      const len = hrs[i] / tot * C, dash = Math.max(0, len - 2);
      const s = hrs[i] ? `<circle class="dseg" cx="70" cy="70" r="${r}" stroke="var(--dom-${id})" stroke-dasharray="${dash.toFixed(1)} ${(C - dash).toFixed(1)}" stroke-dashoffset="${(-acc).toFixed(1)}"/>` : ``;
      acc += len; return s;
    }).join('');
    const legend = ids.map((id, i) => [id, hrs[i]]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).map(([id, h]) =>
      `<li><i class="ddot sh-${id}" style="background:var(--dom-${id})" aria-hidden="true"></i><span class="lg-n">${esc(dname(id))}</span><span class="lg-v"><b>${fmt1(h)} h</b> · ${Math.round(h / tot * 100)} %</span></li>`).join('');
    body = `<div class="share">
      <svg viewBox="0 0 140 140" role="img" aria-label="Répartition de ton temps éveillé"><g transform="rotate(-90 70 70)">${segs}</g>
        <text x="70" y="78" text-anchor="middle" class="share-n">${fmt1(tot)} h</text></svg>
      <ul>${legend}</ul></div>`;
  }
  return `<div class="card slide-card sl" ${slStyle('share')}>
    <p class="chart-q">Répartition</p>
    <h3 class="chart-say">${tot ? `Ton temps éveillé va surtout à : ${esc(dname(ids[hrs.indexOf(Math.max(...hrs))]))}` : `Rien de noté pour l'instant`}</h3>${body}
    ${tot ? `<p class="chart-how">Chaque couleur = un domaine, sa part de ton temps noté (sans le sommeil).</p>` : ``}</div>`;
}

/* ---------- Cartes d'action : ce qui compte pour toi, là, maintenant ---------- */

// Chaque carte du carrousel a son fond, la couleur de son texte et l'opacité de son sous-texte (voir tokens.css, --sl-*)
const slStyle = k => `style="--sl:var(--sl-${k});--sl-i:var(--sl-${k}-ink);--sl-o:var(--sl-${k}-op)"`;

const nextHabit = () => S.habits.find(h => !doneOn(h.id, today()));

// 1. Aujourd'hui : ce que tu as noté, jamais ce qu'il « reste » à faire
function viewTodayCta() {
  const logs = S.logs.filter(l => l.day === today()), n = logs.length, time = logs.reduce((a, l) => a + l.h, 0);
  const title = !S.habits.length ? `Ajoute ta première habitude`
    : n ? `${n} activité${plural(n)} notée${plural(n)}`
    : `Qu’as-tu fait aujourd’hui ?`;
  const sub = !S.habits.length ? `Une seule, même petite, suffit pour commencer.`
    : n ? `${fmtDur(time)} aujourd’hui. Tu peux en ajouter quand tu veux.`
    : `Note ce que tu as fait, sans pression.`;
  const btn = !S.habits.length ? `<button class="cta-btn" data-act="add">Ajouter une habitude</button>`
    : `<button class="cta-btn" data-act="goto">${n ? `Voir mon journal` : `Noter une activité`}</button>`;
  return `<div class="card slide-card cta-card cta-today sl" ${slStyle('today')}>
    <p class="cta-eyebrow">Aujourd'hui</p>
    <h3 class="cta-title">${title}</h3>
    <p class="cta-sub">${sub}</p>
    <div class="cta-row">${btn}</div>
    <div class="cta-char">${chick({ mood: n ? 'happy' : 'open', deco: true })}</div>
  </div>`;
}

// 2. Premier pas : le tracker de départ devient le tien
function viewStartCta() {
  return `<div class="card slide-card cta-card cta-start sl" ${slStyle('start')}>
    <p class="cta-eyebrow">Pour toi</p>
    <span class="cta-initial cta-num" aria-hidden="true">3</span>
    <p class="cta-sub">3 questions, et Metrön compose des habitudes qui te ressemblent.</p>
    <div class="cta-row"><button class="cta-btn" data-act="start-ob">Commencer</button><button class="cta-link" data-act="dismiss-banner">Plus tard</button></div>
  </div>`;
}

// 3. À regarder : le domaine qui s'éloigne le plus de ta mesure
function viewFocusCta(m) {
  const off = m.filter(x => x.s !== 'in' && x.s !== 'obs').sort((a, b) => Math.abs(b.p - .55) - Math.abs(a.p - .55))[0];
  if (!off) return `<div class="card slide-card cta-card cta-focus sl" ${slStyle('focus')}>
    <p class="cta-eyebrow">À regarder</p>
    <h3 class="cta-title">${daysActive() < 4 ? `On observe tes premiers jours` : `Tu es dans ta mesure`}</h3>
    <p class="cta-sub">${daysActive() < 4 ? `Coche ce que tu fais, sans te juger. Metrön s'adapte.` : `Rien à corriger. Continue sans en faire plus.`}</p>
    <div class="cta-row"><button class="cta-btn" data-act="slide-name" data-v="Équilibre">Voir l'équilibre</button></div>
    ${daysActive() < 4 ? `<div class="cta-char obs">${chick({ acc: ['loupe'], look: [0, 0], deco: true })}</div>` : ``}</div>`;
  const low = off.s === 'low' || off.s === 'low2';
  return `<div class="card slide-card cta-card cta-focus sl" ${slStyle('focus')}>
    <p class="cta-eyebrow">À regarder</p>
    <h3 class="cta-title">${esc(off.name)}</h3>
    <p class="cta-sub">${low ? `Un peu en dessous de ta mesure. Une petite habitude suffit.` : `Au-dessus de ta mesure. Tu peux lever le pied.`}</p>
    <div class="cta-gauge" aria-hidden="true"><div class="gtrack"><i class="gzone"></i><i class="gmark" style="left:${off.p * 100}%;transform:translateX(-${off.p * 100}%);background:var(--dom-${off.id}-focus)"></i></div><small>ta mesure au centre</small></div>
    <div class="cta-row"><button class="cta-btn" data-act="focus" data-v="${off.id}">Comprendre</button></div>
    ${off.s === 'high' ? `<div class="cta-hang">${chick({ mood: 'wide', flip: true, pal: off.id, look: [0, 0], deco: true })}</div>` : ``}
  </div>`;
}

// 0. Domaine : quand on est sur un domaine, une carte à sa couleur, avec sa personnalité
function viewDomainCta(m) {
  const id = ui.filter, x = m.find(z => z.id === id);
  if (!x) return ``;
  const mine = S.habits.filter(h => h.domain === id), left = mine.filter(h => !doneOn(h.id, today())), nxt = left[0];
  const state = daysActive() < 4 ? `On observe tes premiers jours` : WORDS[x.s].charAt(0).toUpperCase() + WORDS[x.s].slice(1);
  const sub = `${state} · ${fmt1(x.v)} h sur ${ui.period} jours`;
  const noted = mine.length - left.length;
  const btn = `<button class="cta-btn" data-act="goto">Noter une activité</button>`;
  return `<div class="card slide-card cta-card cta-domain" style="--dc:var(--dom-${id}-focus)">
    <p class="cta-eyebrow">Domaine · ${mine.length} habitude${plural(mine.length)}</p>
    <h3 class="cta-title">${esc(x.name)}</h3>
    <p class="cta-sub">${sub}${noted ? `<br>${noted} notée${plural(noted)} aujourd'hui` : ``}</p>
    <div class="cta-row">${btn}<button class="cta-link" data-act="filter" data-v="all">Voir tous les domaines</button></div>
    <span class="cta-initial" aria-hidden="true">${esc(x.name.charAt(0))}</span>
    ${x.s === 'high'
      ? `<div class="cta-hang">${chick({ mood: 'wide', flip: true, acc: [DOM_ACC[id]], pal: id, look: [0, 0], deco: true })}</div>`            // trop haut : il fait le poirier
      : `<div class="cta-char dom">${chick({ mood: 'happy', acc: [DOM_ACC[id]], pal: id, deco: true })}</div>`}
  </div>`;
}

// Page « Aujourd'hui » : peu de cartes. Les premiers jours, seulement l'essentiel.
function todaySlides(m) {
  // Seulement les cartes ponctuelles : le bilan du dimanche soir et la proposition de départ
  const s = [];
  const w = wrapToOffer(); if (w) s.push(['Ton résumé', viewWrapCta(w)]);   // fin de semaine / début de mois : le résumé en story
  if (S.profile.starter && !S.profile.dismissed) s.push(['Pour toi', viewStartCta()]);
  if (!S.habits.length) s.push(['Aujourd\'hui', viewTodayCta()]);
  return s;
}
// La bulle d'arrivée : le poussin te dit UNE chose utile, la plus pertinente du moment
function bubbleMsg(m) {
  const logsToday = S.logs.filter(l => l.day === today()).length;
  const off = m.filter(x => x.s !== 'in' && x.s !== 'obs').sort((a, b) => Math.abs(b.p - .55) - Math.abs(a.p - .55))[0];
  const hr = new Date().getHours();
  if (!S.habits.length) return null;
  if (daysActive() < 4) return { mood: 'open', acc: ['loupe'], t: `Jour ${Math.max(1, daysActive())} : on fait connaissance.`, s: `Note ce que tu fais, sans te juger. Metrön s'adapte à toi.` };
  if (off && (off.s === 'low' || off.s === 'low2')) return { mood: 'open', pal: off.id, t: `${off.name} est un peu en dessous de ta mesure.`, s: `Une petite habitude suffirait.`, act: 'focus', v: off.id, btn: `Voir` };
  if (off && off.s === 'high') return { mood: 'wide', pal: off.id, t: `Beaucoup ${/^[aeiouyéèêh]/i.test(off.name) ? `d'` : `de `}${off.name.toLowerCase()} ces jours.`, s: `Tu peux lever le pied, sans culpabiliser.`, act: 'focus', v: off.id, btn: `Voir` };
  if (!logsToday) return { mood: 'open', t: hr < 12 ? `Bonjour ! Qu'as-tu prévu aujourd'hui ?` : `Qu'as-tu fait aujourd'hui ?`, s: `Note une activité quand tu veux.` };
  return { mood: 'happy', t: `Tu es dans ta mesure.`, s: `Rien à corriger. Continue sans en faire plus.` };
}
function viewBubble(m) {
  if (ui.day !== today() || S.bubbleOff === today() || ui.filter !== 'all') return ``;   // sur un domaine choisi, la liste parle d'elle-même
  const b = bubbleMsg(m); if (!b) return ``;
  return `<div class="bubble-row" role="status">
    <span class="bubble-chick" aria-hidden="true">${chick({ mood: b.mood, acc: b.acc || [], pal: b.pal, look: [1, 0], deco: true })}</span>
    <div class="bubble" ${slStyle(b.act ? 'focus' : 'today')}><b>${esc(b.t)}</b><small>${esc(b.s)}</small>
      ${b.act ? `<button class="bubble-btn" data-act="${b.act}" data-v="${b.v}">${b.btn} ›</button>` : ``}
      <button class="bubble-x" data-act="bubble-off" aria-label="Masquer pour aujourd'hui">✕</button></div>
  </div>`;
}
// Page « Équilibre » : tout empilé, de haut en bas. Avant 7 jours, une seule carte qui explique ce qui arrive.
const BAL_NAMES = ['Équilibre', 'À regarder', 'Évolution', 'Régularité', 'Répartition'];
function balanceSlides(m) {
  if (!S.habits.length) return [];
  if (daysActive() < 7) return [['Premiers jours', viewObsCard()]];
  const s = [];
  if (m.length >= 3) s.push(['Équilibre', viewBalanceCard(m)]);
  s.push(['À regarder', viewFocusCta(m)]);
  s.push(['Évolution', viewCurve()], ['Régularité', viewRegularity()], ['Répartition', viewShare()]);
  return s;
}
function viewObsCard() {
  const d = Math.max(1, daysActive()), left = 7 - d;
  return `<div class="card slide-card cta-card cta-focus cta-obs sl" ${slStyle('focus')}>
    <p class="cta-eyebrow">Jour ${d} sur 7</p>
    <h3 class="cta-title">On observe tes premiers jours</h3>
    <p class="cta-sub">Coche ce que tu fais, sans te juger. Tes graphiques arrivent dans ${left} jour${plural(left)}.</p>
    <div class="cta-char obs">${chick({ acc: ['loupe'], look: [0, 0], deco: true })}</div></div>`;
}

/* ---------- Tableau de bord ---------- */

function viewDashboard() {
  if (isNight()) return viewNight();
  if (!fullMonth()) { ui.period = 7; ui.periodOpen = false; }   // pas encore un mois : la vue 30 jours n'aurait pas de sens
  const m = measure();
  const [title, line] = headline(m);
  const hour = new Date().getHours();
  const hello = hour < 5 ? `Bonne nuit` : hour < 18 ? `Bonjour` : `Bonsoir`;
  const date = new Date().toLocaleDateString('fr-CH', { weekday: 'long', day: 'numeric', month: 'long' });

  if (ui.filter !== 'all' && !S.habits.some(h => h.domain === ui.filter)) ui.filter = 'all';
  const doms = ORDER.filter(id => S.habits.some(h => h.domain === id));
  const inDom = S.habits.filter(h => ui.filter === 'all' || h.domain === ui.filter);
  const doneN = inDom.filter(h => doneOn(h.id, ui.day)).length;
  const list = inDom.filter(h => ui.show === 'all' || (ui.show === 'done') === doneOn(h.id, ui.day))
    .sort((a, b) => doneOn(a.id, ui.day) - doneOn(b.id, ui.day));   // les faites descendent en bas
  const dayLabel = ui.day === today() ? `Aujourd'hui` : new Date(ui.day + 'T12:00').toLocaleDateString('fr-CH', { weekday: 'long', day: 'numeric', month: 'long' });
  // Détail par domaine : seulement les domaines pratiqués (au moins une case sur la période), les autres sur demande
  const practiced = m.filter(x => x.v > 0);
  const hiddenN = ui.filter === 'all' && practiced.length && practiced.length < m.length ? m.length - practiced.length : 0;
  const rows = ui.filter !== 'all' ? m.filter(x => x.id === ui.filter) : hiddenN && !ui.allDoms ? practiced : m;
  const banner = S.profile.starter && !S.profile.dismissed;
  // Les démos qui pointent un graphique ouvrent l'onglet Équilibre
  if (ui.slideName && BAL_NAMES.includes(ui.slideName)) ui.tab = 'balance';
  ui.show = 'all';
  const tab = ui.tab || 'today';
  const slides = tab === 'balance' ? balanceSlides(m) : todaySlides(m);
  const SHOW = { all: `Tout`, todo: `Pas noté`, done: `Noté` };
  const brand = `<div class="topbar">
      <div class="brand"><span class="me-tile" aria-hidden="true">${chick({ ...buddyOpts(S.profile.status, S.rhythm), look: [0, 0], deco: true })}</span><span class="wordmark">${WORD}</span></div>
    </div>`;
  // Les cartes s'empilent : on descend pour tout voir, rien n'est caché sur le côté
  const stack = slides.length ? `<div class="stack">${slides.map(([n, html]) => `<div class="stack-item" data-card="${esc(n)}">${html}</div>`).join('')}</div>` : ``;

  // Réglages : une vraie page, comme les deux autres onglets
  if (tab === 'settings') return `
  <div class="hero hero-flat no-brand"><header class="head"><h1 class="h1">Réglages</h1></header></div>
  <section class="blk settings-page">${viewSettings()}</section>`;

  // Aujourd'hui : une ligne de résumé, puis ton journal tout de suite
  if (tab === 'today') {
    const dl = S.logs.filter(l => l.day === ui.day), dn = dl.length, dt = dl.reduce((a, l) => a + l.h, 0);
    const sum = [ui.day === today() ? date : ``, dn ? `${dn} notée${plural(dn)} · ${fmtDur(dt)}` : `Rien de noté pour l'instant`].filter(Boolean).join(' · ');
    return `
  <div class="hero hero-flat no-brand">
    <header class="head">
      <div class="head-line"><h1 class="h1">${esc(dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1))}</h1></div>
      <p class="today-sum">${esc(sum)}</p>
    </header>
    ${slides.length ? stack : viewBubble(m)}
  </div>
  <section class="blk tracker-inline">${viewTracker()}</section>`;
  }

  return `
  <div class="hero hero-flat no-brand">
    <header class="head">
      <div class="head-line">
        <p class="eyebrow">${esc(date)}</p>
        ${tab === 'balance' && S.habits.length && daysActive() >= 7 ? `<div class="period">${fullMonth()
          ? `<button class="period-btn" data-act="period-toggle" aria-expanded="${ui.periodOpen}">${ui.period} derniers jours <span class="caret">⌄</span></button>
          ${ui.periodOpen ? `<div class="period-menu" role="menu">${[7, 30].map(n =>
            `<button role="menuitemradio" data-act="period" data-v="${n}" aria-checked="${ui.period === n}">${n} derniers jours</button>`).join('')}</div>` : ``}`
          : `<span class="period-btn period-soon">7 derniers jours</span>`}</div>` : ``}
      </div>
      <h1 class="h1">Ton équilibre</h1>
    </header>
    ${S.habits.length && daysActive() >= 7 && S.logs.length ? `<div class="wrap-links"><button data-act="wrap-open" data-v="7">${chick({ acc: ['confetti'], mood: 'happy', deco: true })}<span><b>Ma semaine</b><small>en 5 images</small></span></button>${daysActive() >= 14 ? `<button data-act="wrap-open" data-v="30">${chick({ acc: ['livre'], mood: 'happy', deco: true })}<span><b>Mon mois</b><small>en 5 images</small></span></button>` : ``}</div>` : ``}
    ${stack}
  </div>

  ${S.habits.length && daysActive() >= 7 ? `` : `
  <section class="blk">
    <h2 class="h2">Détail par domaine${ui.filter === 'all' ? `` : ` <small>${esc(dname(ui.filter))}</small>`}</h2>
    <p class="note">La zone jaune est ta mesure : tu y es bien. Elle vient de tes habitudes (durée × fréquence), ${neuroWide() ? `de 70 % à 130 %` : `de 80 % à 120 %`}, et se déplace avec ton rythme « ${esc((RHYTHMS.find(r => r[0] === S.rhythm) || [])[1] || 'Normal')} ».${daysActive() < ui.period ? ` Pendant tes premiers jours, elle s'ajuste.` : ``}</p>
    <ul class="rows">
      ${rows.map(x => `<li>
        <div class="row-head"><span class="row-name"><i class="ddot sh-${x.id}" style="background:var(--dom-${x.id})" aria-hidden="true"></i><b>${esc(x.name)}</b></span><span class="row-state" data-s="${x.s}">${WORDS[x.s]}</span></div>
        <div class="track"><div class="zone"></div><div class="mark" data-id="${x.id}" data-p="${x.p}" style="left:${(prevMark[x.id] ?? 0) * 100}%;transform:translateX(-${(prevMark[x.id] ?? 0) * 100}%)">${miniChick({ acc: [DOM_ACC[x.id]], pal: x.id, mood: { in: 'happy', obs: 'open', low: 'closed', low2: 'closed', high: 'wide' }[x.s] })}</div></div>
        <div class="row-foot"><span class="row-num"><b>${fmt1(x.v)} h</b> ${x.t.min ? `sur ${fmt1(x.t.min)} à ${fmt1(x.t.max)} h` : `sur ${fmt1(x.t.max)} h au plus`}</span>${x.s === 'low' || x.s === 'low2' || x.s === 'high' ? `<button class="row-act" data-act="focus" data-v="${x.id}">${x.s === 'high' ? `Voir ses habitudes` : `Une petite habitude ?`} ›</button>` : ``}</div>
      </li>`).join('')}
    </ul>
    ${hiddenN ? `<button class="row-act more-doms" data-act="all-doms">${ui.allDoms ? `Masquer les domaines non pratiqués` : `Voir les ${hiddenN} autre${plural(hiddenN)} domaine${plural(hiddenN)}`} ›</button>` : ``}
  </section>`}`;
}
// Un mini-poussin par domaine, avec son accessoire, au-dessus du nom (en dessous pour les domaines du bas)
function radarMini(id, lx, ly) {
  const w = 30, h = w * 810 / 860, y = ly < 0 ? ly - 8 - h : ly + 8;
  return miniChick({ acc: [DOM_ACC[id]], pal: id }).replace('<svg class="mc"', `<svg class="mc rmini" x="${(lx - w / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${h.toFixed(1)}"`);
}
let raf = 0, prevShape = [], prevMark = {};
function drawRadar(m) {
  // Les repères glissent depuis leur position précédente
  requestAnimationFrame(() => document.querySelectorAll('.mark').forEach(el => {
    el.style.left = (el.dataset.p * 100) + '%';
    el.style.transform = `translateX(-${el.dataset.p * 100}%)`;
    prevMark[el.dataset.id] = +el.dataset.p;
  }));
  const svg = $('#radar');
  if (!svg) return;
  const N = m.length, R = 100;
  const ang = i => -Math.PI / 2 + i * 2 * Math.PI / N;
  const pt = (i, r) => [Math.cos(ang(i)) * r * R, Math.sin(ang(i)) * r * R];
  const poly = rs => rs.map((r, i) => pt(i, r).map(n => n.toFixed(1)).join(',')).join(' ');
  const ring = r => 'M' + Array.from({ length: N }, (_, i) => pt(i, r).map(n => n.toFixed(1)).join(' ')).join('L') + 'Z';
  // Une couleur par domaine ; le domaine mis en avant (filtre) passe en couleur vive avec lueur ;
  // quand tout est dans la mesure, la forme prend la couleur unique de l'équilibre.
  const focus = ui.filter !== 'all' ? ui.filter : null;
  const balanced = N > 0 && m.every(x => x.s === 'in');
  const col = (id, hot) => `var(--dom-${id}${hot ? '-focus' : ''})`;
  svg.innerHTML = `
    <polygon class="ring" points="${poly(Array(N).fill(1))}"/>
    <path class="band" fill-rule="evenodd" d="${ring(.7)}${ring(.4)}"/>
    ${m.map((x, i) => {
      const hot = x.id === focus, dim = focus && !hot, [a, b] = pt(i, 1), [lx, ly] = pt(i, 1.18);
      return `<line class="axis${hot ? ' hot' : ''}" x1="0" y1="0" x2="${a}" y2="${b}" style="${hot ? `stroke:${col(x.id, 1)}` : ''}"/>
        <g class="rhit${dim ? ' dim' : ''}${hot ? ' hot' : ''}" data-act="filter" data-v="${hot ? 'all' : x.id}"><circle class="hit" cx="${lx}" cy="${ly}" r="20"/>${radarMini(x.id, lx, ly)}<text x="${lx}" y="${ly}" ${hot ? `style="fill:var(--sl-i, var(--ink));opacity:1"` : ``}>${hot ? '● ' : ''}${esc(x.name)}</text></g>`;
    }).join('')}
    <polygon class="shape${balanced ? ' balanced' : ''}" id="shape"/>
    ${m.map((x, i) => {
      const hot = x.id === focus, dim = focus && !hot;
      return `<circle class="dot${hot ? ' hot' : ''}${dim ? ' dim' : ''}" id="dot${i}" r="${hot ? 7.5 : 4.5}" data-act="filter" data-v="${hot ? 'all' : x.id}" style="fill:${col(x.id, hot)};--glow:${col(x.id, 1)}"/>`;
    }).join('')}`;
  svg.insertAdjacentHTML('beforeend', radarChick(m, ang));        // le poussin au centre : son regard désigne le domaine à regarder
  const to = m.map(x => x.p), t0 = performance.now();
  const from = prevShape.length === N ? prevShape.slice() : Array(N).fill(0);
  cancelAnimationFrame(raf);
  const step = now => {
    const k = Math.min(1, (now - t0) / (reduced() ? 1 : 600));
    const rs = to.map((v, i) => from[i] + (v - from[i]) * EASE(k));
    prevShape = rs;
    $('#shape')?.setAttribute('points', poly(rs));
    rs.forEach((r, i) => { const c = $('#dot' + i); if (!c) return; const [x, y] = pt(i, r); c.setAttribute('cx', x); c.setAttribute('cy', y); });
    if (k < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}

/* ---------- Feuille : modifier une habitude / réglages ---------- */

// Le tracker : jours, filtres, liste des habitudes. Il s'ouvre en quasi plein écran depuis le tableau de bord.
function viewTracker() {
  const doms = ORDER.filter(id => S.habits.some(h => h.domain === id));
  const inDom = S.habits.filter(h => ui.filter === 'all' || h.domain === ui.filter);
  const doneN = inDom.filter(h => doneOn(h.id, ui.day)).length;
  const list = inDom.filter(h => ui.show === 'all' || (ui.show === 'done') === doneOn(h.id, ui.day))
    .sort((a, b) => doneOn(a.id, ui.day) - doneOn(b.id, ui.day));
  const dayLabel = ui.day === today() ? `Aujourd'hui` : new Date(ui.day + 'T12:00').toLocaleDateString('fr-CH', { weekday: 'long', day: 'numeric', month: 'long' });
  const SHOW = { all: `Tout`, todo: `Pas noté`, done: `Noté` };
  // Une ligne simple : nom et durée. Le reste (modifier, ajuster le temps) est dans la fiche, par la flèche ou un appui long.
  const row = h => {
    const done = doneOn(h.id, ui.day);
    const lg = done ? S.logs.find(l => l.habit === h.id && l.day === ui.day) : null;
    const canTime = ui.day === today(), running = S.timer && S.timer.habit === h.id;
    return `<div class="hrow${canTime ? ' can-time' : ''}">
      <button class="habit ${ui.pop === h.id ? 'pop' : ''}" style="--dc:var(--dom-${h.domain})" data-act="toggle" data-v="${h.id}" aria-pressed="${done}">
        <span class="tick tick-c" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 12.5l4 4L18 8.5"/></svg></span>
        <span class="n"><b>${esc(h.name)}</b></span>
      </button>
      <button class="hdur-pill" data-act="edit" data-v="${h.id}" aria-label="${esc(h.name)} : ${fmtDur(lg ? lg.h : h.h)}. Modifier le temps et l'habitude">${fmtDur(lg ? lg.h : h.h)}</button>
      ${canTime ? `<button class="chrono-btn${running ? ' on' : ''}" data-act="${running ? 'chrono-stop' : 'chrono-start'}" data-v="${h.id}" aria-label="${running ? 'Arrêter le chrono' : 'Lancer le chrono'} pour ${esc(h.name)}">${running ? CHRONO_STOP : CHRONO_PLAY}</button>` : ``}
      ${running ? `<div class="hdur hrun"><span>Chrono en cours</span><b class="chrono-t" aria-live="off">${fmtClock(Date.now() - S.timer.t0)}</b>
        <button class="stop" data-act="chrono-stop" data-v="${h.id}">Arrêter</button></div>` : ``}
    </div>`;
  };
  // Regroupé par domaine (sauf quand un domaine est filtré)
  const groups = ui.filter !== 'all' ? [[ui.filter, list]] : ORDER.map(id => [id, list.filter(h => h.domain === id)]).filter(g => g[1].length);
  return `<div id="habits-blk">
    ${ui.show !== 'all' ? `<div class="active-filters">
      ${ui.show !== 'all' ? `<button class="afil" data-act="show" data-v="all">${SHOW[ui.show]} <span>✕</span></button>` : ``}
    </div>` : ``}

    ${doms.length > 1 ? `<div class="dom-pick" role="group" aria-label="Voir un domaine">
      <button class="chip" data-act="filter" data-v="all" aria-pressed="${ui.filter === 'all'}">Tout</button>
      ${doms.map(id => `<button class="chip" data-act="filter" data-v="${id}" aria-pressed="${ui.filter === id}"><i class="ddot sh-${id}" style="background:var(--dom-${id})" aria-hidden="true"></i>${esc(dname(id))}</button>`).join('')}
    </div>` : ``}
    <div class="days" role="group" aria-label="Choisir un jour">
      ${lastDays().map(d => {
        // Un seul repère par jour : « Tout » = quelque chose de noté ; un domaine choisi = ce domaine fait ou non
        const dt = new Date(d + 'T12:00'), before = d < dayKey(S.start), f = ui.filter;
        const got = S.logs.some(l => l.day === d && (f === 'all' || l.domain === f));
        const label = `${dt.toLocaleDateString('fr-CH', { weekday: 'long', day: 'numeric' })} : ${got ? `noté` : `rien de noté`}${f === 'all' ? `` : ` en ${dname(f)}`}`;
        return `<button data-act="day" data-v="${d}" aria-pressed="${ui.day === d}" aria-label="${esc(label)}"><small>${dt.toLocaleDateString('fr-CH', { weekday: 'narrow' })}</small><b>${dt.getDate()}</b><span class="dmark${before ? ' off' : ''}${got ? ' on' : ''}" aria-hidden="true"><i class="ddot${f === 'all' ? '' : ` sh-${f}`}"${got ? ` style="background:${f === 'all' ? 'currentColor' : `var(--dom-${f})`}"` : ``}></i></span></button>`;
      }).join('')}
    </div>

    <div class="habits">
      ${list.length ? groups.map(([id, hs]) => `<section class="hgrp" data-dom="${id}" aria-label="${esc(dname(id))}">
        <h3 class="hgrp-h"><i class="ddot sh-${id}" style="background:var(--dom-${id})" aria-hidden="true"></i>${esc(dname(id))}</h3>
        ${hs.map(row).join('')}</section>`).join('') : `<div class="empty-art">${inDom.length && ui.show === 'todo' ? miniChick({ mood: 'happy', acc: ['confetti'] }) : miniChick({ mood: 'wide', acc: ['boite'] })}<p class="empty">${inDom.length ? (ui.show === 'todo' ? `Tout est noté pour ce jour.` : `Rien de noté pour l'instant.`) : `Aucune habitude ici.`}</p></div>`}
    </div>
    <button class="add" data-act="add">+ Ajouter une habitude</button>
</div>`;
}
// La fiche d'un domaine, en clair : une phrase, des chiffres simples, les 7 jours, ses habitudes, une action
function viewDomainSheet(id) {
  // Toujours sur 7 jours : comme les habitudes (« x fois par semaine ») et la rangée des jours
  const n = 7, x = measure(Date.now(), n).find(z => z.id === id);
  const round = h => fmtDur(h >= 4 ? Math.round(h) : Math.round(h * 4) / 4);
  if (!x) return `<div class="grab"></div><p class="cap">Aucune habitude dans ce domaine.</p>`;
  const mine = S.habits.filter(h => h.domain === id);
  const per = `ces 7 derniers jours`;
  const low = x.s === 'low' || x.s === 'low2', high = x.s === 'high';
  const head = x.s === 'obs' ? `On fait connaissance` : low ? `Un peu en dessous de ta mesure` : high ? `Au-dessus de ta mesure` : `Dans ta mesure`;
  const why = x.s === 'obs' ? `Les premiers jours, Metrön observe. Ta mesure s'ajuste à ce que tu fais.`
    : low ? `Tu y as passé moins de temps que ce que tu avais prévu. Rien de grave : une petite habitude suffit pour revenir.`
    : high ? `Tu y as passé plus de temps que prévu. Tu peux lever le pied, ou garder ce rythme si c'est voulu.`
    : CEIL.includes(id) ? `Tu restes sous ce que tu t'étais donné. Rien à changer.`
    : `Tu y passes à peu près le temps que tu voulais. Rien à changer.`;
  const days = lastDays();
  return `<div class="grab"></div>
    <div class="dsh-head" style="--dc:var(--dom-${id}-focus)">
      <i class="ddot sh-${id}" style="background:var(--dom-${id})" aria-hidden="true"></i>
      <div><p class="chart-q">${esc(x.name)}</p><h2 class="dsh-say">${head}</h2></div>
      <button class="icon-btn" data-act="close-sheet" aria-label="Fermer">✕</button>
    </div>
    <p class="dsh-why">${why}</p>

    <div class="dsh-nums">
      <div><b>${round(x.v)}</b><small>fait ${per}</small></div>
      <div><b>${CEIL.includes(id) ? `jusqu'à ${round(x.t.max)}` : `${round(x.t.min)} à ${round(x.t.max)}`}</b><small>ta mesure sur 7 jours</small></div>
    </div>
    <div class="dsh-track" aria-hidden="true"><i class="bal-zone"></i><i class="bal-dot" style="left:${x.p * 100}%;background:var(--dom-${id}-focus)"></i></div>
    <p class="dsh-legend"><span>moins</span><span>ta mesure</span><span>plus</span></p>

    <span class="lbl">Ces 7 jours</span>
    <div class="dsh-days">${days.map(d => { const on = S.logs.some(l => l.day === d && l.domain === id); const dt = new Date(d + 'T12:00');
      return `<span class="${on ? 'on' : ''}"><small>${dt.toLocaleDateString('fr-CH', { weekday: 'narrow' })}</small><i class="ddot sh-${id}"${on ? ` style="background:var(--dom-${id})"` : ``}></i></span>`; }).join('')}</div>

    <span class="lbl">Ses habitudes</span>
    ${mine.map(h => `<button class="erow" data-act="edit" data-v="${h.id}"><span><b>${esc(h.name || 'Sans nom')}</b><br><small>Prévu : ${fmtDur(h.h)}, ${h.w} fois par semaine · fait ${weekCount(h.id)} fois cette semaine</small></span><span class="chev">›</span></button>`).join('')}
    <div class="sheet-actions">
      ${low || x.s === 'obs' ? `<button class="cta" data-act="add-in" data-v="${id}">+ Ajouter une habitude</button>` : ``}
      <button class="cta ${low || x.s === 'obs' ? 'ghost' : ''}" data-act="dom-journal" data-v="${id}">Noter dans ${esc(x.name)}</button>
    </div>`;
}

// Réglages : le même contenu, en page (onglet du bas) ou en feuille (démo)
function viewSettings() {
  const perm = typeof Notification === 'undefined' ? 'non-supporte' : Notification.permission;
  // Trois blocs : ce qui te concerne, ce que tu vois, tes données
  return `
    <section class="set-grp"><h2 class="set-h">Moi</h2>
      <span class="lbl">Mon rythme</span>
      <div class="seg">${RHYTHMS.map(([id, n]) => `<button data-act="rhythm" data-v="${id}" aria-pressed="${S.rhythm === id}">${n}</button>`).join('')}</div>
      <p class="cap" style="margin-top:10px;text-align:left;padding:0">Calme : plus de sport, de social et de projets. Chargé (examens) : plus d'études, moins de sport et de social. Ta mesure se déplace, sans jugement.</p>
      <span class="lbl">Mes rappels</span>
      <p class="cap" style="margin:0 0 10px;text-align:left;padding:0">Tu écris tes rappels toi-même. Metrön n’en ajoute aucun.</p>
      ${(S.reminders || []).map(r => `<div class="rem rem-item"><span class="rem-t">${esc(r.text)}</span><span class="rem-h">${r.time}</span>
        <button class="rem-del" data-act="rem-del" data-v="${r.id}" aria-label="Supprimer le rappel ${esc(r.text)}">✕</button></div>`).join('')}
      <div class="rem rem-add">
        <input type="text" id="rem-text" maxlength="60" placeholder="Ex. remplir mon tracker" aria-label="Texte du rappel">
        <input type="time" id="rem-time" value="19:00" aria-label="Heure du rappel">
        <button class="rem-plus" data-act="rem-add">Ajouter</button>
      </div>
      <p class="cap" style="margin-top:8px;text-align:left;padding:0">${perm === 'denied' ? `Les notifications sont bloquées dans ton navigateur : tes rappels s’afficheront seulement dans l’app.` : perm === 'non-supporte' ? `Ce navigateur ne gère pas les notifications : tes rappels s’afficheront dans l’app.` : `Un rappel arrive tant que Metrön est ouverte ou installée sur ton écran d'accueil. App fermée, il faudra une app native.`}</p>
      <span class="lbl">Souffler</span>
      <button class="erow" data-act="open-breathe"><span><b>Pause de 5 minutes</b><br><small>Il gonfle, il se dégonfle, tu respires. (Appui long sur lui, en haut)</small></span><span class="chev">›</span></button>
    </section>
    <section class="set-grp"><h2 class="set-h">Affichage</h2>
      <span class="lbl">Accessibilité</span>
      <p class="cap" style="margin:0 0 12px;text-align:left;padding:0">Les couleurs sont toujours doublées par une forme et un nom. Ces réglages vont plus loin.</p>
      <div class="seg" role="group" aria-label="Taille du texte">${[['0', 'Texte normal'], ['1', 'Grand'], ['2', 'Très grand']].map(([v, n]) => `<button data-act="a11y-text" data-v="${v}" aria-pressed="${a11y().text === +v}">${n}</button>`).join('')}</div>
      ${[['contrast', 'Contraste renforcé', 'Texte plus noir, bords plus nets'], ['motion', 'Moins d\'animations', 'Presque aucun mouvement'], ['labels', 'Noms toujours visibles', 'Le domaine écrit sur chaque habitude']].map(([k, t, s]) =>
        `<div class="rem a11y-row"><span class="rem-t"><b>${t}</b><small>${s}</small></span><button class="switch" role="switch" aria-checked="${a11y()[k]}" data-act="a11y-toggle" data-v="${k}" aria-label="${t}"><i></i></button></div>`).join('')}
      <div class="rem a11y-row"><span class="rem-t"><b>Il s’endort à 23 h</b><small>La nuit, l’écran se repose : une phrase et lui qui dort</small></span><button class="switch" role="switch" aria-checked="${S.night !== false}" data-act="night-toggle" aria-label="Mode nuit"><i></i></button></div>
    </section>
    <section class="set-grp"><h2 class="set-h">Données et app</h2>
      <span class="lbl">Sur ton téléphone</span>
      ${installEvt ? `<button class="erow" data-act="install"><span><b>Installer Metrön</b><br><small>Ajoute l'icône à ton écran d'accueil</small></span><span class="chev">›</span></button>`
        : `<div class="erow plain"><span><b>Écran d'accueil</b><br><small>Menu du navigateur › « Ajouter à l'écran d'accueil ». Appui long sur l'icône : « Cocher la prochaine ».</small></span></div>`}
      <a class="erow" href="widgets.html" target="_blank" rel="noopener"><span><b>Voir les widgets</b><br><small>Aperçu : un tap pour cocher, depuis l'écran d'accueil</small></span><span class="chev">›</span></a>

      <span class="lbl">Tes données</span>
      <button class="erow" data-act="export-json"><span><b>Exporter une sauvegarde</b><br><small>Un fichier JSON : habitudes et historique</small></span><span class="chev">›</span></button>
      <button class="erow" data-act="export-csv"><span><b>Exporter en tableau (CSV)</b><br><small>Pour Excel, Sheets, Obsidian…</small></span><span class="chev">›</span></button>
      <button class="erow" data-act="import"><span><b>Importer une sauvegarde</b><br><small>Remplace tes données actuelles</small></span><span class="chev">›</span></button>
      <p class="cap" style="margin-top:6px;text-align:left;padding:0">Tes données restent sur cet appareil, sans compte. Exporte de temps en temps.</p>

      <span class="lbl">Ton tracker</span>
      <button class="erow" data-act="restart-today"><span><b>Repartir d'aujourd'hui</b><br><small>Garde tes habitudes, range l'historique : on recommence à observer</small></span><span class="chev">›</span></button>
      <button class="erow" data-act="retake"><span><b>Refaire le questionnaire</b><br><small>4 questions, ton tracker sera recomposé</small></span><span class="chev">›</span></button>
      <button class="erow" data-act="wipe"><span><b>Tout remettre à zéro</b><br><small>Efface tes habitudes et ton historique</small></span><span class="chev">›</span></button>
    </section>
`;
}
function openSheet(id) { ui.sheetBack = (ui.sheet === 'tracker' && id !== 'tracker') || (String(ui.sheet).startsWith('dom:') && !String(id).startsWith('dom:')) ? ui.sheet : null; ui.sheet = id; renderSheet(); }
function renderSheet() {
  const sh = $('#sheet'), panel = $('#sheet-panel');
  const wasOpen = !sh.hidden;
  const show = html => { sh.hidden = false; if (wasOpen) panel.style.animation = 'none'; panel.innerHTML = html; };
  if (!ui.sheet && ui.tab === 'settings') { sh.hidden = true; ui.noAnim = true; render(); return; }

  panel.classList.toggle('tall', ui.sheet === 'tracker' || String(ui.sheet).startsWith('dom:'));
  if (ui.sheet === 'tracker') {
    return show(`<div class="grab"></div>
      <div class="tracker-top"><h2 class="h2">Mon tracker</h2><button class="icon-btn" data-act="close-sheet" aria-label="Fermer">✕</button></div>
      ${viewTracker()}`);
  }

  // Fiche d'un domaine : où tu en es, ce que ça veut dire, ses habitudes, quoi faire
  if (String(ui.sheet).startsWith('dom:')) return show(viewDomainSheet(ui.sheet.slice(4)));

  // Filtres : un seul bouton rond sur le tableau de bord, tout se règle ici
  if (ui.sheet === 'filters') {
    const doms = ORDER.filter(id => S.habits.some(h => h.domain === id));
    const SHOW = { all: `Tout`, todo: `Pas noté`, done: `Noté` };
    return show(`
      <div class="grab"></div>
      <h2 class="h2" style="margin-bottom:6px">Filtrer</h2>
      <span class="lbl">Afficher</span>
      <div class="seg">${Object.entries(SHOW).map(([id, n]) => `<button data-act="show" data-v="${id}" aria-pressed="${ui.show === id}">${n}</button>`).join('')}</div>
      <div class="sheet-actions"><button class="cta" data-act="close-sheet">Terminé</button></div>`);
  }

  // Pause de 5 minutes : il gonfle et se dégonfle, tu respires avec lui
  if (ui.sheet === 'breathe') {
    return show(`
      <div class="grab"></div>
      <h2 class="h2" style="margin-bottom:6px">Pause de 5 minutes</h2>
      <p class="cap" style="margin:0;text-align:left;padding:0">Inspire quand il gonfle, souffle quand il se dégonfle. Rien d'autre à faire.</p>
      <div class="breathe-art"><i></i><i></i><i></i>${chick({ mood: 'closed', pal: 'repos', look: [0, 0], deco: true })}</div>
      <p class="bcount" id="bcount">5:00</p>
      <div class="sheet-actions"><button class="cta" data-act="close-sheet">Terminer</button></div>`);
  }

  if (ui.sheet === 'settings') {
    return show(`
      <div class="grab"></div>
      <h2 class="h2" style="margin-bottom:6px">Réglages</h2>
      ${viewSettings()}
      <div class="sheet-actions"><button class="cta" data-act="close-sheet">Terminé</button></div>`);
  }

  const h = S.habits.find(x => x.id === ui.sheet);
  if (!h) { sh.hidden = true; return; }
  const lg = S.logs.find(l => l.habit === h.id && l.day === ui.day);
  const when = ui.day === today() ? `aujourd'hui` : new Date(ui.day + 'T12:00').toLocaleDateString('fr-CH', { weekday: 'long', day: 'numeric', month: 'long' });
  show(`
    <div class="grab"></div>
    <span class="lbl" style="margin-top:0">Nom</span>
    <input class="text-in" id="h-name" value="${esc(h.name)}" placeholder="Nom de l'habitude" autocomplete="off">
    ${lg ? `<span class="lbl">Durée réelle · ${esc(when)}</span>
    <div class="step real"><span class="v">${fmtDur(lg.h)} <small>ce jour-là</small></span>
      <span class="btns"><button data-act="log-dur" data-v="-1" aria-label="Moins">−</button><button data-act="log-dur" data-v="1" aria-label="Plus">+</button></span></div>
    <p class="cap" style="margin-top:6px;text-align:left;padding:0">Ta mesure compte le temps réel. Astuce : reste appuyé·e sur une habitude pour venir ici.</p>` : ``}
    <span class="lbl">Domaine</span>
    <div class="chips">${ORDER.map(id => `<button class="chip" data-act="h-domain" data-v="${id}" aria-pressed="${h.domain === id}">${esc(dname(id))}</button>`).join('')}</div>
    <span class="lbl">Durée prévue</span>
    <div class="step"><span class="v">${fmtDur(h.h)} <small>par fois</small></span>
      <span class="btns"><button data-act="h-dur" data-v="-1" aria-label="Moins">−</button><button data-act="h-dur" data-v="1" aria-label="Plus">+</button></span></div>
    <span class="lbl">Fréquence</span>
    <div class="step"><span class="v">${h.w} <small>fois par semaine</small></span>
      <span class="btns"><button data-act="h-freq" data-v="-1" aria-label="Moins">−</button><button data-act="h-freq" data-v="1" aria-label="Plus">+</button></span></div>
    <div class="sheet-actions"><button class="danger" data-act="h-del">Supprimer</button><button class="cta" data-act="close-sheet">Terminé</button></div>`);
}
function closeSheet() {
  clearInterval(breathT);
  const h = S.habits.find(x => x.id === ui.sheet);
  if (h && !h.name.trim()) S.habits = S.habits.filter(x => x !== h);   // habitude sans nom : on l'oublie
  const back = ui.sheetBack; ui.sheetBack = null;
  ui.sheet = null; $('#sheet').hidden = true; save(); ui.noAnim = true; render();
  if (back) openSheet(back);                                                // filtre ou modification ouverts depuis le tracker : on y revient
}

/* ---------- Toast ---------- */
let toastT;
/* =====================================================
   L'île Metrön : une pilule en haut de l'écran, comme la Dynamic Island.
   Repliée : ce que tu as noté aujourd'hui. Touchée : elle s'ouvre pour noter une activité, sans ordre ni « reste à faire ».
   Quand on coche : elle s'élargit un instant pour fêter. Pas sur iPhone, qui a déjà la sienne.
   ===================================================== */
const IPHONE = /iPhone|iPod/.test(navigator.userAgent);
if (window.self !== window.top) document.body.classList.add('in-tour');      // ouverte dans la tour : sa barre suffit pour naviguer
let islandTimer = 0, islandMsg = null;
function islandFlash(h) {
  const live = $('#island-live'); if (live) live.textContent = `Noté : ${h.name}`;
  islandMsg = h; ui.islandOpen = false; clearTimeout(islandTimer);
  islandTimer = setTimeout(() => { islandMsg = null; renderIsland(); }, 2200);
}
function renderIsland() {
  const el = $('#island'); if (!el) return;
  // Seulement quand c'est utile : un chrono qui tourne, ou « Noté » juste après un geste. Sur un vrai iPhone : on laisse la sienne.
  const off = ui.onboarding || (IPHONE && matchMedia('(max-width: 500px)').matches) || (!islandMsg && !S.timer && !ui.islandOpen);
  el.classList.toggle('isl-off', off);
  if (off) { el.innerHTML = ''; return; }
  // Les habitudes à faire : on choisit laquelle avec les points, pas d'ordre imposé
  const left = S.habits.filter(h => !doneOn(h.id, today()));
  ui.islandIdx = Math.min(ui.islandIdx || 0, Math.max(0, left.length - 1));
  const nxt = left[ui.islandIdx];
  const total = S.habits.length, frac = total ? (total - left.length) / total : 0, C = 2 * Math.PI * 9;
  const ring = `<svg class="isl-ring" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="3"/><circle cx="12" cy="12" r="9" fill="none" stroke="var(--brand-yellow)" stroke-width="3" stroke-linecap="round" stroke-dasharray="${(C * frac).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 12 12)"/></svg>`;
  const face = `<span class="isl-face">${miniChick({ mood: islandMsg || !nxt ? 'happy' : 'open' })}</span>`;
  let mode, html;
  if (islandMsg) {
    mode = 'flash';
    html = `${face}<span class="isl-txt"><b>Noté</b><small>${esc(islandMsg.name)}</small></span><span class="isl-ok" aria-hidden="true">✓</span>`;
  } else if (ui.islandOpen) {
    mode = 'open';
    html = `<button class="isl-hit" data-act="island" aria-label="Replier"></button>${face}<span class="isl-txt"><small>${nxt ? 'Pas encore noté' : 'Aujourd’hui'}</small><b>${nxt ? esc(nxt.name) : 'Tout est noté.'}</b>${nxt ? `<small>${fmtDur(nxt.h)} · ${esc(dname(nxt.domain))}</small>` : `<small>Profite de ta journée.</small>`}</span>
      ${nxt ? `<button class="isl-btn" data-act="toggle" data-v="${nxt.id}">Noter</button>` : ``}
      ${left.length > 1 ? `<span class="isl-dots" role="tablist" aria-label="Choisir une habitude">${left.map((h, i) => `<button role="tab" data-act="island-pick" data-v="${i}" aria-selected="${i === ui.islandIdx}" aria-label="${esc(h.name)}"></button>`).join('')}</span>` : ``}`;
  } else {
    mode = 'mini';
    const nt = S.logs.filter(l => l.day === today()).length;
    const th = S.timer && S.habits.find(x => x.id === S.timer.habit);
    if (th) html = `<button class="isl-hit" data-act="goto" aria-label="Voir le chrono de ${esc(th.name)}"></button>${face}<span class="isl-txt"><b>${esc(th.name)} · <span class="chrono-t">${fmtClock(Date.now() - S.timer.t0)}</span></b></span>`;
    else html = `<button class="isl-hit" data-act="island" aria-label="Ouvrir l’île Metrön"></button>${face}<span class="isl-txt"><b>${nt ? `${nt} activité${plural(nt)} notée${plural(nt)}` : `Qu’as-tu fait aujourd’hui ?`}</b></span>`;
  }
  el.dataset.mode = mode; el.innerHTML = html;
  // Texte trop long dans l'île repliée : il défile doucement au lieu d'être coupé
  const b = el.querySelector('.isl-txt b'), box = el.querySelector('.isl-txt');
  if (mode === 'mini' && b && box && b.scrollWidth > box.clientWidth + 2) { const d = b.scrollWidth - box.clientWidth; b.style.setProperty('--sx', `-${d}px`); b.style.setProperty('--sd', `${Math.max(4, d / 18)}s`); b.classList.add('scroll'); }
}

function toast(msg, ms = 2400) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, ms);
}

/* =====================================================
   Événements
   ===================================================== */

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (ui.periodOpen && (!el || !el.dataset.act.startsWith('period'))) { ui.periodOpen = false; ui.noAnim = true; render(); }
  if (!el) return;
  const act = el.dataset.act, v = el.dataset.v;
  const sheetHabit = () => S.habits.find(x => x.id === ui.sheet);
  const redraw = () => { ui.noAnim = true; render(); };

  switch (act) {
    // Questionnaire (facultatif)
    case 'start-ob': ui = { ...ui, onboarding: true, step: 2, obMin: 2, dir: 'fwd', draft: emptyDraft() }; render(); $('#screen').scrollTop = 0; break;
    case 'skip-ob': ui.onboarding = false; save(); redraw(); break;
    case 'pick-status': ui.draft.status = v; keepScroll(); break;
    case 'pick-rhythm': ui.draft.rhythm = v; keepScroll(); break;
    case 'pick-neuro': { const n = ui.draft.neuro || [];
      ui.draft.neuro = n.includes(v) ? n.filter(x => x !== v) : v === 'non' ? ['non'] : [...n.filter(x => x !== 'non'), v];
      keepScroll(); break; }
    case 'pick-domain': case 'pick-habit': {
      const a = act === 'pick-domain' ? ui.draft.domains : ui.draft.habits, i = a.indexOf(v);
      i < 0 ? a.push(v) : a.splice(i, 1);
      if (act === 'pick-habit' && !ui.draft.touched.includes(v)) ui.draft.touched.push(v);   // une suggestion touchée n'en est plus une
      keepScroll(); break;
    }
    case 'next':
      if (ui.step === STEPS - 1) startGenerating();
      else { ui.step++; ui.dir = 'fwd'; render(); $('#screen').scrollTop = 0; }
      break;
    case 'back':
      if (ui.step <= ui.obMin) { ui.onboarding = false; redraw(); }
      else { ui.step--; ui.dir = 'bck'; render(); $('#screen').scrollTop = 0; }
      break;
    case 'wrap-open': openWrap(+v); break;
    case 'wrap-next': wrapGo(1); break;
    case 'wrap-prev': wrapGo(-1); break;
    case 'wrap-close': closeWrap(); break;
    case 'wrap-focus': closeWrap(); openSheet('dom:' + v); break;
    // Depuis la fiche : noter dans ce domaine (journal filtré) ou ajouter une habitude
    case 'dom-journal': ui.sheet = null; ui.sheetBack = null; $('#sheet').hidden = true; ui.tab = 'today'; ui.filter = v; ui.day = today(); redraw(); $('#screen').scrollTop = 0; break;
    case 'add-in': { const h = { id: uid(), domain: v, name: ``, h: .5, w: 3 }; S.habits.push(h); openSheet(h.id); setTimeout(() => $('#h-name')?.focus(), 520); break; }
    case 'bubble-off': S.bubbleOff = today(); save(); redraw(); break;
    case 'dismiss-banner': S.profile.dismissed = true; save(); redraw(); break;

    // Période de l'équilibre
    case 'period-toggle': ui.periodOpen = !ui.periodOpen; redraw(); break;
    case 'period': ui.period = +v; ui.periodOpen = false; ui.animCurve = true; redraw(); break;

    // Filtres et jour
    case 'filter': ui.filter = v; if (el.closest('.chip') || el.closest('.cta-card') || el.closest('.afil')) ui.slide = 0; redraw(); if (ui.sheet === 'filters') renderSheet(); break;
    case 'all-doms': ui.allDoms = !ui.allDoms; redraw(); break;
    case 'show': ui.show = v; redraw(); if (ui.sheet === 'filters') renderSheet(); break;
    case 'open-filters': openSheet('filters'); break;
    case 'tab': ui.tab = v; ui.slide = 0; ui.periodOpen = false; ui.animCurve = true; render(); $('#screen').scrollTop = 0; break;
    // La liste des habitudes vit sur la page « Aujourd'hui »
    case 'goto': case 'focus': {
      // « Voir Social » : la fiche du domaine, qui explique où tu en es
      if (act === 'focus') { openSheet('dom:' + v); break; }
      const was = ui.tab || 'today';
      ui.tab = 'today'; ui.slide = 0; redraw();
      if (act === 'focus' || was !== 'today') $('#screen').scrollTop = 0;
      else requestAnimationFrame(() => $('#habits-blk')?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }));
      break;
    }
    case 'slide-name': ui.tab = 'balance'; ui.slideName = v; ui.animCurve = true; render(); break;
    case 'show-cycle': ui.show = { all: 'todo', todo: 'done', done: 'all' }[ui.show]; redraw(); break;
    case 'slide': { const c = $('#carousel'); ui.slide = +v; if (c) goSlide(c, +v); document.querySelectorAll('.sdots button').forEach((b, i) => b.setAttribute('aria-selected', i === +v)); break; }
    case 'day': ui.day = v; redraw(); break;

    // Cocher : fait ou pas fait, pour le jour choisi
    case 'toggle': {
      const h = S.habits.find(x => x.id === v), d = ui.day;
      const i = S.logs.findIndex(l => l.habit === v && l.day === d);
      if (i >= 0) { S.logs.splice(i, 1); ui.pop = null; }
      else { S.logs.push({ habit: v, day: d, h: h.h, domain: h.domain }); ui.pop = v; if (d === today()) islandFlash(h); }
      // Les cases faites descendent : on anime le déplacement (FLIP)
      const before = {};
      document.querySelectorAll('.hrow').forEach(r => before[r.querySelector('.habit').dataset.v] = r.getBoundingClientRect().top);
      save(); redraw(); ui.pop = null;
      document.querySelectorAll('.hrow').forEach(r => {
        const id = r.querySelector('.habit').dataset.v, dy = before[id] - r.getBoundingClientRect().top;
        if (dy) r.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.2,.8,.2,1)' });
      });
      break;
    }

    // Modifier
    case 'island': ui.islandOpen = !ui.islandOpen; renderIsland(); break;
    case 'island-pick': ui.islandIdx = +v; renderIsland(); break;
    case 'edit': openSheet(v); break;
    case 'add': {
      const dom = ui.filter !== 'all' ? ui.filter : (S.habits.length ? S.habits[S.habits.length - 1].domain : 'etudes');
      const h = { id: uid(), domain: dom, name: ``, h: .5, w: 3 };
      S.habits.push(h); openSheet(h.id);
      setTimeout(() => $('#h-name')?.focus(), 520); break;
    }
    case 'close-sheet': closeSheet(); break;
    case 'h-domain': sheetHabit().domain = v; save(); renderSheet(); break;
    case 'h-dur': { const h = sheetHabit(); h.h = Math.min(9, Math.max(.25, h.h + (+v) * (h.h >= 2 ? .5 : .25))); save(); renderSheet(); break; }
    case 'h-freq': { const h = sheetHabit(); h.w = Math.min(7, Math.max(1, h.w + (+v))); save(); renderSheet(); break; }
    case 'h-del': {
      S.habits = S.habits.filter(x => x !== sheetHabit());
      ui.sheet = null; $('#sheet').hidden = true; save(); redraw(); if (ui.sheetBack) { const b = ui.sheetBack; ui.sheetBack = null; openSheet(b); }
      toast(`Habitude supprimée. Ton historique reste.`); break;
    }


    // Durée réelle : ce que tu as vraiment fait ce jour-là
    case 'log-dur': {
      const lg = S.logs.find(l => l.habit === ui.sheet && l.day === ui.day);
      if (lg) { lg.h = Math.min(12, Math.max(.25, lg.h + (+v) * (lg.h >= 2 ? .5 : .25))); save(); renderSheet(); ui.noAnim = true; render(); }
      break;
    }
    // Même réglage, directement sous l'habitude cochée (sans appui long)
    case 'row-dur': {
      const [id, step] = v.split('|');
      const lg = S.logs.find(l => l.habit === id && l.day === ui.day);
      if (lg) { lg.h = Math.min(12, Math.max(.25, lg.h + (+step) * (lg.h >= 2 ? .5 : .25))); save(); ui.noAnim = true; render(); }
      break;
    }


    // Chrono start / stop : le temps mesuré remplace le temps noté du jour
    case 'chrono-start': {
      if (S.timer && S.timer.habit !== v) stopChrono();
      S.timer = { habit: v, t0: Date.now() }; save(); ui.noAnim = true; render(); break;
    }
    case 'chrono-stop': stopChrono(); break;

    // Accessibilité
    case 'night-off': ui.nightOff = true; ui.noAnim = true; render(); break;
    case 'night-toggle': S.night = S.night === false; save(); renderSheet(); break;
    case 'open-breathe': openSheet('breathe'); startBreath(); break;
    case 'a11y-text': S.a11y = { ...a11y(), text: +v }; save(); renderSheet(); ui.noAnim = true; render(); break;
    case 'a11y-toggle': S.a11y = { ...a11y(), [v]: !a11y()[v] }; save(); renderSheet(); ui.noAnim = true; render(); break;
    // Rappel doux
    case 'rem-add': addReminder(); break;
    case 'rem-del': S.reminders = (S.reminders || []).filter(r => r.id !== v); save(); renderSheet(); break;

    // Données : sauvegarde, tableau, import
    case 'export-json': exportJson(); break;
    case 'export-csv': exportCsv(); break;
    case 'import': $('#import-file').click(); break;
    case 'install': if (installEvt) { installEvt.prompt(); installEvt = null; renderSheet(); } break;

    // Repartir d'aujourd'hui : on garde les habitudes, l'historique est rangé de côté
    case 'restart-today':
      if (confirm(`Repartir d'aujourd'hui ? Tes habitudes restent. L'historique est rangé de côté (il reste dans tes exports).`)) {
        S.archive = (S.archive || []).concat(S.logs.filter(l => l.day < today()));
        S.logs = S.logs.filter(l => l.day >= today());
        S.start = Date.now(); prevShape = []; prevMark = {};
        save(); closeSheet(); toast(`On repart d'aujourd'hui. Sans pression.`);
      }
      break;
    // Réglages
    case 'open-settings': ui.tab = 'settings'; render(); $('#screen').scrollTop = 0; break;
    case 'rhythm': S.rhythm = v; save(); renderSheet(); redraw(); break;
    case 'retake':
      ui.sheet = null; $('#sheet').hidden = true;
      ui = { ...ui, onboarding: true, step: 2, obMin: 2, dir: 'fwd', draft: emptyDraft() }; render(); $('#screen').scrollTop = 0; break;
    case 'wipe':
      if (confirm(`Tout remettre à zéro ? Tes habitudes et ton historique seront effacés.`)) {
        if (confirm(`Télécharger une sauvegarde avant ?`)) exportJson();
        S = starter(); save(); ui.sheet = null; $('#sheet').hidden = true; ui.filter = 'all'; ui.day = today(); prevShape = []; prevMark = {}; redraw();
      }
      break;

    // Démo : un mois d'historique réaliste pour voir une vraie courbe
    case 'demo-month': {
      clearInterval(genTimer);
      seedMonth();
      save(); $('#sheet').hidden = true; $('#toast').hidden = true; prevShape = []; prevMark = {};
      ui = { onboarding: false, generating: false, filter: 'all', show: 'all', day: today(), period: 30, periodOpen: false, animCurve: true, step: 0, obMin: 0, dir: 'fwd', sheet: null, draft: emptyDraft() };
      render(); $('#screen').scrollTop = 0; break;
    }

    // Outils de démo, hors de l'écran du téléphone
    case 'demo-reset': case 'demo-onboarding':
      clearInterval(genTimer);
      S = starter(); save(); $('#sheet').hidden = true; $('#toast').hidden = true;
      prevShape = []; prevMark = {};
      ui = { onboarding: act === 'demo-onboarding', generating: false, filter: 'all', show: 'all', day: today(), period: 7, periodOpen: false, animCurve: true, step: 0, obMin: 0, dir: 'fwd', sheet: null, draft: emptyDraft() };
      render(); $('#screen').scrollTop = 0; break;
  }
});

document.addEventListener('input', e => {
  if (e.target.id === 'h-name') {
    const h = S.habits.find(x => x.id === ui.sheet);
    if (h) { h.name = e.target.value; save(); }
  }
});

// Re-rendu d'une page de questionnaire sans la rejouer ni perdre le défilement
function keepScroll() {
  const sc = $('#screen'), st = sc.scrollTop;
  ui.dir = ''; render(); sc.scrollTop = st;
}


/* ---------- Carrousel de graphiques : glisser au doigt, à la souris, ou toucher un point ---------- */

// Fait défiler l'écran en douceur vers une position (animé à la main, comme le carrousel)
// Position d'un bloc dans l'écran défilant (juste, même quand le texte est agrandi)
const topOf = el => { const sc = $('#screen'); return el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 8; };
let screenRaf = 0;
function scrollScreen(top) {
  const sc = $('#screen'); cancelAnimationFrame(screenRaf);
  const from = sc.scrollTop, t0 = performance.now();
  const step = now => {
    const k = Math.min(1, (now - t0) / (reduced() ? 1 : 520));
    sc.scrollTop = from + (top - from) * EASE(k);
    if (k < 1) screenRaf = requestAnimationFrame(step);
  };
  screenRaf = requestAnimationFrame(step);
}

// Glisse vers un graphique (animé à la main : plus fiable que le défilement fluide du navigateur avec l'aimantation)
// Distance entre deux cartes (la carte suivante dépasse un peu : on voit qu'on peut glisser)
const slideStep = c => c.children.length > 1 ? c.children[1].offsetLeft - c.children[0].offsetLeft : c.clientWidth;
let slideRaf = 0;
function goSlide(c, i) {
  cancelAnimationFrame(slideRaf);
  const from = c.scrollLeft, to = Math.min(i * slideStep(c), c.scrollWidth - c.clientWidth), t0 = performance.now();
  c.classList.add('tween');
  const step = now => {
    const k = Math.min(1, (now - t0) / (reduced() ? 1 : 480));
    c.scrollLeft = from + (to - from) * EASE(k);
    if (k < 1) slideRaf = requestAnimationFrame(step); else c.classList.remove('tween');
  };
  slideRaf = requestAnimationFrame(step);
}
document.addEventListener('scroll', e => {
  const c = e.target;
  if (!c || c.id !== 'carousel') return;
  const i = Math.round(c.scrollLeft / slideStep(c));
  if (i !== ui.slide) {
    ui.slide = i;
    document.querySelectorAll('.sdots button').forEach((b, k) => b.setAttribute('aria-selected', k === i));
  }
}, true);

let suppressClick = false;
document.addEventListener('click', e => { if (suppressClick) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
let drag = null;                                           // glisser à la souris (le doigt le fait déjà tout seul)
document.addEventListener('pointerdown', e => {
  const c = e.target.closest && e.target.closest('#carousel');
  if (!c || e.pointerType !== 'mouse' || e.target.closest('.info')) return;
  drag = { c, x: e.clientX, left: c.scrollLeft, moved: false };
});
window.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (Math.abs(dx) > 4) { drag.moved = true; drag.c.classList.add('dragging'); }
  if (drag.moved) drag.c.scrollLeft = drag.left - dx;
});
window.addEventListener('pointerup', () => {
  if (!drag) return;
  const { c, moved } = drag; drag = null;
  if (moved) { suppressClick = true; setTimeout(() => suppressClick = false, 0); }   // un glissé ne doit pas compter comme un clic
  c.classList.remove('dragging');
  goSlide(c, Math.max(0, Math.min(c.children.length - 1, Math.round(c.scrollLeft / slideStep(c)))));
});
/* Horloge du cadre téléphone */
function tick() { $('#clock').textContent = new Date().toLocaleTimeString('fr-CH', { hour: '2-digit', minute: '2-digit' }); }
tick(); setInterval(tick, 20000);


/* ---------- Les yeux suivent le doigt ou la souris ---------- */
const look = { x: null, y: null };
let lookTimer;
const lookAt = e => { look.x = e.clientX; look.y = e.clientY; clearTimeout(lookTimer); };
window.addEventListener('pointermove', lookAt);
window.addEventListener('pointerdown', lookAt);
window.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') lookTimer = setTimeout(() => look.x = null, 1400); });
document.addEventListener('mouseleave', () => look.x = null);

const eyeState = new WeakMap();
function eyes() {
  document.querySelectorAll('.char, .tile, .uml, .set-eyes, svg.mc:not([data-static])').forEach(el => {
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    let tx = 0, ty = 0;                                   // regard cible, de -1 à 1
    if (look.x != null) {
      const dx = look.x - (r.left + r.width / 2), dy = look.y - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160);
      tx = dx / d * k; ty = dy / d * k;
    }
    const s = eyeState.get(el) || { x: 0, y: 0 };
    s.x += (tx - s.x) * .14; s.y += (ty - s.y) * .14;     // glisse sans à-coup
    eyeState.set(el, s);
    if (el.classList.contains('uml')) {                   // les deux points du ö
      el.style.setProperty('--ux', (s.x * .03).toFixed(4));
      el.style.setProperty('--uy', (s.y * .03).toFixed(4));
      return;
    }
    if (el.classList.contains('set-eyes')) {              // petits yeux du bouton réglages
      el.querySelectorAll('.pupil').forEach(n => n.style.transform = `translate(${(s.x * .75).toFixed(2)}px, ${(s.y * .75).toFixed(2)}px)`);
      return;
    }
    const move = (sel, m) => el.querySelectorAll(sel).forEach(n =>
      n.style.transform = `translate(${(s.x * m).toFixed(2)}px, ${(s.y * m).toFixed(2)}px)`);
    const z = el.classList.contains('mc') ? 1.3 : 1;
    move('.eye', 26 * z); move('.face', 6 * z); move('.beak', 12 * z);  // les yeux bougent le plus, le visage un peu
  });
  requestAnimationFrame(eyes);
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(eyes);

/* Un mois d'historique réaliste (démo et aperçus) */
function seedMonth() {
    S = starter(); S.profile.dismissed = true; S.start = Date.now() - 30 * DAY;
    let seed = 7;                                              // aléatoire fixe : la même courbe à chaque fois
    const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    for (let i = 30; i >= 0; i--) {
      const date = new Date(Date.now() - i * DAY), weekend = [0, 6].includes(date.getDay());
      const progress = 1 - i / 30;                             // on s'installe peu à peu : 0 → 1
      S.habits.forEach(h => {
        let p = h.w / 7 * (.45 + .75 * progress);             // de 45 % à 120 % de ce qui était prévu
        if (weekend && h.domain === 'etudes') p *= .35;
        if (weekend && ['social', 'repos'].includes(h.domain)) p *= 1.5;
        if (i > 14 && i < 21 && ['sport', 'etudes'].includes(h.domain)) p *= .3;   // une semaine creuse, comme dans la vraie vie
        if (rnd() < Math.min(.95, p)) S.logs.push({ habit: h.id, day: dayKey(date), h: h.h, domain: h.domain });
      });
    }
}

/* Un mois où tout est pile dans la mesure (aperçu « équilibré ») : chaque habitude cochée autant de fois que prévu */
function seedBalanced() {
  S = starter(); S.profile.dismissed = true; S.start = Date.now() - 30 * DAY;
  S.habits.forEach(h => {
    for (let i = 30; i >= 0; i--) {
      const date = new Date(Date.now() - i * DAY);
      if (Math.floor((i + 1) * h.w / 7) !== Math.floor(i * h.w / 7)) S.logs.push({ habit: h.id, day: dayKey(date), h: h.h, domain: h.domain });
    }
  });
}

/* ---------- Aperçus pour le labo des couleurs (app.html?screen=…) ---------- */
// Le labo charge l'app dans des cadres, chacun sur un écran précis, sans rien enregistrer,
// et lui envoie les couleurs par message : tout se met à jour partout, en direct.
function previewScreen(n) {
  document.body.classList.add('preview');
  const ob = (step, draft = {}) => { ui.onboarding = true; ui.step = step; ui.draft = { ...emptyDraft(), ...draft }; };
  ui.onboarding = false;
  const std = { status: 'etudiant', domains: ['etudes', 'sport', 'sommeil', 'repos'] };
  switch (n) {
    case 'welcome': ob(0); break;
    case 'explain': ob(1); break;
    case 'status': ob(2, { status: 'etudiant' }); break;
    case 'domains': ob(3, std); break;
    case 'rythme': ob(4, std); break;
    case 'habits': ob(5, { ...std, domains: ['etudes', 'sport', 'sommeil'], habits: ['etudes:1', 'sport:1'], touched: ['etudes:1', 'sport:1'] }); break;
    case 'generating': ob(5); ui.generating = true; break;
    case 'start': ui.slideName = 'Pour toi'; break;                        // tracker de départ : carte « fais-le à ta mesure »
    case 'focus-cta': seedMonth(); ui.slideName = 'À regarder'; break;
    case 'radar-focus': seedMonth(); ui.filter = 'sport'; ui.slideName = 'Équilibre'; break;
    case 'radar-ok': seedBalanced(); ui.slideName = 'Équilibre'; break;
    case 'courbe-ok': seedBalanced(); ui.slideName = 'Évolution'; ui.period = 30; break;
    case 'equilibre': seedMonth(); ui.slideName = 'Équilibre'; break;
    case 'evolution': seedMonth(); ui.slideName = 'Évolution'; ui.period = 30; break;
    case 'month': seedMonth(); ui.period = 30; break;
    case 'regularite': seedMonth(); ui.slideName = 'Régularité'; break;
    case 'repartition': seedMonth(); ui.slideName = 'Répartition'; break;
    case 'filtre': seedMonth(); ui.filter = 'sport'; ui.show = 'todo'; break;
    case 'nuit': ui.forceNight = true; break;
    case 'semaine': seedMonth(); ui.forceWeek = true; ui.slideName = 'Ta semaine'; break;
    case 'envers': seedMonth(); ui.fakeStatus = { etudes: 'in', sport: 'high', sommeil: 'in', social: 'in', repos: 'in', projets: 'in' }; ui.slideName = 'À regarder'; break;
    case 'envers-domaine': seedMonth(); ui.fakeStatus = { etudes: 'in', sport: 'high', sommeil: 'in', social: 'in', repos: 'in', projets: 'in' }; ui.filter = 'sport'; break;
    case 'pause': seedMonth(); ui.sheet = 'breathe'; break;
    case 'domaine-etudes': case 'domaine-sport': case 'domaine-sommeil': case 'domaine-social': case 'domaine-repos': case 'domaine-projets': case 'domaine-ecrans': case 'domaine-obligations':
      seedMonth(); ui.filter = n.slice(8); break;
    case 'edit': seedMonth(); ui.sheet = S.habits[0].id; break;
    case 'settings': seedMonth(); ui.tab = 'settings'; break;
  }
}

window.addEventListener('message', e => {                                  // couleurs envoyées par le labo
  const m = e.data;
  if (!m || m.type !== 'metron-tokens') return;
  const root = document.documentElement;
  (m.clear || []).forEach(k => root.style.removeProperty(k));
  Object.entries(m.vars || {}).forEach(([k, v]) => root.style.setProperty(k, v));
  if (m.theme) root.dataset.theme = m.theme; else delete root.dataset.theme;
  ui.noAnim = true; render();                                              // l'écran recalcule ses couleurs d'accent
});

/* =====================================================
   Données : sauvegarde, tableau, import
   ===================================================== */

function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
function exportJson() {
  download(`metron-${today()}.json`, JSON.stringify({ app: 'metron', version: 2, exported: new Date().toISOString(), data: S }, null, 2), 'application/json');
  toast(`Sauvegarde téléchargée.`);
}
function exportCsv() {
  const q = v => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [['jour', 'habitude', 'domaine', 'heures']];
  (S.archive || []).concat(S.logs).sort((a, b) => a.day < b.day ? -1 : a.day > b.day ? 1 : 0).forEach(l => {
    const h = S.habits.find(x => x.id === l.habit);
    rows.push([l.day, h ? h.name : '(habitude supprimée)', dname(l.domain), String(l.h).replace('.', ',')]);
  });
  download(`metron-${today()}.csv`, '﻿' + rows.map(r => r.map(q).join(';')).join('\n'), 'text/csv;charset=utf-8');
  toast(`Tableau téléchargé.`);
}
$('#import-file').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try {
    const obj = JSON.parse(await f.text()), d = obj.data || obj;
    if (!d || !Array.isArray(d.habits) || !Array.isArray(d.logs) || !d.profile) throw new Error('format');
    if (!confirm(`Importer cette sauvegarde ? Elle remplace tes données actuelles (${d.habits.length} habitudes, ${d.logs.length} jours cochés).`)) return;
    S = { rhythm: 'normal', labels: {}, start: Date.now(), ...d };
    save(); prevShape = []; prevMark = {}; ui.filter = 'all'; ui.sheet = null; $('#sheet').hidden = true;
    ui.noAnim = true; render(); toast(`Sauvegarde importée.`);
  } catch (err) { toast(`Ce fichier n'est pas une sauvegarde Metrön.`, 3200); }
});

/* =====================================================
   Rappel doux et installation
   ===================================================== */

let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
window.addEventListener('appinstalled', () => { installEvt = null; });

// Rappels écrits par la personne : un texte et une heure, une fois par jour
async function addReminder() {
  const text = ($('#rem-text')?.value || '').trim(), time = $('#rem-time')?.value || '19:00';
  if (!text) { toast(`Écris d'abord ton rappel.`); $('#rem-text')?.focus(); return; }
  const passed = new Date().toTimeString().slice(0, 5) >= time;              // déjà passé aujourd'hui : il commence demain
  S.reminders = [...(S.reminders || []), { id: uid(), text, time, last: passed ? today() : '' }];
  save(); renderSheet(); toast(`Rappel ajouté à ${time}.`);
  if (typeof Notification !== 'undefined' && Notification.permission === 'default') { try { await Notification.requestPermission(); renderSheet(); } catch (e) {} }
}
async function notify(title, body) {
  try {
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    if (reg) return reg.showNotification(title, { body, icon: 'icon.svg', badge: 'icon.svg', tag: 'metron-rappel', data: { url: 'app.html?quick=today' } });
    new Notification(title, { body, icon: 'icon.svg' });
  } catch (e) {}
}
// Toutes les 30 secondes : chaque rappel arrive une fois par jour, à son heure (notification, sinon message dans l'app)
setInterval(() => {
  if (PREVIEW || !(S.reminders || []).length) return;
  const hhmm = new Date().toTimeString().slice(0, 5);
  S.reminders.filter(r => r.last !== today() && hhmm >= r.time).forEach(r => {
    r.last = today(); save();
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') notify(`Metrön`, r.text);
    else toast(r.text, 4000);
  });
}, 30000);

// Chrono : arrêter = noter le temps mesuré pour ce jour (au moins 1 min)
function stopChrono() {
  const t = S.timer; if (!t) return;
  S.timer = null;
  const h = S.habits.find(x => x.id === t.habit);
  if (!h) { save(); ui.noAnim = true; render(); return; }
  const hrs = Math.max(1, Math.round((Date.now() - t.t0) / 60000)) / 60, d = dayKey(t.t0);
  const lg = S.logs.find(l => l.habit === h.id && l.day === d);
  if (lg) lg.h = hrs; else S.logs.push({ habit: h.id, day: d, h: hrs, domain: h.domain });
  save(); ui.noAnim = true; render();
  toast(`${h.name} : ${fmtDur(hrs)} enregistrées.`, 3000);
}
// Chaque seconde : le temps défile sur la ligne et dans l'île
setInterval(() => {
  if (!S.timer) return;
  const s = fmtClock(Date.now() - S.timer.t0);
  document.querySelectorAll('.chrono-t').forEach(el => el.textContent = s);
}, 1000);

if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !PREVIEW) navigator.serviceWorker.register('sw.js').catch(() => {});

/* Raccourcis de l'icône (appui long sur l'écran d'accueil) : ?quick=check coche la prochaine habitude, ?quick=balance ouvre l'équilibre */
function runQuick() {
  const q = new URLSearchParams(location.search).get('quick');
  if (!q || PREVIEW || ui.onboarding) return;
  history.replaceState(null, '', location.pathname);
  if (q === 'check') {
    const h = nextHabit();
    if (h) { S.logs.push({ habit: h.id, day: today(), h: h.h, domain: h.domain }); save(); toast(`✓ ${h.name}`, 2600); }
    else toast(`Tout est déjà noté pour aujourd'hui.`);
  }
  if (q === 'balance') ui.slideName = 'Équilibre';
}

/* Appui long sur une habitude : régler sa durée réelle */
let lpTimer = 0, lpFired = false;
document.addEventListener('pointerdown', e => {
  const h = e.target.closest && e.target.closest('.habit');
  if (!h) return;
  lpFired = false;
  lpTimer = setTimeout(() => { lpFired = true; ui.day = ui.day || today(); openSheet(h.dataset.v); }, 520);
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(t => document.addEventListener(t, () => {
  clearTimeout(lpTimer);
  if (t === 'pointerup' && lpFired) { suppressClick = true; setTimeout(() => { suppressClick = false; lpFired = false; }, 0); }
}));
document.addEventListener('scroll', () => clearTimeout(lpTimer), true);


/* =====================================================
   Le poussin dans l'app : usages décalés
   ===================================================== */

/* Il s'endort à 23 h : le tableau de bord se réduit à lui et à une phrase */
function viewNight() {
  return `<section class="night-screen sl" ${slStyle('regular')}>
    <div class="night-art">${chick({ acc: ['lune'], pal: 'sommeil', deco: true })}</div>
    <h1>Bonne nuit.</h1>
    <p>On s'y remet demain. Rien ne presse.</p>
    <button class="night-link" data-act="night-off">Ouvrir quand même</button>
  </section>`;
}
const isNight = () => { const h = new Date().getHours(); return !ui.nightOff && (ui.forceNight || ((h >= 23 || h < 5) && S.night !== false)); };

/* Le bilan du dimanche : il lit le journal de ta semaine */
const isWeekCard = () => ui.forceWeek || (new Date().getDay() === 0 && new Date().getHours() >= 17);
function viewWeekCta() {
  const m7 = measure(Date.now(), 7), days = lastDays();
  const active = days.filter(d => S.logs.some(l => l.day === d)).length, done = S.logs.filter(l => inWindow(l.day, 7)).length;
  const inN = m7.filter(x => x.s === 'in').length;
  return `<div class="card slide-card cta-card cta-week sl" ${slStyle('week')}>
    <p class="cta-eyebrow">Dimanche soir</p>
    <h3 class="cta-title">Ta semaine</h3>
    <p class="cta-sub">${active} jour${plural(active)} actif${plural(active)} · ${done} case${plural(done)} cochée${plural(done)}<br>${inN} domaine${plural(inN)} sur ${m7.length} dans ta mesure</p>
    <div class="cta-row"><button class="cta-btn" data-act="slide-name" data-v="Équilibre">Voir l'équilibre</button></div>
    <div class="cta-char">${chick({ acc: ['livre'], mood: 'focus', deco: true })}</div>
  </div>`;
}

/* Au centre du radar, il regarde le domaine qui a besoin d'attention */
function radarChick(m, ang) {
  const off = m.filter(x => x.s !== 'in' && x.s !== 'obs').sort((a, b) => Math.abs(b.p - .55) - Math.abs(a.p - .55))[0];
  const i = off ? m.indexOf(off) : -1;
  const look = i >= 0 ? [Math.cos(ang(i)) * .95, Math.sin(ang(i)) * .95] : [0, 0];
  const mood = !off ? 'happy' : off.s === 'high' ? 'wide' : 'open';
  return `<g class="rcenter" transform="translate(0 -1) scale(.088) translate(-350 -330)" aria-hidden="true">${chickInner({ mood, look, deco: true })}</g>`;
}

/* L'icône de l'onglet (et la couleur du navigateur) prennent le poussin du domaine ouvert */
let iconKey = '';
function updateIcon() {
  if (PREVIEW) return;
  const f = ui.onboarding ? 'all' : ui.filter;
  if (f === iconKey) return;
  iconKey = f;
  const link = document.querySelector('link[rel="icon"]'), meta = document.querySelector('meta[name="theme-color"]');
  // Les icônes PNG de secours (onglet) se mettent de côté pendant qu'un domaine a son icône, pour que le navigateur prenne celle-ci
  document.querySelectorAll('link[data-png-icon], link[rel="icon"][type="image/png"], link[rel="alternate icon"]').forEach(l => {
    if (!l.dataset.pngIcon) l.dataset.pngIcon = l.rel;
    l.rel = f === 'all' ? l.dataset.pngIcon : 'x-icon-off';
  });
  if (f === 'all') { link.href = 'icon.svg'; meta.content = '#FFFFFF'; return; }
  try {
    const bg = resolveColor(`var(--dom-${f}-focus)`);
    const inner = chickInner({ acc: [DOM_ACC[f]], pal: f, mood: 'happy', look: [0, 0], deco: true });
    const svg = standaloneSvg(`<svg viewBox="0 0 100 100"><rect width="100" height="100" rx="26" fill="${bg}"/><g transform="translate(50 56) scale(.1) translate(-350 -330)">${inner}</g></svg>`, f);
    link.href = 'data:image/svg+xml,' + encodeURIComponent(svg);
    meta.content = bg;
  } catch (e) {}
}

/* Pause de 5 minutes : il gonfle et se dégonfle avec toi */
let breathT = 0;
function startBreath() {
  clearInterval(breathT);
  const end = Date.now() + 300000;
  breathT = setInterval(() => {
    const left = Math.max(0, Math.round((end - Date.now()) / 1000)), el = $('#bcount');
    if (el) el.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    if (!left) { clearInterval(breathT); closeSheet(); toast(`Bien joué. Une vraie pause.`, 3000); }
  }, 500);
}
let lpB = 0;                                           // appui long sur le poussin de l'en-tête
document.addEventListener('pointerdown', e => {
  const b = e.target.closest && e.target.closest('.brand');
  if (b) lpB = setTimeout(() => { suppressClick = true; setTimeout(() => suppressClick = false, 700); openSheet('breathe'); startBreath(); }, 600);
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(t => document.addEventListener(t, () => clearTimeout(lpB)));
document.addEventListener('scroll', () => clearTimeout(lpB), true);

/* Hors ligne : une tasse de thé, pas une erreur */
function toastHtml(html, ms = 3400) {
  const t = $('#toast'); t.innerHTML = html; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, ms);
}
window.addEventListener('offline', () => toastHtml(`<span class="tchick">${miniChick({ acc: ['the'], pal: 'repos', mood: 'happy' })}</span><span>Hors ligne : Metrön marche quand même.</span>`));
window.addEventListener('online', () => toast(`De retour en ligne.`));

/* ---------- Ton résumé, façon story : 5 écrans, une fois par semaine et une fois par mois ---------- */

// La semaine se termine le dimanche : le résumé arrive dimanche dès 17 h et reste proposé le lundi.
const lastSunday = () => { const d = new Date(); return dayKey(Date.now() - (d.getDay() === 0 ? 0 : d.getDay()) * DAY); };
const monthKey = () => dayKey(Date.now()).slice(0, 7);
const wrapWeekReady = () => { const d = new Date(); return ui.forceWeek || (d.getDay() === 0 && d.getHours() >= 17) || d.getDay() === 1; };
const wrapMonthReady = () => new Date().getDate() <= 3 && daysActive() >= 14;
// Quel résumé proposer en arrivant (pas encore vu) : le mois d'abord, sinon la semaine
function wrapToOffer() {
  const seen = S.wrapSeen || {};
  if (!S.logs.some(l => inWindow(l.day, 7))) return 0;
  if (wrapMonthReady() && seen.month !== monthKey()) return 30;
  if (wrapWeekReady() && seen.week !== lastSunday()) return 7;
  return 0;
}
function viewWrapCta(n) {
  return `<div class="card slide-card cta-card cta-week sl" ${slStyle('week')}>
    <p class="cta-eyebrow">${n === 30 ? `Nouveau mois` : `Fin de semaine`}</p>
    <h3 class="cta-title">${n === 30 ? `Ton mois en 5 images` : `Ta semaine en 5 images`}</h3>
    <p class="cta-sub">Un petit résumé de ce que tu as noté. Ça prend 30 secondes.</p>
    <div class="cta-row"><button class="cta-btn" data-act="wrap-open" data-v="${n}">Voir mon résumé</button></div>
    <div class="cta-char">${chick({ acc: ['confetti'], mood: 'happy', deco: true })}</div>
  </div>`;
}

// Les chiffres du résumé, sur les n derniers jours
function wrapData(n) {
  const L = S.logs.filter(l => inWindow(l.day, n));
  const hours = L.reduce((a, l) => a + l.h, 0);
  const days = new Set(L.map(l => l.day)).size;
  const span = Math.min(n, Math.max(1, daysActive()));
  const byDom = ORDER.map(id => [id, L.filter(l => l.domain === id).reduce((a, l) => a + l.h, 0)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const awake = byDom.filter(x => x[0] !== 'sommeil');
  const top = (awake[0] || byDom[0] || [null, 0]);
  const m = measure(Date.now(), n);
  const inN = m.filter(z => z.s === 'in').length;
  // Activités par jour de la semaine (lundi → dimanche)
  const wd = [0, 0, 0, 0, 0, 0, 0];
  L.forEach(l => { wd[(new Date(l.day + 'T12:00').getDay() + 6) % 7]++; });
  const best = wd.indexOf(Math.max(...wd));
  const low = m.filter(z => z.s === 'low' || z.s === 'low2').sort((a, b) => a.p - b.p)[0];
  const fmtD = at => new Date(at).toLocaleDateString('fr-CH', { day: 'numeric', month: 'short' });
  return { n, count: L.length, hours, days, span, top, topShare: hours ? Math.round(top[1] / (awake.reduce((a, x) => a + x[1], 0) || hours) * 100) : 0, m, inN, wd, best, low, range: `${fmtD(Date.now() - (n - 1) * DAY)} – ${fmtD(Date.now())}` };
}

const WD_NAMES = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
function wrapSlides(d) {
  const per = d.n === 30 ? `ce mois` : `cette semaine`;
  const s = [];
  // 1. Le total
  s.push(['week', `<p class="wr-eyebrow">${d.n === 30 ? `Ton mois` : `Ta semaine`} · ${esc(d.range)}</p>
    <p class="wr-big" data-count="${d.count}">${d.count}</p>
    <h2 class="wr-title">activité${plural(d.count)} notée${plural(d.count)}</h2>
    <p class="wr-sub">${fmtDur(d.hours)} au total. Actif ${d.days} jour${plural(d.days)} sur ${d.span}.</p>
    <div class="wr-char">${chick({ acc: ['confetti'], mood: 'happy', deco: true })}</div>`]);
  // 2. Le domaine phare
  if (d.top[0]) s.push(['regular', `<p class="wr-eyebrow">Ton domaine phare</p>
    <i class="wr-shape ddot sh-${d.top[0]}" style="background:var(--dom-${d.top[0]}-focus)" aria-hidden="true"></i>
    <h2 class="wr-title wr-xl">${esc(dname(d.top[0]))}</h2>
    <p class="wr-sub">${fmtDur(d.top[1])} ${per}${d.top[0] !== 'sommeil' && d.topShare ? `, soit ${d.topShare} % de ton temps noté hors sommeil` : ``}.</p>
    <div class="wr-char">${chick({ acc: [DOM_ACC[d.top[0]]], pal: d.top[0], mood: 'happy', deco: true })}</div>`]);
  // 3. L'équilibre
  if (d.m.length) s.push(['balance', `<p class="wr-eyebrow">Ton équilibre</p>
    <p class="wr-big" data-count="${d.inN}">${d.inN}<span class="wr-of"> / ${d.m.length}</span></p>
    <h2 class="wr-title">domaine${plural(d.inN)} dans ta mesure</h2>
    <ul class="wr-bars">${d.m.map(z => `<li><span><i class="ddot sh-${z.id}" style="background:var(--dom-${z.id})" aria-hidden="true"></i>${esc(z.name)}</span><span class="bal-track"><i class="bal-zone"></i><i class="bal-dot" style="left:${z.p * 100}%;background:var(--dom-${z.id}-focus)"></i></span></li>`).join('')}</ul>`]);
  // 4. Le jour le plus actif
  const max = Math.max(1, ...d.wd);
  s.push(['curve', `<p class="wr-eyebrow">Ton jour le plus actif</p>
    <h2 class="wr-title wr-xl">${d.n === 30 ? `Le ${WD_NAMES[d.best]}` : `${WD_NAMES[d.best].charAt(0).toUpperCase()}${WD_NAMES[d.best].slice(1)}`}</h2>
    <div class="wr-week" aria-hidden="true">${d.wd.map((c, i) => `<span class="${i === d.best ? 'on' : ''}"><i style="height:${Math.round(c / max * 100)}%"></i><small>${WD_NAMES[i].charAt(0).toUpperCase()}</small></span>`).join('')}</div>
    <p class="wr-sub">${d.wd[d.best]} activité${plural(d.wd[d.best])} notée${plural(d.wd[d.best])} ${d.n === 30 ? `les ${WD_NAMES[d.best]}s` : `ce jour-là`}.</p>`]);
  // 5. Pour la suite : une seule idée, sans pression
  s.push(['focus', `<p class="wr-eyebrow">Pour la suite</p>
    <h2 class="wr-title">${d.low ? `Un peu de ${esc(d.low.name.toLowerCase())} ?` : `Continue comme ça.`}</h2>
    <p class="wr-sub">${d.low ? `C'est le domaine le plus loin de ta mesure. Une petite habitude suffirait, si tu en as envie.` : `Ton équilibre tient. Pas besoin d'en faire plus.`}</p>
    <div class="wr-actions">${d.low ? `<button class="wr-btn" data-act="wrap-focus" data-v="${d.low.id}">Voir ${esc(d.low.name)}</button>` : ``}<button class="wr-btn ghost" data-act="wrap-close">Terminer</button></div>
    <div class="wr-char">${chick({ mood: d.low ? 'open' : 'happy', look: [0, 0], deco: true })}</div>`]);
  return s;
}

let wrapT = 0;
const WRAP_MS = 6500;
function openWrap(n) {
  const d = wrapData(n);
  ui.wrap = { n, i: 0, slides: wrapSlides(d) };
  S.wrapSeen = { ...(S.wrapSeen || {}), [n === 30 ? 'month' : 'week']: n === 30 ? monthKey() : lastSunday() };
  save();
  let el = $('#wrap');
  if (!el) { el = document.createElement('div'); el.id = 'wrap'; el.className = 'story'; $('#phone').appendChild(el); }
  el.hidden = false;
  renderWrap();
}
function renderWrap() {
  const w = ui.wrap, el = $('#wrap'); if (!w || !el) return;
  const [k, html] = w.slides[w.i];
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', w.n === 30 ? 'Ton mois en résumé' : 'Ta semaine en résumé');
  el.innerHTML = `<div class="wr-slide sl" ${slStyle(k)}>
    <div class="wr-prog" aria-hidden="true">${w.slides.map((_, i) => `<i class="${i < w.i ? 'done' : i === w.i ? 'now' : ''}"><b style="animation-duration:${WRAP_MS}ms"></b></i>`).join('')}</div>
    <button class="wr-x" data-act="wrap-close" aria-label="Fermer le résumé">✕</button>
    <button class="wr-prev" data-act="wrap-prev" aria-label="Écran précédent"></button>
    <button class="wr-next" data-act="wrap-next" aria-label="Écran suivant"></button>
    <div class="wr-body" aria-live="polite">${html}</div>
  </div>`;
  // Les gros chiffres montent jusqu'à leur valeur
  if (!reduced()) el.querySelectorAll('[data-count]').forEach(n => {
    const to = +n.dataset.count, rest = n.innerHTML.replace(/^\d+/, ''), t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 900); n.innerHTML = Math.round(to * EASE(k)) + rest; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  // Avance toute seule, sauf sur le dernier écran ou si les animations sont réduites
  clearTimeout(wrapT);
  el.classList.toggle('still', reduced());
  if (!reduced() && w.i < w.slides.length - 1) wrapT = setTimeout(() => wrapGo(1), WRAP_MS);
}
function wrapGo(dir) {
  const w = ui.wrap; if (!w) return;
  const i = w.i + dir;
  if (i < 0) return;
  if (i >= w.slides.length) return closeWrap();
  w.i = i; renderWrap();
}
function closeWrap() {
  clearTimeout(wrapT); ui.wrap = null;
  const el = $('#wrap'); if (el) { el.hidden = true; el.innerHTML = ''; }
  ui.noAnim = true; render();
}
document.addEventListener('keydown', e => {
  if (!ui.wrap) return;
  if (e.key === 'Escape') closeWrap();
  else if (e.key === 'ArrowRight') wrapGo(1);
  else if (e.key === 'ArrowLeft') wrapGo(-1);
});

if (PREVIEW) previewScreen(PREVIEW);
if (!ui.onboarding && !PREVIEW) save();      // à la première ouverture, rien n'est gardé tant que l'accueil n'est pas passé
runQuick();
render();
if (ui.sheet) renderSheet();

/* Échap ferme la feuille ouverte ; la feuille prend le focus pour les lecteurs d'écran */
document.addEventListener('keydown', e => { if (e.key === 'Escape' && ui.sheet) closeSheet(); });
new MutationObserver(() => { const sh = $('#sheet'); if (!sh.hidden && !sh.dataset.focused) { sh.dataset.focused = '1'; const p = $('#sheet-panel'); p.tabIndex = -1; p.focus({ preventScroll: true }); } if (sh.hidden) delete sh.dataset.focused; }).observe($('#sheet'), { attributes: true, attributeFilter: ['hidden'] });

