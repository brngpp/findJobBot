# Bozza post LinkedIn

> Non fa parte della skill: è il testo da pubblicare. Sostituisci `<LINK>` con l'indirizzo del repository GitHub (o allega lo zip).
> Suggerimento: allega 2–3 screenshot (un report finale, un CV adattato con dati di esempio, il modale compilato) oppure un breve video.

---

Cercare lavoro è un lavoro. Così ho insegnato a Claude Code a fare il "giro di candidature" su LinkedIn al posto mio. 🤖

Ho scritto una skill per Claude Code che:

🔎 cerca le offerte con Candidatura semplice per le mie parole chiave (da remoto e vicino a casa)
🧮 scarta quelle non adatte (seniority, stack, RAL, sede) e dà un punteggio alle altre
📄 adatta il CV a ogni annuncio, in italiano o in inglese
✍️ compila il modulo e invia
📊 a fine giro mi consegna un report: inviate, saltate, scartate e perché

La parte di cui vado più fiero è che non inventa nulla:
• il CV adattato passa da uno script che blocca qualunque competenza, azienda o data che non sia nel CV originale;
• se il modulo fa una domanda a cui non ho già risposto, la candidatura viene saltata e la domanda finisce nel report. Rispondo una volta e la skill la impara.

Al primo avvio ti guida passo passo (CV, preferenze, login) e fa un giro in modalità prova: compila tutto ma non invia nulla, così vedi cosa partirebbe a tuo nome prima di fidarti.

I dati personali (CV, risposte, registro delle candidature) restano solo sul tuo computer, separati dal codice.

È open source (MIT): <LINK>

⚠️ Le condizioni d'uso di LinkedIn vietano l'automazione: la skill è prudente (pochi invii al giorno, pause, stop davanti a CAPTCHA), ma va usata consapevolmente e a proprio rischio.

Feedback e contributi benvenuti!

#ClaudeCode #AI #Automazione #JobSearch #OpenSource #Java #Angular
