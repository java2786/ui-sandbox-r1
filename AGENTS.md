You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

## TypeScript Best Practices
- Use strict type checking.
- Prefer type inference when the type is obvious.
- Avoid the `any` type; use `unknown` when type is uncertain.
- Never hardcode ordinal suffixes (`${n}th`, `{{ n }}th`); always use `formatOrdinal()` from `src/app/core/format-ordinal.ts`.

## Angular Best Practices
- Always use standalone components over NgModules.
- Must NOT set `standalone: true` inside Angular decorators (default in Angular v20+).
- Do NOT set `changeDetection: ChangeDetectionStrategy.OnPush` explicitly (default in Angular v22+).
- Use signals for state management.
- Implement lazy loading for feature routes.
- Do NOT use `@HostBinding` or `@HostListener`; use the `host` object in `@Component` or `@Directive` instead.
- Use `NgOptimizedImage` for static images (except inline base64 images).

## Components & Templates
- Keep components small and focused on a single responsibility; put game/domain logic in services.
- Use `input()`, `output()`, and `model()` instead of input/output decorators.
- Use `computed()` for derived state and `linkedSignal()` for state synchronized across reactive sources.
- Prefer inline templates for small components; use paths relative to the component TS file for external templates/styles.
- Prefer Signal Forms (`@angular/forms/signals`) for form inputs when needed, or Reactive forms otherwise.
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`.
- Do NOT use `ngClass` or `ngStyle`; use `class` and `style` bindings.
- Do NOT import `CommonModule`; import only specific pipes/directives needed (such as `AsyncPipe` or `DatePipe`).
- Keep templates simple and avoid complex expressions in templates.
- Avoid direct `new Date()` calls inside components/pure logic; isolate time/date handling in a helper or service for clean testing.

## State Management & Services
- Store static curriculum/game content in public/assets/content/*.json loaded via ContentService; never hardcode large question banks inside components or services.
- Use signals for local component state and `computed()` for derived state.
- Keep state transformations pure and predictable; use `set` or `update` (never `mutate`).
- Design services around a single responsibility.
- Prefer `@Service()` over `@Injectable({ providedIn: 'root' })` for new singleton services (Angular v22+).
- Use `inject()` instead of constructor injection.

## Testing & Phase Freezes
- Add Vitest unit tests alongside the feature they cover. Use pure TDD for core math and logic invariants.
- Run Playwright end-to-end flows, 375px horizontal-overflow checks, and AXE accessibility checks at phase freezes.
- Prefer role/label or `data-*` selectors over positional `.first()`/`.nth()` assumptions in E2E tests, and verify against JSON content packs.
- GitHub Actions must use Node 24-compatible action majors; do not pin Node 20-era action majors.
- Clear feedback, reveal, and active-attempt state immediately on card, round, or grade transitions.

## Accessibility & MVP Scope
- All interactive games must use `RetryFeedback` for wrong-answer feedback so final answers stay hidden until the learner clicks 'Show answer'.
- Follow WCAG AA minimums (clear contrast, accessible labels/ARIA attributes, keyboard/focus friendliness) and keep UI clear of AXE violations.
- Use SCSS for styling with shared variables/custom properties, large touch-friendly buttons, and mobile-first layouts.
- Persist MVP progress (stars, streak, selected grade) in `localStorage` with no backend or authentication yet.
- Write unit tests for core game/scoring/validation services, and ask before installing extra npm packages.
