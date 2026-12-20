# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

TYPO3 v14 extension `ms_gallery` (composer `marekskopal/typo3-gallery`, namespace `MarekSkopal\MsGallery`):
photo album records, an Extbase plugin (CType `msgallery_gallery`, actions `list` and `show`) and **ms-lightbox**,
a dependency-free lightbox in plain JavaScript. It replaces an old extension that used jQuery + lightGallery 1.10;
the lightbox reimplements exactly the lightGallery features that site used (see README) and nothing else
(no video, iframe, pager, comments, share, other transitions).

Table, CType and FlexForm keys are kept from the old extension for a drop-in upgrade: do not rename them.

## Commands

```bash
vendor/bin/phpstan analyse   # level max, bleeding edge
vendor/bin/phpcs             # Slevomat-based ruleset.xml; vendor/bin/phpcbf fixes
vendor/bin/phpunit           # Tests/Unit

npm run lint                 # eslint
npm test                     # vitest + happy-dom, Tests/JavaScript/Unit
npm run test:e2e             # Playwright, Tests/JavaScript/E2E against Tests/JavaScript/Fixtures/index.html

# TYPO3 integration (SQLite): build, serve, check
TYPO3_PROJECT_PATH=/tmp/t3 Tests/Integration/setup-typo3.sh   # GFX_PROCESSOR=GraphicsMagick GFX_PROCESSOR_PATH=/opt/homebrew/bin/ on macOS
php -S 127.0.0.1:8765 -t /tmp/t3/public /tmp/t3/router.php &
Tests/Integration/run-tests.sh
TYPO3_BASE_URL=http://127.0.0.1:8765 npx playwright test typo3.spec --project=chromium
```

## Architecture

- `Classes/Controller/AlbumController.php`: `list` forwards to `show` when the FlexForm sets `showAlbumUid`;
  `show` without an album forwards to `list`. Unknown albums → 404 via `mvc.showPageNotFoundIfTargetNotFoundException`.
- Sorting from the FlexForm goes through the `SortField` / `SortDirection` enums (whitelist), never raw into the query.
- `Service/LightboxOptionsFactory`: TypoScript `settings.lightbox` → typed options, rendered as JSON in
  `data-ms-lightbox` on the album grid. Unknown keys are dropped.
- `Upgrades/AlbumSlugUpgradeWizard`: fills empty slugs (unique in site).
- `Configuration/Sets/MsGallery`: settings definitions, TypoScript, `route-enhancers.yaml` (TYPO3 v14 sets can
  ship route enhancers). `Configuration/Sets/MsGalleryNews`: lightbox for EXT:news detail images, loads assets
  globally and passes defaults via `<script type="application/json" data-ms-lightbox-defaults>`.
- Assets are added from the templates with `f:asset.*` so they only load where a gallery is rendered.
- DB columns are generated from TCA; `ext_tables.sql` only holds the slug index.

### ms-lightbox (`Resources/Public/JavaScript/ms-lightbox.js`)

One classic script (no modules, no build step: TYPO3 only cache-busts the entry file), IIFE exposing
`window.MsLightbox`. `Gallery` binds links (container `[data-ms-lightbox]` or loose links grouped by rel) and
`Lightbox` is one open viewer that builds its DOM on open and removes it on close. Options are coerced to the type
of their default in `DEFAULTS`, so TypoScript strings like `"1"`/`"0"` work. Captions are set with `textContent`
and URLs pass `safeUrl()` (http/https/blob/data:image only) — keep it that way. Styles in
`Resources/Public/Css/ms-lightbox.css`, all classes prefixed `msl-`, themable through custom properties.

## Conventions

- PHP 8.3 syntax, strict types, constructor injection, final readonly where possible.
- Every user-facing string in XLF (en + cs); lightbox labels live in the `LABELS` table of the script (en, cs, de).
- Update `CHANGELOG.md` with every change; bump the version in `ext_emconf.php` and `composer.json`
  (`extra.typo3/cms.version`) for a release — `ter.yml` refuses a tag that does not match `ext_emconf.php`.
