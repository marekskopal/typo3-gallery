<?php

declare(strict_types=1);

namespace MarekSkopal\MsGallery\Tests\Unit;

use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\TestCase;
use const JSON_THROW_ON_ERROR;

#[CoversNothing]
final class ExtensionMetadataTest extends TestCase
{
    /**
     * The extension manager's "Composer Support of Extensions" reports "Extension Title missing" unless the
     * composer.json description is exactly "<ext_emconf title> - <ext_emconf description>".
     */
    public function testComposerDescriptionMatchesExtEmconf(): void
    {
        $emConf = $this->loadEmConf();
        $composer = $this->loadComposer();

        self::assertSame($emConf['title'] . ' - ' . $emConf['description'], $composer['description']);
    }

    public function testVersionsMatch(): void
    {
        $emConf = $this->loadEmConf();
        $composer = $this->loadComposer();

        self::assertSame($emConf['version'], $composer['extra']['typo3/cms']['version']);
    }

    /** @return array{title: string, description: string, version: string} */
    private function loadEmConf(): array
    {
        $EM_CONF = self::emptyConfiguration();
        $_EXTKEY = 'ms_gallery';
        require __DIR__ . '/../../ext_emconf.php';

        $emConf = $EM_CONF[$_EXTKEY] ?? null;
        self::assertIsArray($emConf);
        self::assertIsString($emConf['title'] ?? null);
        self::assertIsString($emConf['description'] ?? null);
        self::assertIsString($emConf['version'] ?? null);

        return ['title' => $emConf['title'], 'description' => $emConf['description'], 'version' => $emConf['version']];
    }

    /** @return array<string, mixed> */
    private static function emptyConfiguration(): array
    {
        return [];
    }

    /** @return array{description: string, extra: array{'typo3/cms': array{version: string}}} */
    private function loadComposer(): array
    {
        $json = file_get_contents(__DIR__ . '/../../composer.json');
        self::assertIsString($json);

        /** @var array{description: string, extra: array{'typo3/cms': array{version: string}}} $composer */
        $composer = json_decode($json, true, flags: JSON_THROW_ON_ERROR);

        return $composer;
    }
}
