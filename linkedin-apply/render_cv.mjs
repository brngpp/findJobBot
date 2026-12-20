#!/usr/bin/env node
// Uso: node render_cv.mjs <cv_adattato.json> <output.pdf>
//      node render_cv.mjs --check   (controlla requisiti e cartella dati)
// Se il JSON ha "lang": "en" il confronto avviene con cv_master_en.json e le intestazioni sono in inglese.
// 1) Verifica che il CV adattato non contenga fatti assenti dal master (competenze, livelli, numeri, nomi propri).
// 2) Se il JSON ha "ats_keywords", misura quante parole chiave dell'annuncio sono presenti nel CV.
// 3) Lo rende in HTML (una colonna, testo selezionabile, titoli standard) e lo stampa in PDF con Chrome headless.
// 4) Se è installato pdftotext, rilegge il PDF come farebbe un ATS e controlla che i dati principali si leggano.
// I master si trovano nella cartella dati privata: $LINKEDIN_APPLY_DATA oppure ~/.linkedin-apply
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';

const dataDir = process.env.LINKEDIN_APPLY_DATA || path.join(os.homedir(), '.linkedin-apply');

const findChrome = () => [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  path.join(os.homedir(), 'AppData/Local/Google/Chrome/Application/chrome.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/snap/bin/chromium',
].find((p) => p && fs.existsSync(p));

// pdftotext (poppler) è facoltativo: serve solo per il controllo di leggibilità ATS.
const pdfToText = (pdf) => {
  try {
    return execFileSync('pdftotext', ['-enc', 'UTF-8', pdf, '-'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 30000 });
  } catch {
    return null;
  }
};

// node render_cv.mjs --check  → controlla i requisiti e lo stato della cartella dati
if (process.argv[2] === '--check') {
  const major = Number(process.versions.node.split('.')[0]);
  const chrome = findChrome();
  const has = (f) => fs.existsSync(path.join(dataDir, f));
  // pdftotext -v esce con codice diverso da 0 in alcune versioni: conta solo se il programma esiste.
  const pdftotext = !spawnSync('pdftotext', ['-v'], { stdio: 'ignore' }).error;
  const rows = [
    [major >= 18, `Node.js ${process.versions.node}`, 'serve Node 18 o superiore: https://nodejs.org'],
    [!!chrome, `Chrome: ${chrome || 'non trovato'}`, 'installa Google Chrome o imposta la variabile CHROME_PATH'],
    [pdftotext, 'pdftotext (facoltativo)', 'facoltativo: senza, il controllo di leggibilità ATS del PDF viene saltato'],
    [has('profilo.md'), `profilo: ${path.join(dataDir, 'profilo.md')}`, 'manca: serve la configurazione iniziale'],
    [has('cv_master.json'), 'cv_master.json', 'manca: serve la configurazione iniziale'],
    [has('cv_master_en.json'), 'cv_master_en.json (facoltativo)', 'facoltativo: senza, gli annunci in inglese ricevono il CV italiano'],
    [has('candidature.csv'), 'candidature.csv', 'manca: verrà creato alla configurazione'],
  ];
  for (const [ok, label, fix] of rows) console.log(`${ok ? 'OK  ' : 'NO  '} ${label}${ok ? '' : '  →  ' + fix}`);
  console.log(`DATA=${dataDir}`);
  process.exit(major >= 18 && chrome ? 0 : 1);
}

const [, , inPath, outPath] = process.argv;
if (!inPath || !outPath) {
  console.error('Uso: node render_cv.mjs <cv_adattato.json> <output.pdf>');
  process.exit(2);
}

const cv = JSON.parse(fs.readFileSync(inPath, 'utf8'));
const EN = cv.lang === 'en';
const masterFile = EN ? 'cv_master_en.json' : 'cv_master.json';
const masterPath = path.join(dataDir, masterFile);
if (!fs.existsSync(masterPath)) {
  console.error(`Master non trovato: ${masterPath}. Esegui prima la configurazione iniziale della skill.`);
  process.exit(2);
}
const master = JSON.parse(fs.readFileSync(masterPath, 'utf8'));
const H = EN
  ? { profile: 'Professional Summary', exp: 'Professional Experience', cases: 'Projects &amp; Case Studies', skills: 'Technical Skills', edu: 'Education', cert: 'Certifications', lang: 'Languages' }
  : { profile: 'Profilo Professionale', exp: 'Esperienza Professionale', cases: 'Progetti e Case Studies', skills: 'Competenze Tecniche', edu: 'Istruzione', cert: 'Certificazioni', lang: 'Lingue' };

// ---------- Strumenti di confronto ----------
const norm = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
// Solo i valori (non le chiavi JSON), così parole come "title" o "text" non risultano "presenti nel master".
const values = (x) => (x == null ? [] : typeof x === 'object' ? Object.values(x).flatMap(values) : [String(x)]);
const textOf = (x) => ' ' + norm(values(x).join(' \n ')) + ' ';
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Confronto a parola intera: "Go" non è più "presente" solo perché nel master c'è "Google".
const hasTerm = (hay, term) => {
  const n = norm(term);
  return !!n && new RegExp(`(?<![\\p{L}\\p{N}])${reEsc(n)}(?![\\p{L}\\p{N}])`, 'u').test(hay);
};

const masterText = textOf(master);
const errors = [];

// ---------- Verifica: niente fatti inventati ----------
for (const k of ['name', 'gdpr']) if (cv[k] !== master[k]) errors.push(`"${k}" non può cambiare`);
for (const k of ['location', 'phone', 'email', 'linkedin_url', 'github_url'])
  if (cv.contact?.[k] !== master.contact?.[k]) errors.push(`contact.${k} non può cambiare`);
if (norm(cv.languages) !== norm(master.languages)) errors.push('"languages" non può cambiare');
const listOrNull = (a) => JSON.stringify(Array.isArray(a) && a.length ? a : null);
for (const k of ['education', 'certifications'])
  if (listOrNull(cv[k]) !== listOrNull(master[k])) errors.push(`"${k}" deve essere identico al master`);

const expKey = (e) => `${e.company}|${e.role}|${e.period}`;
const masterExp = new Set((master.experience || []).map(expKey));
if ((cv.experience || []).length !== (master.experience || []).length) errors.push('le esperienze devono essere tutte presenti (si possono solo riscrivere i punti)');
for (const e of cv.experience || []) if (!masterExp.has(expKey(e))) errors.push(`esperienza modificata o inventata: ${expKey(e)}`);

const masterCases = new Set((master.case_studies || []).map((c) => c.title));
for (const c of cv.case_studies || []) if (!masterCases.has(c.title)) errors.push(`case study non presente nel master: ${c.title}`);

// Competenze: ogni voce di keywords/skills deve esistere nel master (parola intera).
const parseItems = (skills) => (skills || [])
  .flatMap((s) => String(s.items).replace(/\.\s*$/, '').split(','))
  .map((x) => x.trim()).filter(Boolean)
  .map((x) => { const m = x.match(/^(.*?)\s*\(([^)]*)\)\s*$/); return m ? { name: m[1].trim(), level: m[2].trim() } : { name: x, level: null }; });
for (const k of cv.keywords || []) {
  const t = String(k).replace(/\(.*?\)/g, '').trim();
  if (t && !hasTerm(masterText, t)) errors.push(`competenza non presente nel master: "${t}"`);
}
// Livelli (Expert, Advanced, B2...): uguali al master o tolti, mai aggiunti o cambiati.
const masterLevels = new Map(parseItems(master.skills).map((i) => [norm(i.name), i.level && norm(i.level)]));
for (const i of parseItems(cv.skills)) {
  if (!hasTerm(masterText, i.name)) errors.push(`competenza non presente nel master: "${i.name}"`);
  else if (i.level && masterLevels.get(norm(i.name)) !== norm(i.level))
    errors.push(`livello non presente nel master: ${i.name} (${i.level})`);
}

// Testo libero (headline, profilo, punti, case study): numeri, sigle e nomi propri devono esistere nel master.
// Una parola è "sospetta" se contiene cifre o maiuscole non dovute all'inizio della frase (es. AWS, Kubernetes, 10).
const freeTexts = [
  cv.headline, cv.profile,
  ...(cv.experience || []).flatMap((e) => (e.bullets || []).flatMap((b) => [b.title, b.text])),
  ...(cv.case_studies || []).flatMap((c) => [c.text]),
].filter(Boolean).map(String);
const suspicious = new Set();
for (const t of freeTexts) {
  for (const sentence of t.split(/(?<=[.!?:;|–—])\s+|\n+/)) {
    const tokens = sentence.match(/[\p{L}\p{N}][\p{L}\p{N}+#./-]*/gu) || [];
    tokens.forEach((raw, i) => {
      const tok = raw.replace(/[.\-/]+$/, '');
      const hasDigit = /\p{N}/u.test(tok);
      const upperInside = /\p{Lu}/u.test(tok.slice(1));
      const capitalized = /^\p{Lu}/u.test(tok);
      if (hasDigit || upperInside || (capitalized && i > 0)) {
        if (!hasTerm(masterText, tok)) suspicious.add(tok);
      }
    });
  }
}
for (const s of suspicious) errors.push(`termine non presente nel master (testo libero): "${s}"`);

if (errors.length) {
  console.error('CV RIFIUTATO — contiene elementi non presenti in ' + masterFile + ':\n- ' + errors.join('\n- '));
  process.exit(1);
}

// ---------- Copertura ATS delle parole chiave dell'annuncio ----------
// "ats_keywords": ["Java", "Spring Boot", "REST API|API REST", ...] (le varianti si separano con "|").
const cvText = textOf([cv.headline, cv.keywords, cv.profile, cv.experience, cv.case_studies, cv.skills, cv.languages, cv.education, cv.certifications]);
const atsReport = [];
if (Array.isArray(cv.ats_keywords) && cv.ats_keywords.length) {
  const present = [], recoverable = [], missing = [];
  for (const k of cv.ats_keywords) {
    const variants = String(k).split('|').map((s) => s.trim()).filter(Boolean);
    if (!variants.length) continue;
    const label = variants[0];
    if (variants.some((v) => hasTerm(cvText, v))) present.push(label);
    else if (variants.some((v) => hasTerm(masterText, v))) recoverable.push(label);
    else missing.push(label);
  }
  const total = present.length + recoverable.length + missing.length;
  const pct = total ? Math.round((present.length / total) * 100) : 0;
  atsReport.push(`ATS: ${present.length}/${total} parole chiave dell'annuncio presenti nel CV (${pct}%)`);
  if (present.length) atsReport.push(`  presenti: ${present.join(', ')}`);
  if (recoverable.length) atsReport.push(`  DA RECUPERARE (sono nel master ma non in questo CV, aggiungile e rigenera): ${recoverable.join(', ')}`);
  if (missing.length) atsReport.push(`  assenti dal CV originale (lacune reali, non aggiungerle): ${missing.join(', ')}`);
} else {
  atsReport.push('ATS: nessun "ats_keywords" nel JSON, copertura delle parole chiave non misurata');
}

// ---------- Rendering ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const bullet = (b) => `<li><b>${esc(b.title)}:</b> ${esc(b.text)}</li>`;
// education / certifications (facoltativi): [{ "title": "...", "institution": "...", "period": "..." }]
const eduItem = (e) => `<div class="job"><span>${esc(e.title)}</span><i>${esc(e.period || '')}</i></div>${e.institution ? `<div class="company">${esc(e.institution)}</div>` : ''}`;
const html = `<!doctype html><html lang="${EN ? 'en' : 'it'}"><head><meta charset="utf-8">
<title>${esc(cv.name)} - ${EN ? 'Resume' : 'Curriculum Vitae'}</title>
<meta name="author" content="${esc(cv.name)}"><style>
@page { size: A4; margin: 15mm 17mm; }
body { font-family: Georgia, 'Times New Roman', serif; font-size: 10.3pt; color: #1a1a1a; line-height: 1.38; margin: 0;
  font-variant-ligatures: none; font-feature-settings: "liga" 0, "clig" 0; }
h1 { font-size: 21pt; margin: 0 0 4px; }
.headline { font-weight: bold; font-size: 10.8pt; margin-bottom: 5px; }
.kw { font-style: italic; margin: 4px 0 10px; }
a { color: #3b76b8; }
h2 { color: #3b76b8; font-size: 10.8pt; text-transform: uppercase; margin: 10px 0 4px; }
.job { display: flex; justify-content: space-between; font-weight: bold; margin-top: 6px; }
.job i { font-weight: normal; }
.company { color: #3b76b8; font-style: italic; margin-bottom: 2px; }
ul { margin: 2px 0 4px; padding-left: 20px; } li { margin-bottom: 2px; }
.gdpr { text-align: center; font-size: 9.5pt; margin-top: 12px; }
</style></head><body>
<h1>${esc(cv.name)}</h1>
<div class="headline">${esc(cv.headline)}</div>
<div>${[
  esc(cv.contact.location), esc(cv.contact.phone), esc(cv.contact.email),
  cv.contact.linkedin_url && `<a href="${esc(cv.contact.linkedin_url)}">${esc(cv.contact.linkedin_url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>`,
  cv.contact.github_url && `<a href="${esc(cv.contact.github_url)}">${esc(cv.contact.github_url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>`,
].filter(Boolean).join(' | ')}</div>
<div class="kw">${(cv.keywords || []).map(esc).join(' | ')}</div>
<h2>${H.profile}</h2><div>${esc(cv.profile)}</div>
<h2>${H.exp}</h2>
${cv.experience.map((e) => `<div class="job"><span>${esc(e.role)}</span><i>${esc(e.period)}</i></div><div class="company">${esc(e.company)}</div><ul>${e.bullets.map(bullet).join('')}</ul>`).join('')}
${cv.case_studies?.length ? `<h2>${H.cases}</h2><ul>${cv.case_studies.map(bullet).join('')}</ul>` : ''}
<h2>${H.skills}</h2><ul>${cv.skills.map((s) => `<li><b>${esc(s.category)}:</b> ${esc(s.items)}</li>`).join('')}</ul>
${cv.education?.length ? `<h2>${H.edu}</h2>${cv.education.map(eduItem).join('')}` : ''}
${cv.certifications?.length ? `<h2>${H.cert}</h2>${cv.certifications.map(eduItem).join('')}` : ''}
<h2>${H.lang}</h2><ul><li><b>${H.lang}:</b> ${esc(cv.languages)}</li></ul>
<div class="gdpr">${esc(cv.gdpr)}</div>
</body></html>`;

const chrome = findChrome();
if (!chrome) { console.error('Chrome/Chromium non trovato: imposta la variabile CHROME_PATH'); process.exit(3); }

const absOut = path.resolve(outPath);
fs.mkdirSync(path.dirname(absOut), { recursive: true });
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-'));
try {
  const htmlPath = path.join(tmpDir, 'cv.html');
  fs.writeFileSync(htmlPath, html);
  execFileSync(chrome, [
    '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
    `--user-data-dir=${path.join(tmpDir, 'profile')}`,
    `--print-to-pdf=${absOut}`, pathToFileURL(htmlPath).href,
  ], { stdio: 'ignore', timeout: 60000 });
} catch (e) {
  console.error(`PDF non generato: Chrome ha restituito un errore (${e.code || e.status || e.message})`);
  process.exit(4);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
if (!fs.existsSync(absOut)) { console.error('PDF non generato'); process.exit(4); }
console.log(`OK ${absOut} (${fs.statSync(absOut).size} byte)`);

// ---------- Leggibilità ATS del PDF (solo se c'è pdftotext) ----------
const extracted = pdfToText(absOut);
if (extracted == null) {
  atsReport.push('ATS lettura PDF: saltata (pdftotext non installato)');
} else {
  const ex = ' ' + norm(extracted) + ' ';
  const must = [cv.name, cv.contact.email, cv.contact.phone, ...cv.experience.flatMap((e) => [e.company, e.role])].filter(Boolean);
  const unreadable = must.filter((m) => !ex.includes(norm(m)));
  atsReport.push(unreadable.length
    ? `ATS lettura PDF: ATTENZIONE, testo non estraibile correttamente: ${unreadable.join(', ')}`
    : 'ATS lettura PDF: OK (nome, contatti ed esperienze estratti correttamente)');
}
console.log(atsReport.join('\n'));
