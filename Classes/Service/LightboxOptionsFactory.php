<?php

declare(strict_types=1);

namespace MarekSkopal\MsGallery\Service;

use const FILTER_VALIDATE_BOOLEAN;

/**
 * Turns the "lightbox" TypoScript settings into the typed options of the ms-lightbox script.
 * Unknown keys are dropped so nothing from TypoScript ends up in the markup unchecked.
 */
final class LightboxOptionsFactory
{
    private const array BOOLEAN_OPTIONS = [
        'loop',
        'counter',
        'download',
        'thumbnails',
        'thumbnailsVisible',
        'zoom',
        'fullscreen',
        'autoplay',
        'rotate',
        'hash',
        'mousewheel',
    ];

    private const array INTEGER_OPTIONS = [
        'speed',
        'autoplayInterval',
        'hideBarsDelay',
    ];

    /**
     * @param array<array-key, mixed> $settings
     * @return array<string, bool|int>
     */
    public function create(array $settings): array
    {
        $options = [];

        foreach (self::BOOLEAN_OPTIONS as $name) {
            if (array_key_exists($name, $settings) && (is_scalar($settings[$name]))) {
                $options[$name] = filter_var($settings[$name], FILTER_VALIDATE_BOOLEAN);
            }
        }

        foreach (self::INTEGER_OPTIONS as $name) {
            if (array_key_exists($name, $settings) && is_numeric($settings[$name])) {
                $options[$name] = max(0, (int) $settings[$name]);
            }
        }

        return $options;
    }
}
