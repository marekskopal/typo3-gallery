<?php

declare(strict_types=1);

$EM_CONF[$_EXTKEY] = [
    'title' => 'Gallery',
    'description' => 'Photo albums with a dependency-free lightbox for TYPO3 CMS',
    'category' => 'plugin',
    'author' => 'Marek Skopal',
    'author_email' => 'skopal.marek@gmail.com',
    'state' => 'stable',
    'version' => '1.0.1',
    'constraints' => [
        'depends' => [
            'typo3' => '14.3.0-14.4.99',
        ],
        'conflicts' => [],
        'suggests' => [],
    ],
];
