# SPEC.md — Kids Learn & Play (LKG, UKG, Classes 1–5)

## Product Goal
A playful, game-first learning web app inspired by IXL's skill progression, built for Indian kids under 10 (LKG, UKG, and Classes 1–5) using everyday Indian contexts (₹, biscuits, mangoes, birds, cricket, festivals, trains).

## Global Architecture & Execution Rules
- **Work strictly one phase at a time.** Complete each phase in order before moving to the next.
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

> **Roadmap note:** This matrix describes the broader curriculum target, not a claim that every listed activity is currently playable. The Phase 1 and Phase 2 sections below record their frozen implementations and current sample packs. Phase 3 remains future scope.

| Game / Module | LKG | UKG | Class 1 | Class 2 | Class 3 | Class 4 | Class 5 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Word Problem Quest** | Visual count stories (1–5) | Add/Sub stories (1–10) | Add/Sub (₹1–₹20) | 2-step Add/Sub & simple × | ₹ shopping & basic ÷ | Multi-step, birds/ratio puzzles | Fractions, time, speed & multi-step |
| **2. Mini Sudoku** | 3×3 picture/color | 4×4 easy (numbers/icons) | 4×4 easy | 4×4 medium | 4×4 hard | 6×6 easy | 6×6 medium |
| **3. Science Sorter** | Animals vs. Objects | Living vs. Non-Living | Plant parts / Senses | Healthy vs. Junk / Weather | Solid, Liquid, Gas | Food chain / Habitats | Simple machines / Human body |
| **4. Shopkeeper Cash (`₹`)** | Match coins/items | Count ₹1–₹5 | Pay exact ₹1–₹20 | Simple change (₹50) | Bill total (2–3 items) | Change from ₹100 / ₹200 | Discounts & budget challenge |
| **5. Clock & Time Master** | Morning / Night | Full hours | O'clock & Half-past | Quarter-past / to | 5-min reading | Elapsed time (train/bus) | 12-hr vs 24-hr & schedules |
| **6. Pattern & Logic Train** | AB color/shape | ABB / ABC patterns | Number skip (+2, +5) | Odd/Even & missing # | Growing patterns | Number puzzles / sequences | Multi-rule logic & angles |
| **7. Word & Spelling Builder** | Match letter to picture | 3-letter CVC words | 4-letter & vowels | Blends & opposites | Singular/Plural & synonyms | Nouns/Verbs & spelling | Idioms, jumbled sentences |
| **8. Fractions (visual themes)** | — | Whole vs. Half | Half & Quarter | Equal parts matching | Compare fractions | Add same-denominator | Equivalent fractions |

---

## Phase 1: Frozen MVP (Implementation and Known Gaps)

**Status:** The Phase 1 implementation is frozen for feature scope. It includes the Home Dashboard, progress tracking, three original games, English sample practice, shared subject hubs, and parent analytics. The sample question bank is intentionally incomplete; content expansion can continue without blocking Phase 2. The expanded Word & Spelling Builder was later implemented in Phase 3 below.

### Active routes and learner flow

- At the Phase 1 freeze, `/` had four active adventure cards: English Adventures, Word Problem Quest, Mini Sudoku, and Science Sorter. The Phase 2 and Phase 3 sections below record the games and Rewards link added later.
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
- **Intentionally deferred from the Phase 1 baseline:** Shopkeeper Cash, Clock & Time Master, and Pattern & Logic Train were not playable in the frozen Phase 1 scope; they are now active in the frozen Phase 2 scope below. Fractions, expanded Word & Spelling Builder, and the full mastery/badge shelf were deferred to Phase 3 and are implemented in the Phase 3 section below.

---

## Learning-in-Play Design Rules (Mandatory for Phase 2+)

- **Mechanic = Concept:** The core game action (dragging `₹` notes/coins, moving clock hands, extending train/lily-pad sequences, balancing weights) must directly teach the skill. Avoid plain MCQ forms disguised with a game theme.
- **Short, Rewarding Rounds:** Target 5–8 challenges per round (~2–3 minutes) with clear tactile/visual feedback and zero walls of text.
- **Spoiler-Free Recovery:** Every wrong attempt gives a visual nudge first, an optional `Show answer` reveal (0 stars), and a concise 1-line “Why?” explanation before advancing.
- **No Panic Timers for Young Kids:** LKG–Class 2 must default to untimed/gentle-paced play so kids think instead of guessing randomly. Optional speed/streak bonuses apply only to older classes or head-to-head modes.
- **Age-Scaled Scaffolding:** LKG–Class 1 rely heavily on visuals, tap/drag, and Read Aloud; Classes 2–3 mix visuals with short Indian-context stories; Classes 4–5 add multi-step reasoning.
- **Parent Proof via ProgressService:** Every game logs grade, topic, attempts, and revealed state to `ProgressService` so `/parents` reflects real learning progress while kids stay focused on play.

## Phase 2: High-Engagement Everyday & Logic Games (Frozen MVP)
**Status:** Phase 2 is frozen for feature scope. All three modules below are playable, lazy-loaded routes. Each JSON pack contains five validated sample challenges for every grade from LKG through Class 5. `ContentService` loads the packs with runtime validation, in-memory caching, and retryable error handling. The Home Dashboard has active cards for all three; the `/math` hub links to Shopkeeper Cash and Clock & Time Master, and `/logic` links to Pattern & Logic Train. These hub actions carry the selected grade. Completion, attempts, answer reveals, and earned stars are logged by grade and topic to `ProgressService` and shown on `/parents`.

**Verification:** The Phase 2 freeze pass completed with `npx ng test --watch=false` (30 files, 182 tests), `npx ng build`, and `npx playwright test` (35 passed). The browser suite includes module flows, Home/Hub navigation, grade deep links, retry/reveal/reset behavior, Parents activity, 375px overflow, and AXE checks on all three Phase 2 routes. The Playwright suite is a local freeze check; CI runs unit tests and build but does not install browsers or run Playwright.

1. **Shopkeeper Cash (`/shopkeeper`):** Uses Indian coin/note denominations (`₹1`, `₹2`, `₹5`, `₹10`, `₹20`, `₹50`, `₹100`) and a counter tray. LKG–Class 1 challenges ask learners to pay an exact amount; Classes 2–4 practise change; Class 5 practises multi-item bills, discounts, or budgets. The tray supports adding, removing, and clearing denominations. Rounds are untimed and provide spoiler-free hints, optional answer reveals for zero stars, and one-line explanations.
2. **Clock & Time Master (`/clock-master`):** Uses an interactive SVG analog clock with accessible hand step controls. Content progresses from LKG time-of-day scenes through UKG o’clock, Class 1 half-past, Class 2 quarter-past/to, Class 3 five-minute reading, Class 4 elapsed train/bus time, and Class 5 12/24-hour schedules. Rounds are untimed and use the shared retry, reveal, and explanation flow.
3. **Pattern & Logic Train (`/pattern-train`):** Learners complete a visual carriage sequence by choosing the missing carriage. Content covers LKG AB color/shape patterns, UKG ABB/ABC patterns, Class 1 skip counting, Class 2 odd/even and missing numbers, Class 3 growing patterns, Class 4 alternating number rules, and Class 5 multi-rule number and angle turns. Wrong answers highlight the known carriages without exposing the answer; the shared retry/reveal flow supplies the explanation.

### Phase 2 known gaps

- **Sample bank size:** Each grade currently has five challenges, meeting the 5–8 challenge round requirement but remaining a sample bank rather than broad curriculum coverage. Pack expansion is future content work and does not change this frozen feature scope.
- **Direct manipulation:** The clock uses accessible step buttons to move its SVG hands, and Pattern Train uses tap/click carriage choices. Pointer dragging and drag-and-drop are not implemented. Shopkeeper uses direct tap/click selection in its tray.
- **Automated browser checks:** Playwright, mobile overflow, and AXE passed locally for this freeze. GitHub Actions does not run browser tests, so those checks are not continuous CI gates.

---

## Phase 3: Language, Visual Math & Smart Progression (Frozen MVP)
**Goal:** Round out subjects and add true IXL-style mastery feel.

**Status:** Phase 3 is frozen for feature scope. `/word-builder`, `/fractions`, and `/rewards` are lazy-loaded routes. Word Builder and Fractions load their validated five-challenge-per-grade JSON packs through `ContentService`; Rewards derives meters, badges, and summaries from persisted `ProgressService` telemetry. Home links to all three activities; `/english` links to Word Builder and `/math` links to Fractions. Word Builder, Fractions, and Rewards data is included in `/parents` module telemetry.

**Verification:** The local Phase 3 pass completed with `npx ng test --watch=false` (35 files, 214 tests), `npx ng build`, and `npx playwright test` (39 passed). The Playwright suite covers Phase 3 game flows, grade/card state resets, zero-star answer reveals, Parents telemetry, 375px overflow, and AXE checks for `/word-builder`, `/fractions`, and `/rewards`. GitHub Actions does not run browser tests, so Playwright remains a local freeze check.

1. **Expanded Word & Spelling Builder (`/word-builder`)**
   - Uses a deterministic shuffled tile bank with letter-to-picture, CVC words, blends/opposites, plurals/synonyms, parts of speech, idioms, and jumbled sentences. Runtime tile ordering avoids presenting the answer sequence first where the answer has three or more tiles.
2. **Fractions (`/fractions`)**
   - Visual interactive SVG themes (roti, pizza, grids, groups) where kids tap equal parts to match, compare, add, and build equivalent fractions (`1/2`, `1/4`, `3/4`). The `visualTheme` field keeps park-area, building-floor, and student-group themes compatible with the same route and component.
3. **Smart Mastery Meter & Badge Shelf (`/rewards`)**
   - Read-only per-module 0–100 SmartScore derived from first-try accuracy (60%), completions per attempt (25%), and unrevealed attempts (15%); empty modules show no activity and a zero score.
   - CSS-only earned/locked badges for *Biscuit Counter*, *Sudoku Ninja*, *Science Detective*, *Word Wizard*, *Fraction Explorer*, *Time Keeper*, *Pattern Pro*, *50-Star Explorer*, and *100-Star Champion*. Module badges unlock at five completions; star badges unlock at 50 and 100 stars. States derive from existing persisted telemetry and stars.
   - A compact parent summary shows total questions attempted, overall first-try accuracy, and the weakest recorded topic, with a clear empty state.

### Phase 3 known gaps

- **Sample-bank breadth:** Word Builder and Fractions currently have five challenges per grade. The packs meet the round-size requirement but do not provide broad IXL-style curriculum coverage; content expansion can continue after the feature freeze.
- **Continuous browser checks:** Playwright, 375px overflow, and AXE checks passed locally for the three Phase 3 routes. GitHub Actions runs unit tests and build but does not install browsers or run Playwright.

### Arcade & Quick-Play Backlog
- Reuse existing `public/assets/content/*.json` packs for arcade-style learning modes: **Balance Animals** (equality/weights/ratios), **Jump Frogs** (sequence/category lily-pad hopping), **Car Race** (answer-to-boost), and **Bird Fly** (ring/gate selector).
- Optional future **same-device 2-player mode** (left/right split on tablet/desktop) for sibling or parent-kid play.
