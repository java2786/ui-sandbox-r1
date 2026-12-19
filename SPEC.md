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

## Phase 1: Core MVP (Build & Verify First — ~4–5 Hours)
**Goal:** Playable end-to-end demo with the Home Dashboard, Progress System, three flagship games, and the active English sample curriculum for all 7 grade levels (`LKG`–`Class 5`). The separate expanded Word & Spelling Builder remains in Phase 3.

1. **Home Dashboard (`/`)**
   - Header showing live `Stars`, `Streak`, and `Reset Progress` (with confirm dialog).
   - Grade selector pills: `LKG`, `UKG`, `Class 1`, `Class 2`, `Class 3`, `Class 4`, `Class 5`.
   - Grid of game cards:
     - Phase 1 games are **Active** and clickable.
     - Phase 2 & 3 games appear as sleek **"Coming Soon"** locked preview cards (no broken routes).
2. **Word Problem Game (`/math-quest`)**
   - Dynamic template-based generator scaled by `selectedGrade`:
     - LKG/UKG: Counting/sharing apples, birds, pencils.
     - Classes 1–3: Indian rupee shopping (`₹`), pocket money, cricket runs.
     - Classes 4–5: Unit price division (e.g., *Ram buys ₹60 of biscuits at ₹12 each*), double/ratio puzzles (e.g., *birds on two trees totaling 30*), and simple fraction/time stories.
   - Wrong answer MUST show a **visual hint + step-by-step explanation** before moving to the next question.
   - Right answer awards up to +10 stars (1st-try base, tiered by attempts) and increases streak.
   - Unit tests verifying every template yields exact integer answers with zero negative/decimal bugs.
3. **Mini Sudoku (`/sudoku`)**
   - Scales by `selectedGrade`: `3×3` (LKG), `4×4` (UKG–Class 3), `6×6` (Class 4–5).
   - Manual grid size toggle also available.
   - Large clickable cells + on-screen number pad (touch-friendly).
   - Live conflict highlighting (row, column, box), `Hint`, `Check`, and `New Puzzle` buttons.
   - Awards up to +20 stars on completion (1st-try base, tiered by attempts).
   - Unit tests for conflict detection and win validation.
4. **Science Sorter (`/science-lab`)**
   - Bucket-sorting cards filtered by `selectedGrade`:
     - LKG/UKG: Living vs. Non-Living (simple everyday objects & animals).
     - Classes 1–2: Healthy vs. Junk Food & Living vs. Non-Living.
     - Classes 3–5: Solid, Liquid, or Gas & Plant Parts.
   - Instant feedback with a 1-line **"Why?"** explanation for every card.
   - Awards up to +15 stars per completed round (1st-try base, tiered by attempts).
5. **Phase 1 Exit Criteria (Must Pass Before Phase 2)**
   - `ng test` passes with zero failures.
   - `ng build` passes with zero errors.
   - All three flagship games and the English hub and practice work smoothly on desktop and 375px mobile width.

---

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