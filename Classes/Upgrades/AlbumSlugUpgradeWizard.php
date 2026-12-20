<?php

declare(strict_types=1);

namespace MarekSkopal\MsGallery\Upgrades;

use TYPO3\CMS\Core\Attribute\UpgradeWizard;
use TYPO3\CMS\Core\Database\Connection;
use TYPO3\CMS\Core\Database\ConnectionPool;
use TYPO3\CMS\Core\Database\Query\QueryBuilder;
use TYPO3\CMS\Core\Database\Query\Restriction\DeletedRestriction;
use TYPO3\CMS\Core\DataHandling\Model\RecordStateFactory;
use TYPO3\CMS\Core\DataHandling\SlugHelper;
use TYPO3\CMS\Core\Schema\TcaSchemaFactory;
use TYPO3\CMS\Core\Upgrades\DatabaseUpdatedPrerequisite;
use TYPO3\CMS\Core\Upgrades\UpgradeWizardInterface;
use TYPO3\CMS\Core\Utility\GeneralUtility;

/** Fills the slug of albums created before the field existed. */
#[UpgradeWizard('msGalleryAlbumSlug')]
final readonly class AlbumSlugUpgradeWizard implements UpgradeWizardInterface
{
    private const string Table = 'tx_msgallery_domain_model_album';

    private const string Field = 'slug';

    public function __construct(private ConnectionPool $connectionPool, private TcaSchemaFactory $tcaSchemaFactory)
    {
    }

    public function getTitle(): string
    {
        return 'Gallery: fill album URL segments';
    }

    public function getDescription(): string
    {
        return 'Generates the slug of albums that do not have one yet, so album URLs use the route enhancer of the gallery site set.';
    }

    /** @return list<class-string> */
    public function getPrerequisites(): array
    {
        return [DatabaseUpdatedPrerequisite::class];
    }

    public function updateNecessary(): bool
    {
        $queryBuilder = $this->createQueryBuilder();

        $count = $queryBuilder
            ->count('uid')
            ->from(self::Table)
            ->where($this->whereSlugEmpty($queryBuilder))
            ->executeQuery()
            ->fetchOne();

        return is_numeric($count) && (int) $count > 0;
    }

    public function executeUpdate(): bool
    {
        $fieldConfig = $this->tcaSchemaFactory->get(self::Table)->getField(self::Field)->getConfiguration();
        $slugHelper = GeneralUtility::makeInstance(SlugHelper::class, self::Table, self::Field, $fieldConfig);
        $recordStateFactory = RecordStateFactory::forName(self::Table);
        $connection = $this->connectionPool->getConnectionForTable(self::Table);

        $queryBuilder = $this->createQueryBuilder();
        $result = $queryBuilder
            ->select('*')
            ->from(self::Table)
            ->where($this->whereSlugEmpty($queryBuilder))
            ->orderBy('uid')
            ->executeQuery();

        while ($record = $result->fetchAssociative()) {
            $uid = is_numeric($record['uid']) ? (int) $record['uid'] : 0;
            $pid = is_numeric($record['pid']) ? (int) $record['pid'] : 0;
            $slug = $slugHelper->generate($record, $pid);
            $state = $recordStateFactory->fromArray($record, $pid, $uid);
            if (!$slugHelper->isUniqueInSite($slug, $state)) {
                $slug = $slugHelper->buildSlugForUniqueInSite($slug, $state);
            }

            $connection->update(self::Table, [self::Field => $slug], ['uid' => $uid]);
        }

        return true;
    }

    private function createQueryBuilder(): QueryBuilder
    {
        $queryBuilder = $this->connectionPool->getQueryBuilderForTable(self::Table);
        $queryBuilder->getRestrictions()->removeAll()->add(GeneralUtility::makeInstance(DeletedRestriction::class));

        return $queryBuilder;
    }

    private function whereSlugEmpty(QueryBuilder $queryBuilder): string
    {
        return (string) $queryBuilder->expr()->or(
            $queryBuilder->expr()->eq(self::Field, $queryBuilder->createNamedParameter('', Connection::PARAM_STR)),
            $queryBuilder->expr()->isNull(self::Field),
        );
    }
}
