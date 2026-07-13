# devkit

Shared build tooling for my static Astro sites. Consumed as a pinned git
dependency; the lockfile freezes the exact commit until a project runs
`pnpm update`.

## Tools

### build-stats

Build size report with optional budget enforcement. Categorizes `dist/` into
html / css / js / fonts / images / videos, reports gzip sizes for text
categories and raw sizes for media (media is already compressed; gzipping it
is slow and misleading), and fails the build when a budgeted category exceeds
its limit.

```
build-stats                 # report; enforce budgets if size-budgets.json exists
build-stats --no-check      # report only, never fail
build-stats --dist=out      # non-default output directory
build-stats --budgets=path  # non-default budget file
```

### Shared git hooks (lefthook)

`lefthook/base.yml` defines the standard hooks: pre-commit (eslint --fix +
prettier --write on staged files), commit-msg (commitlint), and a pre-push
gate that runs `pnpm verify` on main only. Consumers keep a stub:

```yaml
# lefthook.yml
extends:
  - node_modules/@sixra/devkit/lefthook/base.yml
```

Per-repo behavior lives in each repo's `verify` package script, not here.

### Shared lint/format configs

```js
// eslint.config.js
import { defineConfig } from 'eslint/config';
import base from '@sixra/devkit/eslint';

export default defineConfig([...base /* , repo-local blocks */]);
```

```js
// prettier.config.mjs
import base from '@sixra/devkit/prettier';

export default { ...base, plugins: [...], importOrder: [...] };
```

A project that needs its own Prettier `overrides` must concatenate rather
than replace, or the base's `*.astro` parser override is lost:

```js
export default { ...base, overrides: [...base.overrides, myOverride] };
```

The ESLint base needs these installed in the consumer (declared as peer
dependencies): `eslint`, `@eslint/js`, `typescript-eslint`,
`eslint-plugin-astro`, `globals`.

## Consuming in a project

```jsonc
// package.json
"devDependencies": {
  "@sixra/devkit": "github:sixra/devkit#main"
},
"scripts": {
  "build": "astro build && build-stats"
}
```

Add a `size-budgets.json` in the repo root (all values in KB; text categories
are budgeted on gzip size, media on raw size; `total` works in either table):

```json
{
  "gzipKB": { "html": 70, "css": 25, "js": 10 },
  "rawKB": { "images": 800 }
}
```

Omit the file to get a report with no enforcement. Raise a budget only when
the growth is deliberate — never to silence a failing build.

## New project checklist (~10 minutes)

Assumes the standard shape: Astro, pnpm, Cloudflare Pages, `main` deploys.

1. Install devkit and the tooling it plugs into:

   ```
   pnpm add -D github:sixra/devkit#main \
     eslint @eslint/js typescript-eslint eslint-plugin-astro globals \
     prettier prettier-plugin-astro @ianvs/prettier-plugin-sort-imports \
     lefthook @commitlint/cli @commitlint/config-conventional
   ```

2. Drop in the stubs:
   - `lefthook.yml`: `extends: [node_modules/@sixra/devkit/lefthook/base.yml]`
   - `eslint.config.js`: `import base from '@sixra/devkit/eslint'` + spread into `defineConfig`
   - `prettier.config.mjs`: spread `@sixra/devkit/prettier`, add plugins + importOrder
   - `commitlint.config.js`: `export default { extends: ['@commitlint/config-conventional'] };`

3. Wire `package.json`:
   - `"prepare": "lefthook install"`
   - `"verify"`: whatever must pass before a push to main (at minimum `pnpm build`)
   - append `build-stats` to the build script
   - `"pnpm": { "ignoredBuiltDependencies": ["lefthook"] }`

4. After the first build, create `size-budgets.json` from the reported numbers plus headroom.

## Script name contract

`package.json` scripts cannot be inherited from a package, so consistency is
convention. Every consumer uses these names (the lefthook pre-push gate
depends on `verify`):

| Script         | Meaning                                                      |
| -------------- | ------------------------------------------------------------ |
| `verify`       | Everything that must pass before a push to main deploys      |
| `build`        | `astro check && astro build && build-stats` (budget gate)    |
| `test`         | One-shot unit tests (`vitest run`); `test:watch` for watch   |
| `lint`         | `eslint .` (check only)                                      |
| `lint:fix`     | `eslint . --fix`                                             |
| `fix`          | `eslint . --fix && prettier --write .`                       |
| `format`       | `prettier --write .`; `format:check` for check only          |
| `type-check`   | `astro check`                                                |
| `analyze`      | `build-stats --no-check` (report without budget enforcement) |
| `prepare`      | `lefthook install`                                           |

Repo-specific extras (e2e suites, clean/restart helpers) are fine; the names
above must not be repurposed.

## Updating consumers

`main` is always shippable; experiments live on branches.

The rollout order matters — a consumer pushed with a stale lockfile deploys
the OLD devkit (this has broken deploys before):

1. Push devkit.
2. In each consumer: `pnpm update @sixra/devkit`.
3. Commit the lockfile change in the consumer, then push it.

The lockfile pins the resolved commit, so deploys are reproducible and a bad
push here breaks nothing until a consumer explicitly updates.
