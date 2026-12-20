#!/usr/bin/env node
// Uso: node render_cv.mjs <cv_adattato.json> <output.pdf>
//      node render_cv.mjs --check   (controlla requisiti e cartella dati)
// Se il JSON ha "lang": "en" il confronto avviene con cv_master_en.json e le intestazioni sono in inglese.
// 1) Verifica che il CV adattato non contenga fatti assenti da cv_master.json.
// 2) Lo rende in HTML e lo stampa in PDF con Chrome/Chromium/Edge headless.
// I master si trovano nella cartella dati privata: $LINKEDIN_APPLY_DATA oppure ~/.linkedin-apply
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const dataDir = process.env.LINKEDIN_APPLY_DATA || path.join(os.homedir(), '.linkedin-apply');

const findChrome = () => [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  path.join(os.homedir(), 'AppData/Local/Google/Chrome/Application/chrome.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find((p) => p && fs.existsSync(p));

// node render_cv.mjs --check  → controlla i requisiti e lo stato della cartella dati
if (process.argv[2] === '--check') {
  const major = Number(process.versions.node.split('.')[0]);
  const chrome = findChrome();
  const has = (f) => fs.existsSync(path.join(dataDir, f));
  const rows = [
    [major >= 18, `Node.js ${process.versions.node}`, 'serve Node 18 o superiore: https://nodejs.org'],
    [!!chrome, `Chrome: ${chrome || 'non trovato'}`, 'installa Google Chrome o imposta la variabile CHROME_PATH'],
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
  ? { profile: 'Professional Summary', exp: 'Professional Experience', cases: 'Case Studies &amp; System Engineering', skills: 'Technical Skills', lang: 'Languages', langLabel: 'Languages' }
  : { profile: 'Profilo Professionale', exp: 'Esperienza Professionale', cases: 'Case Studies &amp; System Engineering', skills: 'Competenze Tecniche', lang: 'Lingue', langLabel: 'Lingue' };

// ---------- Verifica: niente fatti inventati ----------
const norm = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
const masterText = norm(JSON.stringify(master));
const errors = [];

for (const k of ['name', 'gdpr']) if (cv[k] !== master[k]) errors.push(`"${k}" non può cambiare`);
for (const k of ['location', 'phone', 'email', 'linkedin_url', 'github_url'])
  if (cv.contact?.[k] !== master.contact[k]) errors.push(`contact.${k} non può cambiare`);
if (norm(cv.languages) !== norm(master.languages)) errors.push('"languages" non può cambiare');

const expKey = (e) => `${e.company}|${e.role}|${e.period}`;
const masterExp = new Set(master.experience.map(expKey));
if ((cv.experience || []).length !== master.experience.length) errors.push('le esperienze devono essere tutte presenti (si possono solo riscrivere i punti)');
for (const e of cv.experience || []) if (!masterExp.has(expKey(e))) errors.push(`esperienza modificata o inventata: ${expKey(e)}`);

const masterCases = new Set(master.case_studies.map((c) => c.title));
for (const c of cv.case_studies || []) if (!masterCases.has(c.title)) errors.push(`case study non presente nel master: ${c.title}`);

// Ogni tecnologia citata in keywords/skills deve esistere già nel master.
const terms = [
  ...(cv.keywords || []),
  ...(cv.skills || []).flatMap((s) => String(s.items).replace(/\.$/, '').split(',')),
].map((t) => t.replace(/\(.*?\)/g, '').trim()).filter(Boolean);
for (const t of terms) if (!masterText.includes(norm(t))) errors.push(`competenza non presente nel master: "${t}"`);
// I livelli dichiarati (Expert/Advanced) non possono salire.
for (const m of JSON.stringify(cv.skills || []).matchAll(/([A-Za-z+#]+) \((Expert|Advanced)\)/g))
  if (!masterText.includes(norm(`${m[1]} (${m[2]})`))) errors.push(`livello non presente nel master: ${m[1]} (${m[2]})`);

if (errors.length) {
  console.error('CV RIFIUTATO — contiene elementi non presenti in ' + masterFile + ':\n- ' + errors.join('\n- '));
  process.exit(1);
}

// ---------- Rendering ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const bullet = (b) => `<li><b>${esc(b.title)}:</b> ${esc(b.text)}</li>`;
const html = `<!doctype html><html lang="${EN ? 'en' : 'it'}"><head><meta charset="utf-8"><style>
@page { size: A4; margin: 15mm 17mm; }
body { font-family: Georgia, 'Times New Roman', serif; font-size: 10.3pt; color: #1a1a1a; line-height: 1.38; margin: 0; }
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
  cv.contact.linkedin_url && `<a href="${esc(cv.contact.linkedin_url)}">LinkedIn</a>`,
  cv.contact.github_url && `<a href="${esc(cv.contact.github_url)}">GitHub</a>`,
].filter(Boolean).join(' | ')}</div>
<div class="kw">${cv.keywords.map(esc).join(' | ')}</div>
<h2>${H.profile}</h2><div>${esc(cv.profile)}</div>
<h2>${H.exp}</h2>
${cv.experience.map((e) => `<div class="job"><span>${esc(e.role)}</span><i>${esc(e.period)}</i></div><div class="company">${esc(e.company)}</div><ul>${e.bullets.map(bullet).join('')}</ul>`).join('')}
<h2>${H.cases}</h2><ul>${cv.case_studies.map(bullet).join('')}</ul>
<h2>${H.skills}</h2><ul>${cv.skills.map((s) => `<li><b>${esc(s.category)}:</b> ${esc(s.items)}</li>`).join('')}</ul>
<h2>${H.lang}</h2><ul><li><b>${H.langLabel}:</b> ${esc(cv.languages)}</li></ul>
<div class="gdpr">${esc(cv.gdpr)}</div>
</body></html>`;

const chrome = findChrome();
if (!chrome) { console.error('Chrome/Chromium non trovato: imposta la variabile CHROME_PATH'); process.exit(3); }

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-'));
const htmlPath = path.join(tmpDir, 'cv.html');
fs.writeFileSync(htmlPath, html);
const absOut = path.resolve(outPath);
fs.mkdirSync(path.dirname(absOut), { recursive: true });
execFileSync(chrome, [
  '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
  `--user-data-dir=${path.join(tmpDir, 'profile')}`,
  `--print-to-pdf=${absOut}`, 'file:///' + htmlPath.replace(/\\/g, '/'),
], { stdio: 'ignore', timeout: 60000 });
fs.rmSync(tmpDir, { recursive: true, force: true });
if (!fs.existsSync(absOut)) { console.error('PDF non generato'); process.exit(4); }
console.log(`OK ${absOut} (${fs.statSync(absOut).size} byte)`);
