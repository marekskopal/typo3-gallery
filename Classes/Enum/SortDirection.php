<?php

declare(strict_types=1);

namespace MarekSkopal\MsGallery\Enum;

use TYPO3\CMS\Extbase\Persistence\QueryInterface;

enum SortDirection: string
{
    case Asc = 'asc';
    case Desc = 'desc';

    public static function fromSetting(mixed $value): self
    {
        return is_string($value) ? self::tryFrom(strtolower($value)) ?? self::Asc : self::Asc;
    }

    /** @return QueryInterface::ORDER_ASCENDING|QueryInterface::ORDER_DESCENDING */
    public function toQueryOrder(): string
    {
        return match ($this) {
            self::Asc => QueryInterface::ORDER_ASCENDING,
            self::Desc => QueryInterface::ORDER_DESCENDING,
        };
    }
}
