<?php

declare(strict_types=1);

namespace MarekSkopal\MsGallery\Domain\Repository;

use MarekSkopal\MsGallery\Domain\Model\Album;
use MarekSkopal\MsGallery\Enum\SortDirection;
use MarekSkopal\MsGallery\Enum\SortField;
use TYPO3\CMS\Extbase\Persistence\QueryInterface;
use TYPO3\CMS\Extbase\Persistence\QueryResultInterface;
use TYPO3\CMS\Extbase\Persistence\Repository;

/** @extends Repository<Album> */
class AlbumRepository extends Repository
{
    /** @var array<non-empty-string, QueryInterface::ORDER_*> */
    // phpcs:ignore SlevomatCodingStandard.TypeHints.PropertyTypeHint.MissingNativeTypeHint -- untyped in the parent
    protected $defaultOrderings = [
        'sorting' => QueryInterface::ORDER_ASCENDING,
    ];

    /** @return QueryResultInterface<int, Album> */
    public function findAllSorted(SortField $field, SortDirection $direction): QueryResultInterface
    {
        $query = $this->createQuery();
        $orderings = [$field->value => $direction->toQueryOrder()];
        if ($field !== SortField::Uid) {
            // Stable order for records sharing the same value.
            $orderings['uid'] = $direction->toQueryOrder();
        }
        $query->setOrderings($orderings);

        return $query->execute();
    }
}
