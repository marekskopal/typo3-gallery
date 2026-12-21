# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/), and this project adheres to [Semantic Versioning](https://semver.org/).

## [1.0.1] - 2026-12-21

### Fixed
- The extension manager's *Composer Support of Extensions* no longer reports "Extension Title missing": the
  `ext_emconf.php` description now matches the `composer.json` description, which TYPO3 checks to be exactly
  "<title> - <description>". A unit test keeps both files in step.

## [1.0.0] - 2026-12-21

### Added
- First public release, replacing the gallery extension of the asl-brno site package. Existing album records,
  `msgallery_gallery` content elements and their plugin options keep working.
- **ms-lightbox**, a dependency-free lightbox replacing jQuery and lightGallery 1.10: slide transition, swipe and
  mouse drag, keyboard and mouse wheel navigation, captions, counter, download, thumbnail strip (hidden by
  default), zoom with buttons, double click, pinch and actual size, fullscreen, slideshow with progress bar,
  rotate and flip, URL hash deep links with back-button support. Accessible dialog with focus trap, focus
  restore, inert page and reduced-motion support; English, Czech and German labels.
- Album slugs with a route enhancer in the site set, and the upgrade wizard `msGalleryAlbumSlug` to fill them.
- Site set `marekskopal/typo3-gallery` with settings for image sizes and lightbox options, and the site set
  `marekskopal/typo3-gallery-news` for the lightbox on EXT:news detail images, also available as a static
  template for sites that include EXT:news through a TypoScript record.
- Album records support start/end time and frontend user groups.

### Changed
- Requires TYPO3 14.3 and PHP 8.3.
- Scripts and styles are only loaded on pages with a gallery.
- The lightbox shows a processed image (1920×1080 max.) instead of the original; the download button links the original.
- The "Show album" plugin option selects an album record (it used to offer pages) and now actually shows it.

### Fixed
- Album pages work again on TYPO3 13/14 (the controller relied on removed `@inject` annotations).
- Album descriptions are rendered (typo in the template).
- An unknown album answers with the 404 page instead of an exception.
