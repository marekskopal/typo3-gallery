<?php

declare(strict_types=1);

namespace MarekSkopal\MsGallery\Tests\Unit\Service;

use MarekSkopal\MsGallery\Service\LightboxOptionsFactory;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

#[CoversClass(LightboxOptionsFactory::class)]
final class LightboxOptionsFactoryTest extends TestCase
{
    public function testConvertsTypoScriptStringsToTypedOptions(): void
    {
        $options = (new LightboxOptionsFactory())->create([
            'speed' => '400',
            'loop' => '1',
            'thumbnailsVisible' => '0',
            'zoom' => 'true',
            'hash' => '',
            'autoplayInterval' => '5000',
            'hideBarsDelay' => 0,
        ]);

        self::assertSame([
            'loop' => true,
            'thumbnailsVisible' => false,
            'zoom' => true,
            'hash' => false,
            'speed' => 400,
            'autoplayInterval' => 5000,
            'hideBarsDelay' => 0,
        ], $options);
    }

    public function testDropsUnknownAndInvalidValues(): void
    {
        $options = (new LightboxOptionsFactory())->create([
            'selector' => '<script>',
            'labels' => ['close' => 'x'],
            'speed' => 'fast',
            'loop' => ['nested'],
        ]);

        self::assertSame([], $options);
    }

    public function testClampsNegativeNumbers(): void
    {
        self::assertSame(['speed' => 0], (new LightboxOptionsFactory())->create(['speed' => '-100']));
    }
}
