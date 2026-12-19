# KidsLearnPlay

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.2.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
npx playwright test
```

Install the Playwright browser binaries locally with `npx playwright install` before running the tests.

## Phase 1 status and CI

Phase 1 is frozen for feature work. Its sample question bank is incomplete; curriculum content expansion can continue without blocking Phase 2. Pull requests and pushes to `main` run `npm ci`, `ng test --watch=false`, and `ng build` in GitHub Actions. CI uploads the build output and any available test or Playwright reports. Playwright is not run in CI yet because the workflow does not install Chromium/browser binaries; run it locally with the command above.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
