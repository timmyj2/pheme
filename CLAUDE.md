# Working on Pheme

Local web app on top of GitHub Copilot CLI. Server in `packages/server`, React UI in `packages/ui`, built to one file `dist/pheme.mjs`. Read `README.md` first, then `PROGRESS.md` and `docs/NEXT.md`.

## Keeping docs current (do this on every change, same PR)

The owner wants the README, versions and screenshots to always match the code. After any change that a user could notice (UI, features, commands, options, limits), before you finish:

1. **Version.** Bump it everywhere with one number, using semver while pre-1.0: patch (`0.4.1`) for fixes, minor (`0.5.0`) for new features or visible UI changes. Places: `package.json`, `packages/server/package.json`, `packages/ui/package.json`, `package-lock.json` (root and the two `packages/*` entries), `const VERSION` in `packages/server/src/main.ts`, and `appVersion` in `packages/ui/test/backup-ui.test.tsx`. Pure docs, test or CI changes need no bump.
2. **README.** Update `README.md`: the zip name `pheme-vX.Y.Z.zip` and folder name in the setup steps, the "What it does" list, the Develop commands, and any wording that names a button, page or shortcut you changed. Never describe something the app no longer does. Real UI labels only (check `packages/ui/src`).
3. **Screenshots.** If the UI changed, run `npm run screenshots` (set `PW_EXECUTABLE_PATH=/opt/pw-browsers/chromium` in the cloud sandbox, or `PW_CHANNEL=chrome` on a laptop). It builds, runs the visual harness in fake mode and rewrites `docs/screenshot.png` and `docs/screenshots/*.png`. Look at the images before committing. Add a new state to `e2e/visual.spec.ts` and `scripts/screenshots.mjs` for a new page or panel, and a row in the README Screenshots table. Demo data only; never capture real chats.
4. **Progress.** Add a dated entry to `PROGRESS.md` that mentions `vX.Y.Z` (what changed, what was verified, what was not). Update `docs/NEXT.md` if the queue changed and add a line to `docs/DECISIONS.md` for any decision.
5. **Check.** `npm run check:docs` fails if versions disagree, the README names the wrong zip, a README image is missing, or `PROGRESS.md` has no entry for the current version. `npm run verify` runs it first, and CI runs it too.

Do not create git tags or releases yourself. After the PR merges, the owner pushes a `vX.Y.Z` tag; `.github/workflows/release.yml` builds and publishes the zip, and refuses if the tag differs from `package.json`.

## Checks before pushing

`npm run verify` (add `-- --e2e` for browser tests). Individually: `npm run lint && npm run typecheck && npm test`, then `npm run build && npm run smoke`.

## Rules

- Fake mode only (`--fake`) unless the owner asks for a real Copilot run; real runs cost the owner's quota.
- Never put app data in the repo (it lives in `~/.pheme`). Never commit secrets.
- No emoji icons in the UI (a test enforces it); use the icon set in `packages/ui/src/lib/icons.ts`.
- Branch work goes through a pull request, not straight to `main`.
