/* =========================================================================
   Story engine. You should not need to edit this to change the story:
   see js/content.js. URL options for testing:
     ?dev        show slide number + type in the corner
     ?s=7        jump to slide 7 after the opening tap
     ?still      skip the opening tap and don't auto-advance (for previewing a
                 slide while you edit; no music in this mode)
   ========================================================================= */
(() => {
  'use strict';

  const STORY = window.STORY;
  const slides = STORY.slides;
  const params = new URLSearchParams(location.search);

  // Tab title follows the story; a little "come back" if she switches tabs
  const TITLES = { gate: 'For you ❤️', story: 'Us, Unwrapped ✨', asked: 'So… ? 🥺', yes: 'Official ❤️', away: 'Come back, Sissy 🥺' };
  let tabTitle = TITLES.gate;
  const setTitle = (k) => { tabTitle = TITLES[k] || tabTitle; if (!document.hidden) document.title = tabTitle; };
  document.addEventListener('visibilitychange', () => { document.title = document.hidden ? TITLES.away : tabTitle; });
  // ?reset clears what this phone remembers (the "Official since" date and the calendar prompt), for testing
  if (params.has('reset')) { try { localStorage.removeItem('officialSince'); localStorage.removeItem('calSaved'); } catch (_) {} }
  const DEV = params.has('dev');
  const STILL = params.has('still');
  if (params.has('shot')) document.documentElement.classList.add('shot'); // screenshot testing: skip animations

  // Every playable track: music.tracks + the `songs` library + any inline `song: {...}` on a slide
  const TRACKS = { ...((STORY.music && STORY.music.tracks) || {}), ...(STORY.songs || {}) };
  slides.forEach((s, i) => {
    if (s.song && typeof s.song === 'object') { TRACKS['slide' + i] = s.song; s._song = 'slide' + i; }
    else s._song = s.song || s.music || null;
  });
  // A slide without its own song keeps whatever was playing before it
  let carry = null;
  slides.forEach((s) => { if (s._song) carry = s._song; else s._song = carry; });
  const FIRST_TRACK = (STORY.music && STORY.music.first) || slides[0]._song;

  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

  const app = $('#app');
  const stage = $('#stage');
  const barsEl = $('#bars');
  const toastEl = $('#toast');
  const devEl = $('#dev');
  const themeMeta = $('meta[name="theme-color"]');

  /* ---------- Template helpers ---------- */

  // {days} = days since meta.since (inclusive of today)
  const meta = { ...STORY.meta };
  if (meta.since) {
    // Whole calendar days on her phone, the day she opens it (Oct 5 → Dec 14 = 70)
    const [y, m, d0] = meta.since.split('-').map(Number);
    const now = new Date();
    const a = Date.UTC(y, m - 1, d0), b = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    meta.days = Math.max(1, Math.round((b - a) / 864e5)).toLocaleString();
  }
  meta.today = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

  // "Official since": stamped on her phone the moment she taps Ou, then remembered
  const SINCE_KEY = 'officialSince';
  function officialSince(stamp) {
    let v = null;
    try { v = localStorage.getItem(SINCE_KEY); if (!v && stamp) { v = new Date().toISOString(); localStorage.setItem(SINCE_KEY, v); } } catch (_) {}
    return v ? new Date(v) : new Date();
  }

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fill = (s) => String(s ?? '').replace(/\{(\w+)\}/g, (_, k) => (meta[k] ?? `{${k}}`));
  // Escape, then allow *italic accents* and \n line breaks.
  const t = (s) => esc(fill(s)).replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
  const d = (sec) => `style="--d:${sec.toFixed(2)}s"`;

  function placeholder(label, src, kind = 'photo') {
    const icon = kind === 'video' ? '▶' : '✦';
    return `<div class="ph" data-kind="${kind}"><span class="ph-icon">${icon}</span>` +
      `<span class="ph-label">${esc(label || kind)}</span>` +
      (src ? `<span class="ph-src">${esc(src)}</span>` : '') + `</div>`;
  }

  // An <img> that swaps itself for a labelled placeholder if the file is missing.
  function img(src, label) {
    if (!src) return placeholder(label, src);
    return `<img src="${esc(src)}" alt="${esc(label || '')}" data-label="${esc(label || '')}" decoding="async" />`;
  }

  // Missing image → placeholder (capture phase, since error events don't bubble)
  document.addEventListener('error', (e) => {
    const el = e.target;
    if (el.tagName === 'IMG' && el.dataset.label !== undefined) {
      el.outerHTML = placeholder(el.dataset.label, el.getAttribute('src'));
    }
  }, true);

  /* ---------- Decorative shapes (stable per slide) ---------- */

  function rng(seed) {
    let s = seed * 9301 + 49297;
    return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  }
  const HEART = '<svg viewBox="0 0 32 29"><path fill="currentColor" d="M16 28.6 13.7 26.5C5.4 19 0 14.1 0 8.2 0 3.4 3.8 0 8.6 0c2.8 0 5.4 1.3 7.4 3.4C18 1.3 20.6 0 23.4 0 28.2 0 32 3.4 32 8.2c0 5.9-5.4 10.8-13.7 18.3L16 28.6z"/></svg>';
  const STAR = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 0c.8 6.6 5.4 11.2 12 12-6.6.8-11.2 5.4-12 12-.8-6.6-5.4-11.2-12-12C6.6 11.2 11.2 6.6 12 0z"/></svg>';
  const SQUIG = '<svg viewBox="0 0 120 24"><path d="M2 12c10-14 20 14 30 0s20 14 30 0 20 14 30 0 20 14 26 0" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></svg>';

  /* ---------- The cat (original drawing). Colours come from the slide's `cat` option ---------- */
  const DARK = '#2b2233';
  const CAT = `<svg class="cat-svg" viewBox="0 0 120 120" aria-hidden="true" overflow="visible">
    <path class="tail" d="M86 104c20 2 26-16 16-30" fill="none" stroke="var(--fur)" stroke-width="9" stroke-linecap="round"/>
    <path class="tail" d="M104 80c1-3 0-5-2-6" fill="none" stroke="var(--stripe)" stroke-width="9" stroke-linecap="round"/>
    <ellipse cx="60" cy="98" rx="31" ry="21" fill="var(--fur)"/>
    <ellipse cx="60" cy="103" rx="16" ry="13" fill="var(--belly)"/>
    <ellipse cx="47" cy="117" rx="9" ry="5.5" fill="var(--fur)"/><ellipse cx="73" cy="117" rx="9" ry="5.5" fill="var(--fur)"/>
    <g class="ear ear-l"><path d="M28 44 33 10l22 20z" fill="var(--fur)" stroke="var(--fur)" stroke-width="5" stroke-linejoin="round"/><path d="M34 36l3-17 11 11z" fill="#ffb3c6"/></g>
    <g class="ear ear-r"><path d="M92 44 87 10 65 30z" fill="var(--fur)" stroke="var(--fur)" stroke-width="5" stroke-linejoin="round"/><path d="M86 36l-3-17-11 11z" fill="#ffb3c6"/></g>
    <ellipse cx="60" cy="54" rx="37" ry="30" fill="var(--fur)"/>
    <path d="M60 26v9M51 28l2.5 7.5M69 28l-2.5 7.5" stroke="var(--stripe)" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M24 52h7M23 58h7M96 52h-7M97 58h-7" stroke="var(--stripe)" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="37" cy="65" rx="6.5" ry="4" fill="#ff8fab" opacity=".55"/><ellipse cx="83" cy="65" rx="6.5" ry="4" fill="#ff8fab" opacity=".55"/>
    <g class="eyes">
      <g class="e-open"><circle cx="46" cy="54" r="7.5" fill="${DARK}"/><circle cx="74" cy="54" r="7.5" fill="${DARK}"/>
        <circle cx="49" cy="51" r="2.6" fill="#fff"/><circle cx="77" cy="51" r="2.6" fill="#fff"/><circle cx="44" cy="57" r="1.2" fill="#fff"/><circle cx="72" cy="57" r="1.2" fill="#fff"/></g>
      <g class="e-wide"><circle cx="46" cy="53" r="9" fill="#fff" stroke="${DARK}" stroke-width="2.4"/><circle cx="74" cy="53" r="9" fill="#fff" stroke="${DARK}" stroke-width="2.4"/>
        <circle cx="46" cy="54" r="3.4" fill="${DARK}"/><circle cx="74" cy="54" r="3.4" fill="${DARK}"/></g>
      <g class="e-annoyed"><path d="M38.5 53a7.5 7.5 0 0 0 15 0z" fill="${DARK}"/><path d="M66.5 53a7.5 7.5 0 0 0 15 0z" fill="${DARK}"/>
        <path d="M37 52.5h18M65 52.5h18" stroke="${DARK}" stroke-width="2.6" stroke-linecap="round"/></g>
      <g class="e-angry"><circle cx="46" cy="56" r="6.5" fill="${DARK}"/><circle cx="74" cy="56" r="6.5" fill="${DARK}"/>
        <path d="M36 44l16 6M84 44l-16 6" stroke="${DARK}" stroke-width="3.4" stroke-linecap="round"/></g>
      <g class="e-happy"><path d="M39 57q7-10 14 0M67 57q7-10 14 0" fill="none" stroke="${DARK}" stroke-width="3.4" stroke-linecap="round"/></g>
    </g>
    <path d="M56 63h8l-4 4.5z" fill="#ff7aa2"/>
    <path class="m-w" d="M60 67.5q-3.5 4.5-7.5 1.5M60 67.5q3.5 4.5 7.5 1.5" fill="none" stroke="${DARK}" stroke-width="2.2" stroke-linecap="round"/>
    <g class="m-hiss"><ellipse cx="60" cy="72" rx="6" ry="5" fill="${DARK}"/><path d="M56 68.5l1.5 4 1.5-4zM61 68.5l1.5 4 1.5-4z" fill="#fff"/></g>
    <path d="M32 64 12 60M32 69 12 71M88 64l20-4M88 69l20 2" stroke="${DARK}" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/>
    <g class="swat-paw"><ellipse cx="104" cy="86" rx="10" ry="9" fill="var(--fur)"/><circle cx="98" cy="84" r="2.4" fill="#ffb3c6"/><circle cx="104" cy="81" r="2.4" fill="#ffb3c6"/><circle cx="110" cy="84" r="2.4" fill="#ffb3c6"/><ellipse cx="104" cy="90" rx="4" ry="3" fill="#ffb3c6"/></g>
  </svg>`;

  // Same cat, asleep in a loaf on top of the Dili button
  const LOAF = `<svg class="loaf-svg" viewBox="0 0 72 44" aria-hidden="true" overflow="visible">
    <path class="loaf-tail" d="M60 34c9 3 9 14 3 20" fill="none" stroke="var(--fur)" stroke-width="6" stroke-linecap="round"/>
    <ellipse cx="42" cy="32" rx="25" ry="12" fill="var(--fur)"/>
    <path d="M40 21q3 5 0 10M49 22q3 5 0 9M31 23q3 4 0 8" fill="none" stroke="var(--stripe)" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M7 22 8 6l12 9z" fill="var(--fur)" stroke="var(--fur)" stroke-width="3" stroke-linejoin="round"/>
    <path d="M24 14l10-7 1 15z" fill="var(--fur)" stroke="var(--fur)" stroke-width="3" stroke-linejoin="round"/>
    <path d="M10 18l1-8 6 5zM27 14l6-4v8z" fill="#ffb3c6"/>
    <circle cx="20" cy="27" r="14" fill="var(--fur)"/>
    <path d="M20 15v5M15 16l1.5 4M25 16l-1.5 4" stroke="var(--stripe)" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M11 28q3.5 3.5 7 0M22 28q3.5 3.5 7 0" fill="none" stroke="${DARK}" stroke-width="2" stroke-linecap="round"/>
    <ellipse cx="10" cy="33" rx="3.5" ry="2.2" fill="#ff8fab" opacity=".55"/><ellipse cx="30" cy="33" rx="3.5" ry="2.2" fill="#ff8fab" opacity=".55"/>
    <path d="M18.5 32h3l-1.5 1.8z" fill="#ff7aa2"/>
    <ellipse cx="14" cy="41" rx="5.5" ry="3.6" fill="var(--fur)"/><ellipse cx="25" cy="42" rx="5.5" ry="3.6" fill="var(--fur)"/>
  </svg><span class="zz">z</span><span class="zz">z</span>`;

  const HEART_BTN = `<svg class="heart-bg" viewBox="0 0 32 29" aria-hidden="true">
    <defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4d5e"/><stop offset="1" stop-color="#b5122b"/></linearGradient></defs>
    <path fill="url(#hg)" d="M16 28.6 13.7 26.5C5.4 19 0 14.1 0 8.2 0 3.4 3.8 0 8.6 0c2.8 0 5.4 1.3 7.4 3.4C18 1.3 20.6 0 23.4 0 28.2 0 32 3.4 32 8.2c0 5.9-5.4 10.8-13.7 18.3L16 28.6z"/>
    <ellipse cx="9" cy="7" rx="4" ry="2.4" fill="#fff" opacity=".35" transform="rotate(-25 9 7)"/></svg>`;

  function deco(i) {
    const r = rng(i + 3);
    const kinds = ['circle', 'ring', 'pill', 'heart', 'star', 'squig'];
    let out = '';
    for (let k = 0; k < 3; k++) {
      const kind = kinds[Math.floor(r() * kinds.length)];
      // Keep shapes towards the edges so text stays readable
      const edgeX = r() < 0.5 ? -22 + r() * 20 : 80 + r() * 22;
      const y = -10 + r() * 110;
      const size = 60 + r() * 110;
      const rot = Math.round(r() * 60 - 30);
      const style = `left:${edgeX}%;top:${y}%;width:${size}px;height:${kind === 'pill' ? size * 0.38 : kind === 'squig' ? size * 0.2 : size}px;` +
        `--rot:${rot}deg;--fx:${Math.round(r() * 30 - 15)}px;--fy:${Math.round(r() * 40 - 20)}px;--fd:${(-r() * 9).toFixed(1)}s`;
      if (kind === 'heart') out += `<div style="${style}">${HEART}</div>`;
      else if (kind === 'star') out += `<div style="${style}">${STAR}</div>`;
      else if (kind === 'squig') out += `<div style="${style}">${SQUIG}</div>`;
      else out += `<div class="${kind}" style="${style}"></div>`;
    }
    return `<div class="deco" aria-hidden="true">${out}</div>`;
  }

  /* ---------- Slide renderers ---------- */

  const R = {
    // Gift-wrapped title: tap to pull the bow, snap the ribbon, tear the paper
    intro: (s) => `
      <div class="center">
        <p class="kicker r" ${d(0.2)}>${t(s.kicker)}</p>
        <div class="giftwrap ix r pop" ${d(0.45)}>
          <h1 class="mega">${t(s.title)}</h1>
          <div class="paper" aria-hidden="true">
            <i class="half l"></i><i class="half rt"></i>
            <i class="rib v"></i><i class="rib h"></i>
            <i class="bow">🎀</i>
            <span class="gift-tag">${t(s.tag || 'To: {to}')}</span>
          </div>
        </div>
        <p class="sub after">${t(s.sub)}</p>
      </div>`,

    // Lines start blurred; each tap brings the next one into focus
    text: (s) => `
      <div class="center tapzone ix">
        ${(s.lines || []).map((l, i) => `<p class="${s.size || 'huge'} tline ${i === 0 ? 'shown' : ''}">${t(l)}</p>`).join('')}
        ${s.sub ? `<p class="sub after">${t(s.sub)}</p>` : ''}
      </div>`,

    // Messages arrive one tap at a time; double-tap the tagged one to ❤️ it
    chat: (s) => `
      <div class="top"><p class="kicker r" ${d(0.1)}>${t(s.kicker)}</p></div>
      <div class="chat ix">
        ${s.time ? `<p class="chat-time r fade" ${d(0.3)}>${t(s.time)}</p>` : ''}
        ${(s.messages || []).map((m, i) => `<div class="bubble msg ${m.from === 'me' ? 'me' : 'her'}" data-i="${i}" ${m.tag ? 'data-tag="1"' : ''}>${t(m.text)}<span class="react">❤️</span></div>` +
          (m.tag ? `<p class="bubble-tag ${m.from === 'me' ? 'me' : 'her'}">${t(m.tag)}</p>` : '')).join('')}
        <div class="typing her" aria-hidden="true"><i></i><i></i><i></i></div>
      </div>
      ${s.caption ? `<div class="bottom"><p class="sub after">${t(s.caption)}</p></div>` : ''}`,

    // Scratch-off card over the photo
    photo: (s) => `
      <div class="bleed">${s.video
        ? `<video src="${esc(s.video)}" ${s.poster ? `poster="${esc(s.poster)}"` : ''} muted loop playsinline autoplay preload="auto"></video>`
        : img(s.src, s.label)}</div><div class="scrim"></div>
      <canvas class="scratch ix"></canvas>
      <div class="bottom">
        ${s.kicker ? `<p class="kicker r" ${d(0.4)}>${t(s.kicker)}</p>` : ''}
        <h2 class="huge after">${t(s.title)}</h2>
        ${s.caption ? `<p class="sub after">${t(s.caption)}</p>` : ''}
        ${s.note ? `<p class="photo-note after">${t(s.note)}</p>` : ''}
      </div>`,

    // Tap to play; unlocks when the clip ends
    video: (s) => `
      <div class="bleed">${s.src
        ? `<video src="${esc(s.src)}#t=0.1" ${s.poster ? `poster="${esc(s.poster)}"` : ''} ${s.loop ? 'loop' : ''} playsinline webkit-playsinline muted preload="auto" data-label="${esc(s.label || '')}"></video>`
        : placeholder(s.label, s.src, 'video')}</div>
      <div class="scrim"></div>
      <button type="button" class="play-big" aria-label="Play">
        <svg viewBox="0 0 24 24" width="34" height="34"><path fill="currentColor" d="M8 4.8v14.4a1.2 1.2 0 0 0 1.8 1l11.6-7.2a1.2 1.2 0 0 0 0-2L9.8 3.8A1.2 1.2 0 0 0 8 4.8z"/></svg>
        <i class="ring"></i>
      </button>
      <div class="bottom">
        ${s.kicker ? `<p class="kicker r" ${d(0.4)}>${t(s.kicker)}</p>` : ''}
        ${s.title ? `<h2 class="big r" ${d(0.7)}>${t(s.title)}</h2>` : ''}
        ${s.caption ? `<p class="sub r" ${d(1.1)}>${t(s.caption)}</p>` : ''}
      </div>`,

    // Guess the number with a slider, then the real one counts up
    stat: (s) => `
      <div class="center">
        <p class="mid r" ${d(0.2)}>${t(s.kicker)}</p>
        <p class="g-label kicker r" ${d(0.5)}>${t(s.guessLabel || 'Your guess')}</p>
        <p class="mega stat-num r pop" ${d(0.6)}><span class="count">?</span>${s.suffix ? `<span class="big suffix">${t(s.suffix)}</span>` : ''}</p>
        <p class="stat-unit r" ${d(0.9)}>${t(s.unit)}</p>
        <div class="guess ix r" ${d(1.2)}>
          <div class="g-track">
            <div class="g-ticks"></div>
            <i class="g-fill"></i>
            <i class="g-gap"></i>
            <b class="g-actual"><span>actually</span></b>
            <b class="g-thumb"><i class="g-face">${s.knob || '🏸'}</i><span class="g-bubble">0</span><em class="g-drag">drag me</em></b>
          </div>
          <div class="g-scale"><span>0</span><span class="g-max"></span></div>
          <p class="g-vibe" aria-live="polite"></p>
        </div>
        <button type="button" class="btn lockin">Lock it in 🔒</button>
        <p class="verdict mid after"></p>
        ${s.foot ? `<p class="sub after">${t(s.foot)}</p>` : ''}
      </div>`,

    // Several numbers on one slide, counted up in turn
    stats: (s) => `
      <div class="center stats-pair">
        ${(s.items || []).map((it, i) => `
          ${i ? '<i class="stats-rule r" ' + d(0.4 + i * 0.3) + '></i>' : ''}
          <div class="stats-item" data-i="${i}">
            <p class="mid r" ${d(0.2 + i * 0.4)}>${t(it.kicker)}</p>
            <p class="mega stat-num r pop" ${d(0.35 + i * 0.4)}><span class="count" data-to="${Number(it.value) || 0}">0</span>${it.suffix ? `<span class="big suffix">${t(it.suffix)}</span>` : ''}</p>
            <p class="stat-unit r" ${d(0.5 + i * 0.4)}>${t(it.unit)}</p>
            ${it.note ? `<p class="sub stats-note">${t(it.note)}</p>` : ''}
          </div>`).join('')}
      </div>`,

    // A stack of real chat glimpses: she stamps each YES and it flicks away
    favours: (s) => {
      const items = s.items || [];
      const n = items.length;
      return `
      <div class="top"><h2 class="big r" ${d(0.2)}>${t(s.title)}</h2></div>
      <div class="deck ix r" ${d(0.5)}>
        ${items.map((it, i) => `
          <figure class="fav-card" data-i="${i}" style="--n:${n};--k:${i};--rot:${[-3, 2.5, -1.5, 3, -2.5, 1.5][i % 6]}deg">
            <div class="fav-shot">${it.src ? img(it.src, it.label || 'Chat screenshot') : `<p class="fav-ask">${t(it.ask || '')}</p>`}</div>
            ${it.note ? `<p class="fav-note">${t(it.note)}</p>` : ''}
            ${it.label ? `<figcaption>${t(it.label)}</figcaption>` : ''}
            <b class="stamp">${t(it.stamp || s.stamp || 'YES')}</b>
          </figure>`).join('')}
        <p class="deck-count"><span class="dc-n">0</span> / ${n}</p>
      </div>
      <div class="bottom">
        ${s.summary ? `<p class="mid after">${t(s.summary)}</p>` : ''}
        ${s.foot ? `<p class="sub after">${t(s.foot)}</p>` : ''}
      </div>`;
    },

    // Polaroids start undeveloped; tap to develop each
    collage: (s) => `
      <div class="top">${s.kicker ? `<p class="kicker r" ${d(0.1)}>${t(s.kicker)}</p>` : ''}<h2 class="big r" ${d(0.2)}>${t(s.title)}</h2></div>
      <div class="collage${(s.photos || []).length >= 4 ? ' four' : ''}">
        ${(s.photos || []).slice(0, 4).map((p, i) => `
          <figure class="polaroid ix ${p.wide ? 'wide' : ''}" style="--rot:${[-6, 5, -3, 6][i]}deg;--d:${(0.6 + i * 0.5).toFixed(1)}s">
            <div class="frame">${img(p.src, p.label)}</div>
            <figcaption>${t(p.caption)}</figcaption>
          </figure>`).join('')}
      </div>
      ${s.foot ? `<div class="bottom"><p class="sub after">${t(s.foot)}</p></div>` : ''}`,

    // Face-down cards to flip, or (reveal: 'hearts') hearts hiding each reason
    list: (s) => s.reveal === 'hearts' ? `
      <div class="top">${s.kicker ? `<p class="kicker r" ${d(0.1)}>${t(s.kicker)}</p>` : ''}<h2 class="big r" ${d(0.2)}>${t(s.title)}</h2></div>
      <div class="love">
        <ol class="love-list">
          ${(s.items || []).map((it, i) => `<li class="love-item r" data-i="${i}" ${d(0.4 + i * 0.12)}>
            <span class="love-body"><span class="love-ic">${esc(it.icon || '♡')}</span><span class="love-tx">${t(it.name)}</span></span>
            <span class="love-heart ix" data-i="${i}" style="--x:${[18, 62, 34, 74, 48][i % 5]}%;--rot:${[-12, 10, -6, 14, -9][i % 5]}deg;--fd:${(-i * 0.7).toFixed(1)}s" aria-label="Open note ${i + 1}">❤</span>
          </li>`).join('')}
        </ol>
        ${s.sign ? `<p class="love-sign after">${t(s.sign)}</p>` : ''}
      </div>` : `
      <div class="top"><h2 class="big r" ${d(0.2)}>${t(s.title)}</h2></div>
      <ol class="list flips ${s.countdown ? 'countdown' : ''}">
        ${(s.items || []).map((it, i) => `
          <li class="flip ix r ${i === 0 && s.countdown ? 'top1' : ''}" data-i="${i}" ${d(0.5 + i * 0.15)}>
            <div class="flip-in">
              <div class="face back"><span class="rank">${i + 1}</span><span class="flip-q">${i === 0 && s.countdown ? '★' : '?'}</span></div>
              <div class="face front ${it.src || it.icon ? '' : 'no-thumb'}">
                <span class="rank">${i + 1}</span>
                ${it.icon ? `<span class="li-icon">${it.icon}</span>` : it.src ? `<div class="thumb">${img(it.src, it.name)}</div>` : ''}
                <div><p class="li-name">${t(it.name)}</p>${it.sub ? `<p class="li-sub">${t(it.sub)}</p>` : ''}</div>
              </div>
            </div>
          </li>`).join('')}
      </ol>`,

    quiz: (s) => `
      <div class="top">
        <p class="kicker r" ${d(0.1)}>${t(s.kicker)}</p>
        <h2 class="big r" ${d(0.3)}>${t(s.question)}</h2>
      </div>
      ${s.src || s.label ? `<div class="quiz-media r pop" ${d(0.6)}${s.aspect ? ` data-aspect="${s.aspect}"` : ''}>${img(s.src, s.label)}${s.full ? `<img class="quiz-full" src="${esc(s.full)}" alt="" decoding="async" style="transform-origin:${s.fullFocus || '50% 50%'}" />` : ''}</div>` : ''}
      <div class="options">
        ${(s.options || []).map((o, i) => `<button type="button" class="opt r" data-i="${i}" ${d(1 + i * 0.2)}>${t(o)}</button>`).join('')}
      </div>
      <p class="reveal">${t(s.reveal)}</p>`,

    // Drag down the line to light up each moment
    timeline: (s) => `
      <div class="top"><h2 class="big r" ${d(0.2)}>${t(s.title)}</h2></div>
      <div class="tl-wrap ix r" ${d(0.5)}>
        <i class="tl-fill"></i><b class="tl-knob"></b>
        <ol class="timeline scrub">
          ${(s.items || []).map((it) => `<li class="tl-item"><p class="tl-date">${t(it.date)}</p><p class="tl-text">${t(it.text)}</p></li>`).join('')}
        </ol>
      </div>`,

    // A vinyl record with her photo as the label; tap to drop the needle
    spotlight: (s) => `
      <div class="top"><p class="kicker r" ${d(0.1)}>${t(s.kicker)}</p></div>
      <div class="center" style="gap:0">
        <div class="vinyl ix r pop" ${d(0.4)}>
          <div class="record"><div class="label">${img(s.src, s.label)}</div><i class="spindle"></i></div>
          <i class="tonearm"></i>
        </div>
        <h2 class="huge after">${t(s.name)}</h2>
        <div class="spot-stats after">
          ${(s.stats || []).map((st) => `<div><span>${t(st.label)}</span><b>${t(st.value)}</b></div>`).join('')}
        </div>
      </div>`,

    question: (s) => {
      const pre = s.pre || [];
      const qAt = 0.4 + pre.length * 1.6;
      return `
      <div class="pre">
        ${pre.map((l, i) => `<p class="mid" style="--d:${(0.4 + i * 1.6).toFixed(1)}s;--dd:${(qAt + 0.2).toFixed(1)}s">${t(l)}</p>`).join('')}
      </div>
      <h1 class="q-text huge r" ${d(qAt)}>${t(s.question)}</h1>
      <div class="answers r" ${d(qAt + 1.4)}>
        <button type="button" class="btn-yes heart-btn" aria-label="${esc(fill(s.yes || 'Yes'))}">
          <span class="heart-inner">${HEART_BTN}<span class="heart-label">${t(s.yes || 'Yes')}</span></span>
          <i class="mini">❤</i><i class="mini">❤</i><i class="mini">❤</i>
        </button>
        <button type="button" class="btn btn-no"><span class="no-label">${t(s.no || 'No')}</span>${(s.noMode || 'dodge') === 'dodge' ? `<span class="loaf">${LOAF}</span>` : ''}</button>
      </div>
      <div class="yes-msg"><p class="huge">${t(s.yesMessage || 'Yes!')}</p></div>
      <div class="no-msg"><p class="mid">${t(s.noMessage)}</p></div>`;
    },

    finale: (s) => {
      const stats = (s.stats || []).map((x) => `<div><b>${t(x.value)}</b><span>${t(x.label)}</span></div>`).join('');
      const list = (title, arr) => `<div><h4>${esc(title)}</h4><ol>${(arr || []).map((m, i) => `<li><i>${i + 1}</i><span>${t(m)}</span></li>`).join('')}</ol></div>`;
      return `
      <div class="ticket r pop" ${d(0.2)}>
        <div class="tk-head"><span>${t(s.kicker)}</span><span>No. 001</span></div>
        <div class="tk-photo">${img(s.src, s.label)}<b class="tk-stamp">Official</b></div>
        <p class="tk-names">${t(s.title)}</p>
        <p class="tk-since">Official since <span class="tk-date"></span></p>
        <div class="tk-stats">${stats}</div>
        <div class="tk-cols">${list('Top memories', s.topMemories)}${list('Our songs', s.topSongs)}</div>
        <div class="tk-tear"></div>
        <div class="tk-stub">${(s.stub || []).map((x) => `<div><span>${t(x.label)}</span><b>${t(x.value)}</b></div>`).join('')}<i class="tk-code"></i></div>
      </div>
      <div class="finale-actions r" ${d(1.2)}>
        ${s.calendar ? `<button type="button" class="btn btn-cal" data-act="cal">📅 Save our date</button>` : ''}
        <button type="button" class="btn btn-no" data-act="replay">Watch again</button>
      </div>
      ${s.calendar ? `<div class="cal-sheet" role="dialog" aria-label="Save our date">
        <div class="cal-card">
          <div class="cal-icon"><span class="cal-m"></span><b class="cal-d"></b></div>
          <p class="cal-title">${t(s.calendar.prompt || 'Save our date?')}</p>
          <p class="cal-sub">${t(s.calendar.promptSub || '')}</p>
          <button type="button" class="btn cal-add" data-act="cal">Add to Calendar</button>
          <a class="cal-google" target="_blank" rel="noopener">Use Google Calendar instead</a>
          <button type="button" class="cal-later" data-act="later">Maybe later</button>
        </div>
      </div>` : ''}
      ${s.note ? `<p class="finale-note r fade" ${d(1.6)}>${t(s.note)}</p>` : ''}`;
    },
  };

  // Default auto-advance times (ms). 0 = wait for interaction.
  function duration(s) {
    if (typeof s.duration === 'number') return s.duration;
    const n = (k) => (s[k] || []).length;
    switch (s.type) {
      case 'intro': return 6500;
      case 'text': return 2600 + n('lines') * 1100;
      case 'chat': return 3200 + n('messages') * 1300;
      case 'photo': return 6500;
      case 'video': return 7000;   // used only when the clip is missing
      case 'stat': return 6500;
      case 'collage': return 8000;
      case 'favours': return 3500 + n('items') * 1300;
      case 'list': return 3500 + n('items') * 900;
      case 'timeline': return 3500 + n('items') * 1000;
      case 'spotlight': return 7500;
      default: return 0;           // quiz, question, finale wait for her
    }
  }

  /* ---------- Music (Web Audio for smooth fades; iOS ignores audio.volume) ---------- */

  const music = {
    ctx: null, master: null, els: {}, gains: {}, current: null, muted: false, ducked: false,

    // On page load: build the audio engine and start downloading every song,
    // so nothing has to wait once she taps.
    prepare() {
      if (this.prepared) return;
      this.prepared = true;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) {}
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        try {
          this.ctx = new AC();
          this.master = this.ctx.createGain();
          this.master.connect(this.ctx.destination);
          this.ctx.resume().catch(() => {});   // plays straight away where the browser allows it
        } catch (_) { this.ctx = null; }
      }
      for (const [key, tr] of Object.entries(TRACKS)) {
        const a = new Audio();
        a.src = tr.src;
        a.loop = tr.loop !== false;
        a.preload = 'auto';
        a.setAttribute('playsinline', '');
        a.addEventListener('error', () => {
          tr._missing = true;
          console.warn('Missing audio file:', tr.src);
          if (npKey === key) { npKey = null; nowPlaying(key); }
        });
        if (this.ctx) {
          const g = this.ctx.createGain();
          g.gain.value = 0;
          this.ctx.createMediaElementSource(a).connect(g).connect(this.master);
          this.gains[key] = g;
        }
        this.els[key] = a;
        a.load();
        // Warm the browser cache too (iPhone Safari ignores preload until a tap)
        if (window.fetch && location.protocol !== 'file:') fetch(tr.src).catch(() => {});
      }
    },

    get running() { return !!this.ctx && this.ctx.state === 'running'; },

    // Must run inside a tap: switches sound on and "primes" every song so each
    // one can start later on its own. Safe to call more than once.
    unlock() {
      this.prepare();
      if (this.ctx) this.ctx.resume().catch(() => {});
      if (this.unlocked) return;
      this.unlocked = true;
      for (const [key, a] of Object.entries(this.els)) {
        if (!this.ctx) a.muted = true;
        a.play().then(() => { if (this.current !== key) a.pause(); a.muted = this.muted; }).catch(() => {});
      }
    },

    vol(key) {
      const tr = TRACKS[key] || {};
      return (tr.volume ?? 0.8) * (this.ducked ? 0.15 : 1);
    },

    ramp(key, value, secs = 0.9) {
      const g = this.gains[key];
      if (g && this.ctx) {
        const now = this.ctx.currentTime;
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(g.gain.value, now);
        g.gain.linearRampToValueAtTime(value, now + secs);
      }
    },

    to(key) {
      if (!key || key === this.current || !this.els[key]) return;
      const prev = this.current;
      if (prev) {
        const pa = this.els[prev];
        if (this.ctx) { this.ramp(prev, 0, 0.9); setTimeout(() => { if (this.current !== prev) pa.pause(); }, 1000); }
        else pa.pause();
      }
      const a = this.els[key];
      const tr = TRACKS[key] || {};
      // Songs restart from `start` each time they come back, like a recap snippet
      if (!a._started || tr.restart !== false) {
        a._started = true;
        const seek = () => { try { a.currentTime = tr.start || 0; } catch (_) {} };
        if (a.readyState >= 1) seek(); else a.addEventListener('loadedmetadata', seek, { once: true });
      }
      if (!this.ctx) a.muted = this.muted;
      if (!this.held) a.play().catch(() => {});
      this.current = key;
      this.ramp(key, this.vol(key), 1.2);
    },

    duck(on) {
      this.ducked = on;
      if (this.current) this.ramp(this.current, this.vol(this.current), 0.5);
    },

    setMuted(m) {
      this.muted = m;
      if (this.master && this.ctx) {
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setValueAtTime(this.master.gain.value, now);
        this.master.gain.linearRampToValueAtTime(m ? 0 : 1, now + 0.3);
      } else {
        Object.values(this.els).forEach((a) => { a.muted = m; });
      }
    },

    // Pause button: stop the current song without losing its place
    hold()   { this.held = true;  if (this.current) this.els[this.current].pause(); },
    unhold() { this.held = false; if (this.current) this.els[this.current].play().catch(() => {}); },

    suspend() { if (this.ctx) this.ctx.suspend().catch(() => {}); else if (this.current) this.els[this.current].pause(); },
    resume()  { if (this.ctx) this.ctx.resume().catch(() => {}); else if (this.current) this.els[this.current].play().catch(() => {}); },
  };

  /* ---------- Cinematic heartbeat (synthesised, no audio file needed) ----------
     Each beat is a "lub-dub": two pitched thuds with a soft noise body, run through a
     little distortion so it's audible on phone speakers (which can't play deep bass),
     plus a generated reverb tail for the cinematic feel.                              */
  function heartbeat(ctx, out) {
    if (!ctx) return null;
    const sr = ctx.sampleRate;
    const noise = ctx.createBuffer(1, sr * 0.5, sr);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    // Reverb: exponentially decaying noise impulse
    const verb = ctx.createConvolver();
    const ir = ctx.createBuffer(2, sr * 2.2, sr);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2);
    }
    verb.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.32;
    const dry = ctx.createGain(); dry.gain.value = 0.9;
    // Gentle saturation adds harmonics so the low thud survives small speakers
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) { const x = (i / 511.5) - 1; curve[i] = Math.tanh(2.6 * x); }
    shaper.curve = curve;
    const bus = ctx.createGain(); bus.gain.value = 0.9;
    bus.connect(shaper);
    shaper.connect(dry).connect(out);
    shaper.connect(verb); verb.connect(wet).connect(out);

    function thud(t, f0, len, gain) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(f0 * 2.2, t);
      o.frequency.exponentialRampToValueAtTime(f0, t + 0.035);
      o.frequency.exponentialRampToValueAtTime(f0 * 0.7, t + len);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(bus);
      o.start(t); o.stop(t + len + 0.05);

      const n = ctx.createBufferSource(); n.buffer = noise;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 0.7;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(gain * 0.55, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      n.connect(lp).connect(ng).connect(bus);
      n.start(t); n.stop(t + 0.12);
    }
    return {
      // one "lub-dub"; strength 0..1
      beat(at, strength) {
        const t = ctx.currentTime + at;
        thud(t, 62, 0.20, 0.85 * strength);
        thud(t + 0.16, 54, 0.26, 0.62 * strength);
      },
      // the final deep hit as the heart opens
      boom(at) {
        const t = ctx.currentTime + at;
        thud(t, 46, 1.4, 1.0);
        thud(t + 0.02, 92, 0.5, 0.35);
        // low swell leading into it
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 55;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t - 1.6);
        g.gain.exponentialRampToValueAtTime(0.22, t - 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
        o.connect(g).connect(bus); o.start(t - 1.6); o.stop(t + 0.3);
      },
    };
  }

  /* ---------- Hearts burst ---------- */

  const fx = (() => {
    const cv = $('#fx');
    const ctx = cv.getContext('2d');
    let parts = [];
    let running = false;
    const colors = ['#ff3d6e', '#ff8fab', '#ffd1dc', '#ffb703', '#ffffff', '#c77dff'];

    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      cv.width = cv.clientWidth * dpr;
      cv.height = cv.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function heart(x, y, s, rot, c) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s / 32, s / 32); ctx.translate(-16, -14);
      ctx.fillStyle = c; ctx.beginPath();
      ctx.moveTo(16, 28.6); ctx.bezierCurveTo(5, 19, 0, 14, 0, 8.2); ctx.bezierCurveTo(0, 3.4, 3.8, 0, 8.6, 0);
      ctx.bezierCurveTo(11.4, 0, 14, 1.3, 16, 3.4); ctx.bezierCurveTo(18, 1.3, 20.6, 0, 23.4, 0);
      ctx.bezierCurveTo(28.2, 0, 32, 3.4, 32, 8.2); ctx.bezierCurveTo(32, 14, 27, 19, 16, 28.6); ctx.fill(); ctx.restore();
    }
    function loop() {
      ctx.clearRect(0, 0, cv.clientWidth, cv.clientHeight);
      parts = parts.filter((p) => p.life > 0);
      for (const p of parts) {
        p.vy += 0.18; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= 1;
        ctx.globalAlpha = Math.min(1, p.life / 40);
        heart(p.x, p.y, p.s, p.r, p.c);
      }
      ctx.globalAlpha = 1;
      if (parts.length) requestAnimationFrame(loop); else running = false;
    }
    return {
      burst(x, y, n = 60, power = 1) {
        size();
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2;
          const v = (3 + Math.random() * 9) * power;
          parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6 * power, s: 10 + Math.random() * 22,
            r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.2, life: 90 + Math.random() * 70, c: colors[i % colors.length] });
        }
        if (!running) { running = true; requestAnimationFrame(loop); }
      },
      rain(n = 80) {
        size();
        const w = cv.clientWidth;
        for (let i = 0; i < n; i++) {
          parts.push({ x: Math.random() * w, y: -20 - Math.random() * 600, vx: (Math.random() - 0.5) * 2, vy: 1 + Math.random() * 3,
            s: 10 + Math.random() * 20, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.1, life: 260, c: colors[i % colors.length] });
        }
        if (!running) { running = true; requestAnimationFrame(loop); }
      },
    };
  })();

  /* ---------- Toast ---------- */

  let toastTimer;
  function toast(msg, ms = 2200, onTap) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    toastEl.classList.toggle('tappable', !!onTap);
    toastEl.onclick = onTap ? (e) => { e.stopPropagation(); onTap(); hideToast(); } : null;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, ms);
  }
  function hideToast() { toastEl.classList.remove('show', 'tappable'); }

  /* ---------- Engine state ---------- */

  let idx = -1;
  let cur = null;           // current slide element
  let elapsed = 0;
  let last = 0;
  let paused = false;
  let pausedForHidden = false;
  let locked = false;       // true = can't tap forward (quiz / question)
  let answered = false;     // she said yes
  let video = null;         // active <video> with a real file
  let advanceTimer = null;
  let ixP = 0;              // interaction progress 0..1 (drives the progress bar)
  let afterT = 0;           // time since the slide was completed

  // Progress bars
  barsEl.innerHTML = slides.map(() => '<div class="bar"><i></i></div>').join('');
  const fills = $$('.bar i', barsEl);
  function setBars(p) {
    fills.forEach((f, j) => { f.style.transform = `scaleX(${j < idx ? 1 : j > idx ? 0 : Math.min(1, p)})`; });
  }

  $('#brand').innerHTML = t(meta.title || '');

  const npEl = $('#np');
  let npKey;
  function nowPlaying(key) {
    if (key === npKey) return;
    npKey = key;
    const tr = TRACKS[key];
    if (!tr || !tr.title) { npEl.classList.remove('show'); return; }
    npEl.classList.remove('show');
    npEl.offsetHeight;
    $('.np-text', npEl).textContent = (tr.artist ? `${tr.title} · ${tr.artist}` : tr.title) + (tr._missing ? ' · no file yet' : '');
    npEl.classList.toggle('missing', !!tr._missing);
    npEl.classList.add('show');
  }

  let lastNav = 0;
  function go(i, dir = 1) {
    if (i < 0 || i >= slides.length) return;
    lastNav = performance.now();
    clearTimeout(advanceTimer);
    leave(cur);

    idx = i;
    const s = slides[i];
    const wrap = document.createElement('div');
    const gated = isGated(s);
    const hintText = s.hint || (s.type === 'list' && s.reveal === 'hearts' ? HINTS.hearts : HINTS[s.type]);
    wrap.innerHTML = `<section class="slide slide--${s.type} enter ${dir < 0 ? 'back' : ''} ${gated ? 'gated' : ''}" data-theme="${s.theme || 'night'}">` +
      (['photo', 'video'].includes(s.type) ? '' : deco(i)) + (R[s.type] || R.text)(s) +
      (gated ? `<div class="ix-hint"><span class="ix-do">${t(hintText)}</span><span class="ix-next">Tap to continue →</span></div>` : '') +
      `</section>`;
    const el = wrap.firstElementChild;
    stage.appendChild(el);
    cur = el;

    app.dataset.theme = s.theme || 'night';
    app.classList.toggle('photo-chrome', ['photo', 'video'].includes(s.type));
    const bg = getComputedStyle(el).getPropertyValue('--bg').trim();
    if (bg && themeMeta) themeMeta.setAttribute('content', ['photo', 'video'].includes(s.type) ? '#000000' : bg);

    setTitle(answered || s.type === 'finale' ? 'yes' : s.type === 'question' ? 'asked' : 'story');
    elapsed = 0; ixP = 0; afterT = 0;
    locked = (gated && !s._done) || (s.type === 'question' && !answered);
    if (gated && s._done) { el.classList.add('done'); ixP = 1; }
    mount(s, el);
    if (s._song) music.to(s._song);
    nowPlaying(s._song);
    setBars(0);
    preload(i + 1);
    if (DEV) { devEl.hidden = false; devEl.textContent = `${i + 1}/${slides.length} · ${s.type}`; }
  }

  function leave(el) {
    if (!el) return;
    const v = el.querySelector('video');
    if (v) v.pause();
    if (video) { video = null; music.duck(false); }
    el.classList.remove('enter');
    el.classList.add('exit');
    setTimeout(() => el.remove(), 550);
  }

  function next() {
    if (locked) {
      const h = cur && cur.querySelector('.ix-hint');
      if (h) { h.classList.remove('nudge'); h.offsetHeight; h.classList.add('nudge'); return; }
      const a = cur && cur.querySelector('.answers, .options');
      if (a) { a.style.animation = 'none'; a.offsetHeight; a.style.animation = 'shake .45s'; a.style.opacity = 1; }
      toast('You have to answer 🙈');
      return;
    }
    if (idx < slides.length - 1) go(idx + 1, 1);
  }
  function prev() {
    if (idx > 0) go(idx - 1, -1);
    else go(0, -1);
  }

  let userPaused = false;
  const ppBtn = $('#pp');
  function setUserPaused(p) {
    userPaused = p;
    app.classList.toggle('user-paused', p);
    ppBtn.setAttribute('aria-label', p ? 'Play' : 'Pause');
    setPaused(p);
    if (p) music.hold(); else music.unhold();
  }
  ppBtn.addEventListener('click', (e) => { e.stopPropagation(); setUserPaused(!userPaused); });

  function setPaused(p) {
    paused = p;
    app.classList.toggle('paused', p);
    if (video) { if (p) video.pause(); else video.play().catch(() => {}); }
  }

  /* ---------- Interactions: every slide below stays locked until she plays with it ---------- */

  const HINTS = {
    intro: 'Tap the gift to unwrap it 🎁',
    text: 'Tap to reveal ✨',
    chat: 'Double-tap your “Ou” ❤️',
    photo: 'Scratch to reveal 👆',
    video: 'Tap ▶ to play',
    stat: 'Drag to guess 👉',
    favours: 'Tap to stamp each one YES ✅',
    collage: 'Tap each photo to develop it 📸',
    list: 'Tap the cards to flip them 🃏',
    hearts: 'Tap the hearts ❤️',
    timeline: 'Drag down the line 👇',
    stats: '',
    spotlight: 'Tap the record 💿',
    quiz: 'Pick an answer 🤔',
  };
  const isGated = (s) => isHandsOn(s);
  const onTap = (node, fn) => node.addEventListener('click', (e) => { e.stopPropagation(); fn(e); });
  // Pointer drag helper (scratch, slider, timeline)
  function drag(node, fn) {
    let on = false;
    node.addEventListener('pointerdown', (e) => { on = true; node.setPointerCapture(e.pointerId); fn(e, 'down'); e.stopPropagation(); });
    node.addEventListener('pointermove', (e) => { if (on) fn(e, 'move'); });
    const end = (e) => { if (on) { on = false; fn(e, 'up'); } };
    node.addEventListener('pointerup', end);
    node.addEventListener('pointercancel', end);
  }
  const burstAt = (node, n = 24, p = 0.6) => {
    const r = node.getBoundingClientRect(), ar = app.getBoundingClientRect();
    fx.burst(r.left - ar.left + r.width / 2, r.top - ar.top + r.height / 2, n, p);
  };

  // Favours deck: stamp the top card, then flick it onto the pile
  function stampNext(cards, i, el, cb) {
    const c = cards[i];
    c.classList.add('stamped');
    if (navigator.vibrate) navigator.vibrate(15);
    setTimeout(() => {
      c.classList.add(i % 2 ? 'gone-r' : 'gone-l');
      const cnt = el.querySelector('.dc-n'); if (cnt) cnt.textContent = i + 1;
      if (i === cards.length - 1) el.querySelector('.deck').classList.add('all-done');
      cb();
    }, 650);
  }

  const IX = {
    intro(s, el, api) {
      const box = el.querySelector('.giftwrap');
      const steps = ['no-bow', 'no-ribbon', 'open'];
      let k = 0;
      onTap(box, () => {
        if (k >= steps.length) return;
        box.classList.add(steps[k++]);
        api.progress(k / steps.length);
        if (navigator.vibrate) navigator.vibrate(12);
        if (k === steps.length) { burstAt(box, 50, 0.9); setTimeout(api.done, 500); }
      });
    },

    text(s, el, api) {
      const lines = $$('.tline', el);
      let k = 1;
      if (lines.length <= 1) { setTimeout(api.done, 1200); return; }
      api.progress(1 / lines.length);
      onTap(el.querySelector('.tapzone'), () => {
        if (k >= lines.length) return;
        lines[k++].classList.add('shown');
        api.progress(k / lines.length);
        if (k === lines.length) setTimeout(api.done, 700);
      });
    },

    chat(s, el, api) {
      const box = el.querySelector('.chat');
      const msgs = $$('.msg', el);
      const typing = el.querySelector('.typing');
      let k = 0;
      const tagged = el.querySelector('.msg[data-tag]');
      const showTyping = () => {
        if (k >= msgs.length) { typing.classList.remove('on'); return; }
        typing.className = `typing on ${msgs[k].classList.contains('me') ? 'me' : 'her'}`;
        box.appendChild(typing);   // keep it under the last message
      };
      const deliver = () => {
        if (k >= msgs.length) return;
        const m = msgs[k++];
        m.classList.add('in');
        api.progress((k / msgs.length) * (tagged ? 0.85 : 1));
        showTyping();
        if (k === msgs.length) {
          if (hintEl) hintEl.classList.remove('wait');
          if (!tagged) { setTimeout(api.done, 800); return; }
          tagged.classList.add('likeable');
          api.hint(s.likeHint || 'Double-tap your “Ou” ❤️');
        }
      };
      // Messages arrive by themselves; only the double-tap on her "Ou" is hers to do
      const hintEl = el.querySelector('.ix-hint');
      if (hintEl) hintEl.classList.add('wait');
      showTyping();
      // Each message arrives 1.3s after the last; a tap brings the next one in now and restarts that clock
      let gen = 0;
      const queue = (delay) => {
        const g = ++gen;
        api.at(delay, () => { if (g !== gen) return; deliver(); if (k < msgs.length) queue(1300); });
      };
      queue(900);
      const skip = () => {
        if (k >= msgs.length) return false;
        deliver();
        if (k < msgs.length) queue(1300); else gen++;
        return true;
      };
      el._tapNext = skip;   // a tap on the right side of the screen
      onTap(box, (e) => {
        if (skip()) return;   // a tap on the chat itself
        if (e.target.closest('.msg') === tagged) like(e);
      });
      // Double-tap (or two quick taps) on the tagged bubble
      let lastTap = 0;
      function like() {
        const now = performance.now();
        if (tagged.classList.contains('liked')) return;
        if (now - lastTap < 450) {
          tagged.classList.add('liked');
          const tag = tagged.nextElementSibling;
          if (tag && tag.classList.contains('bubble-tag')) tag.classList.add('in');
          burstAt(tagged, 30, 0.6);
          if (navigator.vibrate) navigator.vibrate(20);
          setTimeout(api.done, 900);
        } else {
          lastTap = now;
          tagged.classList.remove('nudge'); tagged.offsetHeight; tagged.classList.add('nudge');
        }
      }
    },

    photo(s, el, api) {
      const cv = el.querySelector('.scratch');
      const ctx = cv.getContext('2d');
      // Drawn at the phone's real pixel density so the foil and text stay sharp
      const W = el.clientWidth, H = el.clientHeight, S = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * S); cv.height = Math.round(H * S);
      ctx.scale(S, S);
      // Silver lottery foil: brushed metal with a soft sheen
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#b9bcc6'); g.addColorStop(0.35, '#e9eaef'); g.addColorStop(0.55, '#c4c7d0');
      g.addColorStop(0.8, '#eceef2'); g.addColorStop(1, '#a9adb8');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 2) {   // fine brushed lines
        ctx.fillStyle = `rgba(255,255,255,${0.05 + Math.random() * 0.08})`; ctx.fillRect(0, y, W, 1);
      }
      for (let i = 0; i < 180; i++) {    // glints
        ctx.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.5})`;
        ctx.beginPath(); ctx.arc(Math.random() * W, Math.random() * H, 0.4 + Math.random() * 1.2, 0, 7); ctx.fill();
      }
      // Stamped label
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(42,34,48,.78)';
      ctx.font = '800 28px -apple-system, system-ui, sans-serif';
      ctx.fillText(s.scratchText || 'Scratch me', W / 2, H * 0.44);
      ctx.fillStyle = 'rgba(42,34,48,.45)';
      ctx.font = '600 13px ui-monospace, Menlo, monospace';
      ctx.fillText('✦  OCT 5  ✦', W / 2, H * 0.44 + 30);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 64;
      let last = null, moves = 0, finished = false;
      const cleared = () => {
        const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
        let clear = 0, n = 0;
        for (let i = 3; i < data.length; i += 4 * 12) { n++; if (data[i] < 100) clear++; }
        return clear / n;
      };
      drag(cv, (e, phase) => {
        if (finished) return;
        const r = cv.getBoundingClientRect();
        const p = { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
        if (phase === 'down') last = p;
        if (phase === 'up') { last = null; return; }
        ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x + 0.1, p.y); ctx.stroke();
        last = p;
        if (++moves % 6 === 0) {
          const c = cleared();
          api.progress(Math.min(1, c / 0.5));
          if (c >= 0.5) { finished = true; cv.classList.add('gone'); setTimeout(api.done, 300); }
        }
      });
    },

    video(s, el, api) {
      const btn = el.querySelector('.play-big');
      let v = el.querySelector('video');
      let fake = !v;
      if (v) {
        v.addEventListener('error', () => {
          v.parentElement.innerHTML = placeholder(v.dataset.label, s.src, 'video');
          if (video === v) { video = null; music.duck(false); }
          v = null; fake = true;
          if (btn.classList.contains('playing')) fakePlay();
        }, { once: true });
        v.addEventListener('timeupdate', () => { if (v && v.duration) api.progress(v.currentTime / v.duration); });
        v.addEventListener('ended', () => { music.duck(false); btn.classList.remove('playing'); btn.classList.add('replay'); api.done(); });
      }
      function fakePlay() {   // no clip yet: pretend to play for a few seconds
        const t0 = performance.now(), len = 4000;
        const step = (now) => {
          if (cur !== el) return;
          if (paused) { requestAnimationFrame(step); return; }
          const p = Math.min(1, (now - t0) / len);
          api.progress(p);
          if (p < 1) requestAnimationFrame(step); else { btn.classList.remove('playing'); btn.classList.add('replay'); api.done(); }
        };
        requestAnimationFrame(step);
      }
      onTap(btn, () => {
        if (btn.classList.contains('playing')) return;
        btn.classList.add('playing');
        if (fake || !v) { fakePlay(); return; }
        video = v;
        v.currentTime = 0;
        v.muted = !s.sound;          // she tapped, so sound is allowed
        if (s.sound) music.duck(true);
        v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
      });
    },

    stat(s, el, api) {
      const actual = Number(s.value ?? String(meta.days).replace(/\D/g, '')) || 0;
      const mag = Math.pow(10, Math.floor(Math.log10(Math.max(1, actual * 2))));
      const max = Math.max(10, Math.ceil((actual * 2) / mag) * mag);
      const guessEl = el.querySelector('.guess');
      const track = el.querySelector('.g-track');
      const bubble = el.querySelector('.g-bubble');
      const count = el.querySelector('.count');
      const lock = el.querySelector('.lockin');
      const label = el.querySelector('.g-label');
      const hintEl = el.querySelector('.ix-hint');
      el.querySelector('.g-max').textContent = max.toLocaleString();

      // Milestone ticks (for a days count: 1 week, 1 month…; otherwise quarters)
      const marks = (s.ticks || (/day/i.test(s.unit || '') ?
        [[7, '1 wk'], [30, '1 mo'], [60, '2 mo'], [90, '3 mo'], [180, '6 mo'], [365, '1 yr']] :
        [0.25, 0.5, 0.75].map((f) => [Math.round(max * f), Math.round(max * f).toLocaleString()])))
        .filter(([v]) => v / max > 0.08 && v / max < 0.97);   // keep clear of the knob's start and the max label
      el.querySelector('.g-ticks').innerHTML = marks.map(([v, l]) =>
        `<i style="left:${(100 * v) / max}%"><span>${l}</span></i>`).join('');

      // Live one-liner under the slider while she drags (days only, unless s.vibes is given)
      const vibeEl = el.querySelector('.g-vibe');
      const vibes = s.vibes || (/day/i.test(s.unit || '') ? [
        [0, 'Zero?! We literally met 😭'],
        [1, 'Less than a week? Hala 😤'],
        [7, 'About a week-ish…'],
        [14, 'A couple of weeks?'],
        [30, 'Around a month 🤔'],
        [45, 'Almost two months…'],
        [60, 'Two-something months 👀'],
        [90, 'Three months?!'],
        [120, 'Feels like forever, huh 🥹'],
        [180, 'Half a year?! Ambitious 😂'],
      ] : []);
      let lastVibe = null;
      const setVibe = (g) => {
        let line = null;
        for (const [v, l] of vibes) if (g >= v) line = l;
        if (!vibeEl || line === lastVibe) return;
        lastVibe = line;
        vibeEl.textContent = line || '';
        vibeEl.classList.remove('pop'); void vibeEl.offsetWidth; vibeEl.classList.add('pop');
      };

      let guess = null, lastTick = -1;
      const showGuess = (p) => {
        const g = Math.round(p * max);
        if (g === guess) return;
        guess = g;
        count.textContent = g.toLocaleString();
        bubble.textContent = g.toLocaleString();
        count.classList.remove('bump'); void count.offsetWidth; count.classList.add('bump');
        setVibe(g);
        const tick = marks.filter(([v]) => g >= v).length;
        if (tick !== lastTick) { if (lastTick >= 0 && navigator.vibrate) navigator.vibrate(8); lastTick = tick; }
      };
      // The knob glides after her finger (instead of jumping) and tilts the way it's moving
      let target = 0, pos = 0, raf = 0;
      const glide = () => {
        const d = target - pos;
        pos = Math.abs(d) < 0.0005 ? target : pos + d * 0.3;
        guessEl.style.setProperty('--gp', pos.toFixed(4));
        guessEl.style.setProperty('--tilt', `${Math.max(-28, Math.min(28, d * 400)).toFixed(1)}deg`);
        showGuess(pos);
        raf = pos === target ? 0 : requestAnimationFrame(glide);
      };
      const setP = (p) => { target = p; if (!raf) raf = requestAnimationFrame(glide); };
      drag(guessEl, (e, phase) => {
        if (el.classList.contains('locked-in')) return;
        const r = track.getBoundingClientRect();
        setP(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
        guessEl.classList.toggle('dragging', phase !== 'up');
        if (!lock.classList.contains('show')) {
          lock.classList.add('show');
          guessEl.classList.add('touched');
          if (hintEl) hintEl.classList.add('wait');
          api.progress(0.5);
        }
      });
      onTap(lock, () => {
        if (guess === null || el.classList.contains('locked-in')) return;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }   // settle the knob where her finger left it
        pos = target; showGuess(pos);
        guessEl.style.setProperty('--gp', pos.toFixed(4));
        guessEl.style.setProperty('--tilt', '0deg');
        el.classList.add('locked-in');
        if (navigator.vibrate) navigator.vibrate(20);
        label.textContent = s.actualLabel || 'Actually…';
        const gp = guess / max, ap = Math.min(1, actual / max);
        guessEl.style.setProperty('--ap', gp);
        guessEl.classList.add('revealing');
        const from = guess, t0 = performance.now(), dur = 1800;
        const step = (now) => {
          const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
          count.textContent = Math.round(from + (actual - from) * e).toLocaleString();
          guessEl.style.setProperty('--ap', (gp + (ap - gp) * e).toFixed(4));
          if (k < 1) requestAnimationFrame(step); else finish();
        };
        setTimeout(() => requestAnimationFrame(step), 350);
      });
      function finish() {
        const off = Math.abs(guess - actual) / Math.max(1, actual);
        const v = s.verdicts || {};
        el.querySelector('.verdict').textContent =
          off <= 0.05 ? (v.spot || 'Spot on?! 😳 You know us too well.') :
          off <= 0.2  ? (v.close || 'So close! 🤏') :
          off <= 0.5  ? (v.near || 'Not bad! 😄') :
          guess < actual ? (v.low || 'Way more than you thought 😏') : (v.high || 'Less than you guessed. We have catching up to do 😂');
        burstAt(count, 26, 0.6);
        api.done();
      }
    },

    favours(s, el, api) {
      const deck = el.querySelector('.deck');
      const cards = $$('.fav-card', el);
      if (s._done) {   // coming back to it: show the finished fan, not a fresh stack
        cards.forEach((c) => c.classList.add('stamped'));
        deck.classList.add('all-done');
        const cnt = el.querySelector('.dc-n'); if (cnt) cnt.textContent = cards.length;
        return;
      }
      let n = 0, busy = false;
      onTap(deck, () => {
        if (busy || n >= cards.length) return;
        busy = true;
        stampNext(cards, n, el, () => {
          n++; busy = false;
          api.progress(n / cards.length);
          if (n === cards.length) setTimeout(api.done, 400);
        });
      });
    },

    collage(s, el, api) {
      const pics = $$('.polaroid', el);
      let n = 0, z = 10;
      pics.forEach((f) => onTap(f, () => {
        f.style.zIndex = ++z;
        if (f.classList.contains('developed')) return;
        f.classList.add('developed');
        api.progress(++n / pics.length);
        if (n === pics.length) setTimeout(api.done, 1400);
      }));
    },

    list(s, el, api) {
      if (s.reveal === 'hearts') {
        const hearts = $$('.love-heart', el);
        let n = 0;
        api.hint(s.hint || HINTS.hearts);
        const popIt = (h) => {
          if (h.classList.contains('popped')) return;
          h.classList.add('popped');
          el.querySelector(`.love-item[data-i="${h.dataset.i}"]`).classList.add('in');
          burstAt(h, 14, 0.4);
          api.progress(++n / hearts.length);
          if (n === hearts.length) setTimeout(api.done, 700);
        };
        hearts.forEach((h) => onTap(h, () => popIt(h)));
        // A "next" tap pops the next sealed heart instead of leaving the slide
        el._tapNext = () => { const h = hearts.find((x) => !x.classList.contains('popped')); if (!h) return false; popIt(h); return true; };
        return;
      }
      const cards = $$('.flip', el);
      let n = 0;
      cards.forEach((c) => onTap(c, () => {
        if (c.classList.contains('flipped')) return;
        c.classList.add('flipped');
        api.progress(++n / cards.length);
        if (n === cards.length) setTimeout(api.done, 800);
      }));
    },

    timeline(s, el, api) {
      const wrap = el.querySelector('.tl-wrap');
      const items = $$('.tl-item', el);
      let p = 0, finished = false;
      const set = (np) => {
        p = Math.max(p, np);
        wrap.style.setProperty('--tp', p.toFixed(3));
        const wr = wrap.getBoundingClientRect();
        items.forEach((li) => {
          const y = (li.getBoundingClientRect().top + 10 - wr.top) / wr.height;
          if (p >= y) li.classList.add('lit');
        });
        api.progress(p);
        if (!finished && p >= 0.97) { finished = true; set(1); burstAt(items[items.length - 1], 24, 0.5); setTimeout(api.done, 500); }
      };
      drag(wrap, (e) => {
        const r = wrap.getBoundingClientRect();
        set(Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)));
      });
    },

    spotlight(s, el, api) {
      const v = el.querySelector('.vinyl');
      onTap(v, () => {
        if (v.classList.contains('playing')) return;
        v.classList.add('playing');
        api.progress(0.5);
        setTimeout(() => { burstAt(v, 30, 0.7); api.done(); }, 2000);
      });
    },
  };

  /* ---------- Auto-play versions: same reveals, no input needed ---------- */
  // These types are hands-on by default; everything else plays by itself.
  // Override per slide with interactive: true / false in content.js.
  const HANDS_ON = new Set(['chat', 'favours', 'quiz']);
  const isHandsOn = (s) => (s.type in HINTS) && (s.interactive ?? HANDS_ON.has(s.type));
  const isAuto = (s) => (s.type in HINTS) && !isHandsOn(s);

  const AUTO = {
    intro(s, el, api) {
      const box = el.querySelector('.giftwrap');
      ['no-bow', 'no-ribbon', 'open'].forEach((c, i) => api.at(900 + i * 600, () => {
        box.classList.add(c); api.progress((i + 1) / 3);
        if (c === 'open') burstAt(box, 40, 0.8);
      }));
      api.at(2600, api.done);
    },
    text(s, el, api) {
      const lines = $$('.tline', el);
      lines.forEach((l, i) => api.at(i * 950, () => { l.classList.add('shown'); api.progress((i + 1) / lines.length); }));
      api.at(lines.length * 950, api.done);
    },
    chat(s, el, api) {
      const msgs = $$('.msg', el);
      msgs.forEach((m, i) => api.at(700 + i * 1100, () => { m.classList.add('in'); api.progress((i + 1) / msgs.length); }));
      const tagged = el.querySelector('.msg[data-tag]');
      const end = 700 + msgs.length * 1100;
      if (tagged) api.at(end, () => {
        tagged.classList.add('liked');
        const tag = tagged.nextElementSibling;
        if (tag && tag.classList.contains('bubble-tag')) tag.classList.add('in');
      });
      api.at(end + 300, api.done);
    },
    photo(s, el, api) {
      const cv = el.querySelector('.scratch');
      if (cv) cv.remove();
      api.at(900, api.done);
    },
    video(s, el, api) {
      const btn = el.querySelector('.play-big');
      if (btn) btn.remove();
      const v = el.querySelector('video');
      const fake = () => { let k = 0; for (let i = 1; i <= 8; i++) api.at(i * 500, () => api.progress(i / 8)); api.at(4000, api.done); };
      if (!v) { fake(); return; }
      video = v;
      v.muted = !s.sound;
      if (s.sound) music.duck(true);
      // A looping clip counts as watched after its first full pass, then keeps looping
      let lastT = 0;
      v.addEventListener('timeupdate', () => {
        if (!v.duration) return;
        api.progress(v.currentTime / v.duration);
        if (v.loop && (v.currentTime >= v.duration - 0.3 || v.currentTime + 1 < lastT)) api.done();
        lastT = v.currentTime;
      });
      v.addEventListener('ended', () => { music.duck(false); api.done(); });
      v.addEventListener('error', () => { music.duck(false); if (video === v) video = null; fake(); }, { once: true });
      v.play().catch(() => { v.muted = true; v.play().catch(() => fake()); });
    },
    stat(s, el, api) {
      el.classList.add('auto');
      const actual = Number(s.value ?? String(meta.days).replace(/\D/g, '')) || 0;
      const count = el.querySelector('.count');
      api.at(700, () => {
        const t0 = performance.now(), dur = 1800;
        const step = (now) => {
          if (cur !== el) return;
          const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
          count.textContent = Math.round(actual * e).toLocaleString();
          api.progress(k);
          if (k < 1) requestAnimationFrame(step); else api.done();
        };
        requestAnimationFrame(step);
      });
    },
    stats(s, el, api) {
      const blocks = $$('.stats-item', el);
      const countUp = (block, done) => {
        const c = block.querySelector('.count'), to = +c.dataset.to || 0;
        const t0 = performance.now(), dur = 1500;
        const step = (now) => {
          if (cur !== el) return;
          const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
          c.textContent = Math.round(to * e).toLocaleString();
          if (k < 1) requestAnimationFrame(step); else { block.classList.add('counted'); done(); }
        };
        requestAnimationFrame(step);
      };
      const run = (i) => {
        if (i >= blocks.length) { api.done(); return; }
        countUp(blocks[i], () => { api.progress((i + 1) / blocks.length); api.at(700, () => run(i + 1)); });
      };
      api.at(600, () => run(0));
    },
    favours(s, el, api) {
      const cards = $$('.fav-card', el);
      cards.forEach((c, i) => api.at(1000 + i * 1500, () => stampNext(cards, i, el, () => api.progress((i + 1) / cards.length))));
      api.at(1000 + cards.length * 1500 + 300, api.done);
    },
    collage(s, el, api) {
      const pics = $$('.polaroid', el);
      pics.forEach((f, i) => api.at(800 + i * 1400, () => { f.style.zIndex = 10 + i; f.classList.add('developed'); api.progress((i + 1) / pics.length); }));
      api.at(800 + pics.length * 1400 + 600, api.done);
    },
    list(s, el, api) {
      if (s.reveal === 'hearts') {
        // Each reason gets time to be read before the next one appears
        // She can tap any heart to pop it early; the rest keep popping by themselves
        const hearts = $$('.love-heart', el);
        const itemOf = (h) => el.querySelector(`.love-item[data-i="${h.dataset.i}"]`);
        const readTime = (h) => 900 + itemOf(h).textContent.length * 38;
        let popped = 0, finished = false, gen = 0;
        const pop = (h) => {
          if (h.classList.contains('popped')) return false;
          h.classList.add('popped'); itemOf(h).classList.add('in');
          popped++; api.progress(popped / hearts.length);
          return true;
        };
        const finish = (h) => { if (!finished) { finished = true; api.at(readTime(h), api.done); } };
        const tick = (g) => {
          if (g !== gen) return;                       // a tap restarted the clock
          const h = hearts.find((x) => !x.classList.contains('popped'));
          if (!h) return;
          pop(h);
          if (popped === hearts.length) finish(h); else api.at(readTime(h), () => tick(g));
        };
        const tapPop = (h) => {
          if (!pop(h)) return;
          burstAt(h, 14, 0.5);
          if (popped === hearts.length) { gen++; finish(h); return; }
          const g = ++gen; api.at(readTime(h), () => tick(g));   // give her time to read the one she popped
        };
        hearts.forEach((h) => h.addEventListener('click', (e) => { e.stopPropagation(); tapPop(h); }));
        // A "next" tap pops the next sealed heart instead of leaving the slide
        el._tapNext = () => { const h = hearts.find((x) => !x.classList.contains('popped')); if (!h) return false; tapPop(h); return true; };
        // Let the sealed notes settle on screen before the first heart pops (override with firstPop in content.js)
        api.at(s.firstPop ?? 2200, () => tick(gen));
        return;
      }
      let cards = $$('.flip', el);
      const countdown = !!s.countdown;
      if (countdown) cards = cards.reverse();          // #5 first, #1 last
      const gap = countdown ? 1300 : 450;
      cards.forEach((c, i) => api.at(800 + i * gap + (countdown && i === cards.length - 1 ? 500 : 0), () => {
        c.classList.add('flipped'); api.progress((i + 1) / cards.length);
        if (c.classList.contains('top1')) setTimeout(() => burstAt(c, 36, 0.7), 450);
      }));
      api.at(800 + cards.length * gap + 900, api.done);
    },
    timeline(s, el, api) {
      const wrap = el.querySelector('.tl-wrap');
      const items = $$('.tl-item', el);
      api.at(600, () => {
        const t0 = performance.now(), dur = 2600 + items.length * 300;
        const step = (now) => {
          if (cur !== el) return;
          const p = Math.min(1, (now - t0) / dur);
          wrap.style.setProperty('--tp', p.toFixed(3));
          const wr = wrap.getBoundingClientRect();
          items.forEach((li) => { if (p >= (li.getBoundingClientRect().top + 10 - wr.top) / wr.height) li.classList.add('lit'); });
          api.progress(p);
          if (p < 1) requestAnimationFrame(step); else api.done();
        };
        requestAnimationFrame(step);
      });
    },
    spotlight(s, el, api) {
      api.at(700, () => el.querySelector('.vinyl').classList.add('playing'));
      api.at(2400, api.done);
    },
  };

  /* ---------- Per-type behaviour ---------- */

  /* ---------- Save our date: an all-day yearly event, opened in her calendar app ---------- */
  function setupCalendar(s, el, since) {
    const c = s.calendar;
    if (!c) return;
    const sheet = el.querySelector('.cal-sheet');
    const pad = (n) => String(n).padStart(2, '0');
    const ymd = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    const day = new Date(since.getFullYear(), since.getMonth(), since.getDate());
    const nextDay = new Date(day); nextDay.setDate(day.getDate() + 1);
    const title = fill(c.title || 'Our anniversary').replace(/\*/g, '');
    const desc = fill(c.description || '').replace(/\*/g, '');
    const rrule = c.repeat === 'monthly' ? 'FREQ=MONTHLY' : 'FREQ=YEARLY';
    const icsEsc = (v) => String(v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Us Unwrapped//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:us-unwrapped-${ymd(day)}@us-unwrapped`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(day)}`,
      `DTEND;VALUE=DATE:${ymd(nextDay)}`,
      `RRULE:${rrule}`,
      `SUMMARY:${icsEsc(title)}`,
      desc ? `DESCRIPTION:${icsEsc(desc)}` : '',
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(title)}`, 'TRIGGER:PT9H', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR',
    ].filter(Boolean).join('\r\n');

    const gUrl = 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
      `&text=${encodeURIComponent(title)}&dates=${ymd(day)}/${ymd(nextDay)}` +
      `&details=${encodeURIComponent(desc)}&recur=${encodeURIComponent('RRULE:' + rrule)}`;
    const g = el.querySelector('.cal-google'); if (g) g.href = gUrl;
    const mo = el.querySelector('.cal-m'), dd = el.querySelector('.cal-d');
    if (mo) mo.textContent = day.toLocaleDateString('en-GB', { month: 'short' });
    if (dd) dd.textContent = day.getDate();

    let lastSave = 0;
    const save = (e) => {
      e.stopPropagation();
      if (performance.now() - lastSave < 1500) return;
      lastSave = performance.now();
      // iPhone Safari shows the "Add to Calendar" sheet for a downloaded .ics; Android hands it to the calendar app
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'our-day.ics';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      try { localStorage.setItem('calSaved', '1'); } catch (_) {}
      if (sheet) sheet.classList.remove('show');
    };
    $$('[data-act="cal"]', el).forEach((b) => b.addEventListener('click', save));
    const later = el.querySelector('[data-act="later"]');
    if (later) later.addEventListener('click', (e) => { e.stopPropagation(); sheet.classList.remove('show'); });
    if (sheet) sheet.addEventListener('click', (e) => e.stopPropagation());   // only "Maybe later" closes it
    if (g) g.addEventListener('click', (e) => { e.stopPropagation(); if (sheet) sheet.classList.remove('show'); });

    // Prompt once she has had a moment with the card (not again if she already saved it)
    let saved = false; try { saved = localStorage.getItem('calSaved') === '1'; } catch (_) {}
    if (sheet && !saved) setTimeout(() => { if (cur === el) sheet.classList.add('show'); }, (c.promptAfter ?? 4500));
  }

  function mount(s, el) {
    const auto = isAuto(s);
    const api = {
      progress: (p) => { if (cur === el && !el.classList.contains('done')) ixP = Math.max(ixP, Math.min(1, p)); },
      hint: (text) => { const h = el.querySelector('.ix-do'); if (h) h.innerHTML = t(text); },
      done: () => {
        if (cur !== el || el.classList.contains('done')) return;
        locked = false; ixP = 1; afterT = 0;
        slides[idx]._done = true;
        el.classList.add('done');
      },
      // Timers that respect the pause button and stop when the slide changes
      at: (ms, fn) => {
        let left = ms, last = performance.now();
        const step = (now) => {
          if (cur !== el) return;
          if (!paused) left -= now - last;
          last = now;
          if (left <= 0) fn(); else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      },
    };
    // Silent background clips (photo slides): make sure they start on iPhone
    $$('.bleed video', el).forEach((v) => { v.muted = true; v.play().catch(() => {}); });
    const instant = { ...api, at: (ms, fn) => fn(), progress() {} };
    if (auto && AUTO[s.type]) {
      if (s._done) AUTO[s.type](s, el, instant);   // coming back: show it finished
      else AUTO[s.type](s, el, api);
    } else if (isGated(s) && s._done && AUTO[s.type] && s.type !== 'favours') {
      AUTO[s.type](s, el, instant);                 // hands-on slide she already finished: show the result, not a reset
    } else if (IX[s.type] && isGated(s)) IX[s.type](s, el, api);

    // Quiz
    if (s.type === 'quiz') {
      if (s._done) {   // already answered: show the answer and the full photo
        const rb = el.querySelector(`.opt[data-i="${Number(s.answer)}"]`);
        if (rb) rb.classList.add('right');
        (s._wrong || []).forEach((w) => { const b = el.querySelector(`.opt[data-i="${w}"]`); if (b) { b.classList.add('wrong'); b.disabled = true; } });
        el.querySelector('.quiz-media')?.classList.add('zoomed-out', 'instant');
        el.querySelector('.reveal')?.classList.add('show');
      }
      $$('.opt', el).forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!locked) return;
        if (Number(b.dataset.i) === Number(s.answer)) {
          b.classList.add('right');
          el.querySelector('.quiz-media')?.classList.add('zoomed-out');   // pull back to the full photo
          el.querySelector('.reveal').classList.add('show');
          const r = b.getBoundingClientRect(); const ar = app.getBoundingClientRect();
          fx.burst(r.left - ar.left + r.width / 2, r.top - ar.top, 30, 0.7);
          api.done();
        } else {
          b.classList.add('wrong');
          b.disabled = true;
          (s._wrong = s._wrong || []).push(Number(b.dataset.i));
          if (navigator.vibrate) navigator.vibrate([12, 40, 12]);
        }
      }));
    }

    // The question
    if (s.type === 'question') {
      const yes = el.querySelector('.btn-yes');
      const no = el.querySelector('.btn-no');
      let dodges = 0;

      const sayYes = (e) => {
        if (e) e.stopPropagation();
        if (el.classList.contains('said-yes')) return;
        answered = true;
        locked = false;
        officialSince(true);
        setTitle('yes');
        el.classList.add('said-yes');
        const ar = app.getBoundingClientRect();
        fx.burst(ar.width / 2, ar.height * 0.55, 140, 1.25);
        setTimeout(() => fx.burst(ar.width * 0.25, ar.height * 0.4, 60, 0.9), 450);
        setTimeout(() => fx.burst(ar.width * 0.75, ar.height * 0.4, 60, 0.9), 800);
        if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
        advanceTimer = setTimeout(() => { if (cur === el) next(); }, 3600);
      };
      yes.addEventListener('click', sayYes);

      if (answered) { no.style.display = 'none'; el.classList.add('said-yes', 'instant'); }

      if ((s.noMode || 'dodge') === 'honest') {
        no.addEventListener('click', (e) => { e.stopPropagation(); el.classList.add('said-no'); locked = true; });
      } else {
        // Playful mode: a cat swats the No button away, then carries it off for good
        const lines = s.noLines || ['Are you sure?'];
        const catLines = s.catLines || ['Meow? 🙀', 'Nope.', 'Hiss!', 'Stop it 😾', 'Mine now. 😼'];
        // Expression for each try; the last one is the smug carry-off
        const moods = s.catMoods || ['surprised', 'annoyed', 'angry', 'angry'];
        const look = { fur: '#f4a259', stripe: '#d17a22', belly: '#fff1dc', ...(s.cat || {}) };
        el.style.setProperty('--fur', look.fur);
        el.style.setProperty('--stripe', look.stripe);
        el.style.setProperty('--belly', look.belly);
        const cat = document.createElement('div');
        cat.className = 'cat';
        cat.innerHTML = `<p class="cat-say"></p>${CAT}`;
        el.appendChild(cat);
        if (answered) cat.remove();
        let gone = false;
        let catTimer;

        const place = (node, x, y) => { node.style.left = `${x}px`; node.style.top = `${y}px`; };
        const CW = 96;   // cat size on screen
        const showCat = (x, y, line, mood, stay = 1600) => {
          clearTimeout(catTimer);
          cat.classList.remove('show', 'swat');
          cat.offsetHeight;
          place(cat, x, y);
          cat.dataset.mood = mood;
          $('.cat-say', cat).textContent = line;
          cat.classList.add('show');
          if (mood !== 'smug') cat.classList.add('swat');
          if (stay) catTimer = setTimeout(() => cat.classList.remove('show'), stay);
        };

        const dodge = (e) => {
          e.preventDefault(); e.stopPropagation();
          if (gone) return;
          const sr = el.getBoundingClientRect();
          const br = no.getBoundingClientRect();
          const bx = br.left - sr.left, by = br.top - sr.top;
          const loaf = no.querySelector('.loaf');
          if (loaf) loaf.remove();   // the sleeping cat wakes up and jumps off
          if (!no.classList.contains('loose')) {
            el.appendChild(no);   // position against the whole slide, not the button row
            place(no, bx, by);
            no.classList.add('loose');
            no.offsetHeight; // commit start position so the jump animates
          }
          // Cat pops up right where the button was
          let catX = Math.min(sr.width - CW - 8, Math.max(8, bx + br.width / 2 - CW / 2));
          const qBottom = el.querySelector('.q-text').getBoundingClientRect().bottom - sr.top;
          const catY = Math.max(qBottom + 56, by - CW - 4);   // room for its speech bubble under the question
          // Keep the cat off the Ou heart, allowing for how much the heart is about to grow
          {
            const r0 = yes.getBoundingClientRect();
            const now = parseFloat(yes.style.getPropertyValue('--yes')) || 1;
            const k = (1.4 / now);   // never bigger than this
            const cxY = (r0.left + r0.right) / 2 - sr.left, cyY = (r0.top + r0.bottom) / 2 - sr.top;
            const hw = r0.width * k / 2 + 10, hh = r0.height * k / 2 + 10;
            const hit = catX < cxY + hw && catX + CW > cxY - hw && catY < cyY + hh && catY + CW > cyY - hh;
            if (hit) {
              const right = cxY + hw, left = cxY - hw - CW;
              catX = right + CW <= sr.width - 8 ? right : Math.max(8, left);
            }
          }

          if (dodges >= lines.length) {
            // Last try: the cat grabs the No button and walks off with it
            gone = true;
            no.style.pointerEvents = 'none';
            showCat(catX, catY, catLines[catLines.length - 1], 'smug', 0);
            const dir = bx + br.width / 2 < sr.width / 2 ? -1 : 1;
            // Grab it: the button shrinks into the cat's mouth...
            setTimeout(() => {
              no.classList.add('in-mouth');
              place(no, catX + CW / 2 - no.offsetWidth / 2, catY + CW * 0.6);
            }, 650);
            // ...and off they go
            setTimeout(() => {
              cat.classList.add('leaving'); no.classList.add('leaving');
              cat.style.setProperty('--away', `${dir * sr.width}px`);
              no.style.setProperty('--away', `${dir * sr.width}px`);
            }, 1500);
            setTimeout(() => { no.remove(); cat.remove(); toast('The cat has decided. 🐾', 2600); }, 3000);
            yes.style.setProperty('--yes', (1.25 + dodges * 0.08).toFixed(2));
            return;
          }

          showCat(catX, catY, catLines[Math.min(dodges, catLines.length - 2)], moods[Math.min(dodges, moods.length - 1)]);
          no.querySelector('.no-label').textContent = lines[dodges];
          dodges++;
          yes.style.setProperty('--yes', (1 + dodges * 0.1).toFixed(2));

          // Only roam in the empty space between the question and the Ou button,
          // leaving room above for the cat (~80px) so nothing covers the text.
          const w = no.offsetWidth, h = no.offsetHeight;
          const pad = 24;
          const qr = el.querySelector('.q-text').getBoundingClientRect();
          const minY = qr.bottom - sr.top + CW + 44;
          const maxY = Math.max(minY, sr.height - h - 48);
          const yr = yes.getBoundingClientRect();
          const gap = 22;
          const hitsYes = (x, y) => x < yr.right - sr.left + gap && x + w > yr.left - sr.left - gap &&
                                    y < yr.bottom - sr.top + gap && y + h > yr.top - sr.top - gap;
          // Cat box (incl. its speech bubble above)
          const hitsCat = (x, y) => x < catX + CW + gap && x + w > catX - gap && y < catY + CW + gap && y + h > catY - 40 - gap;
          // Try many spots: take the first that's clear of everything,
          // otherwise the one furthest from the cat that doesn't touch Ou.
          let x = pad, y = minY, best = -1;
          for (let k = 0; k < 120; k++) {
            const cx = pad + Math.random() * (sr.width - w - pad * 2);
            const cy = minY + Math.random() * (maxY - minY);
            if (hitsYes(cx, cy)) continue;
            const clear = !hitsCat(cx, cy) && !(Math.abs(cx - bx) < 70 && Math.abs(cy - by) < 50);
            const dist = Math.hypot(cx + w / 2 - (catX + CW / 2), cy + h / 2 - (catY + CW / 2));
            if (clear) { x = cx; y = cy; break; }
            if (dist > best) { best = dist; x = cx; y = cy; }
          }
          place(no, x, y);
        };
        no.addEventListener('pointerdown', dodge);
        no.addEventListener('click', dodge);
      }
    }

    // Finale
    if (s.type === 'finale') {
      const since = officialSince(true);
      const dEl = el.querySelector('.tk-date');
      if (dEl) dEl.textContent = since.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      setupCalendar(s, el, since);
      setTimeout(() => { if (cur === el) fx.rain(70); }, 500);
      const replay = el.querySelector('[data-act="replay"]');
      let armed = 0;
      if (replay) replay.addEventListener('click', (e) => {
        e.stopPropagation();
        // A mistap shouldn't restart everything: first tap asks, second tap replays
        if (performance.now() - armed > 3000) {
          armed = performance.now();
          replay.textContent = 'Tap again to replay';
          replay.classList.add('armed');
          setTimeout(() => { if (performance.now() - armed >= 2900) { replay.textContent = 'Watch again'; replay.classList.remove('armed'); } }, 3000);
          return;
        }
        slides.forEach((x) => { delete x._done; delete x._wrong; delete x._guess; });
        answered = false;
        if (userPaused) setUserPaused(false);
        go(0, 1);
      });
    }
  }

  function preload(i) {
    const s = slides[i];
    if (!s) return;
    const srcs = [s.src, ...(s.photos || []).map((p) => p.src), ...(s.items || []).map((p) => p.src)].filter(Boolean);
    srcs.forEach((src) => { if (!/\.(mp4|mov|webm|m4v)$/i.test(src)) { const im = new Image(); im.src = src; } });
  }

  /* ---------- Main loop ---------- */

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = last ? now - last : 0;
    last = now;
    if (idx < 0 || !cur) return;
    const s = slides[idx];

    if (isAuto(s)) {
      // Plays by itself: bar follows the reveal, then lingers so she can read it
      const linger = s.after ?? 3500;
      const done = cur.classList.contains('done');
      if (done && !paused && !STILL) afterT += Math.min(dt, 100);
      setBars(done ? 0.7 + 0.3 * Math.min(1, afterT / linger) : 0.7 * ixP);
      if (done && afterT > linger) next();
      return;
    }
    if (isGated(s)) {
      // Locked: the bar shows how far she is through the interaction.
      // Done: bar is full, and it moves on by itself after a pause (or when she taps).
      if (locked) { setBars(ixP); return; }
      setBars(1);
      if (!paused && !STILL) afterT += Math.min(dt, 100);
      if (afterT > (s.after ?? 7000)) next();
      return;
    }

    if (video) {
      if (video.duration && isFinite(video.duration)) { setBars(video.currentTime / video.duration); return; }
      // Still loading: wait, but don't get stuck forever on a slow / broken clip
      if (!paused) elapsed += Math.min(dt, 100);
      if (elapsed < 8000) { setBars(0); return; }
      video = null;
      elapsed = 0;
    }
    const total = duration(s);
    if (!total) { setBars(answered && s.type === 'question' ? 1 : 0); return; }
    if (!paused) elapsed += Math.min(dt, 100);
    const p = elapsed / total;
    setBars(p);
    if (p >= 1 && !locked && !STILL) next();
  }
  requestAnimationFrame(tick);

  /* ---------- Input: tap left/right, hold to pause ---------- */

  let holdTimer = null;
  let didHold = false;
  let tracking = false;
  let sx = 0, sy = 0;

  app.addEventListener('pointerdown', (e) => {
    if (app.classList.contains('gated')) return;
    if (e.target.closest('button, a, .toast, .gated .ix, .love-heart:not(.popped), .cal-sheet.show')) { tracking = false; return; }
    tracking = true;
    didHold = false;
    sx = e.clientX; sy = e.clientY;
    holdTimer = setTimeout(() => { didHold = true; setPaused(true); app.classList.add('holding'); }, 220);
  });
  app.addEventListener('pointermove', (e) => {
    if (tracking && !didHold && Math.hypot(e.clientX - sx, e.clientY - sy) > 12) clearTimeout(holdTimer);   // a swipe, not a hold
  });

  function release(e, cancelled) {
    if (!tracking) return;
    tracking = false;
    clearTimeout(holdTimer);
    if (didHold) { if (!userPaused) setPaused(false); app.classList.remove('holding'); return; }
    if (cancelled) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    const swipe = Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4;
    if (!swipe && Math.hypot(dx, dy) > 24) return;   // a scroll or a stray drag: do nothing
    // Mistaps: a double tap shouldn't skip two slides at once
    if (performance.now() - lastNav < 550) return;
    // The last card: stray taps do nothing; only a deliberate swipe goes back
    if (slides[idx] && slides[idx].type === 'finale' && !swipe) return;
    if (userPaused) setUserPaused(false);   // tapping to move on resumes
    if (swipe) { if (dx < 0) next(); else prev(); return; }
    const r = app.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    if (x < 0.3) prev();
    else if (!(cur && cur._tapNext && cur._tapNext())) next();   // e.g. pop the next sealed heart first
  }
  app.addEventListener('pointerup', (e) => release(e, false));
  app.addEventListener('pointercancel', (e) => release(e, true));
  app.addEventListener('contextmenu', (e) => e.preventDefault());
  app.addEventListener('click', (e) => {
    if (userPaused && e.target.closest('button') && !e.target.closest('#pp, #mute')) setUserPaused(false);
  }, true);

  document.addEventListener('keydown', (e) => {
    if (app.classList.contains('gated')) { if (e.key === 'Enter' || e.key === ' ') openGate(); return; }
    if (e.key === 'ArrowRight') { if (!(cur && cur._tapNext && cur._tapNext())) next(); }
    else if (e.key === 'ArrowLeft') prev();
    else if (e.key === ' ') { e.preventDefault(); setUserPaused(!userPaused); }
  });

  // Pause everything if she switches apps or locks the phone
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (!paused) { pausedForHidden = true; setPaused(true); }
      music.suspend();
    } else {
      music.resume();
      if (pausedForHidden) { pausedForHidden = false; if (!userPaused) setPaused(false); }
    }
  });

  $('#mute').addEventListener('click', (e) => {
    e.stopPropagation();
    const m = !app.classList.contains('muted');
    app.classList.toggle('muted', m);
    music.setMuted(m);
  });

  /* ---------- Gate ---------- */

  const gate = STORY.gate || {};
  $('#gate-kicker').innerHTML = t(gate.kicker || '');
  $('#gate-title').innerHTML = t(gate.title || '');
  app.classList.add('gated');

  let opened = false;
  const heartEl = $('#gate-btn');

  // Get everything ready while she's still looking at the heart
  music.prepare();
  [0, 1, 2].forEach(preload);
  const hb = gate.heartbeat === false ? null : heartbeat(music.ctx, music.master);

  // One clock drives both the heart's pulse and the lub-dub, so they stay in sync.
  function pulse(strength, ripple) {
    heartEl.style.setProperty('--glow', (0.5 + strength).toFixed(2));
    heartEl.classList.remove('thump'); heartEl.offsetHeight; heartEl.classList.add('thump');
    if (ripple) {
      const ring = document.createElement('span');
      ring.className = 'ripple';
      ring.style.setProperty('--s', strength.toFixed(2));
      heartEl.appendChild(ring);
      setTimeout(() => ring.remove(), 1400);
    }
  }
  const REST = gate.restBeat || 1.15;          // seconds between resting heartbeats
  let idleTimer = null;
  function restingBeat() {
    if (opened) return;
    if (hb && music.running) hb.beat(0.02, gate.restVolume ?? 0.5);
    setTimeout(() => pulse(0.15, false), 20);
    if (!listening) return;   // before her first tap, only the small glow pulses (CSS)
    idleTimer = setTimeout(restingBeat, REST * 1000);
  }


  // Step 1, "Tap to hear my heart": her tap turns the sound on (iPhone needs a tap
  // for any audio) and the heartbeat becomes audible as the big heart blooms in.
  const gateEl = $('#gate');
  let listening = false;
  function listen() {
    if (listening) return;
    listening = true;
    music.unlock();
    gateEl.classList.add('listening');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(restingBeat, 350);   // first audible beat lands as the heart appears
    if (navigator.vibrate) navigator.vibrate(15);
  }
  $('#listen-btn').addEventListener('click', (e) => { e.stopPropagation(); listen(); });
  gateEl.addEventListener('click', (e) => {
    if (opened) return;
    if (!listening) { listen(); return; }
    if (!e.target.closest('#gate-btn')) { heartEl.classList.remove('nudge'); heartEl.offsetHeight; heartEl.classList.add('nudge'); }
  });

  // Loading ring: fills as the songs download
  (function loadRing() {
    const fill = $('.lr-fill');
    const els = Object.values(music.els);
    if (!fill || !els.length) return;
    let done = 0;
    const tick = () => {
      fill.style.strokeDashoffset = String(100 - (100 * done) / els.length);
      const l = $('#listen'); if (l && done >= els.length) l.classList.add('loaded');
    };
    els.forEach((a) => {
      let counted = false;
      const one = () => { if (!counted) { counted = true; done++; tick(); } };
      if (a.readyState >= 3) one();
      a.addEventListener('canplaythrough', one, { once: true });
      a.addEventListener('error', one, { once: true });
    });
    // iPhone won't download audio before a tap, so don't leave the ring hanging
    setTimeout(() => { done = els.length; tick(); }, 4000);
    tick();
  })();

  function openGate() {
    if (opened) return;
    opened = true;
    clearTimeout(idleTimer);
    music.unlock();   // must stay inside the tap
    const g = $('#gate');
    g.classList.add('starting');

    // Heartbeat build-up: each beat comes sooner and hits harder, then the heart opens
    const beats = (gate.beats || [0.15, 1.0, 1.7, 2.25, 2.7]);
    const OPEN_AT = beats[beats.length - 1] + 0.5;
    beats.forEach((at, i) => {
      const strength = 0.55 + (0.45 * i) / Math.max(1, beats.length - 1);
      if (hb) hb.beat(at, strength);
      setTimeout(() => { pulse(strength, true); if (navigator.vibrate) navigator.vibrate(18); }, at * 1000);
    });
    if (hb) hb.boom(OPEN_AT);

    setTimeout(() => {
      g.classList.add('open');
      app.classList.remove('gated');
      const ar = app.getBoundingClientRect();
      fx.burst(ar.width / 2, ar.height * 0.42, 70, 1);
      setTimeout(() => g.remove(), 900);
      const start = Math.min(slides.length, Math.max(1, parseInt(params.get('s'), 10) || 1)) - 1;
      go(start, 1);     // starts the first slide's song
    }, OPEN_AT * 1000);
  }
  heartEl.addEventListener('click', (e) => { e.stopPropagation(); openGate(); });
  if (STILL) {
    opened = true; listening = true;
    $('#gate').remove();
    app.classList.remove('gated');
    go(Math.min(slides.length, Math.max(1, parseInt(params.get('s'), 10) || 1)) - 1, 1);
  }
})();
