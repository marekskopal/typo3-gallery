<?php

declare(strict_types=1);

namespace MarekSkopal\MsGallery\Tests\Unit\Domain\Model;

use MarekSkopal\MsGallery\Domain\Model\Album;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;
use TYPO3\CMS\Extbase\Domain\Model\FileReference;
use TYPO3\CMS\Extbase\Persistence\ObjectStorage;

#[CoversClass(Album::class)]
final class AlbumTest extends TestCase
{
    public function testDefaults(): void
    {
        $album = new Album();

        self::assertSame('', $album->getTitle());
        self::assertSame('', $album->getSlug());
        self::assertSame('', $album->getDescription());
        self::assertCount(0, $album->getImages());
        self::assertNull($album->getCover());
    }

    public function testCoverIsTheFirstImage(): void
    {
        $first = new FileReference();
        $second = new FileReference();
        /** @var ObjectStorage<FileReference> $images */
        $images = new ObjectStorage();
        $images->attach($first);
        $images->attach($second);

        $album = new Album();
        $album->setImages($images);

        self::assertSame($first, $album->getCover());
        self::assertCount(2, $album->getImages());
    }

    public function testSetters(): void
    {
        $album = new Album();
        $album->setTitle('Summer');
        $album->setSlug('summer');
        $album->setDescription('<p>Text</p>');

        self::assertSame('Summer', $album->getTitle());
        self::assertSame('summer', $album->getSlug());
        self::assertSame('<p>Text</p>', $album->getDescription());
    }
}
