# SPEC.md — Kids Learn & Play (LKG, UKG, Classes 1–5)

## Product Goal
A playful, game-first learning web app inspired by IXL's skill progression, built for Indian kids under 10 (LKG, UKG, and Classes 1–5) using everyday Indian contexts (₹, biscuits, mangoes, birds, cricket, festivals, trains).

## Global Architecture & Execution Rules
- **Work strictly one phase at a time.** Do NOT implement Phase 2 or Phase 3 modules until Phase 1 is complete, tested, and verified.
- **Grade Selector:** `LKG`, `UKG`, `Class 1`, `Class 2`, `Class 3`, `Class 4`, `Class 5`.
  - Selecting a grade filters or adjusts difficulty across all unlocked games automatically.
- **Shared Core Loop:**
  - Right answer → Instant positive feedback + Stars (`ProgressService`) + streak increment + slight difficulty bump.
  - Wrong answer → Friendly retry message + visual hint + simple step-by-step explanation (never just "Wrong").
- **Persistence:** All progress (`stars`, `streak`, `selectedGrade`, `completedBadges`, `gameBestScores`) persisted in `localStorage`.
- **No Backend / No Auth in Phases 1–2.** Use pure client-side Angular Services, Signals, and JSON/TS data configs.

---

## Active English curriculum addition
The English hub (`/english`) offers sample skill bands and practice for LKG through Class 5. The original multiple-choice, sorting, and tile activities are available now, use the shared progress and feedback systems, and do not unlock the separate Phase 2 games or the expanded Phase 3 Word & Spelling Builder.

## Class-to-Game Skill Matrix (LKG to Class 5)

> **Roadmap note:** This matrix describes the broader curriculum target, not a claim that every listed activity is currently playable. The Phase 1 section below records the frozen implementation and its current sample packs. Phase 2 and Phase 3 remain future scope.

| Game / Module | LKG | UKG | Class 1 | Class 2 | Class 3 | Class 4 | Class 5 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Word Problem Quest** | Visual count stories (1–5) | Add/Sub stories (1–10) | Add/Sub (₹1–₹20) | 2-step Add/Sub & simple × | ₹ shopping & basic ÷ | Multi-step, birds/ratio puzzles | Fractions, time, speed & multi-step |
| **2. Mini Sudoku** | 3×3 picture/color | 4×4 easy (numbers/icons) | 4×4 easy | 4×4 medium | 4×4 hard | 6×6 easy | 6×6 medium |
| **3. Science Sorter** | Animals vs. Objects | Living vs. Non-Living | Plant parts / Senses | Healthy vs. Junk / Weather | Solid, Liquid, Gas | Food chain / Habitats | Simple machines / Human body |
| **4. Shopkeeper Cash (`₹`)** | Match coins/items | Count ₹1–₹5 | Pay exact ₹1–₹20 | Simple change (₹50) | Bill total (2–3 items) | Change from ₹100 / ₹200 | Discounts & budget challenge |
| **5. Clock & Time Master** | Morning / Night | Full hours | O'clock & Half-past | Quarter-past / to | 5-min reading | Elapsed time (train/bus) | 12-hr vs 24-hr & schedules |
| **6. Pattern & Logic Train** | AB color/shape | ABB / ABC patterns | Number skip (+2, +5) | Odd/Even & missing # | Growing patterns | Number puzzles / sequences | Multi-rule logic & angles |
| **7. Word & Spelling Builder** | Match letter to picture | 3-letter CVC words | 4-letter & vowels | Blends & opposites | Singular/Plural & synonyms | Nouns/Verbs & spelling | Idioms, jumbled sentences |
| **8. Fraction Pizza / Roti** | — | Whole vs. Half | Half & Quarter | Equal parts matching | Compare fractions | Add same-denominator | Equivalent fractions |

---

## Phase 1: Frozen MVP (Implementation and Known Gaps)

**Status:** The Phase 1 implementation is frozen for feature scope. It includes the Home Dashboard, progress tracking, three original games, English sample practice, shared subject hubs, and parent analytics. The sample question bank is intentionally incomplete; content expansion can continue without blocking Phase 2. The separate expanded Word & Spelling Builder remains Phase 3 scope.

### Active routes and learner flow

- `/` is the Home Dashboard. The four active adventure cards are English Adventures, Word Problem Quest, Mini Sudoku, and Science Sorter. Other displayed cards are non-playable “Coming Soon” previews.
- `/english`, `/math`, `/logic`, and `/science` are shared Subject Hubs. Each offers `All classes` and `My class: <selectedGrade>` views, synchronizes the selected grade with `ProgressService`, previews topics as non-interactive content, and renders one primary `Practise <Class>` action per class card.
- The hub practice actions lead to `/english/:grade`, `/math-quest?grade=...`, `/sudoku?grade=...`, and `/science-lab?grade=...`, respectively. The games retain their direct routes and accept the relevant optional grade/topic, grid, or round query parameters.
- `/parents` is a dedicated, read-only analytics page with empty and populated states, accessible SVG summaries, a return link, and confirmed progress reset.
- The shared header’s brand mark links home. Header navigation has `Parents` but no standalone `Home` or `English` link; live stars, streak, and confirmed `Reset progress` remain available.

### Progress, scoring, and shared feedback

- `ProgressService` persists selected grade, stars, streak, attempt-quality totals, answer reveals, and per-module metrics in `localStorage`, with defaults/migration for existing saves. Parent analytics cannot reconstruct per-subject history from legacy saves that only contain aggregate progress.
- First-try base rewards are up to **+10 Math**, **+20 Sudoku**, **+15 Science**, and **+10 English** stars. Reward tiers are 100% for one attempt, `Math.round(base × 0.6)` for two attempts, and `Math.max(1, Math.round(base × 0.3))` for three or more attempts. If the answer was revealed, the reward is **0**. Rewards are capped by each activity’s base amount.
- Wrong-answer feedback uses shared `RetryFeedback`: the nudge does not disclose the answer, `Show answer` reveals the solution, and repeated attempts announce/pulse a new cue. Feedback, reveal, and active-attempt state reset on question/card, round, or grade transitions. Sudoku has no solution-reveal action; hints/checks contribute to its attempt count.
- The 50-star and 100-star celebration badges are shown by the app. Optional read-aloud is off by default and safely unavailable where Web Speech is unsupported.

### Active game and curriculum coverage

- **Math (`/math-quest`):** integer questions are generated in TypeScript from JSON template parameters; the JSON includes 12 sample templates spanning counting, subtraction, Indian rupee shopping, cricket, multiplication/two-step stories, division, unit price, double/ratio, fraction, and time. Questions progress sequentially through the selected grade’s topics, with an optional topic filter. Difficulty increases after every three correct answers. Tests cover exact non-negative integer answers and required question/hint/steps fields.
- **Sudoku (`/sudoku`):** defaults to 3×3 for LKG, 4×4 for UKG–Class 3, and 6×6 for Class 4–5; the learner can manually switch sizes. Each size has at least two seeded solved boards, difficulty masking, row/column/box conflict checks, hints, and win validation. Current boards are numeric; the matrix’s picture/color LKG mode is not implemented.
- **Science (`/science-lab`):** JSON contains four grade-filtered rounds and 33 sample cards: Living vs. Non-Living (LKG–Class 2, 8 cards), Healthy vs. Junk Food (Class 1–2, 8), Solid/Liquid/Gas (Class 3–5, 9), and Plant Parts (Class 3–5, 8). Every card has a one-line explanation. A completed round awards up to +15 stars, tiered by attempts; revealing an answer makes that round’s reward zero.
- **English (`/english`):** all seven grade bands have metadata and three sample playable activities each (MCQ, sorting, and tile-build), or 21 sample activities total. Skill summaries and practice content load from JSON; English practice uses shared feedback and attempt-based rewards.
- **Parent analytics (`/parents`):** reports per-module attempts, completions, attempt tiers, reveals, and stars, plus recent/mastery summaries. It is read-only except for the confirmed reset action.

### Content, accessibility, and verification

- Static curriculum and hub metadata are loaded through `ContentService` from `public/assets/content/*.json`, cached in memory, and runtime-validated. The Phase 1 packs are `phase1-math-templates.json`, `phase1-science.json`, `english-curriculum.json`, and `subject-hubs.json`; loading failures provide an error/retry path. Schema/integrity coverage does not imply a production-sized question bank.
- Unit tests (Vitest) cover core scoring, content validation/loading, and game invariants. Playwright specs cover primary flows, subject hubs, 375px overflow, and Axe accessibility checks. The CI workflow runs unit tests and build, and deploys Pages; it does **not** install browsers or run Playwright. Run Playwright locally as a Phase 1 freeze check.
- The implementation targets touch-friendly controls, keyboard use, WCAG AA contrast, and no horizontal overflow at 375px. Read-aloud is optional as noted above.

### Phase 1 audit gaps

- **Partial — sample-bank breadth:** content is a validated sample set, not the full IXL-style skill coverage implied by the roadmap matrix. In particular, English has three activities per grade and Math has 12 parameterized templates. Expand packs incrementally; this does not block Phase 2.
- **Partial — Sudoku representation:** numeric Sudoku is implemented for every grade size, but LKG picture/color Sudoku and icon-based boards are not.
- **Partial — adaptive difficulty:** the Math generator increases difficulty during a run; Science, English, and Sudoku use grade-filtered/static difficulty rather than a cross-game adaptive mastery system.
- **Partial — automated browser verification:** E2E/mobile/AXE checks are present, but CI only runs Vitest and build checks. Browser checks remain a local phase-freeze step.
- **Intentionally deferred — later game scope:** Shopkeeper Cash, Clock & Time Master, Pattern & Logic Train, Fraction Pizza/Roti, expanded Word & Spelling Builder, and the full mastery/badge shelf are not playable Phase 1 modules. “Coming Soon” cards are previews only. Phase 2 and Phase 3 definitions below remain unchanged.

---

## Learning-in-Play Design Rules (Mandatory for Phase 2+)

- **Mechanic = Concept:** The core game action (dragging `₹` notes/coins, moving clock hands, extending train/lily-pad sequences, balancing weights) must directly teach the skill. Avoid plain MCQ forms disguised with a game theme.
- **Short, Rewarding Rounds:** Target 5–8 challenges per round (~2–3 minutes) with clear tactile/visual feedback and zero walls of text.
- **Spoiler-Free Recovery:** Every wrong attempt gives a visual nudge first, an optional `Show answer` reveal (0 stars), and a concise 1-line “Why?” explanation before advancing.
- **No Panic Timers for Young Kids:** LKG–Class 2 must default to untimed/gentle-paced play so kids think instead of guessing randomly. Optional speed/streak bonuses apply only to older classes or head-to-head modes.
- **Age-Scaled Scaffolding:** LKG–Class 1 rely heavily on visuals, tap/drag, and Read Aloud; Classes 2–3 mix visuals with short Indian-context stories; Classes 4–5 add multi-step reasoning.
- **Parent Proof via ProgressService:** Every game logs grade, topic, attempts, and revealed state to `ProgressService` so `/parents` reflects real learning progress while kids stay focused on play.

## Phase 2: High-Engagement Everyday & Logic Games (Build After Phase 1)
**Goal:** Expand the catalog from 3 games to 6 games, doubling kid retention.

1. **Shopkeeper Cash Game (`/shopkeeper`)**
   - Kid plays shopkeeper using Indian coins/notes (`₹1, ₹2, ₹5, ₹10, ₹20, ₹50, ₹100`).
   - Tasks scale by grade: pay exact amount (LKG–Class 1) → calculate change back (Classes 2–4) → budget with multiple items (Class 5).
2. **Clock & Time Master (`/clock-master`)**
   - Interactive SVG analog clock where kids either **read the time** or **drag/set the hands**.
   - Includes Indian train/school schedule word problems for Classes 4–5.
3. **Pattern & Logic Train (`/pattern-train`)**
   - Visual shape/color trains for LKG–UKG and missing-number/skip-counting carriages for Classes 1–5.
   - Instant highlight showing the repeating rule when wrong.

---

## Phase 3: Language, Visual Math & Smart Progression (Build After Phase 2)
**Goal:** Round out subjects and add true IXL-style mastery feel.

1. **Expanded Word & Spelling Builder (`/word-builder`, future)**
   - Letter tiles for CVC words (UKG–Class 1), opposites/plurals (Classes 2–3), and parts of speech/jumbled sentences (Classes 4–5).
2. **Fraction Pizza / Roti (`/fraction-roti`)**
   - Visual interactive SVG roti/pizza slices where kids tap slices to match fractions (`1/2`, `1/4`, `3/4`, equivalent fractions).
3. **Smart Mastery Meter & Badge Shelf (`/rewards`)**
   - Per-game accuracy score (0–100 SmartScore-style progress bar).
   - Unlockable CSS-only badges (e.g., *Biscuit Counter*, *Sudoku Ninja*, *Science Detective*).
   - Simple parent summary view showing total questions attempted, accuracy %, and weakest topic.

### Arcade & Quick-Play Backlog
- Reuse existing `public/assets/content/*.json` packs for arcade-style learning modes: **Balance Animals** (equality/weights/ratios), **Jump Frogs** (sequence/category lily-pad hopping), **Car Race** (answer-to-boost), and **Bird Fly** (ring/gate selector).
- Optional future **same-device 2-player mode** (left/right split on tablet/desktop) for sibling or parent-kid play.
