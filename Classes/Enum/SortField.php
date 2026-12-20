<?php

declare(strict_types=1);

namespace MarekSkopal\MsGallery\Enum;

enum SortField: string
{
    case Sorting = 'sorting';
    case Uid = 'uid';
    case Title = 'title';
    case Crdate = 'crdate';

    public static function fromSetting(mixed $value): self
    {
        return is_string($value) ? self::tryFrom($value) ?? self::Sorting : self::Sorting;
    }
}
