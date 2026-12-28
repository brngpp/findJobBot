---
name: linkedin-apply
description: >-
  Candidature automatiche su LinkedIn tramite "Candidatura semplice" (Easy Apply).
  Cerca le offerte in base al profilo dell'utente, scarta quelle non adatte, genera un CV PDF
  adattato a ogni annuncio (IT o EN) senza inventare nulla, compila i moduli, invia e alla fine
  scrive un report in italiano. Da usare quando l'utente chiede di "candidarsi su LinkedIn",
  "inviare candidature", "cercare lavoro su LinkedIn" o "fare il giro di candidature".
---

# LinkedIn Apply — candidature automatiche con report finale

## Cartelle

- **Cartella della skill** (`SKILL_DIR`, quella che contiene questo file): codice e modelli. Non scriverci mai dati personali.
- **Cartella dati** (`DATA`): `$LINKEDIN_APPLY_DATA` se è impostata, altrimenti `~/.linkedin-apply/`. Contiene tutto ciò che è personale:

| File in `DATA` | Ruolo |
|---|---|
| `profilo.md` | Criteri di ricerca, filtri di esclusione, risposte standard, limiti. **Unica fonte delle risposte.** |
| `cv_master.json` / `cv_master_en.json` | CV completo in italiano / inglese. **Unica fonte dei fatti** per i CV adattati. |
| `cv.pdf` | CV originale (riserva, se il generatore fallisce). |
| `candidature.csv` | Registro (separatore `;`) di ogni offerta vista: evita doppioni tra un giro e l'altro. |
| `cv_adattati/` | Un `.json` + `.pdf` per ogni candidatura. |
| `report/AAAA-MM-GG.md` | Report finale del giro. |

`SKILL_DIR/render_cv.mjs` — `node render_cv.mjs <json> <pdf>`: verifica che il CV adattato non inventi nulla rispetto al master in `DATA`, poi crea il PDF con Chrome headless. Va eseguito con `SKILL_DIR` come percorso dello script e con percorsi assoluti per i file.

Il browser si pilota con il server MCP **`chrome-devtools`** (strumenti `mcp__chrome-devtools__*`):
- **occhi:** `take_snapshot` (albero di accessibilità con `uid`), `take_screenshot`, `evaluate_script` per leggere testi lunghi;
- **mani:** `click`, `fill`, `upload_file`, `press_key`, `navigate_page`, `wait_for`.

L'utente vuole che tu faccia **tutto in autonomia** e gli consegni solo il report alla fine. Non fermarti a chiedere conferme per ogni offerta, ma rispetta le regole di sicurezza della sezione 5.

---

## 0. Controllo dei requisiti (ogni giro, prima di tutto)

1. Esegui `node <SKILL_DIR>/render_cv.mjs --check`.
   - Se il comando `node` non esiste: fermati e spiega come installare Node.js 18+ da https://nodejs.org (Windows: installer `.msi`; macOS: `brew install node` o installer; Linux: gestore pacchetti). Poi chiedi di riavviare Claude Code.
   - Se dice `NO Chrome`: spiega di installare Google Chrome o di impostare `CHROME_PATH`.
2. Verifica che il server MCP `chrome-devtools` sia disponibile: cerca i suoi strumenti con ToolSearch (`chrome-devtools`). Se non ci sono, fermati e dai all'utente questi passi esatti:
   1. esci da Claude Code;
   2. esegui nel terminale `claude mcp add chrome-devtools --scope user -- npx -y chrome-devtools-mcp@latest`;
   3. riapri Claude Code e scrivi di nuovo `/linkedin-apply`.
3. Se mancano `profilo.md` o `cv_master.json`, vai alla sezione 0b. Altrimenti vai alla sezione 1.

Se l'utente riceve molte richieste di permesso, ricordagli la sezione "Permessi" del README (autorizzare in anticipo gli strumenti `chrome-devtools`).

## 0b. Configurazione iniziale (solo se `DATA/profilo.md` o `DATA/cv_master.json` mancano)

1. Spiega in 2 righe cosa farai, che i dati resteranno solo in `DATA` sul computer dell'utente, e che il primo giro sarà in **modalità prova** (nessuna candidatura inviata).
2. Crea `DATA` e le sottocartelle `cv_adattati/` e `report/`. Crea `candidature.csv` con l'intestazione `data;azienda;ruolo;localita;url;esito;motivo`.
3. **CV:** chiedi il percorso del CV attuale (PDF o DOCX). Leggilo e costruisci `cv_master.json` seguendo **esattamente** la struttura di `SKILL_DIR/templates/cv_master.example.json`. Riporta solo ciò che è scritto nel CV, senza abbellire. Includi `education` (titoli di studio) e `certifications` se il CV li contiene: gli ATS cercano queste sezioni. Copia il file originale in `DATA/cv.pdf`.
   - Chiedi all'utente quali altri titoli di ruolo accetta per sé (es. "Backend Developer", "Software Engineer") e salvali in `headline_alternatives`. Sono gli unici titoli che i CV adattati potranno usare.
   - Se l'utente vuole candidarsi anche ad annunci in inglese, crea `cv_master_en.json` traducendo fedelmente il master (stessa struttura, stessi fatti).
4. **Profilo:** parti da `SKILL_DIR/templates/profilo.example.md` e chiedi all'utente (con AskUserQuestion, poche domande per volta) i valori tra `<...>`: parole chiave, località, seniority, soglie, esclusioni, risposte standard. Proponi come opzioni i valori deducibili dal CV (anni per tecnologia, titolo di studio, lingue). Ciò che l'utente non sa o non vuole dire va scritto come `[DA COMPILARE]`. Lascia `Modalità: prova`.
5. Mostra un riepilogo e chiedi conferma.
6. **Login:** apri `https://www.linkedin.com/feed/`. Se compare il login, chiedi all'utente di accedere nella finestra di Chrome aperta dal server MCP (non in un altro browser) e di scriverti "fatto". Il login resta salvato per i giri successivi.
7. Prosegui con la sezione 1.

## 1. Preparazione (ogni giro)

1. Leggi `DATA/profilo.md` e `DATA/candidature.csv`. Annota la **modalità** (`prova` o `reale`; se manca, considera `prova`) e dilla all'utente in una riga all'inizio del giro.
2. Conta le righe di oggi con `esito=inviata`. Se hai già raggiunto il limite giornaliero di `profilo.md`, non inviare altro: scrivi solo il report.
3. Apri LinkedIn: `navigate_page` → `https://www.linkedin.com/feed/` (può andare in timeout anche se la pagina carica: controlla l'URL restituito).
4. Se vedi la pagina di login ("Accedi", "Sign in"), **fermati**. Chiedi all'utente di accedere nella finestra di Chrome aperta dal server MCP; il profilo resta salvato, quindi basta farlo una volta. Poi riprendi.

## 2. Ricerca e selezione

Per ogni parola chiave e per ogni località di `profilo.md` apri:

```
https://www.linkedin.com/jobs/search/?keywords=<parole URL-encoded>&location=<località URL-encoded>&f_AL=true&f_TPR=r604800&f_E=<codici>&sortBy=DD
```
dove `<codici>` sono i codici del livello di esperienza di `profilo.md`, separati da `%2C` (es. `3%2C4`). Aggiungi `&f_WT=2` per la ricerca "da remoto" e `&distance=<km>` per quella sulla città.

> La nuova interfaccia (`/jobs/search-results/`) può ignorare `location`, `f_E` e `distance` e aggiungere da sola un filtro stipendio. Controlla sempre località, modalità e seniority **a mano** sull'annuncio.

Per ogni scheda nella lista dei risultati:
1. Ricava l'ID dell'offerta (vedi ricette, sezione 7). Se l'ID è già in `candidature.csv`, salta senza registrare. Eccezione: in modalità `reale` le righe con `esito=prova` non contano, quindi riconsidera l'offerta e aggiungi una nuova riga.
   - **Unico controllo da fare prima di saltare:** se quell'ID ha una riga `esito=inviata` e la scheda dice "Pubblicata/Ripubblicata N giorni fa", con una data di pubblicazione (oggi − N) **successiva** alla data della candidatura, l'annuncio è stato ripubblicato dopo che ti eri candidato: applica la regola **ghost** qui sotto.
2. Leggi titolo, azienda, località, modalità e descrizione completa.
   - **Già candidato (anche con ID diverso):** se in `candidature.csv` c'è una riga `esito=inviata` o `ghost` con la **stessa azienda** e lo **stesso ruolo** (confronta i titoli normalizzati: minuscole, senza punteggiatura, senza aggiunte come "(m/f)", "– Full Remote", "Junior & Senior"), non candidarti di nuovo. Se l'azienda era già marcata `ghost`, registra una riga `ghost` con motivo `ghost: già segnalato`. Altrimenti è la stessa offerta ripubblicata con un nuovo ID: applica la regola **ghost**.
   - **Regola ghost:** registra l'offerta con `esito=ghost` e motivo `ghost: ripubblicata dopo candidatura del <data>`. Niente CV e niente candidatura. Da quel momento ogni ricomparsa della stessa azienda e dello stesso ruolo si scarta subito come `ghost`. Elencale nel report nella sezione "👻 Ghost".
   - Un annuncio **non** è ghost solo perché è "Ripubblicato": se non ti eri candidato, valutalo normalmente.
3. Applica la sezione **Selezione** di `profilo.md`: filtri di esclusione e punteggio di corrispondenza 0–100 rispetto al CV. Se l'offerta non è adatta o il punteggio è sotto la soglia, registrala come `scartata` con un motivo breve (es. `richiede 8 anni`, `stack PHP`, `match 60`).
4. Se c'è solo "Candidati" (link esterno) e non "Candidatura semplice" / "Easy Apply", registrala come `scartata` con motivo `no easy apply`.
5. Se risulta già "Candidatura inviata" / "Applied", registrala come `già inviata`.

Quando una pagina di risultati è esaurita, passa alla successiva (pulsanti "Pagina 2", "Pagina 3"…) fino a un massimo di 3 pagine, poi alla ricerca seguente.

## 3. CV adattato all'annuncio

Per ogni offerta selezionata, **prima** di aprire Easy Apply:

1. Lingua: se l'annuncio è in inglese e `DATA/cv_master_en.json` esiste, parti da lì e metti `"lang": "en"`; altrimenti usa `cv_master.json`.
2. **Parole chiave ATS.** Molte aziende filtrano i CV con un ATS (Applicant Tracking System) che cerca nel testo le parole dell'annuncio. Estrai dall'annuncio 10–20 parole chiave: tecnologie, linguaggi, framework, metodologie, certificazioni e il titolo del ruolo, **scritte esattamente come nell'annuncio**. Prima metti i requisiti obbligatori, poi quelli preferibili. Le varianti della stessa cosa si separano con `|` (es. `"REST API|API REST"`, `"Microservices|Microservizi"`, `"JavaScript|JS"`). Salvale nel campo `"ats_keywords"` del JSON adattato: non vengono stampate nel PDF.
3. Copia il master e adattalo all'annuncio:
   - `headline`: il titolo più vicino al ruolo cercato, scelto tra `headline` e `headline_alternatives` del master (se esiste). Non inventare titoli.
   - `keywords`: 8–11 voci prese dal master, prima quelle citate nell'annuncio, **con la stessa grafia dell'annuncio** se il master le contiene con quel nome.
   - `profile`: 2–3 frasi riscritte con il lessico dell'annuncio, usando solo fatti del master. Fai comparire in modo naturale le parole chiave ATS che il master contiene.
   - `experience`: stesse esperienze, ruoli e date. Riordina i punti mettendo prima i più pertinenti; puoi riformularli senza aggiungere fatti.
   - `case_studies`: tieni i 3–4 più pertinenti, in ordine di rilevanza (titoli identici al master).
   - `skills`: riordina categorie e voci mettendo prima le richieste. Non aggiungere voci e non alzare i livelli.
   - Non toccare `name`, `contact`, `languages`, `education`, `certifications`, `gdpr`.
4. Salva in `DATA/cv_adattati/<AAAA-MM-GG>_<azienda>_<jobId>.json` (nome azienda senza spazi o simboli).
5. Esegui `node <SKILL_DIR>/render_cv.mjs <DATA>/cv_adattati/<file>.json <DATA>/cv_adattati/<Nome_Cognome>_CV_<azienda>.pdf`, dove `<Nome_Cognome>` è il campo `name` del master con `_` al posto degli spazi.
   - Se risponde `CV RIFIUTATO`, togli o riformula gli elementi segnalati e riprova. Il controllo blocca competenze e livelli assenti dal master e, nel testo libero (headline, profilo, punti), numeri, sigle e nomi propri che il master non contiene. **Non modificare mai** `cv_master*.json` né `render_cv.mjs` per farlo passare.
   - Se fallisce per altri motivi, usa `DATA/cv.pdf` e annotalo nel report.
6. **Controllo ATS.** Leggi le righe `ATS:` dell'output:
   - `DA RECUPERARE`: sono parole dell'annuncio che il master contiene ma questo CV no. Aggiungile (keywords, profilo o punti pertinenti) e rigenera. Ripeti finché non ce ne sono più, al massimo 2 volte.
   - `assenti dal CV originale`: sono lacune reali. **Non aggiungerle**, con un'unica eccezione: se `profilo.md` ha una sezione "Strumenti da aggiungere in automatico", le voci che rientrano in quella sezione vanno aggiunte ai master come indicato lì. È una decisione dell'utente, non un modo per far passare il controllo; annotala nel report. Per le altre lacune: se sono requisiti obbligatori, abbassa il punteggio di corrispondenza; se così scende sotto la soglia di `profilo.md`, registra l'offerta come `scartata` con motivo `ATS: manca <parole>`.
   - `ATS lettura PDF: ATTENZIONE`: il PDF non si legge bene. Usa `DATA/cv.pdf` e annotalo nel report.
   - Annota la percentuale ATS: va nel registro (motivo, es. `match 80, ATS 85%`) e nel report.

## 4. Compilazione e invio Easy Apply

1. Apri la pagina dell'offerta `https://www.linkedin.com/jobs/view/<id>/` e clicca **"Candidatura semplice"** / **"Easy Apply"**. Attendi il modale e il suo contenuto (la barra di avanzamento compare dopo 1–3 secondi).
2. Per **ogni step** del modale: snapshot (salvalo su file e filtra, vedi ricette), poi compila così:
   - **Contatti:** di solito già compilati; controlla che corrispondano a `profilo.md` (vale anche la riga "Email nel modulo Easy Apply"). Se un valore è diverso e non correggibile, segnalalo nel report.
   - **Curriculum:** carica sempre il PDF adattato con `upload_file` (percorso assoluto) sul pulsante "Carica CV" / "Upload resume". Attendi la fine del caricamento (`wait_for` sul nome del file) e verifica che sia quello **selezionato**.
   - **Domande:** trova la risposta nella tabella "Risposte standard" di `profilo.md`, abbinando il significato e non la frase esatta. LinkedIn **precompila** spesso valori presi da candidature passate: controllali tutti e correggili se non corrispondono al profilo. I campi numerici vogliono solo cifre.
   - **Lettera / messaggio:** se è obbligatorio, scrivilo seguendo le regole di `profilo.md`. Usa solo fatti presenti nel CV.
   - Se una domanda **obbligatoria** non ha risposta in `profilo.md`, o la risposta è `[DA COMPILARE]`, **non inventare**. Chiudi il modale (X → **"Elimina"/"Discard"**, mai "Salva"), registra l'offerta come `saltata` con motivo `domanda: <testo della domanda>` e passa alla prossima.
   - Poi clicca **"Avanti"/"Next"** o **"Rivedi"/"Review"**. Se compare un errore di validazione, leggilo e correggi. Dopo 2 tentativi falliti, registra come `saltata` con motivo `errore modulo: <testo>`.
3. Nella schermata di revisione togli la spunta a **"Segui <azienda>"** e verifica che sia davvero tolta.
   - **Modalità `prova`:** fermati qui. Annota cosa avresti inviato (CV, risposte date), chiudi il modale con X → **"Elimina"/"Discard"**, registra l'offerta con `esito=prova` e passa alla prossima senza pausa. I passi 4–7 non si applicano.
4. Clicca **"Invia candidatura"** / **"Submit application"**.
5. Conferma: il popup "candidatura inviata" può chiudersi da solo. Vale come conferma anche la pagina dell'offerta con **"Stato candidatura: Candidatura inoltrata"** / "Applied".
6. Registra subito la riga in `candidature.csv` con `esito=inviata`.
7. Attendi la pausa prevista dal profilo (valore casuale nell'intervallo) prima dell'offerta successiva. Fermati al limite giornaliero.

Formato della riga del registro (una per offerta, scrivila subito, non a fine giro):
```
2026-01-15;Acme S.p.A.;Full Stack Developer;Milano (ibrido);https://www.linkedin.com/jobs/view/1234567890/;inviata;match 80, ATS 85%
```

## 5. Regole di sicurezza (non derogabili)

- **CAPTCHA, verifica di sicurezza, "Conferma che sei tu", richiesta di codice via email/SMS:** fermati subito. Non tentare di risolverli né di aggirarli. Scrivi il report spiegando dove ti sei fermato.
- **Avvisi di LinkedIn** su limiti di candidature o attività insolita: fermati, scrivilo nel report e non riprovare nello stesso giorno.
- **Mai** inventare dati (anni, titoli di studio, RAL, certificazioni) che non siano in `profilo.md`.
- **Mai** modificare il profilo o le impostazioni LinkedIn dell'utente, inviare messaggi a recruiter o accettare inviti: solo candidature.
- **Mai** scrivere dati personali nella cartella della skill: vanno solo in `DATA`.
- Se un'azione fallisce 3 volte di fila per motivi tecnici (pagina che non carica, `uid` non trovato), fermati e scrivi il report.
- Se l'utente dice di fermarsi, interrompi subito (anche le pause in corso) e scrivi il report.

## 6. Report finale (obbligatorio, anche se ti sei fermato)

Scrivi `DATA/report/AAAA-MM-GG.md` (se esiste già, aggiungi una sezione `## Giro delle HH:MM`) e mostra all'utente lo stesso contenuto in chat:

```markdown
# Report candidature LinkedIn — GG/MM/AAAA

**Inviate:** N · **Saltate:** N · **Scartate:** N · **Ghost:** N · **Stato:** completato / interrotto (motivo)

## ✅ Inviate
| Azienda | Ruolo | Località | Match | ATS | CV inviato (lingua + cosa è stato messo in evidenza) | Link |
|---|---|---|---|---|---|---|

## ⏭️ Saltate (servono info da te)
| Azienda | Ruolo | Motivo |
|---|---|---|

## ❌ Scartate (non adatte)
Riassunto breve per motivo (es. "5 × richiedevano più di 6 anni", "4 × stack diverso").

## 👻 Ghost (ripubblicate dopo la tua candidatura)
| Azienda | Ruolo | Candidatura del | Rivista il | Link |
|---|---|---|---|---|
(ometti la sezione se è vuota)

## 📝 Da aggiungere a profilo.md
Domande nuove incontrate, raggruppate e senza doppioni, con una risposta suggerita quando è deducibile dal CV.

## ⚠️ Note
Interruzioni, errori, avvisi di LinkedIn.
```

In modalità `prova` intitola la prima tabella "🧪 Pronte da inviare (modalità prova)" e per ognuna elenca le risposte che avresti dato.

Alla fine proponi all'utente di rispondere alle domande della sezione "Da aggiungere" e aggiorna `DATA/profilo.md` con le risposte. Se la modalità era `prova`, chiedi anche se è soddisfatto e vuole passare a `reale` (se sì, aggiorna la riga "Modalità" in `profilo.md`). Le righe `esito=prova` di `candidature.csv` non bloccano un invio reale successivo: al giro in modalità `reale` quelle offerte vanno riconsiderate.

---

## 7. Ricette apprese (LinkedIn)

> Aggiorna questa sezione quando scopri selettori o comportamenti stabili.

- **Snapshot enormi:** i menu a tendina (es. prefisso telefonico) contengono centinaia di `option`. Salva lo snapshot su file (`take_snapshot` con `filePath`) e leggi solo la parte del `dialog`, escludendo le righe `option` e i link "Scarica".
- **Lista risultati (nuova interfaccia):** ogni scheda ha l'attributo `componentkey="job-card-component-ref-<jobId>"`. Per elencarle: `evaluate_script` con `document.querySelectorAll('[componentkey^="job-card-component-ref-"]')`, deduplicando per ID.
- **Pannello di dettaglio:** spesso non compare nell'albero di accessibilità e si aggiorna in ritardo dopo il click. Leggilo con `evaluate_script` (il contenitore più piccolo che contiene "Informazioni sull'offerta di lavoro" / "About the job") e **aspetta che il titolo del dettaglio coincida con quello della scheda**, altrimenti leggi l'offerta precedente. Per candidarti apri direttamente `/jobs/view/<id>/`.
- Il modale Easy Apply ha una barra di avanzamento ("Pagina 1/4"…). I pulsanti sono "Avanti" → "Rivedi" → "Invia candidatura" (in inglese "Next" → "Review" → "Submit application").
- La checkbox "Segui <azienda>" a volte non è cliccabile direttamente: clicca il testo accanto e verifica con `evaluate_script` (`el => el.checked`).
- Chiudendo il modale a metà, LinkedIn chiede "Salvare questa candidatura?". Rispondi sempre **"Elimina"/"Discard"**, altrimenti restano bozze.
- Le domande "Quanti anni di esperienza hai con X?" sono campi numerici che accettano solo interi.
- **Filtri della nuova interfaccia:** `/jobs/search/` reindirizza a `/jobs/search-results/` perdendo `location`, `f_E` e `f_WT`. Aprendo direttamente `/jobs/search-results/?...` i parametri restano nell'URL ma località e "da remoto" vengono comunque ignorati: la maggior parte dei risultati è in sede o ibrida altrove. Pagine successive: `&start=25`, `&start=50`.
- **Ricerca per città:** scrivere la città **dentro le parole chiave** (es. `keywords=IT%20Bologna`) attiva il filtro geografico vero ("Bologna (40 km)"). Funziona meglio con termini brevi; con più parole la ricerca IA può restituire risultati assurdi (es. altri Paesi).
- **Ricerca da remoto:** scrivere `da remoto` **dentro le parole chiave** (es. `keywords=Java%20Developer%20da%20remoto`) restituisce davvero offerte "Italia (Da remoto)" / "UE (Da remoto)", anche se la località mostrata resta quella del profilo. La lista carica le schede man mano: scorri il contenitore scrollabile della lista prima di leggere i `componentkey`.
- **Leggere un annuncio:** aprendo `/jobs/view/<id>/`, il testo sta in `document.body.innerText` tra "Informazioni sull’offerta di lavoro" e "… altro". Nel modale Easy Apply `document.querySelector('[role=dialog]')` può restituire null: per leggere lo stato di radio e checkbox usa `take_snapshot` su file.
- Il pulsante Easy Apply nella pagina dell'offerta ha l'etichetta "Candidatura semplice per questa offerta di lavoro". Dopo il caricamento del CV compare l'avviso "CV caricato" e il nuovo file risulta già selezionato (`radio ... checked`).

## 8. Insegnare nuovi flussi (Chrome DevTools Recorder)

Se l'utente vuole mostrarti un passaggio preciso:
1. L'utente registra il flusso: Chrome → `F12` → scheda **Recorder** → *Create a new recording* → esegue le azioni → *End recording* → **Export JSON**, e incolla il JSON in chat.
2. Tu leggi gli `steps` (`navigate`, `click`, `change`) e scegli i selettori più stabili, in quest'ordine: `aria/...`, `[data-*]`, `#id`, `text/...`. Evita `nth-of-type`.
3. Traduci ogni step in `take_snapshot` → `click`/`fill` sull'`uid` corrispondente → verifica con `take_snapshot`.
4. Salva il flusso nella sezione 7 "Ricette apprese".
