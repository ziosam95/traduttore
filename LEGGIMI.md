# Traduttore italiano – portoghese brasiliano

App personale (PWA) senza build: JavaScript semplice, come "Allenamenti" e "Diario fotografico".

- Prova sul PC: `node serve.mjs`, poi http://localhost:5183
- `motore.js`: istruzioni per l'AI e chiamata a Gemini. Per cambiare servizio o modelli si tocca solo questo file (e la regola `connect-src` in `index.html` e `prove.html`).
- `prove.html`: 16 frasi difficili per controllare la qualità nelle due direzioni.
- A ogni modifica pubblicata, aumentare insieme `CACHE` in `sw.js` e `VERSIONE` in `app.js`.
- **La chiave API non va mai scritta nei file**: si inserisce nell'app e resta nel telefono.
