/* The Script in the Machine: interactive index.
   States: neutral grid; a sequence flashes every 5 seconds; hovering a square opens its card;
   hovering the card image fills the panel; a sequence (from the footer or the card) shows its path. */
(async function () {
  const ORDER = ['hand', 'logic', 'gap', 'network', 'model', 'chronology', 'orientalism', 'standard', 'name',
    'machine reads', 'workaround', 'ghost work', 'mistranslation', 'square', 'dissent'];
  const FLASH_EVERY = 5000, FLASH_FOR = 2200;
  const cards = await (await fetch('data/cards.json')).json();
  const byN = new Map(cards.map(c => [c.n, c]));
  const $ = s => document.querySelector(s);
  const grid = $('#grid'), intro = $('#intro'), cardEl = $('#card'), keywords = $('#keywords');
  const code = n => n.toString(16).toUpperCase().padStart(4, '0');

  /* ---------- size the board to the window ---------- */
  function fit() {
    const W = window.innerWidth, H = window.innerHeight;
    let cell = W < 900 ? Math.floor(W / 7) : Math.min(108, (W - 32) / 16, (H - 32) / (8 + 60 / 108));
    document.documentElement.style.setProperty('--cell', Math.max(48, cell) + 'px');
  }
  // The description shrinks, if it must, to sit inside the space under the title letters.
  function fitDescription() {
    const d = $('#description'); if (!d || intro.hidden) return;
    d.style.fontSize = '';
    const room = intro.clientHeight - $('#title-grid').offsetHeight - 24;
    let px = parseFloat(getComputedStyle(d).fontSize);
    while (d.scrollHeight > room && px > 9) { px -= 0.5; d.style.fontSize = px + 'px'; }
  }
  fit(); addEventListener('resize', () => { fit(); fitDescription(); if (typeof fitTitle === 'function') fitTitle(); });
  document.fonts.ready.then(fitDescription);

  /* ---------- title letters ---------- */
  const tg = $('#title-grid');
  ['THE', 'SCRIPT', 'IN', 'THE', 'MACHINE'].forEach(w => {
    for (let i = 0; i < 8; i++) { const s = document.createElement('span'); s.textContent = w[i] || ''; s.setAttribute('aria-hidden', 'true'); tg.append(s); }
  });

  /* ---------- squares: 8 x 8, 10 left empty, the last holds [ ] ---------- */
  const SLOTS = 64, nBlank = SLOTS - 1 - cards.length;
  const blanks = new Set(); for (let k = 0; k < nBlank; k++) blanks.add(Math.round(1 + k * (SLOTS - 3) / (nBlank - 1)));
  const squares = new Map(); let n = 1, bracketEl;
  for (let i = 0; i < SLOTS; i++) {
    let el;
    if (i === SLOTS - 1) { el = document.createElement('button'); el.className = 'sq bracket'; el.dataset.n = 'info'; el.innerHTML = '<span class="qbox" aria-hidden="true">?</span>'; el.setAttribute('aria-label', 'How to read this index'); bracketEl = el; }
    else if (blanks.has(i) || n > cards.length) { el = document.createElement('div'); el.className = 'sq'; }
    else {
      const c = byN.get(n);
      el = document.createElement('button'); el.className = 'sq'; el.dataset.n = n;
      el.setAttribute('aria-label', 'U+' + c.code + ', ' + c.title);
      el.textContent = 'U+' + c.code;
      if (c.image) { const img = new Image(); img.alt = ''; img.loading = 'lazy'; img.src = c.image; img.onerror = () => { img.remove(); el.classList.remove('has-img'); el.classList.add('noimg'); }; el.append(img); el.classList.add('has-img'); }
      else el.classList.add('noimg');
      squares.set(n, el); n++;
    }
    grid.append(el);
  }

  /* ---------- footer keywords ---------- */
  ORDER.forEach(k => { const b = document.createElement('button'); b.textContent = k; b.dataset.seq = k; keywords.append(b); });

  const val = d => d === 'info' ? 'info' : +d;
  /* ---------- state ---------- */
  const st = { hover: null, locked: null, zoom: false, seqPreview: null, seqLocked: null, flash: null };
  const shownCard = () => st.hover || st.locked;
  const activeSeq = () => st.seqPreview || st.seqLocked || (shownCard() ? null : st.flash);

  function render() {
    const cur = shownCard(), seq = activeSeq();
    for (const [num, el] of squares) {
      const inSeq = seq && byN.get(num).sequence.includes(seq);
      el.classList.toggle('show', !!inSeq || num === cur);
      el.classList.toggle('dim', !!seq && !inSeq && num !== cur);
      el.classList.toggle('current', num === cur && !el.classList.contains('has-img'));
      el.classList.toggle('here', num === cur);
    }
    grid.classList.toggle('seq-on', !!seq);
    bracketEl.classList.toggle('current', cur === 'info');
    bracketEl.classList.toggle('dim', !!seq);
    for (const b of keywords.children) b.classList.toggle('on', b.dataset.seq === seq);
    cardEl.classList.toggle('info', cur === 'info');
    if (cur) { intro.hidden = true; cardEl.hidden = false; if (cardEl.dataset.n !== String(cur)) { if (cur === 'info') drawInfo(); else drawCard(byN.get(cur)); } cardEl.classList.toggle('zoom', st.zoom); markCardSeq(seq); }
    else { intro.hidden = false; cardEl.hidden = true; cardEl.dataset.n = ''; }
  }

  const esc = s => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const arrow = dir => `<svg viewBox="0 0 24 16" aria-hidden="true"><path d="${dir > 0 ? 'M3 8h17M14 2l6 6-6 6' : 'M21 8H4M10 2 4 8l6 6'}"/></svg>`;
  function drawCard(c) {
    cardEl.dataset.n = c.n;
    const next = c.n % cards.length + 1;
    const tofu = c.code.slice(0, 2) + '<br>' + c.code.slice(2);
    cardEl.innerHTML = `
      <button class="close" data-close>Close card</button>
      <figure class="media" tabindex="0" aria-label="Enlarge image">${c.image ? `<img src="${c.image}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'nocode',textContent:'U+${c.code}'}))">` : `<div class="nocode">U+${c.code}</div>`}</figure>
      <p class="caption">${esc(c.caption || '')}</p>
      <div class="main">
        <header><h2>${esc(c.title)}</h2><div class="tofu" aria-hidden="true">${tofu}</div></header>
        <p class="body">${esc(c.body)}</p>
      </div>
      <div class="meta">
        <div><h3>SEQUENCE</h3><div class="val">${c.sequence.map(s => `<button class="link" data-seq="${s}">${s}</button>`).join(', ') || '—'}</div></div>
        <div><h3>SEE ALSO</h3><div class="val">${c.seeAlso.map(s => `<button class="link" data-go="${s}">${code(s)}</button>`).join(' ') || '—'}</div></div>
        <div><h3>NEXT</h3><div class="val"><button class="link" data-go="${next}">${code(next)}</button></div></div>
        <div class="arrows"><button class="arrow" data-step="-1" aria-label="Previous card">${arrow(-1)}</button><button class="arrow" data-step="1" aria-label="Next card">${arrow(1)}</button></div>
      </div>
      <p class="sources">${esc(c.sources || '')}</p>`;
    cardEl.setAttribute('aria-label', 'Card ' + c.code + ', ' + c.title);
    fitTitle();
  }
  // A word too long for the title column shrinks the title rather than breaking mid-word.
  function fitTitle() {
    const h = cardEl.querySelector('h2'); if (!h) return;
    h.style.fontSize = '';
    let px = parseFloat(getComputedStyle(h).fontSize); const min = px * 0.6;
    while (h.scrollWidth > h.clientWidth + 1 && px > min) { px -= 1; h.style.fontSize = px + 'px'; }
  }
  // From the info card, forward is the first card and back is the last.
  function stepFrom(cur, d) { if (cur === 'info') return d > 0 ? 1 : cards.length; return ((cur - 1 + d + cards.length) % cards.length) + 1; }

  /* ---------- the info card, opened from [ ] ---------- */
  const INFO = {
    statement: ['From metal type to keyboards to fonts to language models, the dominant tools that carry text have been designed largely in the West, around the Latin alphabet, under the pressures of mass production and often in the service of empire. Infrastructure is built on what precedes it, so new systems inherit the logic of older ones: the QWERTY keyboard passed from the typewriter to the computer, Persian computer fonts descended from typewriter fonts, and machines first built to count, surveil and govern went on to read and write. These tools carry their makers’ picture of the world, including an orientalist image of the East that runs from a costumed chess automaton to a hallucinating AI model.',
      'This index collects the moments where that inheritance shows in the Perso-Arabic script and the languages written in it, and traces the connections between them. Seen in isolation, each is easy to dismiss as a technical delay, a glitch or a bias to be fixed. Seen together, they form a long negotiation between the script and machines designed elsewhere to reproduce it.'],
    rows: [
      ['CARD', 'Each square on the grid is a card: hover to open it, click to keep it open. Each card is numbered in hexadecimal, the base-16 notation Unicode uses to number characters. The box beside the title shows that number the way a computer shows a character it has no font for: as a code in a small box, known as tofu.'],
      ['SEE ALSO', 'See also points to related cases. Next gives the following card in order; the last card leads back to the first. The arrows, or the arrow keys, move one card back or forward.'],
      ['SEQUENCE', 'Sequences are threads through the index: hand, logic, gap, network, model, chronology, orientalism, standard, name, machine reads, workaround, ghost work, mistranslation, square and dissent. Choose one below, or on a card, to light its path across the grid and read the index in another order.'],
      ['SOURCES', 'Sources lists the works a card draws on. Read with suggests further reading that frames it. Captions describe each image and credit its source.']
    ]
  };
  function drawInfo() {
    cardEl.dataset.n = 'info';
    cardEl.innerHTML = `
      <button class="close" data-close>Close</button>
      <div class="info-body">
        <header><h2>How to read this index</h2><div class="tofu" aria-hidden="true">?</div></header>
        ${INFO.statement.map(p => `<p class="statement">${esc(p)}</p>`).join('')}
        <dl>${INFO.rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
        <div class="arrows"><button class="arrow" data-step="-1" aria-label="Last card">${arrow(-1)}</button><button class="arrow" data-step="1" aria-label="First card">${arrow(1)}</button></div>
      </div>`;
    cardEl.setAttribute('aria-label', 'How to read this index');
    fitTitle();
    const b = cardEl.querySelector('.info-body'); b.style.fontSize = '';
    let px = parseFloat(getComputedStyle(b).fontSize);
    while (b.scrollHeight > b.clientHeight + 1 && px > 9) { px -= 0.5; b.style.fontSize = px + 'px'; }
  }
  function markCardSeq(seq) { cardEl.querySelectorAll('[data-seq]').forEach(b => b.classList.toggle('on', b.dataset.seq === seq)); }

  /* ---------- interactions ---------- */
  grid.addEventListener('pointerover', e => { const sq = e.target.closest('.sq'); if (!sq) return; if (sq.dataset.n) { st.hover = val(sq.dataset.n); st.zoom = false; render(); } else if (st.locked) { st.hover = null; render(); } else if (shownCard() || st.seqFromCard) toNeutral(); });
  // Leaving the square and the card together returns the board to neutral; moving from the square into its card keeps it open.
  const toNeutral = () => { st.hover = null; st.locked = null; st.zoom = false; if (st.seqFromCard) { st.seqLocked = null; st.seqFromCard = false; } render(); };
  grid.addEventListener('pointerleave', e => {
    if (shownCard() && cardEl.contains(e.relatedTarget)) { if (!st.locked) st.locked = shownCard(); st.hover = null; render(); }
    else toNeutral();
  });
  cardEl.addEventListener('pointerleave', e => { if (!grid.contains(e.relatedTarget)) toNeutral(); });
  grid.addEventListener('focusin', e => { const sq = e.target.closest('.sq[data-n]'); if (sq) { st.hover = val(sq.dataset.n); render(); } });
  grid.addEventListener('focusout', () => { st.hover = null; render(); });
  grid.addEventListener('click', e => {
    const sq = e.target.closest('.sq[data-n]'); if (!sq) return;
    const num = val(sq.dataset.n); st.locked = st.locked === num ? null : num; st.zoom = false; render();
  });

  cardEl.addEventListener('pointerover', e => { if (e.target.closest('.media')) { st.zoom = true; render(); } });
  cardEl.addEventListener('pointerout', e => { const m = e.target.closest('.media'); if (m && !m.contains(e.relatedTarget)) { st.zoom = false; render(); } });
  cardEl.addEventListener('click', e => {
    const t = e.target.closest('button, .media'); if (!t) return;
    if (t.matches('.media')) { st.zoom = !st.zoom; }
    else if (t.dataset.seq) { st.seqLocked = st.seqLocked === t.dataset.seq ? null : t.dataset.seq; st.seqFromCard = !!st.seqLocked; }
    else if (t.dataset.go) { st.locked = +t.dataset.go; st.hover = null; st.zoom = false; }
    else if (t.dataset.step) { st.locked = stepFrom(shownCard(), +t.dataset.step); st.hover = null; st.zoom = false; }
    else if ('close' in t.dataset) { st.locked = null; st.hover = null; }
    render();
  });

  keywords.addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b) { st.seqPreview = b.dataset.seq; render(); } });
  keywords.addEventListener('pointerleave', () => { st.seqPreview = null; render(); });
  keywords.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.seqFromCard = false; st.seqLocked = st.seqLocked === b.dataset.seq ? null : b.dataset.seq; render(); });

  addEventListener('keydown', e => {
    if (e.key === 'Escape') { st.locked = null; st.hover = null; st.seqLocked = null; st.zoom = false; render(); }
    if (shownCard() && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      const d = e.key === 'ArrowRight' ? 1 : -1; st.locked = stepFrom(shownCard(), d); st.hover = null; render();
    }
  });

  /* ---------- the flash: one sequence every 5 seconds while the page is idle ---------- */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let fi = 0;
  if (!reduce) setInterval(() => {
    if (st.hover || st.locked || st.seqPreview || st.seqLocked || document.hidden) return;
    st.flash = ORDER[fi++ % ORDER.length]; render();
    setTimeout(() => { st.flash = null; render(); }, FLASH_FOR);
  }, FLASH_EVERY);

  render();
})();
