// Frasi scelte apposta perché una traduzione parola per parola le sbaglia.
const FRASI = [
  ['it', 'In bocca al lupo per domani! Fammi sapere com\'è andata.', 'Augurio: "boa sorte". Niente lupi. "Fammi sapere" = "me conta / me avisa".'],
  ['it', 'Ieri ho mangiato una torta squisita, ma il burro era troppo.', 'Falsi amici: "deliciosa" (non "esquisita" = strana) e "manteiga" (non "burro" = asino).'],
  ['it', 'Sali tu, io ti aspetto in macchina.', '"Sobe", non "sai" (sair = uscire). "No carro", non "na máquina".'],
  ['it', 'Mi ha dato buca all\'ultimo momento, che palle!', '"Me deu bolo / furou comigo" e un equivalente di "che saco!".'],
  ['it', 'Non vedo l\'ora di rivederti, mi manchi un sacco.', '"Mal posso esperar / não vejo a hora" e "saudade".'],
  ['it', 'Gentile dottoressa, Le scrivo per chiederLe se fosse possibile spostare l\'appuntamento.', 'Registro formale: "Prezada doutora", "a senhora", "remarcar a consulta".'],
  ['it', 'La tenda da campeggio è in cantina, accanto alla bicicletta.', '"Barraca" (non "tenda") e "porão" (non "cantina" = mensa).'],
  ['it', 'Prego, si accomodi: il dottore arriva subito.', '"Por favor, sente-se / fique à vontade", mai "prego" (= chiodo).'],
  ['pt', 'Nossa, que mico! Paguei o maior king kong na frente do crush.', 'Figuraccia enorme davanti alla persona che piace. Niente scimmie.'],
  ['pt', 'Fica tranquilo, amanhã eu quebro esse galho pra você.', '"Ti do una mano / ci penso io". Niente rami rotti.'],
  ['pt', 'A comida tava esquisita, com um gosto de velho.', '"Strana", non "squisita".'],
  ['pt', 'Vc vai no rolê hj? Blz, tmj!', 'Abbreviazioni da chat: uscita/giro, ok, "ci sono / siamo insieme".'],
  ['pt', 'Ele viajou na maionese, não falou coisa com coisa.', '"È partito per la tangente / vaneggiava". Niente maionese.'],
  ['pt', 'Tô morrendo de saudade, a gente precisa se ver logo.', '"Mi manchi da morire"; "a gente" = "noi", non "la gente".'],
  ['pt', 'Prezado senhor, segue em anexo o orçamento solicitado. Fico à disposição.', '"Gentile signore, in allegato il preventivo richiesto. Resto a disposizione."'],
  ['pt', 'O polvo estava ótimo, mas pisei num prego saindo do restaurante.', '"Polpo" (non "polvere") e "chiodo"; "uscendo" (non "salendo").'],
];
const box = document.getElementById('prove');
for (const [da, testo, controlla] of FRASI) {
  const s = document.createElement('section'); s.className = 'carta prova';
  const p = (t, c) => { const e = document.createElement('p'); e.textContent = t; e.className = c || ''; s.append(e); return e; };
  p(da === 'it' ? 'Italiano → brasiliano' : 'Brasiliano → italiano', 'muted');
  p(testo);
  const esito = p('', 'esito'); esito.hidden = true;
  p('Da controllare: ' + controlla, 'muted');
  const b = document.createElement('button'); b.className = 'chip'; b.textContent = 'Prova'; s.append(b);
  b.onclick = async () => {
    b.disabled = true; esito.hidden = false; esito.className = 'esito'; esito.textContent = 'Traduco…';
    try { const r = await Motore.traduci({ testo, da, a: da === 'it' ? 'pt' : 'it', tono: 'auto', contesto: '' }); esito.textContent = r.traduzione + (r.note.length ? '\n\nNota: ' + r.note.join('\n') : ''); }
    catch (e) { esito.className = 'esito errore'; esito.textContent = e.message + (e.dettaglio ? '\nDettaglio: ' + e.dettaglio : ''); }
    b.disabled = false;
  };
  box.append(s);
}
window.appPartita = true;
