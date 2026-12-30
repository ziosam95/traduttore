(() => {
  const $ = (id) => document.getElementById(id);
  const VERSIONE = 6;   // aumentarla insieme a CACHE in sw.js
  const NOME = { it: 'Italiano', pt: 'Brasiliano' };
  const VOCE = { it: 'it-IT', pt: 'pt-BR' };
  const memoria = {
    leggi(k, d) { try { return JSON.parse(localStorage.getItem('traduttore-' + k)) ?? d; } catch { return d; } },
    scrivi(k, v) { try { localStorage.setItem('traduttore-' + k, JSON.stringify(v)); return true; } catch { return false; } },
  };

  const pref = memoria.leggi('preferenze', {});
  let da = pref.da === 'pt' ? 'pt' : 'it';
  let corrente = null;      // la traduzione mostrata: { testo, traduzione, note, da, a, tono, contesto }
  let inCorso = null;       // AbortController della traduzione
  let spiegando = null;     // AbortController della spiegazione
  const altra = (l) => (l === 'it' ? 'pt' : 'it');
  const tono = () => document.querySelector('input[name=tono]:checked').value;

  let toastT;
  function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { $('toast').hidden = true; }, 2200); }
  // Mostra il messaggio e, se c'è, il link per risolvere e il motivo esatto dato da Google.
  function scriviErrore(box, e) {
    box.textContent = e.message;
    if (e.link) { const a = document.createElement('a'); a.href = e.link; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Verifica il progetto su Google'; a.className = 'rimedio'; box.append(a); }
    if (e.dettaglio) { const d = document.createElement('small'); d.textContent = 'Dettaglio: ' + e.dettaglio; box.append(d); }
  }
  function errore(t) { if (t?.message) scriviErrore($('errore'), t); else $('errore').textContent = t || ''; $('errore').hidden = !t; }
  function salvaPref() { memoria.scrivi('preferenze', { da, tono: tono() }); }

  function aggiornaLingue() {
    $('lingua-da').textContent = NOME[da];
    $('lingua-a').textContent = NOME[altra(da)];
    $('testo').lang = VOCE[da];
    $('testo').placeholder = da === 'it' ? 'Scrivi in italiano' : 'Escreva em português';
  }
  function aggiornaTesto() { $('cancella').hidden = !$('testo').value; const t = $('testo'); t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
  function aggiornaStato() { $('offline').hidden = navigator.onLine !== false; $('benvenuto').hidden = !!Motore.chiave.leggi(); }

  function mostra(r, finita) {
    $('risultato').hidden = false;
    $('titolo-risultato').textContent = NOME[r.a];
    $('traduzione').textContent = r.traduzione || 'Traduco…';
    $('traduzione').lang = VOCE[r.a];
    $('note').replaceChildren(...(r.note || []).map((n) => { const li = document.createElement('li'); li.textContent = n; return li; }));
    $('note').hidden = !r.note?.length;
    $('incompleta').hidden = !r.incompleta;
    $('azioni-risultato').hidden = !finita;
    $('tempo').hidden = true;
  }
  function chiudiSpiegazione() { spiegando?.abort(); spiegando = null; $('spiegazione').hidden = true; $('spiegazione').textContent = ''; $('spiega').disabled = false; }
  function chiudiRisultato() { zitto(); chiudiSpiegazione(); corrente = null; $('risultato').hidden = true; }
  function svuotaTesto() {
    interrompi(); fermaDettatura(); chiudiRisultato(); errore('');
    $('testo').value = ''; $('contesto').value = ''; $('box-contesto').open = false;
    aggiornaTesto(); scrollTo(0, 0);
  }
  function interrompi() { inCorso?.abort(); inCorso = null; $('traduci').textContent = 'Traduci'; }

  async function traduci() {
    if (inCorso) { interrompi(); chiudiRisultato(); return; }
    const testo = $('testo').value.trim();
    errore('');
    if (!testo) { errore('Scrivi prima qualcosa da tradurre.'); $('testo').focus(); return; }
    if (!Motore.chiave.leggi()) { apri('impostazioni'); return; }
    fermaDettatura();
    chiudiRisultato();
    const dati = { testo, da, a: altra(da), tono: tono(), contesto: $('contesto').value.trim() };
    const ctl = inCorso = new AbortController();
    $('traduci').textContent = 'Ferma';
    $('testo').blur(); $('contesto').blur();   // chiude la tastiera
    mostra({ ...dati, traduzione: '' }, false);
    $('risultato').scrollIntoView({ block: 'nearest' });
    try {
      const r = await Motore.traduci(dati, { signal: ctl.signal, onParziale: (p) => { if (inCorso === ctl) mostra(p, false); } });
      if (inCorso !== ctl) return;
      corrente = { ...dati, ...r };
      if (r.da !== da) { da = r.da; aggiornaLingue(); toast('Lingua riconosciuta: ' + NOME[da]); }
      mostra(corrente, true);
      $('tempo').textContent = `${r.secondi.toFixed(1).replace('.', ',')} secondi · ${r.modello}` + (r.secondi > 6 ? ' — ' + r.diario : ''); $('tempo').hidden = false;
      const { modello, secondi, diario, ...voce } = corrente;
      if (!r.incompleta) memoria.scrivi('cronologia', [{ ...voce, quando: Date.now() }, ...memoria.leggi('cronologia', [])].slice(0, 100));
      salvaPref();
    } catch (e) {
      if (inCorso !== ctl || e.codice === 'annullato') return;
      chiudiRisultato();
      errore(e);
      if (e.codice === 'offline') aggiornaStato();
    } finally { if (inCorso === ctl) interrompi(); }
  }

  async function spiega() {
    if (!corrente) return;
    const ctl = spiegando = new AbortController();
    const box = $('spiegazione');
    $('spiega').disabled = true; box.hidden = false; box.className = ''; box.textContent = 'Ci penso…';
    try {
      const t = await Motore.spiega(corrente, { signal: ctl.signal, onTesto: (x) => { if (spiegando === ctl) box.textContent = x.replace(/\*\*/g, ''); } });
      if (spiegando === ctl) box.textContent = t;
    } catch (e) {
      if (spiegando !== ctl || e.codice === 'annullato') return;
      box.className = 'errore'; scriviErrore(box, e); $('spiega').disabled = false;
    }
  }

  async function copia() {
    try { await navigator.clipboard.writeText(corrente.traduzione); toast('Copiato'); }
    catch {
      getSelection().selectAllChildren($('traduzione'));
      toast('Tieni premuto sul testo per copiarlo');
    }
  }

  // Ascolto: usa la voce già presente nel telefono, quindi è gratis.
  const sintesi = window.speechSynthesis;
  function zitto() { sintesi?.cancel(); $('ascolta').textContent = 'Ascolta'; $('ascolta').classList.remove('attivo'); }
  function ascolta() {
    if (sintesi.speaking || sintesi.pending) { zitto(); return; }
    const lingua = VOCE[corrente.a];
    const u = new SpeechSynthesisUtterance(corrente.traduzione);
    const voci = sintesi.getVoices(), norma = (v) => v.lang.replace('_', '-').toLowerCase();
    const voce = voci.find((v) => norma(v) === lingua.toLowerCase());
    if (voci.length && !voce) { toast(`Manca la voce ${corrente.a === 'pt' ? 'brasiliana' : 'italiana'} sul telefono`); return; }
    if (voce) u.voice = voce;
    u.lang = lingua; u.rate = .95;
    u.onend = zitto;
    u.onerror = (e) => { zitto(); if (!['canceled', 'interrupted'].includes(e.error)) toast('Ascolto non riuscito'); };
    $('ascolta').textContent = 'Ferma'; $('ascolta').classList.add('attivo');
    sintesi.speak(u);
  }

  // Dettatura: disponibile in Chrome per Android; altrove il pulsante non compare.
  const Rico = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rico = null;
  function fermaDettatura() { if (rico) { const r = rico; rico = null; r.onresult = null; r.abort(); } $('detta').textContent = 'Detta'; $('detta').classList.remove('attivo'); }
  function detta() {
    if (rico) { rico.stop(); return; }
    if (navigator.onLine === false) { errore('Per dettare serve internet.'); return; }
    errore(''); zitto();
    const r = rico = new Rico(), prima = $('testo').value.trim();
    r.lang = VOCE[da]; r.interimResults = true;
    r.onresult = (e) => { const t = [...e.results].map((x) => x[0].transcript).join(' ').trim(); $('testo').value = ((prima ? prima + ' ' : '') + t).slice(0, 5000); aggiornaTesto(); };
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') errore('Il microfono è bloccato. Permettilo nelle impostazioni di Chrome.');
      else if (e.error === 'no-speech') toast('Non ho sentito nulla');
      else if (e.error !== 'aborted') errore('Dettatura non riuscita. Puoi usare il microfono della tastiera.');
    };
    r.onend = () => { if (rico === r) { rico = null; fermaDettatura(); salvaPref(); } };
    $('detta').textContent = 'Ascolto… tocca per finire'; $('detta').classList.add('attivo');
    try { r.start(); } catch { fermaDettatura(); errore('Dettatura non riuscita. Puoi usare il microfono della tastiera.'); }
  }

  // Finestre: il tasto Indietro di Android le chiude.
  function apri(id) { if ($(id).open) return; $(id).showModal(); history.pushState({ finestra: id }, ''); }
  function chiudi(d) { if (d.open) d.close(); }
  addEventListener('popstate', () => document.querySelectorAll('dialog[open]').forEach(chiudi));
  document.querySelectorAll('dialog').forEach((d) => {
    d.addEventListener('close', () => { if (history.state?.finestra) history.back(); $('chiave').value = ''; });
    d.querySelector('[data-chiudi]').onclick = () => chiudi(d);
  });

  function disegnaCronologia() {
    const voci = memoria.leggi('cronologia', []);
    $('svuota').hidden = !voci.length;
    $('lista').replaceChildren(...voci.map((v, i) => {
      const li = document.createElement('li'), b = document.createElement('button'), x = document.createElement('button');
      b.className = 'voce';
      for (const t of [v.testo, v.traduzione]) { const s = document.createElement('span'); s.textContent = t; b.append(s); }
      b.onclick = () => riapri(v);
      x.className = 'iconbtn'; x.textContent = '✕'; x.setAttribute('aria-label', 'Elimina');
      x.onclick = () => { memoria.scrivi('cronologia', voci.filter((_, j) => j !== i)); disegnaCronologia(); };
      li.append(b, x); return li;
    }));
    if (!voci.length) { const li = document.createElement('li'); li.textContent = 'Qui troverai le tue traduzioni.'; $('lista').append(li); }
  }
  function riapri(v) {
    interrompi(); errore(''); chiudiRisultato();
    da = v.da; $('testo').value = v.testo; $('contesto').value = v.contesto || ''; $('box-contesto').open = !!v.contesto;
    document.querySelector(`input[name=tono][value="${v.tono}"]`)?.click();
    corrente = v;
    aggiornaLingue(); aggiornaTesto(); mostra(v, true); salvaPref(); chiudi($('cronologia'));
  }

  function statoChiave(t, male) { $('stato-chiave').textContent = t; $('stato-chiave').className = male ? 'errore' : ''; $('togli-chiave').hidden = !Motore.chiave.leggi(); }
  function apriImpostazioni() { statoChiave(Motore.chiave.leggi() ? 'Chiave salvata su questo telefono.' : ''); apri('impostazioni'); }
  async function salvaChiave() {
    const k = $('chiave').value.trim();
    if (!k) { statoChiave('Incolla prima la chiave.', true); return; }
    if (!/^[\x21-\x7e]+$/.test(k)) { statoChiave('La chiave contiene spazi o caratteri strani: copiala di nuovo.', true); return; }
    $('salva-chiave').disabled = true; statoChiave('Controllo…');
    try {
      await Motore.provaChiave(k).catch((e) => {
        if (['verifica', 'limite', 'occupato'].includes(e.codice)) { Motore.chiave.salva(k); $('chiave').value = ''; aggiornaStato(); }   // la chiave è giusta: si tiene
        throw e;
      });
      Motore.chiave.salva(k);
      $('chiave').value = ''; aggiornaStato(); errore(''); statoChiave('Funziona! Chiave salvata su questo telefono.');
    } catch (e) {
      statoChiave('', true);
      scriviErrore($('stato-chiave'), e.codice ? e : { message: 'Il telefono non permette di salvare la chiave: esci dalla navigazione in incognito.' });
    }
    finally { $('salva-chiave').disabled = false; }
  }

  $('traduci').onclick = traduci;
  $('scambia').onclick = () => {
    interrompi(); fermaDettatura(); errore('');
    if (corrente) $('testo').value = corrente.traduzione;   // così si può subito controllare o rispondere
    da = altra(da); chiudiRisultato(); aggiornaLingue(); aggiornaTesto(); salvaPref();
  };
  /* Invio traduce subito, senza dover chiudere la tastiera. Sul PC, Maiusc+Invio va a capo.
     Ogni tastiera Android segnala Invio a modo suo (tasto, "a capo" o testo composto), quindi oltre al tasto
     si controlla il risultato: se scrivendo è comparso un a capo in più, lo si toglie e si traduce. */
  const TOCCO = matchMedia('(pointer: coarse)').matches;   // sul telefono Maiusc non conta: può essere la maiuscola automatica
  const invio = () => { if (!inCorso) traduci(); };
  const righe = (t) => t.split('\n').length;
  let maiusc = false, prima = '';
  for (const id of ['testo', 'contesto']) {
    $(id).addEventListener('keydown', (e) => {
      maiusc = e.shiftKey && !TOCCO;
      if (e.key === 'Enter' && !maiusc && !e.isComposing) { e.preventDefault(); invio(); }
    });
  }
  $('testo').addEventListener('beforeinput', (e) => {
    prima = $('testo').value;
    if (!maiusc && e.cancelable && /^insert(LineBreak|Paragraph)$/.test(e.inputType)) { e.preventDefault(); invio(); }
  });
  $('testo').oninput = (e) => {
    const t = $('testo'), i = t.selectionStart;
    const scritto = e && !maiusc && !/^(insertFrom|history|delete)/.test(e.inputType || '');   // incollare o annullare non traduce
    if (scritto && righe(t.value) === righe(prima) + 1 && t.value[i - 1] === '\n') {
      t.value = t.value.slice(0, i - 1) + t.value.slice(i);
      setTimeout(invio);   // dopo che la tastiera ha finito di scrivere
    }
    prima = t.value;
    aggiornaTesto();
  };

  // Riaprendo l'app si parte da zero: le frasi vecchie restano solo nella cronologia.
  // Se la frase non è ancora stata tradotta e l'app era solo in secondo piano, non si butta via.
  let uscita = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { uscita = Date.now(); return; }
    if (corrente && !inCorso && uscita && Date.now() - uscita > 30000) svuotaTesto();
  });
  document.querySelectorAll('input[name=tono]').forEach((i) => { i.onchange = salvaPref; });
  $('cancella').onclick = () => { svuotaTesto(); $('testo').focus(); };
  $('copia').onclick = copia;
  $('spiega').onclick = spiega;
  if (sintesi) { $('ascolta').onclick = ascolta; sintesi.getVoices(); } else $('ascolta').hidden = true;
  if (Rico) { $('detta').hidden = false; $('detta').onclick = detta; }
  $('apri-cronologia').onclick = () => { disegnaCronologia(); apri('cronologia'); };
  $('apri-impostazioni').onclick = $('vai-chiave').onclick = apriImpostazioni;
  let conferma;
  $('svuota').onclick = () => {
    if (!conferma) { $('svuota').textContent = 'Tocca ancora per confermare'; conferma = setTimeout(() => { conferma = null; $('svuota').textContent = 'Cancella tutto'; }, 3000); return; }
    clearTimeout(conferma); conferma = null; $('svuota').textContent = 'Cancella tutto';
    memoria.scrivi('cronologia', []); disegnaCronologia();
  };
  $('salva-chiave').onclick = salvaChiave;
  $('togli-chiave').onclick = () => { Motore.chiave.togli(); aggiornaStato(); statoChiave('Chiave tolta da questo telefono.'); };
  addEventListener('online', () => { aggiornaStato(); if (!inCorso) errore(''); });
  addEventListener('offline', aggiornaStato);

  $('testo').value = ''; $('contesto').value = '';
  document.querySelectorAll('input[name=tono]').forEach((i) => { i.checked = i.value === (pref.tono || 'auto'); });
  if (history.state?.finestra) history.replaceState(null, '');
  aggiornaLingue(); aggiornaTesto(); aggiornaStato(); salvaPref();   // toglie anche il vecchio testo salvato
  $('versione').textContent = 'Versione ' + VERSIONE;
  window.appPartita = true;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
})();
