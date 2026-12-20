<?php

declare(strict_types=1);

namespace MarekSkopal\MsGallery\Tests\Unit\Enum;

use MarekSkopal\MsGallery\Enum\SortDirection;
use MarekSkopal\MsGallery\Enum\SortField;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use TYPO3\CMS\Extbase\Persistence\QueryInterface;

#[CoversClass(SortField::class)]
#[CoversClass(SortDirection::class)]
final class SortingTest extends TestCase
{
    /** @return iterable<string, array{mixed, SortField}> */
    public static function sortFieldProvider(): iterable
    {
        yield 'sorting' => ['sorting', SortField::Sorting];
        yield 'uid' => ['uid', SortField::Uid];
        yield 'title' => ['title', SortField::Title];
        yield 'crdate' => ['crdate', SortField::Crdate];
        yield 'empty' => ['', SortField::Sorting];
        yield 'missing' => [null, SortField::Sorting];
        yield 'injection' => ['title; DROP TABLE pages', SortField::Sorting];
        yield 'other column' => ['password', SortField::Sorting];
    }

    #[DataProvider('sortFieldProvider')]
    public function testSortFieldFromSetting(mixed $value, SortField $expected): void
    {
        self::assertSame($expected, SortField::fromSetting($value));
    }

    /** @return iterable<string, array{mixed, SortDirection}> */
    public static function sortDirectionProvider(): iterable
    {
        yield 'asc' => ['asc', SortDirection::Asc];
        yield 'desc' => ['desc', SortDirection::Desc];
        yield 'upper case' => ['DESC', SortDirection::Desc];
        yield 'empty' => ['', SortDirection::Asc];
        yield 'missing' => [null, SortDirection::Asc];
        yield 'invalid' => ['sideways', SortDirection::Asc];
    }

    #[DataProvider('sortDirectionProvider')]
    public function testSortDirectionFromSetting(mixed $value, SortDirection $expected): void
    {
        self::assertSame($expected, SortDirection::fromSetting($value));
    }

    public function testSortDirectionToQueryOrder(): void
    {
        self::assertSame(QueryInterface::ORDER_ASCENDING, SortDirection::Asc->toQueryOrder());
        self::assertSame(QueryInterface::ORDER_DESCENDING, SortDirection::Desc->toQueryOrder());
    }
}
