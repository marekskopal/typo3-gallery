<?php

declare(strict_types=1);

use MarekSkopal\MsGallery\Controller\AlbumController;
use TYPO3\CMS\Extbase\Utility\ExtensionUtility;

defined('TYPO3') or die;

ExtensionUtility::configurePlugin('MsGallery', 'Gallery', [AlbumController::class => 'list, show']);
