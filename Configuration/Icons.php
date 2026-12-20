<?php

declare(strict_types=1);

use TYPO3\CMS\Core\Imaging\IconProvider\SvgIconProvider;

return [
    'ms-gallery-plugin' => [
        'provider' => SvgIconProvider::class,
        'source' => 'EXT:ms_gallery/Resources/Public/Icons/Extension.svg',
    ],
    'ms-gallery-album' => [
        'provider' => SvgIconProvider::class,
        'source' => 'EXT:ms_gallery/Resources/Public/Icons/tx_msgallery_domain_model_album.svg',
    ],
];
