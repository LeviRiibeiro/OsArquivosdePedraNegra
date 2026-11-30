(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------------- progresso salvo ----------------
  // v2: progresso separado por caso. O save antigo (só o Caso 1) é migrado automaticamente.
  const SAVE_KEY = 'pedranegra.save.v2';
  const OLD_KEY = 'pedranegra.save.v1';
  const freshCase = () => ({ current: 1, unlocked: 1, solved: [], drafts: {}, seenPrologue: false });
  const fresh = () => ({ caseId: 1, cases: {}, sanity: 100, started: false });

  function load() {
    try {
      const v2 = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (v2) return { ...fresh(), ...v2 };
      const v1 = JSON.parse(localStorage.getItem(OLD_KEY));
      if (v1) {
        const migrated = {
          ...fresh(), started: true, sanity: v1.sanity ?? 100, lastEpilogue: v1.lastEpilogue,
          cases: { 1: { current: v1.current || 1, unlocked: v1.unlocked || 1, solved: v1.solved || [], drafts: v1.drafts || {}, seenPrologue: true } },
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(migrated));
        localStorage.removeItem(OLD_KEY);
        return migrated;
      }
    } catch {}
    return fresh();
  }
  let state = load();
  const save = () => localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  const progressOf = (id) => (state.cases[id] ||= freshCase());
  const cs = () => progressOf(state.caseId);

  // ---------------- dados dos casos ----------------
  let cases = [];
  const caseById = (id) => cases.find((c) => c.id === id);
  const curCase = () => caseById(state.caseId) || cases[0];
  const chapters = () => curCase().capitulos;
  const chapterById = (id) => chapters().find((c) => c.id === id);
  const isCaseDone = (c) => (state.cases[c.id]?.solved.length || 0) >= c.capitulos.length;
  const isCaseUnlocked = (c) => c.id === cases[0].id || isCaseDone(cases[cases.indexOf(c) - 1]);

  let storyTyper = null;
  const history = [];      // consultas executadas nesta sessão (Alt+↑/↓)
  let historyPos = 0;

  async function api(path, body) {
    const res = await fetch(path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
    return res.json();
  }

  // ---------------- máquina de escrever ----------------
  function typewriter(box, paragraphs, { step = 2, interval = 16, onChar, onDone, mode = 'p' } = {}) {
    let pi = 0, ci = 0, timer = null;
    const ctl = { done: false };
    const wrap = (s) => (mode === 'p' ? `<p>${esc(s)}</p>` : esc(s) + (mode === 'pre' ? '\n\n' : ''));
    const renderAll = () => { box.innerHTML = paragraphs.map(wrap).join('').replace(/\n\n$/, ''); };
    const render = () => {
      const part = esc(paragraphs[pi].slice(0, ci)) + '<span class="cursor">&nbsp;</span>';
      box.innerHTML = paragraphs.slice(0, pi).map(wrap).join('') + (mode === 'p' ? `<p>${part}</p>` : part);
    };
    ctl.finish = () => {
      if (ctl.done) return;
      clearInterval(timer); ctl.done = true; renderAll(); onDone && onDone();
    };
    if (!paragraphs.length) { ctl.finish(); return ctl; }
    timer = setInterval(() => {
      ci += step;
      onChar && onChar(paragraphs[pi][ci - 1]);
      if (ci >= paragraphs[pi].length) { pi++; ci = 0; }
      if (pi >= paragraphs.length) { ctl.finish(); return; }
      render();
    }, interval);
    return ctl;
  }

  // ---------------- telas ----------------
  let currentScreen = 'title-screen';
  function show(screenId) {
    currentScreen = screenId;
    closeModals();
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === screenId));
    ['title-canvas', 'scene-canvas', 'end-canvas', 'cut-canvas', 'cases-canvas'].forEach((c) => Scene.stop($(c)));
    if (screenId === 'title-screen') { Scene.play($('title-canvas'), 'titulo'); Sound.music('title'); renderTitle(); }
    if (screenId === 'cases-screen') { Scene.play($('cases-canvas'), 'biblioteca'); Sound.music('title'); }
  }

  function openModal(id) { $(id).classList.remove('hidden'); }
  function closeModals() { document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden')); }
  const anyModalOpen = () => [...document.querySelectorAll('.modal')].some((m) => !m.classList.contains('hidden'));
  const isOpen = (id) => !$(id).classList.contains('hidden');

  function renderTitle() {
    $('btn-continue').classList.toggle('hidden', !state.started);
    if (state.started && cases.length) {
      const c = curCase(), ch = c.capitulos.find((x) => x.id === cs().current);
      $('continue-label').textContent = `Caso ${c.id}: ${c.titulo} · Capítulo ${cs().current}${ch ? ': ' + ch.titulo : ''}`;
    } else $('continue-label').textContent = '';
  }

  // ---------------- arquivo de casos ----------------
  function openCases() {
    const skull = (n) => '☠'.repeat(n) + '<span class="muted">' + '☠'.repeat(Math.max(0, 3 - n)) + '</span>';
    $('case-list').innerHTML = cases.map((c, i) => {
      const p = state.cases[c.id];
      const solved = p ? p.solved.length : 0;
      const total = c.capitulos.length;
      const done = isCaseDone(c);
      const locked = !isCaseUnlocked(c);
      const status = done ? 'concluído' : solved ? `capítulo ${p.current} de ${total}` : locked ? 'requer o caso anterior' : 'não iniciado';
      return `<div class="case-card ${done ? 'done' : ''} ${locked ? 'locked' : ''}" data-id="${c.id}" role="button" tabindex="0">
        <div class="num"><span>CASO ${c.id} · ${c.ano}</span><span class="skulls" title="dificuldade">${skull(c.dificuldade)}</span></div>
        ${done ? '<span class="stamp solved">RESOLVIDO</span>' : locked ? '<span class="stamp lock">LACRADO</span>' : ''}
        <h2>${esc(c.titulo)}</h2>
        <div class="where">${esc(c.local)}</div>
        <div class="resumo">${esc(c.resumo)}</div>
        <div class="topics">${esc(c.topicos)}</div>
        <div class="progress"><div style="width:${(solved / total) * 100}%"></div></div>
        <div class="card-foot"><span>${solved}/${total} · ${status}</span><kbd>${i + 1}</kbd></div>
        ${p && p.seenPrologue ? '<button class="link-btn replay" data-replay="1">rever prólogo</button>' : ''}
      </div>`;
    }).join('');
    $('case-list').querySelectorAll('.case-card').forEach((card) => {
      card.onclick = (e) => openCase(+card.dataset.id, { replay: !!e.target.dataset.replay });
    });
    show('cases-screen');
    Sound.sfx('ui');
  }

  function openCase(id, { replay = false } = {}) {
    const c = caseById(id);
    if (!c) return;
    if (!isCaseUnlocked(c) && !state.cases[id] &&
        !confirm(`O Caso ${id} é mais difícil e continua a história dos anteriores. Abrir mesmo assim?`)) return;
    state.caseId = id;
    state.started = true;
    const p = cs();
    save();
    schemaCache[id] ? renderSchema(schemaCache[id]) : loadSchema();
    if (!p.seenPrologue || replay) {
      playPrologue(c, () => { p.seenPrologue = true; save(); startChapter(p.current); });
    } else startChapter(p.current);
  }

  // ---------------- prólogo ----------------
  const cut = { idx: -1, slides: [], c: null, typer: null, tgTyper: null, onDone: null, scene: null };

  function playPrologue(c, onDone) {
    Object.assign(cut, { idx: -1, slides: c.prologo, c, onDone, scene: null });
    show('cutscene-screen');
    Sound.music(c.prologoMusica || 'prologo');
    Scene.onLightning = () => { if (currentScreen === 'cutscene-screen' && cut.scene === 'escritorio') Sound.sfx('thunder'); };
    nextSlide();
  }

  function nextSlide() {
    cut.idx++;
    if (cut.idx >= cut.slides.length) return endPrologue();
    const s = cut.slides[cut.idx];
    if (cut.idx > 0) Sound.sfx('advance');
    if (s.sfx) setTimeout(() => Sound.sfx(s.sfx), 150);
    if (s.cena !== cut.scene) { cut.scene = s.cena; Scene.play($('cut-canvas'), s.cena); }
    if (s.titulo) Sound.music('title');
    $('cutscene-screen').classList.toggle('dim', !!s.dim);
    $('cut-title').classList.toggle('hidden', !s.titulo);
    if (s.titulo) {
      const p = progressOf(cut.c.id), ch = cut.c.capitulos.find((x) => x.id === p.current);
      $('cut-case').textContent = `CASO ${cut.c.id} · ${cut.c.local.toUpperCase()} · ${cut.c.ano}`;
      $('cut-case-title').textContent = cut.c.titulo.toUpperCase();
      $('cut-chapter').textContent = ch ? `Capítulo ${ch.id}: ${ch.titulo}` : '';
    }
    $('cut-progress').textContent = `${cut.idx + 1} / ${cut.slides.length}`;

    const doc = s.documento;
    $('cut-telegram').classList.toggle('hidden', !doc);
    cut.tgTyper = null;
    if (doc) {
      $('cut-doc-head').textContent = doc.cabecalho;
      $('cut-doc-sub').textContent = doc.sub;
      $('cut-telegram-text').textContent = '';
      cut.tgTyper = typewriter($('cut-telegram-text'), [doc.texto], {
        step: 1, interval: doc.som === 'morse' ? 38 : 30, mode: 'pre',
        onChar: (ch) => { if (ch && ch.trim()) Sound.sfx(doc.som || 'type'); },
      });
    }
    // com documento na tela, a narração só começa quando ele termina de ser escrito
    const startText = () => {
      cut.typer = typewriter($('cut-text'), [s.texto], { step: 1, interval: 26, mode: 'span', onChar: () => Sound.sfx('type') });
    };
    $('cut-text').innerHTML = '';
    cut.typer = null;
    if (cut.tgTyper) {
      const slide = cut.idx;
      const wait = setInterval(() => {
        if (cut.idx !== slide) return clearInterval(wait); // prólogo pulado ou slide mudou
        if (cut.tgTyper && cut.tgTyper.done) { clearInterval(wait); if (!cut.typer) startText(); }
      }, 100);
    } else startText();
  }

  function advancePrologue() {
    if (cut.tgTyper && !cut.tgTyper.done) return cut.tgTyper.finish();
    if (!cut.typer) return;
    if (!cut.typer.done) return cut.typer.finish();
    nextSlide();
  }

  function endPrologue() {
    if (cut.typer) cut.typer.finish();
    if (cut.tgTyper) cut.tgTyper.finish();
    cut.idx = cut.slides.length;
    Scene.onLightning = null;
    const done = cut.onDone; cut.onDone = null;
    done && done();
  }

  // ---------------- sanidade ----------------
  function renderSanity() {
    const fill = $('sanity-fill');
    fill.style.width = state.sanity + '%';
    fill.style.background = state.sanity > 60 ? 'var(--green)' : state.sanity > 30 ? 'var(--gold)' : 'var(--red)';
    document.body.classList.toggle('insane', state.sanity <= 30);
  }

  // ---------------- capítulo ----------------
  function startChapter(id) {
    const c = curCase();
    const ch = chapterById(id);
    if (!ch) return;
    const p = cs();
    p.current = id;
    save();
    show('game-screen');
    Scene.play($('scene-canvas'), ch.cena);
    Sound.music(id === c.capitulos.length ? 'ritual' : (c.musica || 'investigacao'));
    Sound.sfx('chapter');

    $('btn-logo').textContent = `CASO ${c.id}`;
    $('chapter-label').innerHTML = `${esc(c.titulo)} · Capítulo <b>${ch.id}</b> de ${c.capitulos.length}`;
    $('chapter-title').textContent = ch.titulo.toUpperCase();
    if (storyTyper) storyTyper.finish();
    storyTyper = typewriter($('story-text'), ch.historia, { onChar: () => Sound.sfx('type') });
    $('story-text').onclick = () => storyTyper.finish();

    $('lesson-title').textContent = ch.conceito.titulo;
    $('lesson-text').innerHTML = ch.conceito.texto;
    $('lesson-example').textContent = ch.conceito.exemplo;
    $('lesson').open = true;

    $('question-text').textContent = ch.pergunta;
    $('hint-text').textContent = ch.dica;
    $('hint-text').classList.add('hidden');
    $('answer-input').value = '';
    const solved = p.solved.includes(id);
    setFeedback(solved ? '✓ caso já esclarecido (N vai para o próximo)' : '', solved ? 'good' : '');

    $('editor').value = p.drafts[id] ?? '';
    $('results').innerHTML = '<p class="muted">Os registros consultados aparecerão aqui.</p>';
    $('run-status').textContent = '';
    historyPos = history.length;
    renderSanity();
    $('editor').focus();
  }

  function setFeedback(text, cls) {
    const f = $('answer-feedback');
    f.textContent = text;
    f.className = 'feedback ' + (cls || '');
  }

  function goChapter(delta) {
    const target = cs().current + delta;
    if (target < 1 || target > cs().unlocked) { Sound.sfx('sqlError'); return; }
    startChapter(target);
  }

  // ---------------- schema ----------------
  const schemaCache = {};
  async function loadSchema() {
    const id = state.caseId;
    $('schema').innerHTML = '<p class="muted">abrindo os arquivos...</p>';
    try {
      const tables = await api('/api/schema?case=' + id);
      if (!Array.isArray(tables)) throw new Error(tables.errors?.[0]?.text || 'erro');
      schemaCache[id] = tables;
      if (state.caseId === id) renderSchema(tables);
    } catch (e) {
      $('schema').innerHTML = `<div class="error"><b>Não consegui abrir os arquivos do caso.</b><br>${esc(e.message)}<br>Rodou <code>npm run setup</code>?</div>`;
    }
  }

  function renderSchema(tables) {
    const box = $('schema');
    box.innerHTML = '';
    tables.forEach((t) => {
      const chip = document.createElement('div');
      chip.className = 'table-chip';
      const cols = t.columns.map((c) =>
        `<span class="col-item ${c.name === 'Id' ? 'pk' : ''}" data-col="${esc(c.name)}" title="clique para inserir no editor">${esc(c.name)} <span class="type">${esc(c.type)}${c.nullable ? '?' : ''}</span></span>`
      ).join('');
      chip.innerHTML = `<button type="button">${esc(t.name)}</button>
        <div class="cols">${cols}<button type="button" class="btn btn-small insert">SELECT *</button></div>`;
      chip.querySelector('button').onclick = () => { chip.classList.toggle('open'); Sound.sfx('ui'); };
      chip.querySelector('.insert').onclick = () => insertText(`SELECT * FROM ${t.name};`, true);
      chip.querySelectorAll('.col-item').forEach((el) => (el.onclick = () => insertText(el.dataset.col)));
      box.appendChild(chip);
    });
  }

  function setEditor(text) {
    const ed = $('editor');
    ed.value = text;
    ed.dispatchEvent(new Event('input'));
    ed.focus();
    ed.selectionStart = ed.selectionEnd = ed.value.length;
  }

  function insertText(text, replaceAll) {
    const ed = $('editor');
    if (replaceAll && !ed.value.trim()) return setEditor(text);
    const s = ed.selectionStart, e = ed.selectionEnd;
    ed.value = ed.value.slice(0, s) + text + ed.value.slice(e);
    ed.selectionStart = ed.selectionEnd = s + text.length;
    ed.dispatchEvent(new Event('input'));
    ed.focus();
  }

  // ---------------- consultas ----------------
  let running = false;
  async function runQuery() {
    const sql = $('editor').value;
    if (!sql.trim() || running) return;
    running = true;
    if (history[history.length - 1] !== sql) history.push(sql);
    historyPos = history.length;
    const btn = $('btn-run');
    btn.disabled = true;
    Sound.sfx('run');
    $('run-status').textContent = 'consultando os arquivos...';
    try {
      const r = await api('/api/query', { sql, case: state.caseId });
      renderResults(r);
      Sound.sfx(r.errors && r.errors.length ? 'sqlError' : 'results');
    } catch (e) {
      renderResults({ ok: false, results: [], errors: [{ text: 'Servidor do jogo não respondeu: ' + e.message }] });
      Sound.sfx('sqlError');
    } finally {
      btn.disabled = false;
      running = false;
    }
  }

  function browseHistory(dir) {
    if (!history.length) return;
    historyPos = Math.max(0, Math.min(history.length, historyPos + dir));
    setEditor(historyPos === history.length ? (cs().drafts[cs().current] ?? '') : history[historyPos]);
    Sound.sfx('ui');
  }

  function renderResults(r) {
    const out = [];
    (r.errors || []).forEach((e) => {
      out.push(`<div class="error"><b>${e.code ? `Erro ${e.code}` : 'Erro'}${e.line ? ` · linha ${e.line}` : ''}:</b> ${esc(e.text)}</div>`);
    });
    (r.results || []).forEach((set, i) => {
      const n = set.rows.length;
      const longCols = set.columns.map((_, ci) => set.rows.some((row) => (row[ci] || '').length > 60));
      const head = set.columns.map((c) => `<th>${c.trim() ? esc(c) : '<span class="null">(sem nome)</span>'}</th>`).join('');
      const body = set.rows.map((row) =>
        '<tr>' + row.map((v, ci) => `<td class="${longCols[ci] ? 'wrap' : ''}">${v === 'NULL' ? '<span class="null">NULL</span>' : esc(v)}</td>`).join('') + '</tr>'
      ).join('');
      out.push(`<div class="result-set">
        <div class="result-meta">${(r.results.length > 1) ? `Resultado ${i + 1} · ` : ''}${n} linha${n === 1 ? '' : 's'}${set.truncated ? ' (mostrando só as primeiras 500)' : ''}</div>
        <table class="grid"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`);
    });
    if (!out.length) out.push('<p class="muted">A consulta rodou, mas não devolveu nenhum registro.</p>');
    $('results').innerHTML = out.join('');
    $('run-status').textContent = r.ms != null ? `${r.ms} ms` : '';
  }

  // ---------------- respostas ----------------
  const WRONG = [
    'As letras se reorganizam diante dos seus olhos... não é isso.',
    'Você ouve o mar rindo de você.',
    'Uma voz molhada sussurra: "errado".',
    'Os registros parecem mudar quando você pisca. Confira de novo.',
    'Sua mão treme. Essa não é a resposta.',
  ];

  async function answer(ev) {
    ev.preventDefault();
    const value = $('answer-input').value.trim();
    if (!value) return;
    const p = cs(), id = p.current, total = chapters().length;
    const r = await api('/api/answer', { case: state.caseId, chapter: id, answer: value });
    if (r.correct) {
      if (!p.solved.includes(id)) p.solved.push(id);
      p.unlocked = Math.max(p.unlocked, Math.min(id + 1, total));
      state.sanity = Math.min(100, state.sanity + 15);
      if (id === total) p.finalEpilogue = r.epilogo;
      save(); renderSanity();
      Sound.sfx('correct');
      setFeedback('✓ caso esclarecido', 'good');
      $('solved-epilogue').textContent = r.epilogo;
      $('solved-solution').textContent = r.solucao;
      $('btn-next').innerHTML = (id === total ? 'Epílogo >' : 'Próximo capítulo >') + ' <kbd>Enter</kbd>';
      document.activeElement.blur();
      openModal('modal-solved');
    } else {
      state.sanity = Math.max(0, state.sanity - 10);
      save(); renderSanity();
      Sound.sfx('wrong');
      setFeedback(WRONG[Math.floor(Math.random() * WRONG.length)], 'bad');
      const q = document.querySelector('.question');
      q.classList.remove('shake'); void q.offsetWidth; q.classList.add('shake');
    }
  }

  function nextFromSolved() {
    closeModals();
    if (cs().current >= chapters().length) showEnd();
    else startChapter(cs().current + 1);
  }

  // ---------------- fim do caso ----------------
  const nextCase = () => cases[cases.indexOf(curCase()) + 1];

  function showEnd() {
    const c = curCase();
    show('end-screen');
    Scene.play($('end-canvas'), c.fimCena || 'fim');
    Sound.music('fim');
    $('end-title').textContent = c.fimTitulo;
    $('end-text').textContent = cs().finalEpilogue || '';
    $('end-summary').textContent = c.fimResumo;
    const nx = nextCase();
    $('btn-end-next').classList.toggle('hidden', !nx);
    if (nx) $('btn-end-next').innerHTML = `Caso ${nx.id}: ${esc(nx.titulo)} &gt; <kbd>Enter</kbd>`;
  }

  // ---------------- menu de capítulos ----------------
  function openChapters() {
    const p = cs();
    $('chapter-list').innerHTML = chapters().map((c) => {
      const done = p.solved.includes(c.id);
      const locked = c.id > p.unlocked;
      return `<li class="${done ? 'done' : ''} ${c.id === p.current ? 'current' : ''}">
        <button data-id="${c.id}" ${locked ? 'disabled' : ''}>
          <span>${c.id}. ${locked ? '???' : esc(c.titulo)}</span>
          <span class="tag">${locked ? '🔒' : done ? '✓ ' + esc(c.conceito.titulo) : esc(c.conceito.titulo)}</span>
        </button></li>`;
    }).join('');
    $('chapter-list').querySelectorAll('button').forEach((b) => (b.onclick = () => startChapter(+b.dataset.id)));
    Sound.sfx('ui');
    openModal('modal-chapters');
  }

  // ---------------- som ----------------
  function renderSoundButtons() {
    const s = Sound.settings;
    $('btn-music').classList.toggle('off', !s.music);
    $('btn-sfx').classList.toggle('off', !s.sfx);
  }
  const toggleMusic = () => { Sound.toggleMusic(); renderSoundButtons(); };
  const toggleSfx = () => { Sound.toggleSfx(); renderSoundButtons(); Sound.sfx('ui'); };
  function toggleHelp() {
    if (isOpen('modal-help')) closeModals();
    else { closeModals(); openModal('modal-help'); Sound.sfx('ui'); }
  }

  // ---------------- início de jogo ----------------
  function newGame() {
    if (state.started && Object.values(state.cases).some((p) => p.solved.length) &&
        !confirm('Começar do zero? O progresso de TODOS os casos será apagado.')) return;
    state = fresh(); save();
    Sound.sfx('ui');
    openCase(1);
  }
  function continueGame() { Sound.sfx('ui'); openCase(state.caseId); }

  // ---------------- teclado ----------------
  function onKey(e) {
    const tag = e.target.tagName;
    const typing = tag === 'TEXTAREA' || tag === 'INPUT';
    const key = e.key.toLowerCase();
    const plain = !e.ctrlKey && !e.altKey && !e.metaKey;

    if (currentScreen === 'cutscene-screen') {
      if (e.key === 'Escape') { e.preventDefault(); return endPrologue(); }
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); return advancePrologue(); }
      if (plain && key === 'm') return toggleMusic();
      if (plain && key === 's') return toggleSfx();
      return;
    }

    if (e.key === 'Escape') {
      if (anyModalOpen()) { closeModals(); return; }
      if (typing) { e.target.blur(); return; }
      if (currentScreen === 'cases-screen') return show('title-screen');
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && currentScreen === 'game-screen' && !anyModalOpen()) {
      e.preventDefault(); return runQuery();
    }

    if (isOpen('modal-solved') && e.key === 'Enter') { e.preventDefault(); return nextFromSolved(); }

    if (e.key === 'F1') { e.preventDefault(); return toggleHelp(); }
    if (typing || !plain) return;

    // '?' muda de tecla conforme o layout (ABNT2, US...), então aceitamos várias
    if (e.key === '?' || e.key === '/' || key === 'h') { e.preventDefault(); return toggleHelp(); }
    if (key === 'm') return toggleMusic();
    if (key === 's') return toggleSfx();
    if (anyModalOpen()) return;

    if (currentScreen === 'title-screen') {
      if (e.key === 'Enter') return state.started ? continueGame() : newGame();
      if (key === 'k' || key === 'c') return openCases();
      if (key === 'n') return newGame();
      return;
    }
    if (currentScreen === 'cases-screen') {
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= cases.length) return openCase(cases[n - 1].id);
      return;
    }
    if (currentScreen === 'end-screen') {
      if (e.key === 'Enter') return nextCase() ? openCase(nextCase().id) : openCases();
      if (key === 'k') return openCases();
      return;
    }
    if (currentScreen !== 'game-screen') return;

    const actions = {
      e: () => $('editor').focus(),
      r: () => $('answer-input').focus(),
      d: () => { $('hint-text').classList.toggle('hidden'); Sound.sfx('ui'); },
      g: () => { $('lesson').open = !$('lesson').open; Sound.sfx('ui'); },
      x: () => { setEditor($('lesson-example').textContent); Sound.sfx('ui'); },
      l: () => { setEditor(''); Sound.sfx('ui'); },
      c: openChapters,
      k: openCases,
      n: () => goChapter(1),
      p: () => goChapter(-1),
    };
    if (actions[key]) { e.preventDefault(); actions[key](); }
  }

  // ---------------- eventos ----------------
  function wire() {
    $('btn-new').onclick = newGame;
    $('btn-continue').onclick = continueGame;
    $('btn-cases').onclick = openCases;
    $('btn-logo').onclick = openCases;
    $('btn-switch-case').onclick = openCases;
    $('btn-watch-prologue').onclick = () => { closeModals(); openCase(state.caseId, { replay: true }); };
    $('btn-chapters').onclick = openChapters;
    $('btn-close-chapters').onclick = closeModals;
    $('btn-close-help').onclick = closeModals;
    $('btn-help').onclick = toggleHelp;
    $('btn-music').onclick = toggleMusic;
    $('btn-sfx').onclick = toggleSfx;
    $('btn-reset').onclick = () => {
      if (!confirm('Apagar o progresso de TODOS os casos?')) return;
      localStorage.removeItem(SAVE_KEY); state = fresh();
      show('title-screen');
    };
    $('btn-run').onclick = runQuery;
    $('btn-clear').onclick = () => setEditor('');
    $('btn-use-example').onclick = () => setEditor($('lesson-example').textContent);
    $('btn-hint').onclick = () => { $('hint-text').classList.toggle('hidden'); Sound.sfx('ui'); };
    $('answer-form').onsubmit = answer;
    $('btn-stay').onclick = closeModals;
    $('btn-next').onclick = nextFromSolved;
    $('btn-end-back').onclick = () => startChapter(chapters().length);
    $('btn-end-cases').onclick = openCases;
    $('btn-end-next').onclick = () => nextCase() && openCase(nextCase().id);
    $('cutscene-screen').onclick = (e) => { if (!e.target.closest('.sound-controls')) advancePrologue(); };

    const ed = $('editor');
    ed.addEventListener('input', () => { cs().drafts[cs().current] = ed.value; save(); });
    ed.addEventListener('keydown', (e) => {
      if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault(); return browseHistory(e.key === 'ArrowUp' ? -1 : 1);
      }
      if (e.key === 'Tab' && !e.shiftKey) {
        e.preventDefault();
        const s = ed.selectionStart;
        ed.value = ed.value.slice(0, s) + '    ' + ed.value.slice(ed.selectionEnd);
        ed.selectionStart = ed.selectionEnd = s + 4;
      }
    });
    document.addEventListener('keydown', onKey);
  }

  async function init() {
    wire();
    renderSoundButtons();
    show('title-screen');
    cases = await api('/api/cases');
    if (!caseById(state.caseId)) state.caseId = cases[0].id;
    renderTitle();
    loadSchema();
  }
  init();
})();
