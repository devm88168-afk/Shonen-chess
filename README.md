# Shonen Chess — Beginner-Friendly Anime Chess Variant

Standard chess rules form the base (normal movement, captures, castling, en passant, promotion, check, checkmate, stalemate). On top of that, **every piece has one simple, 1×-per-game anime power** printed directly on its square as a **character label + icon + short power tag**.

## Core Rules (30 Seconds to Learn)
1. **Symmetric & Fair:** White and Black start with the exact same 16 anime-powered pieces.
2. **Normal Moves Never Waste Charges:** Green dots/rings are standard chess moves and keep your piece’s power ready. Gold dots/badges are anime power moves and spend that piece’s 1× charge.
3. **No Unbeatable Pieces:**
   - Every power is **once per piece per game** (marked with a glowing dot while ready, then dimmed as `Used`).
   - **No power can directly capture a King.**
   - **Gojo’s Infinity** costs your turn and lasts **only 1 round** (until the start of your next turn).
   - **Naruto’s Shadow Clone** has **no power** and cannot promote to a Queen (max Rook/Bishop/Knight).
   - **Luffy’s Gomu Reach** is capped at **2–4 squares** and cannot target a Queen or King.
4. **Visible Directly On the Board:** Each square shows the character icon, charge dot, chess silhouette, full label (e.g., `Tanjiro Pawn`), and short power tag (e.g., `Hinokami Step`).

## Complete Roster (Symmetric for White & Black)

### Back Rank
| File | Square Label | Icon | Power Tag | Simple Rule (1× per game) | Clear Limit |
|---|---|---|---|---|---|
| `a` | **Zoro Rook** | ⚔ | `Triple Slash` | Move 2–3 squares straight through **1 blocking piece** (blocker unharmed; may capture on landing). | Max 3 sq · 1 blocker |
| `b` | **Killua Knight** | ⚡ | `Godspeed` | Leap in a longer **3×1 L-shape** (jumps over pieces). | No King capture |
| `c` | **Levi Bishop** | 🪝 | `Angle Shift` | Slide diagonally across empty squares, then pivot **1 square straight** (up/down/left/right). | 1 pivot step |
| `d` | **Gojo Queen** | ∞ | `Infinity` | Shield Gojo Queen so she **cannot be captured** until the start of your next turn. | Uses turn · 1 round |
| `e` | **Saitama King** | 👊 | `Serious Step` | Step **2 squares straight** onto an empty square (clear path; cannot cross check). | No capture |
| `f` | **Itachi Bishop** | 👁 | `Swap Trick` | Swap places with any friendly **Pawn or Knight** on the board. | Pawn/Knight only |
| `g` | **Minato Knight** | 🌀 | `Flash Step` | Teleport to an **empty** square directly left, right, or behind any friendly Pawn. | Empty square only |
| `h` | **Luffy Rook** | 🤜 | `Gomu Reach` | Stay put and capture 1 enemy **2–4 squares straight away** (clear path). | No Queen or King |

### Pawn Rank
| Files | Square Label | Icon | Power Tag | Simple Rule (1× per game) | Clear Limit |
|---|---|---|---|---|---|
| `a`, `h` | **Zenitsu Pawn** | ⚡ | `Thunder Dash` | Dash **2 squares straight forward** onto an empty square even after moving earlier. | Clear path |
| `b`, `g` | **Naruto Pawn** | 🍥 | `Shadow Clone` | Create 1 plain **Clone Pawn** on an empty square directly left or right. | No power · No Queen promo |
| `c`, `f` | **Tanjiro Pawn** | 🔥 | `Hinokami Step` | Step **1 square diagonally forward** onto an **empty** square. | Empty square only |
| `d`, `e` | **Ichigo Pawn** | 🗡 | `Getsuga Edge` | Capture an enemy standing **1 square straight ahead**. | No King capture |

## How to Run (Desktop & Mobile Browser)
Open [`index.html`](index.html) directly in any modern desktop or mobile browser — no build step, server, or external dependencies required.

- **Mobile-Friendly UX:** Edge-to-edge touch board, auto-compact **`Short`** character labels on phones (cycle `Full` / `Short` / `Icons`), horizontal pill toolbar, safe-area inset support, subtle haptic vibration, and tabbed **`Piece` | `Captured` | `Log`** drawer.
- **Anime Animations:** Smooth piece-sliding ghosts (including castling & Itachi swaps), Levi diagonal-then-pivot glide, capture impact bursts, board hit-shake, 12 signature character SVG power effects (`Triple Slash`, `Gomu Reach`, `Infinity`, `Shadow Clone POOF!`, `Godspeed` lightning, `Sharingan` swap rings, etc.), pulsing check/Infinity halos, turn bounce, and checkmate confetti. Respects `prefers-reduced-motion`.

## Files
- [`index.html`](index.html) — App shell, slide/FX layers, tabbed mobile HUD, and modals.
- [`styles.css`](styles.css) — Mobile-first responsive theme, on-square character plates, and CSS keyframes/animations.
- [`powers.js`](powers.js) — Declarative roster of all 12 anime powers, setup, and crisp inline SVG silhouettes.
- [`engine.js`](engine.js) — Pure zero-DOM chess + anime power rule engine (also usable in Node.js).
- [`app.js`](app.js) — UI controller, piece-glide engine, 12 signature SVG power effects, casual AI, and Web Audio/haptics.
