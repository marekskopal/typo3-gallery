# Gallery for TYPO3

[![CI](https://github.com/marekskopal/typo3-gallery/actions/workflows/ci.yml/badge.svg)](https://github.com/marekskopal/typo3-gallery/actions/workflows/ci.yml)
[![Integration Tests](https://github.com/marekskopal/typo3-gallery/actions/workflows/integration.yml/badge.svg)](https://github.com/marekskopal/typo3-gallery/actions/workflows/integration.yml)

TYPO3 extension (`ms_gallery`) for photo albums: an album record with a title, a rich text description
and images, a frontend plugin that lists the albums and shows one, and **ms-lightbox**, a lightbox
written in plain JavaScript with no dependencies.

- Album list with covers, album detail with a thumbnail grid
- Album URLs from a slug (`/summer-trip`), route enhancer included in the site set
- Lightbox: slide transition, swipe and mouse drag, keyboard, mouse wheel, captions, counter, download,
  thumbnail strip, zoom (buttons, double click, pinch, actual size), fullscreen, slideshow,
  rotate and flip, deep links in the URL hash (back button closes the lightbox)
- Accessible dialog: focus trap, focus restored on close, labelled controls, page behind it inert,
  honours `prefers-reduced-motion`; English, Czech and German labels
- Optional lightbox for the images of [EXT:news](https://extensions.typo3.org/extension/news)

## Requirements

- TYPO3 14.3
- PHP 8.3 or newer

## Installation

```bash
composer require marekskopal/typo3-gallery
```

Add the site set **Gallery** (`marekskopal/typo3-gallery`) to your site, in the backend module
*Site Management > Sites* or in `config/sites/<site>/config.yaml`:

```yaml
dependencies:
  - marekskopal/typo3-gallery
```

Create album records in a folder, add the content element **Gallery** to a page and select that folder as
*Record Storage Page* (or set the site setting `msgallery.storagePid`).

### Upgrading from the old site package version

The table `tx_msgallery_domain_model_album`, the content type `msgallery_gallery` and the plugin
options are unchanged, so existing records and content elements keep working. Then:

1. Run *Admin Tools > Upgrade > Upgrade Wizard* → **Gallery: fill album URL segments** (or
   `vendor/bin/typo3 upgrade:run msGalleryAlbumSlug`) to give existing albums a slug.
2. Remove the jQuery/lightGallery includes and the `initialize.js` of the old version.
3. Replace the classes `lightgallery-gallery` / `lightgallery` in your own templates with the markup below.

## Plugin options

| Option | Description |
|---|---|
| Show album | Show this album instead of the album list. |
| Sort by | Manual order, ID, title or creation date (album list). |
| Sort direction | Ascending or descending. |

An unknown or hidden album answers with the site's 404 page.

## Site settings

All settings are in the category *Gallery* of the site settings editor.

| Setting | Default | |
|---|---|---|
| `msgallery.storagePid` | – | Default storage page of albums |
| `msgallery.images.listWidth` / `listHeight` | `400c` / `300c` | Album cover in the list |
| `msgallery.images.thumbnailWidth` / `thumbnailHeight` | `360` / `450c` | Thumbnails of an album |
| `msgallery.images.lightboxWidth` / `lightboxHeight` | `1920m` / `1080m` | Image shown in the lightbox |
| `msgallery.lightbox.speed` | `400` | Slide transition (ms) |
| `msgallery.lightbox.loop` | `true` | Loop from the last image to the first |
| `msgallery.lightbox.counter` | `true` | Image counter |
| `msgallery.lightbox.download` | `true` | Download button (original file) |
| `msgallery.lightbox.thumbnails` | `true` | Thumbnail strip |
| `msgallery.lightbox.thumbnailsVisible` | `false` | Thumbnail strip open when the lightbox opens |
| `msgallery.lightbox.zoom` | `true` | Zoom |
| `msgallery.lightbox.fullscreen` | `true` | Fullscreen button |
| `msgallery.lightbox.autoplay` | `true` | Slideshow button |
| `msgallery.lightbox.autoplayInterval` | `5000` | Slideshow interval (ms) |
| `msgallery.lightbox.rotate` | `true` | Rotate and flip buttons |
| `msgallery.lightbox.hash` | `true` | Open image in the URL hash |
| `msgallery.lightbox.mousewheel` | `true` | Mouse wheel changes the image |
| `msgallery.lightbox.hideBarsDelay` | `6000` | Hide the toolbars after inactivity (ms, `0` = never) |

Templates can be overridden as usual with `plugin.tx_msgallery.view.templateRootPaths.10` etc.

## News integration

Add the site set **Gallery lightbox for news** (`marekskopal/typo3-gallery-news`). It turns on the
lightbox option of the news detail images, loads the script and its CSS on every page and passes the
lightbox site settings to it. The news images are grouped into one gallery; to group them by a
container instead, add `data-ms-lightbox` to the wrapper in your `Detail/MediaContainer.html`.

If your site includes the TypoScript of EXT:news through a TypoScript record (*Includes* of the
template) rather than a site set, the site set would load before it and EXT:news would reset the
lightbox class. Then keep the site set **Gallery** as a site dependency (for its settings) and add the
static template **Gallery lightbox for news (after EXT:news)** to the record, after the news template.

## ms-lightbox

The script (`Resources/Public/JavaScript/ms-lightbox.js`, about 14 kB gzipped) and its stylesheet
(`Resources/Public/Css/ms-lightbox.css`) work without TYPO3, too. They support current versions of
Chrome, Edge, Firefox and Safari.

```html
<link rel="stylesheet" href="ms-lightbox.css">
<div data-ms-lightbox='{"thumbnailsVisible": true}' data-ms-lightbox-id="holiday">
    <a href="large-1.jpg" data-ms-lightbox-item title="Caption"><img src="thumb-1.jpg" alt=""></a>
    <a href="large-2.jpg" data-ms-lightbox-item data-download-url="original-2.jpg"><img src="thumb-2.jpg" alt=""></a>
</div>
<script src="ms-lightbox.js" defer></script>
```

- Containers with `data-ms-lightbox` are initialised on `DOMContentLoaded`; the attribute holds JSON options.
- Links with `data-ms-lightbox-item` or the class `ms-lightbox-item` outside a container are grouped by
  `data-ms-lightbox-group` or `rel`.
- Per item: `href` (or `data-src`) is the large image, `data-thumb` or the inner `img` the thumbnail,
  `data-caption`, `title` or the image `alt` the caption (always shown as text), `data-download-url`
  the download.
- Defaults for all galleries can come from `<script type="application/json" data-ms-lightbox-defaults>`.

Options (besides the ones of the site settings): `selector`, `galleryId`, `closable` (click beside the
image closes), `escKey`, `keyboard`, `swipeThreshold` (px), `preload` (images on each side),
`maxZoom`, `labels` (object overriding the button labels).

```js
const gallery = MsLightbox.init(element, { loop: false });
gallery.open(2);
MsLightbox.getActive()?.next();
element.addEventListener('ms-lightbox:change', (event) => console.log(event.detail.index));
gallery.destroy();
```

Events `ms-lightbox:open`, `ms-lightbox:change` and `ms-lightbox:close` bubble from the container (or the
first link) with `detail: { gallery, index, item }`. Keyboard: arrows, Home, End, `+`, `-`, Esc.

Styling: override the custom properties on `.msl` (`--msl-accent`, `--msl-backdrop`, `--msl-thumbs-height`, …).

## Development

```bash
composer install
vendor/bin/phpstan analyse
vendor/bin/phpcs
vendor/bin/phpunit

npm install
npm run lint
npm test                        # unit tests (vitest + happy-dom)
npx playwright install
npm run test:e2e                # Chromium, Firefox, WebKit and a mobile viewport
```

Integration test against a throwaway TYPO3 project on SQLite (needs `sqlite3` and ImageMagick or GraphicsMagick):

```bash
TYPO3_PROJECT_PATH=/tmp/typo3-gallery-it Tests/Integration/setup-typo3.sh
php -S 127.0.0.1:8765 -t /tmp/typo3-gallery-it/public /tmp/typo3-gallery-it/router.php &
Tests/Integration/run-tests.sh
TYPO3_BASE_URL=http://127.0.0.1:8765 npx playwright test typo3.spec --project=chromium
```

## License

GPL-2.0-or-later
