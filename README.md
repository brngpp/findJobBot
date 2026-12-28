# linkedin-apply — skill di Claude Code per candidature su LinkedIn

Una skill per [Claude Code](https://claude.com/claude-code) che fa il "giro di candidature" su LinkedIn al posto tuo, con le tue regole:

1. **cerca** le offerte con "Candidatura semplice" (Easy Apply) per le tue parole chiave e località;
2. **scarta** quelle non adatte (seniority, stack, stipendio, sede, aziende escluse) e dà un punteggio di corrispondenza alle altre;
3. **adatta il CV** a ogni annuncio (italiano o inglese) riordinando e riformulando, **senza inventare nulla**: uno script blocca competenze, livelli, esperienze, date, numeri e nomi propri che non sono nel tuo CV originale;
4. **controlla l'ATS**: misura quante parole chiave dell'annuncio compaiono nel CV, recupera quelle che hai davvero ma non erano in evidenza e segnala le lacune reali (senza aggiungerle). Se è installato `pdftotext`, verifica anche che il PDF si legga come lo legge un ATS;
5. **compila e invia** il modulo usando solo le risposte che hai scritto tu;
6. alla fine ti consegna un **report** con inviate, saltate (domande a cui non sapeva rispondere) e scartate.

Se una domanda obbligatoria non ha risposta nel tuo profilo, la candidatura viene saltata e la domanda finisce nel report: Claude non inventa risposte.

> 🇮🇹 La skill parla italiano ed è pensata per la ricerca di lavoro in Italia (località, RAL, CCNL, L.68/99). Gli annunci in inglese sono gestiti, con un CV in inglese.

---

## 1. Requisiti

| Cosa | Come verificarlo | Dove prenderlo |
|---|---|---|
| Claude Code | `claude --version` | https://claude.com/claude-code |
| Node.js 18+ | `node --version` | https://nodejs.org (versione LTS) |
| Google Chrome | — | https://www.google.com/chrome (vanno bene anche Chromium o Edge) |
| Server MCP `chrome-devtools` | `claude mcp list` | vedi sotto |
| `pdftotext` (facoltativo, per il controllo di lettura ATS del PDF) | `pdftotext -v` | Windows: incluso in Git for Windows (la shell usata da Claude Code); macOS: `brew install poppler`; Linux: pacchetto `poppler-utils` |

Installa il server MCP che permette a Claude di usare il browser (una volta sola, nel terminale e **non** dentro Claude Code):

```bash
claude mcp add chrome-devtools --scope user -- npx -y chrome-devtools-mcp@latest
```

## 2. Installazione

La cartella da installare è **`linkedin-apply/`**, quella che contiene `SKILL.md`.

### Windows

**Con lo zip:**
1. Scarica `linkedin-apply-skill.zip` ed estrailo.
2. Apri Esplora file e scrivi nella barra degli indirizzi `%USERPROFILE%\.claude\skills` (se la cartella `skills` non esiste, creala).
3. Copia dentro la cartella `linkedin-apply`. Il risultato deve essere `C:\Users\<tu>\.claude\skills\linkedin-apply\SKILL.md`.

**Con git (PowerShell):**
```powershell
git clone <URL-del-repository> "$env:TEMP\linkedin-apply-skill"
New-Item -ItemType Directory -Force "$env:USERPROFILE\.claude\skills" | Out-Null
Copy-Item -Recurse "$env:TEMP\linkedin-apply-skill\linkedin-apply" "$env:USERPROFILE\.claude\skills\"
```

### macOS / Linux

```bash
git clone <URL-del-repository> /tmp/linkedin-apply-skill
mkdir -p ~/.claude/skills
cp -r /tmp/linkedin-apply-skill/linkedin-apply ~/.claude/skills/
```
Con lo zip: estrailo e copia la cartella `linkedin-apply` in `~/.claude/skills/`.

**Verifica:** riavvia Claude Code e scrivi `/`. Nell'elenco deve comparire `linkedin-apply`.

## 3. Permessi (consigliato)

Per ogni click, compilazione o lettura della pagina Claude Code chiede il tuo permesso: in un giro sono centinaia di conferme. Puoi autorizzare in anticipo solo gli strumenti necessari aggiungendo questo al file delle impostazioni utente (`~/.claude/settings.json`, su Windows `C:\Users\<tu>\.claude\settings.json`; crealo se non esiste):

```json
{
  "permissions": {
    "allow": [
      "mcp__chrome-devtools",
      "Bash(node:*)",
      "Bash(sleep:*)"
    ]
  }
}
```

Se il file esiste già, aggiungi le tre voci all'elenco `allow` senza cancellare le altre. In alternativa, dentro Claude Code puoi chiedere: *"autorizza gli strumenti chrome-devtools e i comandi node e sleep"*.

> Autorizzando `mcp__chrome-devtools`, Claude può usare quel browser senza chiederti conferma. Quel Chrome è separato dal tuo browser normale e contiene solo il login a LinkedIn.

## 4. Primo avvio

In Claude Code scrivi:
```
/linkedin-apply
```
La skill:
1. **controlla i requisiti** e, se manca qualcosa, ti dice esattamente cosa installare;
2. ti chiede il **CV** (PDF o DOCX) e lo trasforma in `cv_master.json`, più la versione inglese se la vuoi;
3. ti fa le **domande del profilo**: parole chiave, città, stipendio, filtri, risposte standard ai moduli;
4. ti chiede di **accedere a LinkedIn** nella finestra di Chrome che si apre (una volta sola);
5. fa un **primo giro in modalità prova**.

### Modalità prova

Finché `profilo.md` dice `Modalità: prova`, la skill fa tutto tranne l'ultimo click: cerca, valuta, genera i CV, compila i moduli fino alla revisione e poi chiude **senza inviare**. Nel report vedi cosa avrebbe inviato e con quali risposte.

Quando sei soddisfatto, rispondi "sì" alla domanda di fine giro, oppure cambia a mano la riga in `Modalità: reale`. Dal giro successivo le candidature partono davvero.

### Annunci ghost

Alcune aziende ripubblicano lo stesso annuncio di continuo senza assumere davvero. La skill non si candida mai due volte alla stessa offerta, cioè stessa azienda e stesso ruolo, anche se l'ID è cambiato. Se un'offerta a cui ti sei già candidato ricompare ripubblicata, la marca come **ghost** (`esito=ghost` in `candidature.csv`). Da quel momento la scarta a ogni giro e la elenca nel report, nella sezione "👻 Ghost".

## 5. Dove finiscono i tuoi dati

**Tutto ciò che è personale resta sul tuo computer**, in una cartella separata dalla skill:

- `~/.linkedin-apply/` (Windows: `C:\Users\<tu>\.linkedin-apply\`)
- oppure il percorso indicato nella variabile d'ambiente `LINKEDIN_APPLY_DATA`

```
~/.linkedin-apply/
├── profilo.md            # modalità, criteri, filtri, risposte standard
├── cv_master.json        # il tuo CV (unica fonte dei fatti)
├── cv_master_en.json     # versione inglese (facoltativa)
├── cv.pdf                # CV originale di riserva
├── candidature.csv       # registro delle offerte viste
├── cv_adattati/          # CV generati per ogni candidatura
└── report/               # un report per giorno
```

Aggiornare o reinstallare la skill non tocca questa cartella. Nel repository ci sono solo modelli di esempio con dati inventati (`linkedin-apply/templates/`).

Puoi modificare `profilo.md` a mano quando vuoi, oppure chiedere a Claude di aggiornarlo con le risposte alle domande del report.

## 6. Personalizzazione

- **Limiti:** in `profilo.md`, sezione "Limiti" (di default massimo 15 candidature al giorno e una pausa casuale di 45–120 secondi tra una e l'altra).
- **Stile del CV:** modifica il CSS in `linkedin-apply/render_cv.mjs`. Il layout è già pensato per gli ATS: una colonna, testo selezionabile, titoli di sezione standard, link scritti per esteso.
- **Chrome in un percorso non standard:** imposta la variabile `CHROME_PATH`.

## 7. Problemi comuni

**`/linkedin-apply` non compare.**
La cartella non è nel posto giusto. Deve esistere `~/.claude/skills/linkedin-apply/SKILL.md`, senza cartelle in più in mezzo (es. non `skills/linkedin-apply-skill/linkedin-apply/`). Poi riavvia Claude Code.

**"Server chrome-devtools non disponibile" o nessun browser si apre.**
Esegui `claude mcp list`. Se `chrome-devtools` non c'è, ripeti il comando della sezione 1 e riavvia Claude Code. Al primo uso `npx` scarica il pacchetto: serve una connessione internet.

**Mi chiede di fare login a LinkedIn ogni volta.**
Devi accedere nella finestra di Chrome aperta dal server MCP, non nel tuo browser abituale. Quella finestra usa un profilo suo, che resta salvato tra un giro e l'altro.

**"Chrome non trovato" quando genera il CV.**
Controlla con `node ~/.claude/skills/linkedin-apply/render_cv.mjs --check`. Se Chrome è installato in un percorso insolito, imposta `CHROME_PATH` con il percorso completo dell'eseguibile.

**"CV RIFIUTATO".**
È il blocco anti-invenzioni che funziona: Claude ha provato a scrivere qualcosa che non è nel tuo CV. La skill toglie l'elemento e riprova da sola. Se una competenza che hai davvero viene rifiutata, aggiungila a `cv_master.json`. Se viene rifiutato un titolo di ruolo (es. "Software Engineer"), aggiungilo a `headline_alternatives` nel master: sono i soli titoli che la skill può usare.

**Cos'è la percentuale ATS nel report?**
Molte aziende filtrano i CV con un ATS (Applicant Tracking System) che cerca le parole dell'annuncio. La percentuale indica quante parole chiave dell'annuncio compaiono nel CV inviato. Le parole che mancano perché non sono nel tuo CV originale restano fuori: se le hai davvero, aggiungile a `cv_master.json`.

**Nel modulo c'è un'email diversa da quella del profilo.**
LinkedIn propone solo le email collegate al tuo account. Per usarne un'altra aggiungila nelle impostazioni di LinkedIn: la skill non modifica il tuo account. Il CV allegato riporta comunque l'email di `cv_master.json`.

**Trova poche offerte, o offerte fuori zona.**
La nuova ricerca di LinkedIn a volte ignora i filtri dell'indirizzo (località, livello). La skill ricontrolla tutto a mano, quindi le offerte fuori zona finiscono tra le scartate. Per avere più risultati aggiungi parole chiave in `profilo.md`.

**Molte candidature saltate.**
Guarda la sezione "Da aggiungere a profilo.md" del report: sono le domande a cui non sapeva rispondere. Rispondi una volta e dal giro successivo verranno compilate.

**Compare un CAPTCHA o un avviso di LinkedIn.**
La skill si ferma da sola. Risolvi tu il CAPTCHA nella finestra, se vuoi, e riprova un altro giorno. Se ricevi avvisi sull'attività, abbassa il limite giornaliero.

## ⚠️ Avvertenze

- **Condizioni d'uso di LinkedIn.** Le condizioni di LinkedIn vietano l'uso di software automatici sul sito. Usare questa skill può portare a limitazioni o alla sospensione del tuo account. **La usi a tuo rischio.** La skill è pensata per essere prudente: pochi invii al giorno, pause casuali, stop immediato davanti a CAPTCHA o avvisi, nessun messaggio e nessuna modifica al profilo.
- **Controlla quello che parte a tuo nome.** Per questo il primo giro è in modalità prova. Leggi i report e i CV generati, soprattutto all'inizio.
- **Privacy.** I dati restano sul tuo computer, ma gli annunci e le parti del CV vengono elaborati da Claude durante l'uso, come in qualunque conversazione con Claude Code.
- Progetto personale, non affiliato a LinkedIn né ad Anthropic.

## Licenza

[MIT](LICENSE)
