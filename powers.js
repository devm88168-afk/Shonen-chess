// Anime Chess — Character Powers, Piece Setup & Crisp SVG Silhouettes
// Every piece on the board displays its character name, icon, and short power tag.

(function (global) {
  const POWERS = {
    saitama: {
      key: 'saitama',
      name: 'Saitama',
      pieceTitle: 'King',
      tag: 'Serious Step',
      icon: '👊',
      color: '#facc15',
      bgTint: 'rgba(250, 204, 21, 0.16)',
      shortDesc: 'Once per game: step 2 squares straight onto an empty square (clear path, no capture, cannot cross check).',
      limit: '1× per game · No capture',
      actionType: 'move',
      sfx: 'dash',
    },
    gojo: {
      key: 'gojo',
      name: 'Gojo',
      pieceTitle: 'Queen',
      tag: 'Infinity',
      icon: '∞',
      color: '#38bdf8',
      bgTint: 'rgba(56, 189, 248, 0.18)',
      shortDesc: 'Once per game (uses your turn): shield Gojo Queen so she cannot be captured until your next turn.',
      limit: '1× per game · 1 round · Uses turn',
      actionType: 'self',
      sfx: 'infinity',
    },
    zoro: {
      key: 'zoro',
      name: 'Zoro',
      pieceTitle: 'Rook',
      tag: 'Triple Slash',
      icon: '⚔',
      color: '#10b981',
      bgTint: 'rgba(16, 185, 129, 0.18)',
      shortDesc: 'Once per game: slash 2–3 squares straight through 1 blocking piece (blocker stays unharmed; can capture on landing).',
      limit: '1× per game · Max 3 sq · 1 blocker',
      actionType: 'move',
      sfx: 'slash',
    },
    luffy: {
      key: 'luffy',
      name: 'Luffy',
      pieceTitle: 'Rook',
      tag: 'Gomu Reach',
      icon: '🤜',
      color: '#ef4444',
      bgTint: 'rgba(239, 68, 68, 0.18)',
      shortDesc: 'Once per game: stay put and stretch to capture 1 enemy 2–4 squares straight away (clear path; no Queen or King).',
      limit: '1× per game · Range 2–4 · No Q/K',
      actionType: 'ranged',
      sfx: 'stretch',
    },
    levi: {
      key: 'levi',
      name: 'Levi',
      pieceTitle: 'Bishop',
      tag: 'Angle Shift',
      icon: '🪝',
      color: '#14b8a6',
      bgTint: 'rgba(20, 184, 166, 0.18)',
      shortDesc: 'Once per game: slide diagonally across empty squares, then pivot 1 square straight (up/down/left/right).',
      limit: '1× per game · 1 pivot step',
      actionType: 'move',
      sfx: 'hook',
    },
    itachi: {
      key: 'itachi',
      name: 'Itachi',
      pieceTitle: 'Bishop',
      tag: 'Swap Trick',
      icon: '👁',
      color: '#dc2626',
      bgTint: 'rgba(220, 38, 38, 0.18)',
      shortDesc: 'Once per game: swap places with any friendly Pawn or Knight on the board.',
      limit: '1× per game · Pawn/Knight only',
      actionType: 'swap',
      sfx: 'swap',
    },
    killua: {
      key: 'killua',
      name: 'Killua',
      pieceTitle: 'Knight',
      tag: 'Godspeed',
      icon: '⚡',
      color: '#0ea5e9',
      bgTint: 'rgba(14, 165, 233, 0.18)',
      shortDesc: 'Once per game: leap in a longer 3×1 L-shape (still jumps over pieces).',
      limit: '1× per game · 3×1 leap',
      actionType: 'move',
      sfx: 'zap',
    },
    minato: {
      key: 'minato',
      name: 'Minato',
      pieceTitle: 'Knight',
      tag: 'Flash Step',
      icon: '🌀',
      color: '#fbbf24',
      bgTint: 'rgba(251, 191, 36, 0.18)',
      shortDesc: 'Once per game: teleport to an empty square directly left, right, or behind any friendly Pawn.',
      limit: '1× per game · Empty square only',
      actionType: 'move',
      sfx: 'flash',
    },
    zenitsu: {
      key: 'zenitsu',
      name: 'Zenitsu',
      pieceTitle: 'Pawn',
      tag: 'Thunder Dash',
      icon: '⚡',
      color: '#eab308',
      bgTint: 'rgba(234, 179, 8, 0.16)',
      shortDesc: 'Once per game: dash 2 squares straight forward onto an empty square even after moving earlier (clear path).',
      limit: '1× per game · Clear path',
      actionType: 'move',
      sfx: 'zap',
    },
    naruto: {
      key: 'naruto',
      name: 'Naruto',
      pieceTitle: 'Pawn',
      tag: 'Shadow Clone',
      icon: '🍥',
      color: '#f59e0b',
      bgTint: 'rgba(245, 158, 11, 0.18)',
      shortDesc: 'Once per game: create 1 plain Clone Pawn on an empty square directly left or right. Clones have no powers.',
      limit: '1× per game · No Queen promo',
      actionType: 'clone',
      sfx: 'poof',
    },
    tanjiro: {
      key: 'tanjiro',
      name: 'Tanjiro',
      pieceTitle: 'Pawn',
      tag: 'Hinokami Step',
      icon: '🔥',
      color: '#f97316',
      bgTint: 'rgba(249, 115, 22, 0.18)',
      shortDesc: 'Once per game: step 1 square diagonally forward onto an empty square to slip past a blocker.',
      limit: '1× per game · Empty square only',
      actionType: 'move',
      sfx: 'flame',
    },
    ichigo: {
      key: 'ichigo',
      name: 'Ichigo',
      pieceTitle: 'Pawn',
      tag: 'Getsuga Edge',
      icon: '🗡',
      color: '#e11d48',
      bgTint: 'rgba(225, 29, 72, 0.18)',
      shortDesc: 'Once per game: capture an enemy standing 1 square straight ahead (cannot hit a King).',
      limit: '1× per game · Straight ahead',
      actionType: 'move',
      sfx: 'slash',
    },
    clone: {
      key: 'clone',
      name: 'Clone',
      pieceTitle: 'Pawn',
      tag: 'No Power',
      icon: '💨',
      color: '#94a3b8',
      bgTint: 'rgba(148, 163, 184, 0.12)',
      shortDesc: 'Naruto’s Shadow Clone. Moves like a normal pawn, has no power, and cannot promote to a Queen.',
      limit: 'Max promo: R / B / N',
      actionType: 'none',
      sfx: 'move',
    },
    promoted: {
      key: 'promoted',
      name: 'Awakened',
      pieceTitle: 'Piece',
      tag: 'Promoted',
      icon: '★',
      color: '#a78bfa',
      bgTint: 'rgba(167, 139, 250, 0.16)',
      shortDesc: 'Promoted piece. Moves and captures like a standard chess piece of its new type.',
      limit: 'Standard rules',
      actionType: 'none',
      sfx: 'move',
    },
  };

  // Symmetric starting lineup by file index (a=0 .. h=7)
  const BACK_RANK_SETUP = [
    { type: 'R', charKey: 'zoro' },     // a
    { type: 'N', charKey: 'killua' },   // b
    { type: 'B', charKey: 'levi' },     // c
    { type: 'Q', charKey: 'gojo' },     // d
    { type: 'K', charKey: 'saitama' },  // e
    { type: 'B', charKey: 'itachi' },   // f
    { type: 'N', charKey: 'minato' },   // g
    { type: 'R', charKey: 'luffy' },    // h
  ];

  const PAWN_RANK_SETUP = [
    { type: 'P', charKey: 'zenitsu' },  // a
    { type: 'P', charKey: 'naruto' },   // b
    { type: 'P', charKey: 'tanjiro' },  // c
    { type: 'P', charKey: 'ichigo' },   // d
    { type: 'P', charKey: 'ichigo' },   // e
    { type: 'P', charKey: 'tanjiro' },  // f
    { type: 'P', charKey: 'naruto' },   // g
    { type: 'P', charKey: 'zenitsu' },  // h
  ];

  const PIECE_NAMES = {
    K: 'King',
    Q: 'Queen',
    R: 'Rook',
    B: 'Bishop',
    N: 'Knight',
    P: 'Pawn',
  };

  // Clean, consistent vector chess silhouettes (viewBox 0 0 45 45)
  const PIECE_SVG_PATHS = {
    K: `<g stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22.5 6.5v6.5M19.2 9.8h6.6" fill="none"/>
          <path d="M22.5 23c0 0 4.5-7.5 3-10.5 0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/>
          <path d="M12.5 36.5c5.5 3 14.5 3 20 0v-6s8.5-4 6-10c-3.5-5.5-11.5-2.5-16 4-4.5-6.5-12.5-9.5-16-4-2.5 6 6 10 6 10v6z"/>
          <path d="M12.5 31c5.5-2.5 14.5-2.5 20 0M12.5 34c5.5-2.5 14.5-2.5 20 0" fill="none"/>
        </g>`,
    Q: `<g stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="6.5" cy="13" r="2.2"/>
          <circle cx="14.5" cy="9.5" r="2.2"/>
          <circle cx="22.5" cy="8" r="2.2"/>
          <circle cx="30.5" cy="9.5" r="2.2"/>
          <circle cx="38.5" cy="13" r="2.2"/>
          <path d="M9.5 27.5c8.5-1.5 20.5-1.5 26 0l2.5-12-7 10.5-3-14.5-5.5 14-5.5-14-3 14.5-7-10.5 2.5 12z"/>
          <path d="M9.5 27.5c0 2 1.5 2 2.5 4 1 1.5 1 1.5.5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 15.5 1 22 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-17.5-1.5-26 0z"/>
          <path d="M11.5 31.5c3.5-1 18.5-1 22 0" fill="none"/>
        </g>`,
    R: `<g stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
          <path d="M10 38.5h25v-3.5H10v3.5z"/>
          <path d="M12.5 35l1.5-3h17l1.5 3h-20z"/>
          <path d="M14 32V18h17v14H14z"/>
          <path d="M14 18l-3-3.5h23L31 18H14z"/>
          <path d="M11 14.5V9.5h4.5v2.5h4.5V9.5h5v2.5h4.5V9.5H34v5H11z"/>
        </g>`,
    B: `<g stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="22.5" cy="8.5" r="2.6"/>
          <path d="M15.5 31.5c0-6-3-10-3-13 0-4.5 5.5-8 10-8s10 3.5 10 8c0 3-3 7-3 13h-14z"/>
          <path d="M17.5 25h10M22.5 20v7.5" fill="none"/>
          <path d="M9.5 37c3.5-2.5 9-2.5 13-.5 4-2 9.5-2 13 .5l-1.5 2.5c-3.5-1.5-8-1.5-11.5 0-3.5-1.5-8-1.5-11.5 0L9.5 37z"/>
          <path d="M14.5 32h16v2.8h-16z"/>
        </g>`,
    N: `<g stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 38.5h23v-3H12v3z"/>
          <path d="M22 10.5c10.5 1 16 7.5 15.5 25h-22c0-7.5 9-6.5 8-19"/>
          <path d="M24 17.5c.4 2.5-4.5 6.5-7 8-2.5 1.5-2.8 4-5 4-1 0-1.5-1.5-1-3 .8-2.5 3-5.5 5.5-7.5L15 11l3 2.5 3.5-3.5.5 1.5"/>
          <circle cx="15.8" cy="16.2" r="1.1" fill="currentColor" stroke="none"/>
        </g>`,
    P: `<g stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22.5 9.5c-3 0-5.4 2.3-5.4 5.2 0 1.7.8 3.2 2.1 4.1-2.5.9-4.2 3.1-4.2 5.7 0 2 1 3.7 2.6 4.8-3.6 1.2-6.1 4.5-6.1 8.5v.7h22v-.7c0-4-2.5-7.3-6.1-8.5 1.6-1.1 2.6-2.8 2.6-4.8 0-2.6-1.7-4.8-4.2-5.7 1.3-.9 2.1-2.4 2.1-4.1 0-2.9-2.4-5.2-5.4-5.2z"/>
        </g>`,
  };

  function renderPieceSVG(type, color, accentColor) {
    const fill = color === 'w' ? '#f8fafc' : '#1e293b';
    const stroke = color === 'w' ? '#0f172a' : (accentColor || '#e2e8f0');
    const innerColor = color === 'w' ? '#0f172a' : '#f8fafc';
    return `<svg class="piece-svg piece-${color}" viewBox="0 0 45 45" aria-hidden="true" style="color:${innerColor}; fill:${fill}; stroke:${stroke};">${PIECE_SVG_PATHS[type]}</svg>`;
  }

  function getPieceDisplay(piece) {
    const power = POWERS[piece.charKey] || POWERS.promoted;
    const typeName = PIECE_NAMES[piece.type] || 'Piece';
    const title = piece.charKey === 'promoted'
      ? `Awakened ${typeName}`
      : piece.isClone
        ? 'Shadow Clone'
        : `${power.name} ${typeName}`;
    return {
      title,
      shortName: piece.isClone ? 'Clone' : power.name,
      shortTag: power.tag,
      icon: power.icon,
      color: power.color,
      bgTint: power.bgTint,
      shortDesc: power.shortDesc,
      limit: power.limit,
      actionType: power.actionType,
      sfx: power.sfx,
      powerKey: power.key,
    };
  }

  global.AnimeChessData = {
    POWERS,
    BACK_RANK_SETUP,
    PAWN_RANK_SETUP,
    PIECE_NAMES,
    renderPieceSVG,
    getPieceDisplay,
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = global.AnimeChessData;
  }
})(typeof window !== 'undefined' ? window : globalThis);
