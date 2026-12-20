<?php

declare(strict_types=1);

namespace MarekSkopal\MsGallery\Controller;

use MarekSkopal\MsGallery\Domain\Model\Album;
use MarekSkopal\MsGallery\Domain\Repository\AlbumRepository;
use MarekSkopal\MsGallery\Enum\SortDirection;
use MarekSkopal\MsGallery\Enum\SortField;
use MarekSkopal\MsGallery\Service\LightboxOptionsFactory;
use Psr\Http\Message\ResponseInterface;
use TYPO3\CMS\Extbase\Http\ForwardResponse;
use TYPO3\CMS\Extbase\Mvc\Controller\ActionController;

class AlbumController extends ActionController
{
    public function __construct(
        private readonly AlbumRepository $albumRepository,
        private readonly LightboxOptionsFactory $lightboxOptionsFactory,
    ) {
    }

    public function listAction(): ResponseInterface
    {
        if ($this->getFixedAlbumUid() > 0) {
            return new ForwardResponse('show');
        }

        $this->view->assign('albums', $this->albumRepository->findAllSorted(
            SortField::fromSetting($this->settings['listSortField'] ?? null),
            SortDirection::fromSetting($this->settings['listSortDir'] ?? null),
        ));

        return $this->htmlResponse();
    }

    public function showAction(?Album $album = null): ResponseInterface
    {
        $fixedAlbumUid = $this->getFixedAlbumUid();
        if ($album === null && $fixedAlbumUid > 0) {
            $album = $this->albumRepository->findByUid($fixedAlbumUid);
        }

        if ($album === null && $fixedAlbumUid === 0) {
            // No album requested: an unknown slug already ends in a 404 (showPageNotFoundIfTargetNotFoundException).
            return new ForwardResponse('list');
        }

        $lightboxSettings = $this->settings['lightbox'] ?? [];

        $this->view->assignMultiple([
            'album' => $album,
            'isFixedAlbum' => $fixedAlbumUid > 0,
            'lightboxOptions' => $this->lightboxOptionsFactory->create(is_array($lightboxSettings) ? $lightboxSettings : []),
        ]);

        return $this->htmlResponse();
    }

    private function getFixedAlbumUid(): int
    {
        $value = $this->settings['showAlbumUid'] ?? '';

        // A group field stores "5" or, depending on its configuration, "tx_msgallery_domain_model_album_5".
        return is_scalar($value) && preg_match('/(\d+)$/', (string) $value, $matches) === 1 ? (int) $matches[1] : 0;
    }
}
