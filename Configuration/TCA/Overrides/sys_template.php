<?php

declare(strict_types=1);

use TYPO3\CMS\Core\Utility\ExtensionManagementUtility;

defined('TYPO3') or die;

// For sites that include EXT:news through a TypoScript record: include this after EXT:news.
// The site still needs the site set "marekskopal/typo3-gallery" for its settings.
ExtensionManagementUtility::addStaticFile('ms_gallery', 'Configuration/Sets/MsGalleryNews', 'Gallery lightbox for news (after EXT:news)');
