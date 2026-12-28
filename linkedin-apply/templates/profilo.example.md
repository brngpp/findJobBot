# Profilo candidature LinkedIn

> Copia questo file in `~/.linkedin-apply/profilo.md` e sostituisci tutti i `<...>`.
> Regola d'oro: se una domanda obbligatoria NON è coperta da questo file, la candidatura viene **saltata** e la domanda finisce nel report. Claude non inventa risposte.

## Modalità
- Modalità: **prova**
  - `prova`: cerca, valuta, genera i CV e compila i moduli fino alla schermata di revisione, poi chiude **senza inviare**. Usala per i primi giri.
  - `reale`: invia davvero le candidature.

## Dati personali
- Nome: <Nome Cognome>
- Email: <email@example.com>
- Email nel modulo Easy Apply: <quella proposta da LinkedIn, se diversa — oppure "uguale">
- Telefono: <numero senza prefisso> (prefisso <Italia +39>)
- Città: <Città (Provincia)>
- LinkedIn: <https://www.linkedin.com/in/...>
- GitHub: <https://github.com/...> (facoltativo)

## Ricerca
- Parole chiave (una ricerca ciascuna, in quest'ordine):
  - <Full Stack Developer>
  - <Java Developer>
  - <Frontend Developer>
- Località (fai la ricerca per ciascuna):
  - `Italia` con filtro **Da remoto** (`f_WT=2`)
  - `<Città, Regione, Italia>` entro <40> km, qualsiasi modalità (in sede, ibrido, remoto)
- Livello esperienza LinkedIn: <Associato, Intermedio-Senior> (`f_E=3,4`)
  - Codici: 1 = Stage, 2 = Primo impiego, 3 = Associato, 4 = Intermedio-Senior, 5 = Direttore, 6 = Executive
- Pubblicate negli ultimi 7 giorni, solo Candidatura semplice

## Selezione
- Punteggio di corrispondenza minimo: **<75>/100**. Valuta stack, anni richiesti, seniority, lingua e località rispetto al CV.
- Escludi se il titolo contiene: <stage, tirocinio, internship, part-time, Lead, Principal, Architect, Head of, Manager>
- Escludi se richiede più di <6> anni di esperienza o una laurea come requisito **obbligatorio** (requisito "preferibile" = ok)
- Escludi se lo stack principale non ha nulla in comune con il CV (es. <solo PHP, .NET, SAP>)
- Escludi se la RAL è indicata esplicitamente **sotto <35.000> €**
- Escludi se è in sede o ibrida fuori dalla provincia di <Provincia>
- Escludi contratti a <Partita IVA / freelance / contractor / B2B> (togli la riga se ti vanno bene)
- Aziende escluse: <datore attuale, altre>

## Risposte standard
| Domanda (o simile) | Risposta |
|---|---|
| Anni di esperienza totali come sviluppatore | <3> |
| Anni <Java> | <3> |
| Anni <Spring Boot> | <2> |
| Anni <TypeScript / JavaScript> | <3> |
| Anni <Angular> | <2> |
| Anni con tecnologie non nel CV | 0 |
| Livello inglese | <Professionale / B2> |
| Livello italiano | <Madrelingua> |
| Autorizzato a lavorare in Italia / UE | <Sì> |
| Richiede sponsorizzazione visto | <No> |
| Titolo di studio | <Diploma / Laurea in ...> |
| Hai una laurea? | <Sì/No> |
| Patente B | <Sì/No> |
| Automunito | <Sì/No> |
| Disponibile a lavorare da remoto | <Sì> |
| Disponibile a modalità ibrida / in sede | <Sì, solo in provincia di ...> |
| Disponibile a trasferirsi | <No> |
| Disponibile a trasferte occasionali | <Sì/No> |
| Preavviso / disponibilità a iniziare | <30 giorni> |
| RAL desiderata | <40000> |
| RAL minima | <35000> |
| RAL attuale / CCNL | <[DA COMPILARE] oppure importo e CCNL> |
| Categoria protetta (L.68/99) | <Scegli "Preferisco non rispondere" se esiste; altrimenti salta l'offerta> |
| Consenso privacy / trattamento dati | Sì |

> Una risposta `[DA COMPILARE]` equivale a "non lo so": se la domanda è obbligatoria l'offerta viene saltata.

## CV adattato
- Lingua: **italiano** per annunci in italiano, **inglese** (`"lang": "en"`) per annunci in inglese.
- Cosa si può fare: riordinare punti e sezioni, scegliere i case study pertinenti (3–4), riscrivere headline, profilo e keywords usando il lessico dell'annuncio, mettere prima le competenze richieste.
- Cosa NON si può fare (il generatore lo blocca): aggiungere tecnologie, aziende, ruoli, date, lauree o certificazioni non presenti nel master, o alzare i livelli (Expert/Advanced).

## Strumenti da aggiungere in automatico (facoltativo, togli la sezione se non la vuoi)
Se l'ATS segnala come assente uno **strumento di lavoro quotidiano o una metodologia** che usi davvero, aggiungilo a entrambi i master nella categoria "Strumenti"/"Tools" o "Metodologie"/"Methodologies", sempre senza livello, e annotalo nel report.
- **Sì, aggiungi:** <es. build tool (Maven, Gradle, npm), Jira/Confluence, Git/GitHub/GitLab, CI/CD di base, IDE, Postman/Swagger, Agile/Scrum, Unit Testing, Code Review>
- **No, non aggiungere mai:** linguaggi, framework, database, piattaforme cloud, certificazioni, titoli di studio, anni di esperienza, livelli.

## Lettera / messaggio (se richiesto)
Max 5 righe, nella lingua dell'annuncio, solo fatti del CV. Esperienze da citare: <ruolo attuale e cosa fai; progetto più rilevante>.
Collega 1–2 requisiti dell'annuncio a esperienze reali.

## Limiti
- Massimo candidature inviate al giorno: **<15>**
- Massimo 3 pagine di risultati per parola chiave e località
- Pausa tra una candidatura e l'altra: 45–120 secondi
