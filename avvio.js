/* Se l'app non riesce a partire, spiega perché invece di lasciare lo schermo nero.
   Scritto in JavaScript vecchio apposta: deve funzionare anche dove il resto non funziona. */
(function () {
  function add(parent, tag, text) { var e = document.createElement(tag); e.appendChild(document.createTextNode(text)); parent.appendChild(e); return e; }
  window.appPartita = false;
  window.bootError = function (err) {
    if (window.appPartita || document.getElementById('avvio-errore')) return;
    var b = document.createElement('section');
    b.id = 'avvio-errore';
    add(b, 'h1', 'L\'app non riesce ad aprirsi');
    add(b, 'p', 'Aprila in Chrome (non dentro WhatsApp o Instagram), esci dalla navigazione in incognito e aggiorna Chrome.');
    add(b, 'button', 'Riprova').onclick = function () { location.reload(); };
    add(b, 'p', String((err && err.message) || err || '?')).className = 'muted';
    document.body.insertBefore(b, document.body.firstChild);
  };
  window.addEventListener('error', function (e) {
    if (e.target && e.target.tagName === 'SCRIPT') window.bootError('File non caricato: ' + e.target.src);
    else if (e.message) window.bootError(e.message);
  }, true);
  window.addEventListener('unhandledrejection', function (e) { window.bootError(e.reason); });
  setTimeout(function () { window.bootError('Avvio troppo lento'); }, 15000);
})();
