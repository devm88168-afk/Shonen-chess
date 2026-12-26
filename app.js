// Anime Chess — Animated Controller, Smooth Sliding Ghosts, 12 Signature Power FX & Mobile UX

(function () {
  const Data = window.AnimeChessData;
  const Engine = window.AnimeChessEngine;

  // Optional: paste your hosted APK link here so "Android APK" triggers a direct download
  const APK_DOWNLOAD_URL = '';

  // App state
  let state = Engine.createInitialState();
  let selected = null;
  let legalMoves = [];
  let flipped = false;
  const LABEL_MODES = ['full', 'short', 'icons'];
  let labelMode = window.innerWidth <= 540 ? 'short' : 'full';
  let vsAI = false;
  let soundOn = true;
  let pendingPromotion = null;
  let aiTimer = null;
  let toastTimer = null;
  let fxTimer = null;
  let shakeTimer = null;
  let audioCtx = null;

  // Ephemeral animation state
  let activeAnim = null; // { landKey, cloneKey, bounceKey, isNewLog }

  // DOM refs
  const boardFrame = document.getElementById('boardFrame');
  const boardEl = document.getElementById('board');
  const slideLayer = document.getElementById('slideLayer');
  const fxLayer = document.getElementById('fxLayer');
  const filesTop = document.getElementById('filesTop');
  const filesBottom = document.getElementById('filesBottom');
  const ranksLeft = document.getElementById('ranksLeft');
  const ranksRight = document.getElementById('ranksRight');
  const turnPill = document.getElementById('turnPill');
  const turnText = document.getElementById('turnText');
  const alertBadge = document.getElementById('alertBadge');
  const powerToast = document.getElementById('powerToast');
  const selectedBody = document.getElementById('selectedBody');
  const selCharge = document.getElementById('selCharge');
  const capByWhite = document.getElementById('capByWhite');
  const capByBlack = document.getElementById('capByBlack');
  const moveLogEl = document.getElementById('moveLog');
  const moveCountEl = document.getElementById('moveCount');

  const btnMode = document.getElementById('btnMode');
  const btnLabels = document.getElementById('btnLabels');
  const btnFlip = document.getElementById('btnFlip');
  const btnSound = document.getElementById('btnSound');
  const btnUndo = document.getElementById('btnUndo');
  const btnRules = document.getElementById('btnRules');
  const btnDownload = document.getElementById('btnDownload');
  const btnReset = document.getElementById('btnReset');

  const downloadModal = document.getElementById('downloadModal');
  const btnCloseDownload = document.getElementById('btnCloseDownload');
  const btnDlSave = document.getElementById('btnDlSave');
  const btnDlLoad = document.getElementById('btnDlLoad');
  const fileLoadSave = document.getElementById('fileLoadSave');
  const btnDlLog = document.getElementById('btnDlLog');
  const btnDlRules = document.getElementById('btnDlRules');
  const btnDlApk = document.getElementById('btnDlApk');
  const apkSubText = document.getElementById('apkSubText');

  const tabBtns = document.querySelectorAll('.tab-btn');
  const mobilePanels = document.querySelectorAll('.mobile-panel');

  const promoModal = document.getElementById('promoModal');
  const promoSubtitle = document.getElementById('promoSubtitle');
  const promoChoices = document.getElementById('promoChoices');

  const rulesModal = document.getElementById('rulesModal');
  const btnCloseRules = document.getElementById('btnCloseRules');
  const rulesTableWrap = document.getElementById('rulesTableWrap');

  const gameOverModal = document.getElementById('gameOverModal');
  const gameOverIcon = document.getElementById('gameOverIcon');
  const gameOverTitle = document.getElementById('gameOverTitle');
  const gameOverSub = document.getElementById('gameOverSub');
  const btnGoUndo = document.getElementById('btnGoUndo');
  const btnGoNew = document.getElementById('btnGoNew');

  // ---------- Mobile Tabs ----------
  function switchTab(tabName) {
    tabBtns.forEach(btn => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    mobilePanels.forEach(panel => {
      panel.classList.toggle('active', panel.dataset.panel === tabName);
    });
  }

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // ---------- Web Audio SFX + Subtle Haptics ----------
  function buzz(ms) {
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (_) { /* ignore */ }
  }

  function playTone(freq, endFreq, dur, type = 'triangle', gainVal = 0.08) {
    if (!soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, audioCtx.currentTime + dur);
      gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) { /* ignore */ }
  }

  function playSfx(kind) {
    switch (kind) {
      case 'move': playTone(260, 190, 0.08, 'triangle', 0.06); break;
      case 'capture': playTone(220, 95, 0.14, 'sawtooth', 0.07); buzz(18); break;
      case 'infinity':
        playTone(520, 880, 0.28, 'sine', 0.08);
        setTimeout(() => playTone(780, 1180, 0.3, 'sine', 0.06), 70);
        buzz([20, 30, 30]);
        break;
      case 'slash': playTone(820, 210, 0.18, 'sawtooth', 0.09); buzz(28); break;
      case 'stretch': playTone(180, 620, 0.18, 'triangle', 0.09); buzz(24); break;
      case 'hook': playTone(380, 720, 0.16, 'square', 0.05); buzz(20); break;
      case 'poof': playTone(420, 140, 0.19, 'sine', 0.08); buzz(22); break;
      case 'zap': playTone(980, 320, 0.14, 'square', 0.05); buzz(22); break;
      case 'flame': playTone(260, 560, 0.2, 'sawtooth', 0.06); buzz(22); break;
      case 'flash': playTone(660, 1240, 0.12, 'triangle', 0.07); buzz(16); break;
      case 'swap':
        playTone(440, 660, 0.12, 'sine', 0.07);
        setTimeout(() => playTone(660, 440, 0.12, 'sine', 0.07), 85);
        buzz([15, 25, 15]);
        break;
      default: playTone(340, 520, 0.15, 'triangle', 0.07);
    }
  }

  // ---------- Helpers ----------
  function syncLabelButton() {
    if (labelMode === 'full') {
      btnLabels.textContent = '🏷️ Full';
      btnLabels.classList.add('active');
    } else if (labelMode === 'short') {
      btnLabels.textContent = '🔤 Short';
      btnLabels.classList.add('active');
    } else {
      btnLabels.textContent = '🎯 Icons';
      btnLabels.classList.remove('active');
    }
  }

  function viewToBoard(vr, vc) {
    return flipped ? { r: 7 - vr, c: 7 - vc } : { r: vr, c: vc };
  }

  function boardToView(r, c) {
    return flipped ? { vr: 7 - r, vc: 7 - c } : { vr: r, vc: c };
  }

  function boardCenter(r, c) {
    const { vr, vc } = boardToView(r, c);
    return { x: vc * 100 + 50, y: vr * 100 + 50 };
  }

  function buildPieceInnerHTML(piece, extraWrapClass) {
    const disp = Data.getPieceDisplay(piece);
    const chargeClass = piece.isClone || piece.charKey === 'promoted'
      ? ''
      : `<span class="sq-charge ${piece.powerUsed ? 'used' : 'ready'}" title="${piece.powerUsed ? 'Power used' : 'Power ready'}"></span>`;
    const plateClass = `sq-plate plate-${piece.color}${piece.powerUsed ? ' plate-used' : ''}`;
    const nameText = labelMode === 'short' ? disp.shortName : disp.title;
    return `
      <div class="piece-wrap${piece.isClone ? ' is-clone' : ''}${extraWrapClass ? ' ' + extraWrapClass : ''}" style="--char-color:${disp.color}; --char-bg:${disp.bgTint};">
        <div class="sq-top">
          <span class="sq-icon" title="${disp.title} — ${disp.shortTag}">${disp.icon}</span>
          ${chargeClass}
        </div>
        ${Data.renderPieceSVG(piece.type, piece.color, disp.color)}
        <div class="${plateClass}">
          <span class="sq-name">${nameText}</span>
          <span class="sq-tag">${piece.powerUsed && !piece.isClone && piece.charKey !== 'promoted' ? 'Used' : disp.shortTag}</span>
        </div>
      </div>`;
  }

  function triggerShake(heavy) {
    boardFrame.classList.remove('shake-hit', 'shake-heavy');
    void boardFrame.offsetWidth; // restart animation
    boardFrame.classList.add(heavy ? 'shake-heavy' : 'shake-hit');
    clearTimeout(shakeTimer);
    shakeTimer = setTimeout(() => {
      boardFrame.classList.remove('shake-hit', 'shake-heavy');
    }, 460);
  }

  function showToast(text, accent) {
    powerToast.textContent = text;
    powerToast.style.borderColor = accent || '#f59e0b';
    powerToast.classList.remove('hidden');
    // Restart animation cleanly
    powerToast.style.animation = 'none';
    void powerToast.offsetWidth;
    powerToast.style.animation = '';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => powerToast.classList.add('hidden'), 2050);
  }

  // ---------- Smooth Piece Glide / Slide Ghost ----------
  function animatePieceGlide(piece, fromR, fromC, toR, toC, durationMs, pivot) {
    return new Promise((resolve) => {
      const sqPx = boardEl.clientWidth / 8;
      if (!sqPx) return resolve();

      const start = boardToView(fromR, fromC);
      const end = boardToView(toR, toC);
      const ghost = document.createElement('div');
      ghost.className = 'slide-ghost';
      ghost.innerHTML = buildPieceInnerHTML(piece, '');
      slideLayer.appendChild(ghost);

      const keyframes = pivot
        ? (() => {
          const mid = boardToView(pivot.r, pivot.c);
          return [
            { transform: `translate(${start.vc * sqPx}px, ${start.vr * sqPx}px) scale(1)` },
            { transform: `translate(${mid.vc * sqPx}px, ${mid.vr * sqPx}px) scale(1.12)`, offset: 0.58 },
            { transform: `translate(${end.vc * sqPx}px, ${end.vr * sqPx}px) scale(1)` },
          ];
        })()
        : [
          { transform: `translate(${start.vc * sqPx}px, ${start.vr * sqPx}px) scale(1)` },
          { transform: `translate(${(start.vc + end.vc) * 0.5 * sqPx}px, ${(start.vr + end.vr) * 0.5 * sqPx}px) scale(1.1)`, offset: 0.5 },
          { transform: `translate(${end.vc * sqPx}px, ${end.vr * sqPx}px) scale(1)` },
        ];

      if (ghost.animate) {
        const anim = ghost.animate(keyframes, {
          duration: durationMs,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards',
        });
        anim.onfinish = () => {
          ghost.remove();
          resolve();
        };
      } else {
        ghost.remove();
        resolve();
      }
    });
  }

  // ---------- SVG Spark Helpers ----------
  function makeSparks(cx, cy, color, count = 8, radius = 64) {
    let out = '';
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const tx = Math.cos(angle) * radius;
      const ty = Math.sin(angle) * radius;
      out += `<circle class="fx-spark" cx="${cx}" cy="${cy}" r="7" fill="${color}" style="--tx:${tx.toFixed(1)}px; --ty:${ty.toFixed(1)}px;"/>`;
    }
    return out;
  }

  function makeLightningPath(x1, y1, x2, y2, segs = 6, jitter = 22) {
    let d = `M ${x1} ${y1}`;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const side = i % 2 === 0 ? 1 : -1;
      const off = side * (jitter * (0.65 + Math.random() * 0.5));
      d += ` L ${(x1 + dx * t + nx * off).toFixed(1)} ${(y1 + dy * t + ny * off).toFixed(1)}`;
    }
    d += ` L ${x2} ${y2}`;
    return d;
  }

  function renderCaptureImpact(r, c, color) {
    const pt = boardCenter(r, c);
    return `
      <circle class="fx-ring-expand" cx="${pt.x}" cy="${pt.y}" r="42" fill="none" stroke="${color}" stroke-width="8"/>
      <circle class="fx-ring-delay" cx="${pt.x}" cy="${pt.y}" r="54" fill="none" stroke="#fff" stroke-width="4"/>
      ${makeSparks(pt.x, pt.y, color, 8, 68)}
    `;
  }

  function renderCheckmateConfetti() {
    const colors = ['#facc15', '#38bdf8', '#ef4444', '#10b981', '#a855f7', '#f97316'];
    let out = '';
    for (let i = 0; i < 28; i++) {
      const x = 60 + Math.random() * 680;
      const y = 30 + Math.random() * 140;
      const tx = (Math.random() - 0.5) * 160;
      const delay = (Math.random() * 0.45).toFixed(2);
      const col = colors[i % colors.length];
      out += `<rect class="fx-confetti" x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="14" height="22" rx="3" fill="${col}" style="--tx:${tx.toFixed(0)}px; animation-delay:${delay}s;"/>`;
    }
    return out;
  }

  function renderMoveFX(move) {
    if (!move) return;
    const from = boardCenter(move.fromR, move.fromC);
    const to = boardCenter(move.toR, move.toC);
    const color = move.accent || '#f59e0b';
    let inner = '';

    if (move.kind !== 'power') {
      if (move.isCapture) {
        const capR = move.enPassant ? move.captureR : move.toR;
        const capC = move.enPassant ? move.captureC : move.toC;
        inner = renderCaptureImpact(capR, capC, '#ef4444');
      } else {
        return;
      }
    } else {
      switch (move.powerKey) {
        case 'gojo':
          inner = `
            <circle class="fx-ring-expand" cx="${from.x}" cy="${from.y}" r="52" fill="rgba(56,189,248,0.28)" stroke="#38bdf8" stroke-width="8"/>
            <circle class="fx-ring-delay" cx="${from.x}" cy="${from.y}" r="88" fill="none" stroke="#a855f7" stroke-width="5" stroke-dasharray="14 8"/>
            <text class="fx-fade" x="${from.x}" y="${from.y + 18}" text-anchor="middle" font-size="64" font-weight="900" fill="#e0f2fe" stroke="#0369a1" stroke-width="3">∞</text>
            ${makeSparks(from.x, from.y, '#38bdf8', 10, 84)}
          `;
          break;

        case 'zoro':
          inner = `
            <line class="fx-slash" x1="${from.x - 18}" y1="${from.y - 16}" x2="${to.x + 18}" y2="${to.y + 16}" stroke="#10b981" stroke-width="14" stroke-linecap="round"/>
            <line class="fx-slash fx-slash-2" x1="${from.x + 20}" y1="${from.y - 12}" x2="${to.x - 20}" y2="${to.y + 12}" stroke="#6ee7b7" stroke-width="9" stroke-linecap="round"/>
            <line class="fx-slash fx-slash-3" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>
            <circle class="fx-ring-delay" cx="${to.x}" cy="${to.y}" r="48" fill="none" stroke="#10b981" stroke-width="6"/>
            ${makeSparks(to.x, to.y, '#34d399', 9, 76)}
          `;
          break;

        case 'luffy':
          inner = `
            <line class="fx-rubber" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="#ef4444" stroke-width="18" stroke-linecap="round"/>
            <line class="fx-rubber" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="#fef08a" stroke-width="6" stroke-linecap="round"/>
            <circle class="fx-ring-expand" cx="${to.x}" cy="${to.y}" r="46" fill="rgba(239,68,68,0.22)" stroke="#ef4444" stroke-width="8"/>
            ${makeSparks(to.x, to.y, '#facc15', 10, 82)}
          `;
          break;

        case 'levi': {
          const piv = move.pivot ? boardCenter(move.pivot.r, move.pivot.c) : from;
          inner = `
            <polyline class="fx-slash" points="${from.x},${from.y} ${piv.x},${piv.y} ${to.x},${to.y}" fill="none" stroke="#14b8a6" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
            <circle class="fx-ring-expand" cx="${piv.x}" cy="${piv.y}" r="24" fill="#99f6e4" stroke="#0f766e" stroke-width="5"/>
            <circle class="fx-ring-delay" cx="${to.x}" cy="${to.y}" r="44" fill="none" stroke="#5eead4" stroke-width="6"/>
            ${makeSparks(piv.x, piv.y, '#5eead4', 6, 48)}
          `;
          break;
        }

        case 'naruto':
          inner = `
            <g class="fx-poof">
              <circle cx="${to.x}" cy="${to.y}" r="44" fill="#f8fafc" opacity="0.88"/>
              <circle cx="${to.x - 28}" cy="${to.y + 10}" r="26" fill="#fef3c7" opacity="0.85"/>
              <circle cx="${to.x + 28}" cy="${to.y - 8}" r="28" fill="#fde68a" opacity="0.85"/>
              <circle cx="${to.x}" cy="${to.y - 24}" r="24" fill="#ffffff" opacity="0.9"/>
            </g>
            <text class="fx-fade" x="${to.x}" y="${to.y + 10}" text-anchor="middle" font-size="30" fill="#ea580c" stroke="#fff" stroke-width="2" font-weight="900">POOF!</text>
          `;
          break;

        case 'tanjiro':
          inner = `
            <path class="fx-slash" d="M ${from.x} ${from.y} Q ${(from.x + to.x) / 2 - 42} ${(from.y + to.y) / 2 - 42} ${to.x} ${to.y}" fill="none" stroke="#f97316" stroke-width="14" stroke-linecap="round"/>
            <path class="fx-slash fx-slash-2" d="M ${from.x} ${from.y} Q ${(from.x + to.x) / 2 - 42} ${(from.y + to.y) / 2 - 42} ${to.x} ${to.y}" fill="none" stroke="#fde047" stroke-width="6" stroke-linecap="round"/>
            ${makeSparks(to.x, to.y, '#fb923c', 9, 64)}
          `;
          break;

        case 'ichigo':
          inner = `
            <path class="fx-slash" d="M ${to.x - 56} ${to.y + 18} Q ${to.x} ${to.y - 68} ${to.x + 56} ${to.y + 18}" fill="none" stroke="#e11d48" stroke-width="16" stroke-linecap="round"/>
            <path class="fx-slash fx-slash-2" d="M ${to.x - 46} ${to.y + 14} Q ${to.x} ${to.y - 56} ${to.x + 46} ${to.y + 14}" fill="none" stroke="#111827" stroke-width="6" stroke-linecap="round"/>
            ${makeSparks(to.x, to.y, '#fb7185', 8, 70)}
          `;
          break;

        case 'killua': {
          const bolt1 = makeLightningPath(from.x, from.y, to.x, to.y, 7, 26);
          const bolt2 = makeLightningPath(from.x, from.y, to.x, to.y, 6, 18);
          inner = `
            <path class="fx-fade" d="${bolt1}" fill="none" stroke="#0ea5e9" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/>
            <path class="fx-fade-fast" d="${bolt2}" fill="none" stroke="#e0f2fe" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
            <circle class="fx-ring-expand" cx="${to.x}" cy="${to.y}" r="42" fill="none" stroke="#38bdf8" stroke-width="6"/>
            ${makeSparks(to.x, to.y, '#7dd3fc', 8, 72)}
          `;
          break;
        }

        case 'zenitsu': {
          const zBolt = makeLightningPath(from.x, from.y, to.x, to.y, 5, 16);
          inner = `
            <path class="fx-fade" d="${zBolt}" fill="none" stroke="#eab308" stroke-width="12" stroke-linecap="round"/>
            <path class="fx-fade-fast" d="${zBolt}" fill="none" stroke="#fef9c3" stroke-width="4" stroke-linecap="round"/>
            ${makeSparks(to.x, to.y, '#fde047', 8, 60)}
          `;
          break;
        }

        case 'minato':
          inner = `
            <circle class="fx-ring-expand" cx="${from.x}" cy="${from.y}" r="36" fill="none" stroke="#fbbf24" stroke-width="6"/>
            <line class="fx-slash" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="#fde047" stroke-width="6" stroke-dasharray="12 10"/>
            <polygon class="fx-spin" points="${to.x},${to.y - 46} ${to.x + 12},${to.y - 12} ${to.x + 46},${to.y} ${to.x + 12},${to.y + 12} ${to.x},${to.y + 46} ${to.x - 12},${to.y + 12} ${to.x - 46},${to.y} ${to.x - 12},${to.y - 12}" fill="#fde047" stroke="#b45309" stroke-width="3"/>
          `;
          break;

        case 'itachi':
          inner = `
            <g class="fx-spin">
              <circle cx="${from.x}" cy="${from.y}" r="38" fill="none" stroke="#dc2626" stroke-width="7" stroke-dasharray="18 10"/>
              <circle cx="${from.x}" cy="${from.y}" r="18" fill="none" stroke="#000" stroke-width="4"/>
            </g>
            <g class="fx-spin">
              <circle cx="${to.x}" cy="${to.y}" r="38" fill="none" stroke="#dc2626" stroke-width="7" stroke-dasharray="18 10"/>
              <circle cx="${to.x}" cy="${to.y}" r="18" fill="none" stroke="#000" stroke-width="4"/>
            </g>
            <line class="fx-slash" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="#ef4444" stroke-width="5" stroke-dasharray="10 8"/>
          `;
          break;

        case 'saitama':
        default:
          inner = `
            <circle class="fx-ring-expand" cx="${from.x}" cy="${from.y}" r="50" fill="none" stroke="${color}" stroke-width="10"/>
            <circle class="fx-ring-delay" cx="${to.x}" cy="${to.y}" r="44" fill="none" stroke="#fde047" stroke-width="6"/>
            ${makeSparks(from.x, from.y, color, 8, 72)}
          `;
          break;
      }
    }

    fxLayer.innerHTML = `<g>${inner}</g>`;
    clearTimeout(fxTimer);
    fxTimer = setTimeout(() => { fxLayer.innerHTML = ''; }, 950);
  }

  // ---------- Coordinates ----------
  function renderCoords() {
    const files = flipped ? [...Engine.FILES].reverse() : Engine.FILES;
    const ranks = flipped ? ['1', '2', '3', '4', '5', '6', '7', '8'] : ['8', '7', '6', '5', '4', '3', '2', '1'];

    filesTop.innerHTML = files.map(f => `<span>${f}</span>`).join('');
    filesBottom.innerHTML = files.map(f => `<span>${f}</span>`).join('');
    ranksLeft.innerHTML = ranks.map(r => `<span>${r}</span>`).join('');
    ranksRight.innerHTML = ranks.map(r => `<span>${r}</span>`).join('');
  }

  // ---------- Board Rendering ----------
  function renderBoard(hiddenKeys) {
    renderCoords();
    boardEl.classList.remove('mode-full', 'mode-short', 'mode-icons');
    boardEl.classList.add(`mode-${labelMode}`);
    boardEl.innerHTML = '';

    const kingInCheckPos = state.status === 'check' || state.status === 'checkmate'
      ? Engine.findKing(state.board, state.turn)
      : null;

    const moveHints = new Map();
    for (const m of legalMoves) {
      if (m.isSelfAction) continue;
      const key = `${m.toR},${m.toC}`;
      if (!moveHints.has(key)) moveHints.set(key, m);
      else if (m.kind === 'normal') moveHints.set(key, m);
    }

    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const { r, c } = viewToBoard(vr, vc);
        const sqKey = `${r},${c}`;
        const sq = document.createElement('div');
        const isLight = (r + c) % 2 === 0;
        sq.className = `square ${isLight ? 'light' : 'dark'}`;
        sq.dataset.r = r;
        sq.dataset.c = c;

        if (state.lastMove && (
          (state.lastMove.fromR === r && state.lastMove.fromC === c) ||
          (state.lastMove.toR === r && state.lastMove.toC === c)
        )) {
          sq.classList.add('last-move');
        }

        if (selected && selected.r === r && selected.c === c) {
          sq.classList.add('selected');
        }

        if (kingInCheckPos && kingInCheckPos.r === r && kingInCheckPos.c === c) {
          sq.classList.add('in-check');
        }

        const piece = state.board[r][c];
        if (piece) {
          const disp = Data.getPieceDisplay(piece);
          sq.style.setProperty('--char-color', disp.color);
          sq.style.setProperty('--char-bg', disp.bgTint);
          if (piece.infinityActive) sq.classList.add('infinity-on');

          let extra = '';
          if (hiddenKeys && hiddenKeys.has(sqKey)) extra = 'piece-hidden';
          else if (activeAnim && activeAnim.cloneKey === sqKey) extra = 'piece-pop';
          else if (activeAnim && activeAnim.bounceKey === sqKey) extra = 'piece-bounce';

          sq.innerHTML = buildPieceInnerHTML(piece, extra);
        }

        const hint = moveHints.get(sqKey);
        if (hint) {
          if (hint.kind === 'power') {
            sq.classList.add(hint.isCapture ? 'hint-power-cap' : 'hint-power');
            if (!hint.isCapture) {
              const dot = document.createElement('span');
              dot.className = 'hint-dot';
              sq.appendChild(dot);
            }
          } else {
            sq.classList.add(hint.isCapture ? 'hint-normal-cap' : 'hint-normal');
            if (!hint.isCapture) {
              const dot = document.createElement('span');
              dot.className = 'hint-dot';
              sq.appendChild(dot);
            }
          }
        }

        sq.addEventListener('click', () => handleSquareClick(r, c));
        boardEl.appendChild(sq);
      }
    }
  }

  // ---------- HUD Rendering ----------
  function renderStatus(turnChanged) {
    const isWhite = state.turn === 'w';
    turnPill.className = `turn-pill ${isWhite ? 'white-turn' : 'black-turn'}`;
    if (turnChanged) {
      void turnPill.offsetWidth;
      turnPill.classList.add('turn-bounce');
    }
    turnText.textContent = vsAI && !isWhite
      ? 'Black (AI) thinking…'
      : `${isWhite ? 'White' : 'Black'} to move`;
    moveCountEl.textContent = `Move ${state.fullMoveNumber}`;

    const anyInfinity = (() => {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = state.board[r][c];
          if (p && p.infinityActive) return p.color === 'w' ? 'White' : 'Black';
        }
      }
      return null;
    })();

    if (state.status === 'checkmate') {
      alertBadge.textContent = `CHECKMATE — ${state.winner === 'w' ? 'White' : 'Black'} wins!`;
      alertBadge.className = 'alert-badge';
    } else if (state.status === 'stalemate') {
      alertBadge.textContent = 'STALEMATE — Draw!';
      alertBadge.className = 'alert-badge info';
    } else if (state.status === 'check') {
      alertBadge.textContent = '⚠ CHECK!';
      alertBadge.className = 'alert-badge';
    } else if (anyInfinity) {
      alertBadge.textContent = `∞ ${anyInfinity} Infinity`;
      alertBadge.className = 'alert-badge info';
    } else {
      alertBadge.className = 'alert-badge hidden';
    }
  }

  function renderSelectedPanel() {
    if (!selected) {
      selCharge.classList.add('hidden');
      selectedBody.className = 'selected-empty';
      selectedBody.innerHTML = 'Tap any piece on the board to see its full anime power, charge status, and 1-tap action button.';
      return;
    }

    const piece = state.board[selected.r][selected.c];
    if (!piece) {
      selected = null;
      return renderSelectedPanel();
    }

    const disp = Data.getPieceDisplay(piece);
    const hasPower = !piece.isClone && piece.charKey !== 'promoted';
    selCharge.classList.remove('hidden');
    if (!hasPower) {
      selCharge.textContent = 'NO POWER';
      selCharge.className = 'charge-chip used';
    } else if (piece.infinityActive) {
      selCharge.textContent = '∞ ACTIVE';
      selCharge.className = 'charge-chip';
    } else if (piece.powerUsed) {
      selCharge.textContent = 'USED';
      selCharge.className = 'charge-chip used';
    } else {
      selCharge.textContent = '1× READY';
      selCharge.className = 'charge-chip';
    }

    selectedBody.className = 'sel-card';
    selectedBody.innerHTML = `
      <div class="sel-top" style="--char-color:${disp.color}; --char-bg:${disp.bgTint};">
        <div class="sel-avatar">${disp.icon}</div>
        <div>
          <div class="sel-title">${disp.title} (${piece.color === 'w' ? 'White' : 'Black'})</div>
          <span class="sel-tag-line">${disp.shortTag}</span>
        </div>
      </div>
      <p class="sel-desc">${disp.shortDesc}</p>
      <div class="sel-limit">Limit: ${disp.limit}</div>
      <div id="selActionSlot"></div>
    `;

    const actionSlot = document.getElementById('selActionSlot');
    if (piece.color === state.turn && state.status !== 'checkmate' && state.status !== 'stalemate') {
      const gojoMove = legalMoves.find(m => m.isSelfAction && m.powerKey === 'gojo');
      if (gojoMove) {
        const btn = document.createElement('button');
        btn.className = 'sel-action-btn';
        btn.textContent = '∞ Activate Infinity (uses your turn)';
        btn.addEventListener('click', () => executeMove(gojoMove));
        actionSlot.appendChild(btn);
      }

      const cloneMoves = legalMoves.filter(m => m.isCloneSpawn);
      if (cloneMoves.length > 0) {
        cloneMoves.forEach(cm => {
          const btn = document.createElement('button');
          btn.className = 'sel-action-btn clone-btn';
          btn.style.marginTop = '6px';
          btn.textContent = `🍥 Spawn Shadow Clone at ${Engine.coordToAlg(cm.toR, cm.toC)}`;
          btn.addEventListener('click', () => executeMove(cm));
          actionSlot.appendChild(btn);
        });
      }
    }
  }

  function renderCaptured() {
    const renderList = (arr, el) => {
      if (arr.length === 0) {
        el.innerHTML = '<span class="muted-small">—</span>';
        return;
      }
      el.innerHTML = arr.map(p => {
        const d = Data.getPieceDisplay(p);
        const label = p.charKey === 'promoted' ? Data.PIECE_NAMES[p.type] : d.title;
        return `<span class="cap-chip" title="${d.title}">${d.icon} ${label}</span>`;
      }).join('');
    };
    renderList(state.capturedBy.w, capByWhite);
    renderList(state.capturedBy.b, capByBlack);
  }

  function renderLog(isNew) {
    if (state.log.length === 0) {
      moveLogEl.innerHTML = '<li class="log-empty">No moves yet. White opens!</li>';
      return;
    }
    moveLogEl.innerHTML = state.log.slice(0, 40).map((entry, idx) => {
      const cls = `log-${entry.color}${entry.isPower ? ' log-power' : ''}${isNew && idx === 0 ? ' log-latest' : ''}`;
      return `<li class="${cls}"><strong>#${entry.moveNum}</strong> ${entry.text}</li>`;
    }).join('');
  }

  function renderAll(opts) {
    const o = opts || {};
    syncLabelButton();
    renderBoard(o.hiddenKeys);
    renderStatus(o.turnChanged);
    renderSelectedPanel();
    renderCaptured();
    renderLog(o.isNewLog);
    btnUndo.disabled = state.history.length === 0;
  }

  // ---------- Game Interactions ----------
  function handleSquareClick(r, c) {
    if (state.status === 'checkmate' || state.status === 'stalemate') return;
    if (pendingPromotion) return;
    if (vsAI && state.turn === 'b') return;

    const clickedPiece = state.board[r][c];

    if (selected) {
      const matching = legalMoves.filter(m => !m.isSelfAction && m.toR === r && m.toC === c);
      if (matching.length > 0) {
        const chosen = matching.find(m => m.kind === 'normal') || matching[0];
        if (Engine.needsPromotion(state, chosen)) {
          openPromotionModal(chosen);
          return;
        }
        executeMove(chosen);
        return;
      }

      if (selected.r === r && selected.c === c) {
        selected = null;
        legalMoves = [];
        renderAll();
        return;
      }
    }

    if (clickedPiece && clickedPiece.color === state.turn) {
      selected = { r, c };
      legalMoves = Engine.getLegalMovesForSquare(state, r, c);
      switchTab('piece');
      renderAll();
      return;
    }

    if (clickedPiece) {
      selected = { r, c };
      legalMoves = [];
      switchTab('piece');
      renderAll();
      return;
    }

    selected = null;
    legalMoves = [];
    renderAll();
  }

  function executeMove(move, promoType) {
    // Capture moving/swapping piece snapshots BEFORE mutating state for smooth glide animations
    const origPiece = state.board[move.fromR][move.fromC] ? { ...state.board[move.fromR][move.fromC] } : null;
    const swapPartner = move.isSwap && state.board[move.toR][move.toC] ? { ...state.board[move.toR][move.toC] } : null;
    const castlingRook = move.castle && state.board[move.fromR][move.rookFromC]
      ? { ...state.board[move.fromR][move.rookFromC] }
      : null;

    const res = Engine.makeMove(state, move, promoType);
    if (!res.ok) return;

    selected = null;
    legalMoves = [];
    playSfx(res.move.sfx);

    const isPower = res.move.kind === 'power';
    if (isPower) {
      showToast(`${res.move.pieceTitle}: ${res.move.powerTag}!`, res.move.accent);
    }

    // Determine which squares temporarily hide while gliding
    const hiddenKeys = new Set();
    const glidePromises = [];
    const landKey = `${move.toR},${move.toC}`;
    const shouldGlide = origPiece && !move.isSelfAction && !move.isCloneSpawn && !move.ranged;

    if (shouldGlide) {
      const landedPiece = state.board[move.toR][move.toC];
      const dur = isPower ? 300 : 210;
      hiddenKeys.add(landKey);
      glidePromises.push(animatePieceGlide(landedPiece || origPiece, move.fromR, move.fromC, move.toR, move.toC, dur, move.pivot));
    }

    if (move.isSwap && swapPartner) {
      const fromKey = `${move.fromR},${move.fromC}`;
      hiddenKeys.add(fromKey);
      glidePromises.push(animatePieceGlide(swapPartner, move.toR, move.toC, move.fromR, move.fromC, 300, null));
    }

    if (castlingRook) {
      const rookToKey = `${move.fromR},${move.rookToC}`;
      hiddenKeys.add(rookToKey);
      glidePromises.push(animatePieceGlide(castlingRook, move.fromR, move.rookFromC, move.fromR, move.rookToC, 240, null));
    }

    activeAnim = {
      cloneKey: move.isCloneSpawn ? landKey : null,
      bounceKey: shouldGlide ? landKey : null,
    };

    renderAll({ hiddenKeys, turnChanged: true, isNewLog: true });
    renderMoveFX(res.move);

    if (res.move.isCapture || isPower) {
      triggerShake(isPower && (res.move.powerKey === 'zoro' || res.move.powerKey === 'luffy' || res.move.powerKey === 'gojo' || res.move.powerKey === 'ichigo'));
    }

    Promise.all(glidePromises).then(() => {
      if (hiddenKeys.size > 0) {
        renderBoard(null);
      }
      activeAnim = null;
    });

    if (state.status === 'checkmate' || state.status === 'stalemate') {
      if (state.status === 'checkmate') {
        setTimeout(() => {
          fxLayer.innerHTML = renderCheckmateConfetti();
          triggerShake(true);
        }, 280);
      }
      setTimeout(openGameOverModal, 550);
      return;
    }

    if (vsAI && state.turn === 'b') {
      clearTimeout(aiTimer);
      aiTimer = setTimeout(() => {
        const aiMove = Engine.pickAIMove(state);
        if (aiMove) executeMove(aiMove);
      }, 520);
    }
  }

  // ---------- Modals ----------
  function openPromotionModal(move) {
    pendingPromotion = { move };
    const piece = state.board[move.fromR][move.fromC];
    const allowed = piece.isClone ? ['R', 'B', 'N'] : ['Q', 'R', 'B', 'N'];
    promoSubtitle.textContent = piece.isClone
      ? 'Shadow Clones cannot promote to a Queen. Choose Rook, Bishop, or Knight:'
      : 'Choose a promoted piece (standard chess rules, no anime power):';

    promoChoices.innerHTML = '';
    for (const type of allowed) {
      const btn = document.createElement('button');
      btn.className = 'promo-btn';
      btn.innerHTML = `${Data.renderPieceSVG(type, piece.color, '#a78bfa')}<span>${Data.PIECE_NAMES[type]}</span>`;
      btn.addEventListener('click', () => {
        promoModal.classList.add('hidden');
        const chosenMove = pendingPromotion.move;
        pendingPromotion = null;
        executeMove(chosenMove, type);
      });
      promoChoices.appendChild(btn);
    }

    promoModal.classList.remove('hidden');
  }

  function openGameOverModal() {
    if (state.status === 'checkmate') {
      gameOverIcon.textContent = '🏆';
      gameOverTitle.textContent = 'Checkmate!';
      gameOverSub.textContent = `${state.winner === 'w' ? 'White' : 'Black'} wins in ${state.fullMoveNumber} moves!`;
    } else {
      gameOverIcon.textContent = '🤝';
      gameOverTitle.textContent = 'Stalemate';
      gameOverSub.textContent = 'No legal moves left — the game is a draw.';
    }
    gameOverModal.classList.remove('hidden');
  }

  function buildRulesTable() {
    const order = [
      'saitama', 'gojo', 'zoro', 'luffy', 'levi', 'itachi',
      'killua', 'minato', 'zenitsu', 'naruto', 'tanjiro', 'ichigo',
    ];
    const rows = order.map(key => {
      const p = Data.POWERS[key];
      return `
        <tr>
          <td><strong style="color:${p.color}">${p.icon} ${p.name} ${p.pieceTitle}</strong></td>
          <td><span style="background:${p.bgTint}; border:1px solid ${p.color}; padding:2px 6px; border-radius:5px; font-weight:700; white-space:nowrap;">${p.tag}</span></td>
          <td>${p.shortDesc}</td>
          <td style="color:#94a3b8; white-space:nowrap;">${p.limit}</td>
        </tr>`;
    }).join('');

    rulesTableWrap.innerHTML = `
      <table class="rules-table">
        <thead>
          <tr><th>Piece Label</th><th>Tag</th><th>Power (Simple Rule)</th><th>Limit</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>`;
  }

  // ---------- Controls ----------
  btnMode.addEventListener('click', () => {
    vsAI = !vsAI;
    btnMode.textContent = vsAI ? '🤖 AI' : '👥 2P';
    btnMode.classList.toggle('active', vsAI);
    if (vsAI && state.turn === 'b' && state.status !== 'checkmate' && state.status !== 'stalemate') {
      clearTimeout(aiTimer);
      aiTimer = setTimeout(() => {
        const aiMove = Engine.pickAIMove(state);
        if (aiMove) executeMove(aiMove);
      }, 360);
    }
    renderStatus();
  });

  btnLabels.addEventListener('click', () => {
    const idx = LABEL_MODES.indexOf(labelMode);
    labelMode = LABEL_MODES[(idx + 1) % LABEL_MODES.length];
    syncLabelButton();
    renderBoard();
  });

  btnFlip.addEventListener('click', () => {
    flipped = !flipped;
    renderBoard();
  });

  btnSound.addEventListener('click', () => {
    soundOn = !soundOn;
    btnSound.classList.toggle('active', soundOn);
    btnSound.textContent = soundOn ? '🔊 SFX' : '🔇 Mute';
  });

  function handleUndo() {
    clearTimeout(aiTimer);
    gameOverModal.classList.add('hidden');
    slideLayer.innerHTML = '';
    fxLayer.innerHTML = '';
    if (vsAI && state.turn === 'w' && state.history.length >= 2) {
      Engine.undoMove(state);
      Engine.undoMove(state);
    } else {
      Engine.undoMove(state);
    }
    selected = null;
    legalMoves = [];
    activeAnim = null;
    renderAll();
  }

  function handleReset() {
    clearTimeout(aiTimer);
    gameOverModal.classList.add('hidden');
    promoModal.classList.add('hidden');
    pendingPromotion = null;
    state = Engine.createInitialState();
    selected = null;
    legalMoves = [];
    activeAnim = null;
    slideLayer.innerHTML = '';
    fxLayer.innerHTML = '';
    boardFrame.style.animation = 'none';
    void boardFrame.offsetWidth;
    boardFrame.style.animation = '';
    renderAll();
  }

  btnUndo.addEventListener('click', handleUndo);
  btnGoUndo.addEventListener('click', handleUndo);
  btnReset.addEventListener('click', handleReset);
  btnGoNew.addEventListener('click', handleReset);

  btnRules.addEventListener('click', () => rulesModal.classList.remove('hidden'));
  btnCloseRules.addEventListener('click', () => rulesModal.classList.add('hidden'));
  rulesModal.addEventListener('click', (e) => {
    if (e.target === rulesModal) rulesModal.classList.add('hidden');
  });

  // ---------- Download & Save Helpers ----------
  function triggerFileDownload(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function buildPrintableRulesHTML() {
    const order = [
      'saitama', 'gojo', 'zoro', 'luffy', 'levi', 'itachi',
      'killua', 'minato', 'zenitsu', 'naruto', 'tanjiro', 'ichigo',
    ];
    const rows = order.map(key => {
      const p = Data.POWERS[key];
      return `<tr>
        <td><strong>${p.icon} ${p.name} ${p.pieceTitle}</strong></td>
        <td><span class="tag" style="border-color:${p.color}; color:${p.color};">${p.tag}</span></td>
        <td>${p.shortDesc}</td>
        <td>${p.limit}</td>
      </tr>`;
    }).join('');
    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Shonen Chess Rule Card</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; max-width: 820px; margin: 24px auto; padding: 0 16px; color: #0f172a; }
  h1 { margin: 0 0 6px; }
  p { color: #475569; margin: 0 0 16px; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #cbd5e1; vertical-align: top; }
  th { background: #f1f5f9; font-size: 12px; text-transform: uppercase; letter-spacing: 0.4px; }
  .tag { display: inline-block; border: 1.5px solid #334155; padding: 2px 7px; border-radius: 5px; font-weight: 700; white-space: nowrap; }
  .note { margin-top: 16px; padding: 10px 12px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13px; }
</style></head><body>
  <h1>⚡ Shonen Chess — Quick Rule Card</h1>
  <p>Standard chess base + 1× anime power per piece labeled directly on every square.</p>
  <table><thead><tr><th>Piece</th><th>Tag</th><th>Simple Power Rule</th><th>Limit</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="note"><strong>Balance Rules:</strong> Normal moves never waste your 1× charge. No power can directly capture a King. Gojo's Infinity costs your turn and lasts 1 round. Naruto's Shadow Clone has no power and cannot promote to a Queen. Luffy's Gomu Reach cannot target a Queen or King.</div>
</body></html>`;
  }

  if (APK_DOWNLOAD_URL) {
    apkSubText.textContent = 'Direct APK download ready';
  }

  btnDownload.addEventListener('click', () => downloadModal.classList.remove('hidden'));
  btnCloseDownload.addEventListener('click', () => downloadModal.classList.add('hidden'));
  downloadModal.addEventListener('click', (e) => {
    if (e.target === downloadModal) downloadModal.classList.add('hidden');
  });

  btnDlSave.addEventListener('click', () => {
    const payload = {
      app: 'Shonen Chess',
      savedAt: new Date().toISOString(),
      turn: state.turn,
      enPassantTarget: state.enPassantTarget,
      fullMoveNumber: state.fullMoveNumber,
      status: state.status,
      winner: state.winner,
      lastMove: state.lastMove,
      capturedBy: state.capturedBy,
      log: state.log,
      nextId: state.nextId,
      board: state.board,
    };
    triggerFileDownload('shonen-chess-save.json', JSON.stringify(payload, null, 2), 'application/json');
    showToast('Match saved (.json)!', '#38bdf8');
    downloadModal.classList.add('hidden');
  });

  btnDlLoad.addEventListener('click', () => {
    fileLoadSave.value = '';
    fileLoadSave.click();
  });

  fileLoadSave.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!Array.isArray(data.board) || data.board.length !== 8) {
          showToast('Invalid save file!', '#ef4444');
          return;
        }
        clearTimeout(aiTimer);
        state.board = data.board;
        state.turn = data.turn === 'b' ? 'b' : 'w';
        state.enPassantTarget = data.enPassantTarget || null;
        state.fullMoveNumber = Number(data.fullMoveNumber) || 1;
        state.status = data.status || 'playing';
        state.winner = data.winner || null;
        state.lastMove = data.lastMove || null;
        state.capturedBy = data.capturedBy || { w: [], b: [] };
        state.log = Array.isArray(data.log) ? data.log : [];
        state.nextId = Number(data.nextId) || 40;
        state.history = [];
        selected = null;
        legalMoves = [];
        activeAnim = null;
        slideLayer.innerHTML = '';
        fxLayer.innerHTML = '';
        downloadModal.classList.add('hidden');
        renderAll();
        showToast('Saved match loaded!', '#10b981');
      } catch (_) {
        showToast('Could not read save file!', '#ef4444');
      }
    };
    reader.readAsText(file);
  });

  btnDlLog.addEventListener('click', () => {
    const lines = [
      'SHONEN CHESS — BATTLE LOG',
      `Status: ${state.status}${state.winner ? ' (' + (state.winner === 'w' ? 'White' : 'Black') + ' wins)' : ''}`,
      `Moves played: ${state.log.length}`,
      '--------------------------------',
    ];
    const chrono = [...state.log].reverse();
    if (chrono.length === 0) {
      lines.push('(No moves yet)');
    } else {
      chrono.forEach(item => {
        lines.push(`#${item.moveNum} [${item.color === 'w' ? 'White' : 'Black'}] ${item.text}`);
      });
    }
    triggerFileDownload('shonen-chess-battle-log.txt', lines.join('\n'), 'text/plain;charset=utf-8');
    showToast('Battle log downloaded!', '#f59e0b');
    downloadModal.classList.add('hidden');
  });

  btnDlRules.addEventListener('click', () => {
    triggerFileDownload('shonen-chess-rules.html', buildPrintableRulesHTML(), 'text/html;charset=utf-8');
    showToast('Rule sheet downloaded!', '#a855f7');
    downloadModal.classList.add('hidden');
  });

  btnDlApk.addEventListener('click', () => {
    if (APK_DOWNLOAD_URL) {
      window.open(APK_DOWNLOAD_URL, '_blank', 'noopener');
      downloadModal.classList.add('hidden');
      return;
    }
    const guide = [
      'SHONEN CHESS — ANDROID APK GUIDE',
      '================================',
      '1. Upload the "anime-chess-android/" folder to a new GitHub repo (include .github/).',
      '2. Open the repo Actions tab -> "Build Shonen Chess Android APK".',
      '3. Download "ShonenChess-debug-apk" from Artifacts, unzip, and install app-debug.apk.',
      '',
      'Optional: Host the APK online and paste its link into APK_DOWNLOAD_URL inside app.js',
      'so this button triggers a direct one-tap APK download!',
    ].join('\n');
    triggerFileDownload('shonen-chess-apk-guide.txt', guide, 'text/plain;charset=utf-8');
    showToast('APK build guide downloaded!', '#10b981');
    downloadModal.classList.add('hidden');
  });

  // Boot
  buildRulesTable();
  renderAll();
})();
