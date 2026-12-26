// Anime Chess — Pure Rule Engine (Zero DOM dependencies)
// Standard chess base + 1x anime powers per piece + Gojo Infinity shield.

(function (global) {
  const Data = typeof window !== 'undefined'
    ? window.AnimeChessData
    : require('./powers.js');

  const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const DIRS_ORTHO = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const DIRS_DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const KNIGHT_OFFSETS = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  const GODSPEED_OFFSETS = [
    [-3, -1], [-3, 1], [-1, -3], [-1, 3],
    [1, -3], [1, 3], [3, -1], [3, 1],
  ];

  function inBounds(r, c) {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
  }

  function opp(color) {
    return color === 'w' ? 'b' : 'w';
  }

  function coordToAlg(r, c) {
    return FILES[c] + (8 - r);
  }

  function cloneBoard(board) {
    return board.map(row => row.map(cell => (cell ? { ...cell } : null)));
  }

  function createEmptyBoard() {
    return Array.from({ length: 8 }, () => Array(8).fill(null));
  }

  function makePiece(id, color, type, charKey, extra) {
    return {
      id,
      color,
      type,
      charKey,
      hasMoved: false,
      powerUsed: charKey === 'clone' || charKey === 'promoted',
      isClone: charKey === 'clone',
      infinityActive: false,
      ...(extra || {}),
    };
  }

  function createInitialState() {
    const board = createEmptyBoard();
    let id = 1;

    for (let c = 0; c < 8; c++) {
      const bBack = Data.BACK_RANK_SETUP[c];
      const bPawn = Data.PAWN_RANK_SETUP[c];
      board[0][c] = makePiece(`b-${id++}`, 'b', bBack.type, bBack.charKey);
      board[1][c] = makePiece(`b-${id++}`, 'b', bPawn.type, bPawn.charKey);

      const wPawn = Data.PAWN_RANK_SETUP[c];
      const wBack = Data.BACK_RANK_SETUP[c];
      board[6][c] = makePiece(`w-${id++}`, 'w', wPawn.type, wPawn.charKey);
      board[7][c] = makePiece(`w-${id++}`, 'w', wBack.type, wBack.charKey);
    }

    return {
      board,
      turn: 'w',
      enPassantTarget: null, // { r, c, pawnR, pawnC }
      fullMoveNumber: 1,
      status: 'playing', // 'playing' | 'check' | 'checkmate' | 'stalemate'
      winner: null,
      lastMove: null,
      capturedBy: { w: [], b: [] },
      log: [],
      history: [],
      nextId: id,
    };
  }

  function snapshotState(state) {
    return {
      board: cloneBoard(state.board),
      turn: state.turn,
      enPassantTarget: state.enPassantTarget ? { ...state.enPassantTarget } : null,
      fullMoveNumber: state.fullMoveNumber,
      status: state.status,
      winner: state.winner,
      lastMove: state.lastMove ? JSON.parse(JSON.stringify(state.lastMove)) : null,
      capturedBy: {
        w: state.capturedBy.w.map(p => ({ ...p })),
        b: state.capturedBy.b.map(p => ({ ...p })),
      },
      log: state.log.slice(),
      nextId: state.nextId,
    };
  }

  function restoreSnapshot(state, snap) {
    state.board = cloneBoard(snap.board);
    state.turn = snap.turn;
    state.enPassantTarget = snap.enPassantTarget ? { ...snap.enPassantTarget } : null;
    state.fullMoveNumber = snap.fullMoveNumber;
    state.status = snap.status;
    state.winner = snap.winner;
    state.lastMove = snap.lastMove ? JSON.parse(JSON.stringify(snap.lastMove)) : null;
    state.capturedBy = {
      w: snap.capturedBy.w.map(p => ({ ...p })),
      b: snap.capturedBy.b.map(p => ({ ...p })),
    };
    state.log = snap.log.slice();
    state.nextId = snap.nextId;
  }

  function findKing(board, color) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.color === color && p.type === 'K') return { r, c };
      }
    }
    return null;
  }

  // Standard chess attacks used for check, castling, and pins.
  function isSquareAttacked(board, targetR, targetC, byColor) {
    // Pawns
    const pawnDir = byColor === 'w' ? -1 : 1;
    const pr = targetR - pawnDir;
    for (const dc of [-1, 1]) {
      const pc = targetC + dc;
      if (inBounds(pr, pc)) {
        const p = board[pr][pc];
        if (p && p.color === byColor && p.type === 'P') return true;
      }
    }

    // Knights
    for (const [dr, dc] of KNIGHT_OFFSETS) {
      const nr = targetR + dr;
      const nc = targetC + dc;
      if (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p && p.color === byColor && p.type === 'N') return true;
      }
    }

    // King
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const kr = targetR + dr;
        const kc = targetC + dc;
        if (inBounds(kr, kc)) {
          const p = board[kr][kc];
          if (p && p.color === byColor && p.type === 'K') return true;
        }
      }
    }

    // Orthogonal sliders (R, Q)
    for (const [dr, dc] of DIRS_ORTHO) {
      let nr = targetR + dr;
      let nc = targetC + dc;
      while (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p) {
          if (p.color === byColor && (p.type === 'R' || p.type === 'Q')) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }

    // Diagonal sliders (B, Q)
    for (const [dr, dc] of DIRS_DIAG) {
      let nr = targetR + dr;
      let nc = targetC + dc;
      while (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p) {
          if (p.color === byColor && (p.type === 'B' || p.type === 'Q')) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }

    return false;
  }

  function isKingInCheck(board, color) {
    const king = findKing(board, color);
    if (!king) return false;
    return isSquareAttacked(board, king.r, king.c, opp(color));
  }

  function canCaptureTarget(piece, target, allowKing, allowQueen) {
    if (!target || target.color === piece.color) return false;
    if (target.infinityActive) return false; // Protected by Gojo's Infinity!
    if (!allowKing && target.type === 'K') return false;
    if (!allowQueen && target.type === 'Q') return false;
    return true;
  }

  function isPromotionMove(piece, toR) {
    if (piece.type !== 'P') return false;
    return (piece.color === 'w' && toR === 0) || (piece.color === 'b' && toR === 7);
  }

  function getNormalPseudoMoves(state, r, c) {
    const board = state.board;
    const p = board[r][c];
    if (!p) return [];
    const moves = [];
    const dir = p.color === 'w' ? -1 : 1;
    const startRow = p.color === 'w' ? 6 : 1;

    if (p.type === 'P') {
      const r1 = r + dir;
      if (inBounds(r1, c) && !board[r1][c]) {
        moves.push({ kind: 'normal', fromR: r, fromC: c, toR: r1, toC: c, isCapture: false });
        const r2 = r + 2 * dir;
        if (r === startRow && inBounds(r2, c) && !board[r2][c]) {
          moves.push({ kind: 'normal', fromR: r, fromC: c, toR: r2, toC: c, isCapture: false, doublePawn: true });
        }
      }
      // Diagonal captures + en passant
      for (const dc of [-1, 1]) {
        const nc = c + dc;
        if (!inBounds(r1, nc)) continue;
        const target = board[r1][nc];
        if (canCaptureTarget(p, target, true, true)) {
          moves.push({ kind: 'normal', fromR: r, fromC: c, toR: r1, toC: nc, isCapture: true });
        } else if (
          state.enPassantTarget &&
          state.enPassantTarget.r === r1 &&
          state.enPassantTarget.c === nc
        ) {
          const epPawn = board[state.enPassantTarget.pawnR][state.enPassantTarget.pawnC];
          if (epPawn && epPawn.color !== p.color && !epPawn.infinityActive) {
            moves.push({
              kind: 'normal',
              fromR: r,
              fromC: c,
              toR: r1,
              toC: nc,
              isCapture: true,
              enPassant: true,
              captureR: state.enPassantTarget.pawnR,
              captureC: state.enPassantTarget.pawnC,
            });
          }
        }
      }
    } else if (p.type === 'N') {
      for (const [dr, dc] of KNIGHT_OFFSETS) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const target = board[nr][nc];
        if (!target) {
          moves.push({ kind: 'normal', fromR: r, fromC: c, toR: nr, toC: nc, isCapture: false });
        } else if (canCaptureTarget(p, target, true, true)) {
          moves.push({ kind: 'normal', fromR: r, fromC: c, toR: nr, toC: nc, isCapture: true });
        }
      }
    } else if (p.type === 'B' || p.type === 'R' || p.type === 'Q') {
      const dirs = p.type === 'B'
        ? DIRS_DIAG
        : p.type === 'R'
          ? DIRS_ORTHO
          : DIRS_ORTHO.concat(DIRS_DIAG);
      for (const [dr, dc] of dirs) {
        let nr = r + dr;
        let nc = c + dc;
        while (inBounds(nr, nc)) {
          const target = board[nr][nc];
          if (!target) {
            moves.push({ kind: 'normal', fromR: r, fromC: c, toR: nr, toC: nc, isCapture: false });
          } else {
            if (canCaptureTarget(p, target, true, true)) {
              moves.push({ kind: 'normal', fromR: r, fromC: c, toR: nr, toC: nc, isCapture: true });
            }
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    } else if (p.type === 'K') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (!inBounds(nr, nc)) continue;
          const target = board[nr][nc];
          if (!target) {
            moves.push({ kind: 'normal', fromR: r, fromC: c, toR: nr, toC: nc, isCapture: false });
          } else if (canCaptureTarget(p, target, true, true)) {
            moves.push({ kind: 'normal', fromR: r, fromC: c, toR: nr, toC: nc, isCapture: true });
          }
        }
      }

      // Castling
      if (!p.hasMoved && !isKingInCheck(board, p.color)) {
        const enemy = opp(p.color);
        // Kingside
        const kRook = board[r][7];
        if (
          kRook && kRook.type === 'R' && kRook.color === p.color && !kRook.hasMoved && !kRook.isClone &&
          !board[r][5] && !board[r][6] &&
          !isSquareAttacked(board, r, 5, enemy) &&
          !isSquareAttacked(board, r, 6, enemy)
        ) {
          moves.push({
            kind: 'normal',
            fromR: r,
            fromC: c,
            toR: r,
            toC: 6,
            isCapture: false,
            castle: 'K',
            rookFromC: 7,
            rookToC: 5,
          });
        }
        // Queenside
        const qRook = board[r][0];
        if (
          qRook && qRook.type === 'R' && qRook.color === p.color && !qRook.hasMoved && !qRook.isClone &&
          !board[r][1] && !board[r][2] && !board[r][3] &&
          !isSquareAttacked(board, r, 3, enemy) &&
          !isSquareAttacked(board, r, 2, enemy)
        ) {
          moves.push({
            kind: 'normal',
            fromR: r,
            fromC: c,
            toR: r,
            toC: 2,
            isCapture: false,
            castle: 'Q',
            rookFromC: 0,
            rookToC: 3,
          });
        }
      }
    }

    return moves;
  }

  function getPowerPseudoMoves(state, r, c, normalMoves) {
    const board = state.board;
    const p = board[r][c];
    if (!p || p.powerUsed || p.isClone || p.charKey === 'promoted') return [];

    const moves = [];
    const dir = p.color === 'w' ? -1 : 1;
    const enemy = opp(p.color);
    const normalSet = new Set(normalMoves.map(m => `${m.toR},${m.toC}`));

    switch (p.charKey) {
      case 'saitama': {
        // King: step 2 squares straight onto an empty square (clear path, no check crossing)
        if (!isKingInCheck(board, p.color)) {
          for (const [dr, dc] of DIRS_ORTHO) {
            const mr = r + dr;
            const mc = c + dc;
            const tr = r + 2 * dr;
            const tc = c + 2 * dc;
            if (!inBounds(tr, tc)) continue;
            if (normalSet.has(`${tr},${tc}`)) continue; // keep castling priority
            if (board[mr][mc] || board[tr][tc]) continue;
            if (isSquareAttacked(board, mr, mc, enemy) || isSquareAttacked(board, tr, tc, enemy)) continue;
            moves.push({
              kind: 'power',
              powerKey: 'saitama',
              fromR: r,
              fromC: c,
              toR: tr,
              toC: tc,
              isCapture: false,
            });
          }
        }
        break;
      }

      case 'gojo': {
        // Queen: activate Infinity (uses turn; cannot be used while in check)
        if (!isKingInCheck(board, p.color)) {
          moves.push({
            kind: 'power',
            powerKey: 'gojo',
            fromR: r,
            fromC: c,
            toR: r,
            toC: c,
            isCapture: false,
            isSelfAction: true,
          });
        }
        break;
      }

      case 'zoro': {
        // Rook: Triple Slash — move 2–3 squares straight passing through EXACTLY 1 blocker
        for (const [dr, dc] of DIRS_ORTHO) {
          let blockers = 0;
          let blockerPos = null;
          for (let dist = 1; dist <= 3; dist++) {
            const nr = r + dr * dist;
            const nc = c + dc * dist;
            if (!inBounds(nr, nc)) break;
            const target = board[nr][nc];
            if (blockers === 1) {
              if (!target) {
                moves.push({
                  kind: 'power',
                  powerKey: 'zoro',
                  fromR: r,
                  fromC: c,
                  toR: nr,
                  toC: nc,
                  isCapture: false,
                  blocker: blockerPos,
                });
              } else if (canCaptureTarget(p, target, false, true)) {
                moves.push({
                  kind: 'power',
                  powerKey: 'zoro',
                  fromR: r,
                  fromC: c,
                  toR: nr,
                  toC: nc,
                  isCapture: true,
                  blocker: blockerPos,
                });
              }
            }
            if (target) {
              blockers++;
              blockerPos = { r: nr, c: nc };
              if (blockers > 1) break;
            }
          }
        }
        break;
      }

      case 'luffy': {
        // Rook: Gomu Reach — ranged capture 2–4 squares straight, clear path, no Queen/King
        for (const [dr, dc] of DIRS_ORTHO) {
          for (let dist = 1; dist <= 4; dist++) {
            const nr = r + dr * dist;
            const nc = c + dc * dist;
            if (!inBounds(nr, nc)) break;
            const target = board[nr][nc];
            if (target) {
              if (dist >= 2 && canCaptureTarget(p, target, false, false)) {
                moves.push({
                  kind: 'power',
                  powerKey: 'luffy',
                  fromR: r,
                  fromC: c,
                  toR: nr,
                  toC: nc,
                  isCapture: true,
                  ranged: true,
                  captureR: nr,
                  captureC: nc,
                });
              }
              break; // path blocked past this piece
            }
          }
        }
        break;
      }

      case 'levi': {
        // Bishop: Angle Shift — slide diagonally to empty square, then pivot 1 square orthogonal
        const seen = new Set();
        for (const [dr, dc] of DIRS_DIAG) {
          let mr = r + dr;
          let mc = c + dc;
          while (inBounds(mr, mc)) {
            if (board[mr][mc]) break; // must slide through empty squares
            for (const [odr, odc] of DIRS_ORTHO) {
              const tr = mr + odr;
              const tc = mc + odc;
              if (!inBounds(tr, tc)) continue;
              if (tr === r && tc === c) continue;
              const key = `${tr},${tc}`;
              if (normalSet.has(key) || seen.has(key)) continue;
              const target = board[tr][tc];
              if (!target || canCaptureTarget(p, target, false, true)) {
                seen.add(key);
                moves.push({
                  kind: 'power',
                  powerKey: 'levi',
                  fromR: r,
                  fromC: c,
                  toR: tr,
                  toC: tc,
                  isCapture: !!target,
                  pivot: { r: mr, c: mc },
                });
              }
            }
            mr += dr;
            mc += dc;
          }
        }
        break;
      }

      case 'itachi': {
        // Bishop: Swap Trick — swap places with any friendly Pawn or Knight
        for (let tr = 0; tr < 8; tr++) {
          for (let tc = 0; tc < 8; tc++) {
            const ally = board[tr][tc];
            if (!ally || ally.color !== p.color) continue;
            if (ally.type !== 'P' && ally.type !== 'N') continue;
            moves.push({
              kind: 'power',
              powerKey: 'itachi',
              fromR: r,
              fromC: c,
              toR: tr,
              toC: tc,
              isCapture: false,
              isSwap: true,
            });
          }
        }
        break;
      }

      case 'killua': {
        // Knight: Godspeed — 3x1 leap
        for (const [dr, dc] of GODSPEED_OFFSETS) {
          const tr = r + dr;
          const tc = c + dc;
          if (!inBounds(tr, tc)) continue;
          const target = board[tr][tc];
          if (!target || canCaptureTarget(p, target, false, true)) {
            moves.push({
              kind: 'power',
              powerKey: 'killua',
              fromR: r,
              fromC: c,
              toR: tr,
              toC: tc,
              isCapture: !!target,
            });
          }
        }
        break;
      }

      case 'minato': {
        // Knight: Flash Step — teleport to empty square left, right, or behind any friendly Pawn
        const seen = new Set();
        const behindDir = -dir; // w: +1 (down), b: -1 (up)
        const offsets = [[0, -1], [0, 1], [behindDir, 0]];
        for (let pr = 0; pr < 8; pr++) {
          for (let pc = 0; pc < 8; pc++) {
            const ally = board[pr][pc];
            if (!ally || ally.color !== p.color || ally.type !== 'P') continue;
            for (const [dr, dc] of offsets) {
              const tr = pr + dr;
              const tc = pc + dc;
              if (!inBounds(tr, tc)) continue;
              if (board[tr][tc]) continue;
              const key = `${tr},${tc}`;
              if (normalSet.has(key) || seen.has(key)) continue;
              seen.add(key);
              moves.push({
                kind: 'power',
                powerKey: 'minato',
                fromR: r,
                fromC: c,
                toR: tr,
                toC: tc,
                isCapture: false,
                anchor: { r: pr, c: pc },
              });
            }
          }
        }
        break;
      }

      case 'zenitsu': {
        // Pawn: Thunder Dash — 2 squares forward onto empty square after already moving
        const r1 = r + dir;
        const r2 = r + 2 * dir;
        if (inBounds(r2, c) && !normalSet.has(`${r2},${c}`) && !board[r1][c] && !board[r2][c]) {
          moves.push({
            kind: 'power',
            powerKey: 'zenitsu',
            fromR: r,
            fromC: c,
            toR: r2,
            toC: c,
            isCapture: false,
          });
        }
        break;
      }

      case 'naruto': {
        // Pawn: Shadow Clone — spawn plain pawn clone on empty square left or right
        for (const dc of [-1, 1]) {
          const tc = c + dc;
          if (inBounds(r, tc) && !board[r][tc]) {
            moves.push({
              kind: 'power',
              powerKey: 'naruto',
              fromR: r,
              fromC: c,
              toR: r,
              toC: tc,
              isCapture: false,
              isCloneSpawn: true,
            });
          }
        }
        break;
      }

      case 'tanjiro': {
        // Pawn: Hinokami Step — step 1 square diagonally forward onto an empty square
        const r1 = r + dir;
        for (const dc of [-1, 1]) {
          const tc = c + dc;
          if (inBounds(r1, tc) && !board[r1][tc]) {
            moves.push({
              kind: 'power',
              powerKey: 'tanjiro',
              fromR: r,
              fromC: c,
              toR: r1,
              toC: tc,
              isCapture: false,
            });
          }
        }
        break;
      }

      case 'ichigo': {
        // Pawn: Getsuga Edge — capture enemy 1 square straight ahead (non-King)
        const r1 = r + dir;
        if (inBounds(r1, c)) {
          const target = board[r1][c];
          if (canCaptureTarget(p, target, false, true)) {
            moves.push({
              kind: 'power',
              powerKey: 'ichigo',
              fromR: r,
              fromC: c,
              toR: r1,
              toC: c,
              isCapture: true,
            });
          }
        }
        break;
      }

      default:
        break;
    }

    return moves;
  }

  function applyMoveToBoard(board, move, nextIdRef, promoType) {
    const piece = board[move.fromR][move.fromC];
    let capturedPiece = null;

    if (move.isSelfAction && move.powerKey === 'gojo') {
      piece.powerUsed = true;
      piece.infinityActive = true;
      return { piece, capturedPiece: null };
    }

    if (move.isCloneSpawn) {
      piece.powerUsed = true;
      const cloneId = `${piece.color}-${nextIdRef ? nextIdRef.val++ : 'c'}`;
      board[move.toR][move.toC] = makePiece(cloneId, piece.color, 'P', 'clone', {
        hasMoved: true,
        powerUsed: true,
        isClone: true,
      });
      return { piece, capturedPiece: null };
    }

    if (move.isSwap) {
      const ally = board[move.toR][move.toC];
      board[move.toR][move.toC] = piece;
      board[move.fromR][move.fromC] = ally;
      piece.hasMoved = true;
      piece.powerUsed = true;
      ally.hasMoved = true;
      return { piece, capturedPiece: null, swappedPiece: ally };
    }

    if (move.ranged) {
      // Luffy Gomu Reach: capture without moving
      capturedPiece = board[move.captureR][move.captureC];
      board[move.captureR][move.captureC] = null;
      piece.powerUsed = true;
      return { piece, capturedPiece };
    }

    // Standard capture / en passant capture
    if (move.enPassant) {
      capturedPiece = board[move.captureR][move.captureC];
      board[move.captureR][move.captureC] = null;
    } else if (board[move.toR][move.toC]) {
      capturedPiece = board[move.toR][move.toC];
    }

    // Move piece
    board[move.toR][move.toC] = piece;
    board[move.fromR][move.fromC] = null;
    piece.hasMoved = true;

    if (move.kind === 'power') {
      piece.powerUsed = true;
    }

    // Castling rook shift
    if (move.castle) {
      const rook = board[move.fromR][move.rookFromC];
      board[move.fromR][move.rookToC] = rook;
      board[move.fromR][move.rookFromC] = null;
      if (rook) rook.hasMoved = true;
    }

    // Promotion
    if (isPromotionMove(piece, move.toR)) {
      const allowed = piece.isClone ? ['R', 'B', 'N'] : ['Q', 'R', 'B', 'N'];
      const chosen = promoType && allowed.includes(promoType)
        ? promoType
        : (piece.isClone ? 'R' : 'Q');
      piece.type = chosen;
      piece.charKey = 'promoted';
      piece.powerUsed = true;
      piece.isClone = false;
    }

    return { piece, capturedPiece };
  }

  function isMoveLegal(state, move) {
    const piece = state.board[move.fromR][move.fromC];
    if (!piece) return false;
    const sim = cloneBoard(state.board);
    applyMoveToBoard(sim, move, null, 'Q');
    return !isKingInCheck(sim, piece.color);
  }

  function getLegalMovesForSquare(state, r, c) {
    const p = state.board[r][c];
    if (!p || p.color !== state.turn) return [];
    const normal = getNormalPseudoMoves(state, r, c);
    const power = getPowerPseudoMoves(state, r, c, normal);
    return normal.concat(power).filter(m => isMoveLegal(state, m));
  }

  function getAllLegalMoves(state, color) {
    const targetColor = color || state.turn;
    const savedTurn = state.turn;
    state.turn = targetColor;
    const all = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.board[r][c];
        if (p && p.color === targetColor) {
          all.push(...getLegalMovesForSquare(state, r, c));
        }
      }
    }
    state.turn = savedTurn;
    return all;
  }

  function formatMoveLog(piece, move, captured, status) {
    const disp = Data.getPieceDisplay(piece);
    const from = coordToAlg(move.fromR, move.fromC);
    const to = coordToAlg(move.toR, move.toC);
    const checkSuffix = status === 'checkmate' ? ' #' : status === 'check' ? ' +' : '';

    if (move.kind === 'power') {
      if (move.powerKey === 'gojo') {
        return `${disp.icon} ${disp.title} activated Infinity! (${from})${checkSuffix}`;
      }
      if (move.powerKey === 'naruto') {
        return `${disp.icon} ${disp.title} used Shadow Clone → ${to}${checkSuffix}`;
      }
      if (move.powerKey === 'luffy') {
        const capName = captured ? Data.getPieceDisplay(captured).title : 'target';
        return `${disp.icon} ${disp.title} used Gomu Reach! (${from}×${to} ${capName})${checkSuffix}`;
      }
      if (move.powerKey === 'itachi') {
        return `${disp.icon} ${disp.title} used Swap Trick (${from}⇄${to})${checkSuffix}`;
      }
      const sep = move.isCapture ? '×' : '→';
      return `${disp.icon} ${disp.title} used ${disp.shortTag} (${from}${sep}${to})${checkSuffix}`;
    }

    if (move.castle === 'K') return `${disp.title} castled O-O${checkSuffix}`;
    if (move.castle === 'Q') return `${disp.title} castled O-O-O${checkSuffix}`;
    const sep = move.isCapture ? '×' : '→';
    const ep = move.enPassant ? ' e.p.' : '';
    return `${disp.title}: ${from}${sep}${to}${ep}${checkSuffix}`;
  }

  function makeMove(state, move, promoType) {
    if (!isMoveLegal(state, move)) return { ok: false, reason: 'Illegal move' };

    state.history.push(snapshotState(state));
    const moverColor = state.turn;
    const origPiece = state.board[move.fromR][move.fromC];
    const origDisplay = Data.getPieceDisplay(origPiece);
    const nextIdRef = { val: state.nextId };

    const result = applyMoveToBoard(state.board, move, nextIdRef, promoType);
    state.nextId = nextIdRef.val;

    if (result.capturedPiece) {
      state.capturedBy[moverColor].push(result.capturedPiece);
    }

    // Update en passant target
    if (move.doublePawn) {
      const dir = moverColor === 'w' ? -1 : 1;
      state.enPassantTarget = {
        r: move.fromR + dir,
        c: move.fromC,
        pawnR: move.toR,
        pawnC: move.toC,
      };
    } else {
      state.enPassantTarget = null;
    }

    // Advance turn
    const nextTurn = opp(moverColor);
    state.turn = nextTurn;
    if (nextTurn === 'w') state.fullMoveNumber++;

    // Expire Infinity on the player whose turn just started!
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.board[r][c];
        if (p && p.color === nextTurn && p.infinityActive) {
          p.infinityActive = false;
        }
      }
    }

    // Evaluate check / checkmate / stalemate
    const inCheck = isKingInCheck(state.board, nextTurn);
    const oppMoves = getAllLegalMoves(state, nextTurn);

    if (oppMoves.length === 0) {
      if (inCheck) {
        state.status = 'checkmate';
        state.winner = moverColor;
      } else {
        state.status = 'stalemate';
        state.winner = null;
      }
    } else {
      state.status = inCheck ? 'check' : 'playing';
      state.winner = null;
    }

    const logText = formatMoveLog(origPiece, move, result.capturedPiece, state.status);
    state.log.unshift({
      text: logText,
      color: moverColor,
      isPower: move.kind === 'power',
      accent: origDisplay.color,
      moveNum: moverColor === 'w' ? state.fullMoveNumber : state.fullMoveNumber - 1,
    });

    state.lastMove = {
      ...move,
      color: moverColor,
      pieceTitle: origDisplay.title,
      powerTag: move.kind === 'power' ? origDisplay.shortTag : null,
      accent: origDisplay.color,
      sfx: move.kind === 'power' ? origDisplay.sfx : (move.isCapture ? 'capture' : 'move'),
      captured: result.capturedPiece,
    };

    return { ok: true, move: state.lastMove, logText };
  }

  function undoMove(state) {
    if (state.history.length === 0) return false;
    const snap = state.history.pop();
    restoreSnapshot(state, snap);
    return true;
  }

  function needsPromotion(state, move) {
    const p = state.board[move.fromR][move.fromC];
    if (!p || p.type !== 'P') return false;
    if (move.isCloneSpawn || move.isSelfAction || move.isSwap || move.ranged) return false;
    return isPromotionMove(p, move.toR);
  }

  // Lightweight casual AI (captures + power flair + center control)
  const PIECE_VALUES = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };

  function pickAIMove(state) {
    const moves = getAllLegalMoves(state, state.turn);
    if (moves.length === 0) return null;

    let bestScore = -Infinity;
    let bestMoves = [];

    for (const m of moves) {
      let score = Math.random() * 14;
      const piece = state.board[m.fromR][m.fromC];
      const target = m.enPassant
        ? state.board[m.captureR][m.captureC]
        : (m.isCapture ? state.board[m.toR][m.toC] : null);

      if (target) {
        score += PIECE_VALUES[target.type] * 1.15 - PIECE_VALUES[piece.type] * 0.1;
      }
      if (m.castle) score += 60;
      if (m.kind === 'power') {
        if (m.powerKey === 'luffy' && target) score += 120;
        else if (m.powerKey === 'naruto') score += 55;
        else if (m.powerKey === 'ichigo' && target) score += 80;
        else if (m.powerKey === 'gojo') score -= 40; // only rarely burn Infinity
        else if (m.isCapture) score += 45;
        else score += 12;
      }

      // Slight preference for center
      const centerDist = Math.abs(3.5 - m.toR) + Math.abs(3.5 - m.toC);
      score += (7 - centerDist) * 4;

      // Simulate to check for checkmate / hanging piece
      const sim = cloneBoard(state.board);
      applyMoveToBoard(sim, m, null, piece.isClone ? 'R' : 'Q');
      if (isKingInCheck(sim, opp(state.turn))) score += 45;

      if (score > bestScore) {
        bestScore = score;
        bestMoves = [m];
      } else if (Math.abs(score - bestScore) < 12) {
        bestMoves.push(m);
      }
    }

    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
  }

  const Engine = {
    FILES,
    createInitialState,
    coordToAlg,
    findKing,
    isKingInCheck,
    getLegalMovesForSquare,
    getAllLegalMoves,
    needsPromotion,
    makeMove,
    undoMove,
    pickAIMove,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Engine;
  }
  global.AnimeChessEngine = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
