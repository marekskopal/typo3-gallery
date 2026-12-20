<?php

declare(strict_types=1);

use TYPO3\CMS\Core\Utility\ExtensionManagementUtility;
use TYPO3\CMS\Extbase\Utility\ExtensionUtility;

defined('TYPO3') or die;

$pluginSignature = ExtensionUtility::registerPlugin(
    'MsGallery',
    'Gallery',
    'LLL:EXT:ms_gallery/Resources/Private/Language/locallang_db.xlf:plugin.gallery.title',
    'ms-gallery-plugin',
    'plugins',
    'LLL:EXT:ms_gallery/Resources/Private/Language/locallang_db.xlf:plugin.gallery.description',
    'FILE:EXT:ms_gallery/Configuration/FlexForms/Gallery.xml',
);

ExtensionManagementUtility::addToAllTCAtypes('tt_content', 'pages, recursive', $pluginSignature, 'after:pi_flexform');
