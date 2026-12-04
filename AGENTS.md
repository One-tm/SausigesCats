# AGENTS.md

- Start with `README.md` and `docs/ARCHITECTURE.md`.
- Before editing, read `docs/DEVELOPMENT.md`, `docs/MEMORY.md`, and `docs/HANDOFF.md`, then inspect Git status and relevant diffs. Verify inherited notes against the workspace.
- Keep source dependency-free and usable under local HTTP; do not require accounts, CDN assets, or network access at runtime.
- Preserve Russian player-facing copy, keyboard alternatives, local two-player support, and the original files in `img/`.
- Keep input, DOM, and audio outside `src/engine.js`. Add focused deterministic tests for mechanics changes.
- Run `npm test` and `npm run build` before handoff. For UI changes, run the optional browser check and update relevant screenshots.
- Do not edit `dist/index.html` directly. Regenerate it after merging source changes.
- Preserve unrelated changes. Do not commit, create another branch, or push without explicit user authorization.
- Before handing off, update `docs/HANDOFF.md` with the current state, checks actually run, blockers, and the next concrete action. Record newly verified reusable knowledge separately in `docs/MEMORY.md`.
