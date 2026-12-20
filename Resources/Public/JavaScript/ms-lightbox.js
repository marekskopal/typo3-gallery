/*!
 * ms-lightbox – dependency-free image lightbox of EXT:ms_gallery
 * https://github.com/marekskopal/typo3-gallery
 * License: GPL-2.0-or-later
 *
 * Markup:
 *   <div data-ms-lightbox='{"speed":400}' data-ms-lightbox-id="album-1">
 *     <a href="large.jpg" data-ms-lightbox-item title="Caption"><img src="thumb.jpg" alt=""></a>
 *   </div>
 *
 * Links matching the item selector outside any [data-ms-lightbox] container are grouped
 * by their data-ms-lightbox-group or rel attribute into one gallery per group.
 *
 * API: window.MsLightbox.init(container, options), .initElements(elements, options),
 *      .autoInit(), .get(element), .getActive(), .defaults, .labels
 * Events (dispatched on the container or the first item, bubbling):
 *      ms-lightbox:open, ms-lightbox:change, ms-lightbox:close – detail { gallery, index, item }
 */
(function (window, document) {
    'use strict';

    if (window.MsLightbox) {
        return;
    }

    const VERSION = '1.0.0';

    const DEFAULTS = {
        selector: '[data-ms-lightbox-item], .ms-lightbox-item',
        galleryId: '',
        speed: 400,
        loop: true,
        counter: true,
        download: true,
        closable: true,
        escKey: true,
        keyboard: true,
        mousewheel: true,
        swipeThreshold: 50,
        preload: 1,
        hideBarsDelay: 6000,
        thumbnails: true,
        thumbnailsVisible: false,
        zoom: true,
        maxZoom: 4,
        fullscreen: true,
        autoplay: true,
        autoplayInterval: 5000,
        rotate: true,
        hash: true,
        labels: {},
    };

    const LABELS = {
        en: {
            dialog: 'Image gallery',
            close: 'Close',
            prev: 'Previous image',
            next: 'Next image',
            zoomIn: 'Zoom in',
            zoomOut: 'Zoom out',
            actualSize: 'Actual size',
            rotateLeft: 'Rotate left',
            rotateRight: 'Rotate right',
            flipHorizontal: 'Flip horizontally',
            flipVertical: 'Flip vertically',
            thumbnails: 'Toggle thumbnails',
            play: 'Start slideshow',
            pause: 'Pause slideshow',
            fullscreen: 'Fullscreen',
            exitFullscreen: 'Exit fullscreen',
            download: 'Download',
            goTo: 'Go to image {index}',
            status: 'Image {index} of {total}',
            error: 'The image could not be loaded.',
        },
        cs: {
            dialog: 'Galerie obrázků',
            close: 'Zavřít',
            prev: 'Předchozí obrázek',
            next: 'Další obrázek',
            zoomIn: 'Přiblížit',
            zoomOut: 'Oddálit',
            actualSize: 'Skutečná velikost',
            rotateLeft: 'Otočit doleva',
            rotateRight: 'Otočit doprava',
            flipHorizontal: 'Překlopit vodorovně',
            flipVertical: 'Překlopit svisle',
            thumbnails: 'Zobrazit nebo skrýt náhledy',
            play: 'Spustit prezentaci',
            pause: 'Pozastavit prezentaci',
            fullscreen: 'Celá obrazovka',
            exitFullscreen: 'Ukončit celou obrazovku',
            download: 'Stáhnout',
            goTo: 'Přejít na obrázek {index}',
            status: 'Obrázek {index} z {total}',
            error: 'Obrázek se nepodařilo načíst.',
        },
        de: {
            dialog: 'Bildergalerie',
            close: 'Schließen',
            prev: 'Vorheriges Bild',
            next: 'Nächstes Bild',
            zoomIn: 'Vergrößern',
            zoomOut: 'Verkleinern',
            actualSize: 'Originalgröße',
            rotateLeft: 'Nach links drehen',
            rotateRight: 'Nach rechts drehen',
            flipHorizontal: 'Horizontal spiegeln',
            flipVertical: 'Vertikal spiegeln',
            thumbnails: 'Vorschaubilder ein- oder ausblenden',
            play: 'Diashow starten',
            pause: 'Diashow anhalten',
            fullscreen: 'Vollbild',
            exitFullscreen: 'Vollbild beenden',
            download: 'Herunterladen',
            goTo: 'Zu Bild {index}',
            status: 'Bild {index} von {total}',
            error: 'Das Bild konnte nicht geladen werden.',
        },
    };

    const ICONS = {
        close: '<path d="M6 6l12 12M18 6L6 18"/>',
        prev: '<path d="M15 5l-7 7 7 7"/>',
        next: '<path d="M9 5l7 7-7 7"/>',
        zoomIn: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21M11 8v6M8 11h6"/>',
        zoomOut: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21M8 11h6"/>',
        actualSize: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M10 9.5l2-1.5v8"/>',
        rotateLeft: '<path d="M3 4v5h5"/><path d="M3.5 9a9 9 0 1 1 2.1 9.4"/>',
        rotateRight: '<path d="M21 4v5h-5"/><path d="M20.5 9a9 9 0 1 0-2.1 9.4"/>',
        flipHorizontal: '<path d="M12 3v18M8 7l-5 10h5zM16 7l5 10h-5z"/>',
        flipVertical: '<path d="M3 12h18M7 8l10-5v5zM7 16l10 5v-5z"/>',
        thumbnails: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
        play: '<path d="M7 5l12 7-12 7z"/>',
        pause: '<path d="M8 5v14M16 5v14"/>',
        fullscreen: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
        exitFullscreen: '<path d="M9 4v5H4M15 4v5h5M15 20v-5h5M9 20v-5H4"/>',
        download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    };

    const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const TAP_DISTANCE = 10;
    const DOUBLE_TAP_DELAY = 300;
    const WHEEL_DELAY = 400;

    const galleries = new Map();
    const elementGalleries = new WeakMap();
    let autoIdCounter = 0;
    let activeLightbox = null;

    // ---------------------------------------------------------------- helpers

    function toBoolean(value, fallback) {
        if (typeof value === 'boolean') {
            return value;
        }
        if (typeof value === 'number') {
            return value !== 0;
        }
        if (typeof value === 'string') {
            const normalized = value.trim().toLowerCase();
            if (['1', 'true', 'yes', 'on'].includes(normalized)) {
                return true;
            }
            // TypoScript renders a false site setting as an empty string.
            if (['', '0', 'false', 'no', 'off'].includes(normalized)) {
                return false;
            }
        }

        return fallback;
    }

    function toNumber(value, fallback) {
        const number = typeof value === 'number' ? value : Number.parseFloat(String(value));

        return Number.isFinite(number) && number >= 0 ? number : fallback;
    }

    function clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }

    function format(template, values) {
        return String(template).replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match));
    }

    function parseJson(text) {
        if (!text) {
            return {};
        }
        try {
            const parsed = JSON.parse(text);

            return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
        } catch {
            return {};
        }
    }

    function readGlobalDefaults() {
        const script = document.querySelector('script[data-ms-lightbox-defaults]');

        return script ? parseJson(script.textContent) : {};
    }

    /** Merges option sources left to right and coerces every value to the type of its default. */
    function normalizeOptions(...sources) {
        const options = {};
        const labels = {};
        for (const [key, fallback] of Object.entries(DEFAULTS)) {
            let value = fallback;
            for (const source of sources) {
                const raw = source ? source[key] : undefined;
                if (raw === undefined || raw === null || (raw === '' && typeof fallback !== 'boolean')) {
                    continue;
                }
                if (key === 'labels') {
                    if (typeof raw === 'object') {
                        Object.assign(labels, raw);
                    }
                    continue;
                }
                if (typeof fallback === 'boolean') {
                    value = toBoolean(raw, value);
                } else if (typeof fallback === 'number') {
                    value = toNumber(raw, value);
                } else {
                    value = String(raw);
                }
            }
            options[key] = key === 'labels' ? labels : value;
        }
        options.maxZoom = Math.max(1, options.maxZoom);

        return options;
    }

    function resolveLabels(overrides) {
        const lang = (document.documentElement.lang || 'en').toLowerCase().split('-')[0];

        return Object.assign({}, LABELS.en, LABELS[lang] || {}, overrides || {});
    }

    function safeUrl(value) {
        if (!value) {
            return '';
        }
        try {
            const url = new URL(value, document.baseURI);
            if (['http:', 'https:', 'blob:'].includes(url.protocol)) {
                return url.href;
            }
            if (url.protocol === 'data:' && /^data:image\//i.test(url.href)) {
                return url.href;
            }
        } catch {
            // invalid URL
        }

        return '';
    }

    function createElement(tag, attributes, children) {
        const element = document.createElement(tag);
        for (const [name, value] of Object.entries(attributes || {})) {
            if (value === false || value === null || value === undefined) {
                continue;
            }
            if (name === 'className') {
                element.className = value;
            } else if (name === 'text') {
                element.textContent = value;
            } else {
                element.setAttribute(name, value === true ? '' : String(value));
            }
        }
        for (const child of children || []) {
            if (child) {
                element.append(child);
            }
        }

        return element;
    }

    function createIcon(name) {
        const template = document.createElement('template');
        template.innerHTML = '<svg class="msl-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
            + ICONS[name] + '</svg>';

        return template.content.firstElementChild;
    }

    function prefersReducedMotion() {
        return typeof window.matchMedia === 'function'
            && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    function parseHash() {
        const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const id = params.get('lg');
        if (!id) {
            return null;
        }
        const slide = Number.parseInt(params.get('slide') || '0', 10);

        return { id, slide: Number.isFinite(slide) ? slide : 0 };
    }

    function buildHashUrl(id, slide) {
        const params = new URLSearchParams();
        params.set('lg', id);
        params.set('slide', String(slide));

        return window.location.pathname + window.location.search + '#' + params.toString();
    }

    function urlWithoutHash() {
        return window.location.pathname + window.location.search;
    }

    /** Reads one item from a link: large image, thumbnail, caption and download URL. */
    function readItem(element) {
        const image = element.querySelector('img');
        const src = safeUrl(element.getAttribute('data-src') || element.getAttribute('href'));
        const caption = element.getAttribute('data-caption')
            || element.getAttribute('title')
            || (image ? image.getAttribute('alt') : '')
            || '';

        return {
            element,
            src,
            thumb: safeUrl(element.getAttribute('data-thumb') || (image ? image.currentSrc || image.getAttribute('src') : '')) || src,
            caption: caption.trim(),
            alt: (image && image.getAttribute('alt')) || caption.trim(),
            downloadUrl: safeUrl(element.getAttribute('data-download-url')) || src,
        };
    }

    // ---------------------------------------------------------------- Gallery: binds links to a lightbox

    class Gallery {
        constructor(root, elements, options) {
            this.root = root;
            this.fixedElements = elements;
            this.options = options;
            this.id = options.galleryId
                || (root && root.getAttribute('data-ms-lightbox-id'))
                || String(++autoIdCounter);
            this.elements = [];
            this.onClick = this.onClick.bind(this);
            this.refresh();
            galleries.set(this.id, this);
            if (root) {
                elementGalleries.set(root, this);
            }
        }

        /** Re-reads the items, e.g. after links were added to the container. */
        refresh() {
            for (const element of this.elements) {
                element.removeEventListener('click', this.onClick);
                elementGalleries.delete(element);
            }
            this.elements = this.fixedElements
                ? this.fixedElements.slice()
                : Array.from(this.root.querySelectorAll(this.options.selector));
            for (const element of this.elements) {
                element.addEventListener('click', this.onClick);
                elementGalleries.set(element, this);
            }
        }

        getItems() {
            return this.elements.map(readItem).filter((item) => item.src !== '');
        }

        get eventTarget() {
            return this.root || this.elements[0] || document;
        }

        onClick(event) {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey
                || event.shiftKey || event.altKey) {
                return;
            }
            const items = this.getItems();
            const index = items.findIndex((item) => item.element === event.currentTarget);
            if (index === -1) {
                return;
            }
            event.preventDefault();
            this.open(index);
        }

        open(index, openOptions) {
            const items = this.getItems();
            if (items.length === 0) {
                return null;
            }
            if (activeLightbox) {
                activeLightbox.close({ immediate: true });
            }
            activeLightbox = new Lightbox(this, items, clamp(Number(index) || 0, 0, items.length - 1), openOptions || {});

            return activeLightbox;
        }

        destroy() {
            if (activeLightbox && activeLightbox.gallery === this) {
                activeLightbox.close({ immediate: true });
            }
            for (const element of this.elements) {
                element.removeEventListener('click', this.onClick);
                elementGalleries.delete(element);
            }
            this.elements = [];
            if (this.root) {
                elementGalleries.delete(this.root);
            }
            if (galleries.get(this.id) === this) {
                galleries.delete(this.id);
            }
        }
    }

    // ---------------------------------------------------------------- Lightbox: one open viewer

    class Lightbox {
        constructor(gallery, items, index, openOptions) {
            this.gallery = gallery;
            this.options = gallery.options;
            this.items = items;
            this.index = index;
            this.labels = resolveLabels(this.options.labels);
            this.speed = prefersReducedMotion() ? 0 : this.options.speed;
            this.transforms = items.map(() => ({ rotate: 0, flipX: 1, flipY: 1 }));
            this.zoom = { scale: 1, x: 0, y: 0 };
            this.pointers = new Map();
            this.gesture = null;
            this.lastTap = null;
            this.lastWheel = 0;
            this.visibleSlides = new Set();
            this.hideTimer = 0;
            this.hideSlidesTimer = 0;
            this.autoplayTimer = 0;
            this.playing = false;
            this.closing = false;
            this.ownsHistoryEntry = false;
            this.restoreFocus = document.activeElement;
            this.inertElements = [];

            this.build();
            this.lockPage();
            document.body.append(this.root);
            this.bindEvents();

            if (this.options.hash) {
                if (openOptions.fromHash) {
                    window.history.replaceState(window.history.state, '', buildHashUrl(gallery.id, index));
                } else {
                    window.history.pushState({ msLightbox: gallery.id }, '', buildHashUrl(gallery.id, index));
                    this.ownsHistoryEntry = true;
                }
            }

            // Force a style flush so the opening transition runs.
            void this.root.offsetWidth;
            this.root.classList.add('msl--open');
            this.show(index, { initial: true });
            this.showBars();
            this.root.focus({ preventScroll: true });
            this.dispatch('open');
        }

        // ------------------------------------------------------------ DOM

        build() {
            const options = this.options;
            const labels = this.labels;
            const multiple = this.items.length > 1;

            this.root = createElement('div', {
                className: 'msl',
                role: 'dialog',
                'aria-modal': 'true',
                'aria-label': labels.dialog,
                tabindex: '-1',
            });
            this.root.style.setProperty('--msl-speed', this.speed + 'ms');

            this.counter = createElement('div', { className: 'msl-counter', 'aria-hidden': 'true' });
            this.counter.hidden = !options.counter;
            this.status = createElement('div', { className: 'msl-visually-hidden', 'aria-live': 'polite' });

            const tools = createElement('div', { className: 'msl-tools' });
            const addButton = (name, handler, extra) => {
                const button = createElement('button', Object.assign({
                    type: 'button',
                    className: 'msl-btn msl-btn--' + name,
                    'aria-label': labels[name],
                    title: labels[name],
                }, extra || {}), [createIcon(name)]);
                button.addEventListener('click', handler);
                tools.append(button);

                return button;
            };

            if (options.zoom) {
                this.zoomInButton = addButton('zoomIn', () => this.zoomBy(1));
                this.zoomOutButton = addButton('zoomOut', () => this.zoomBy(-1));
                this.actualSizeButton = addButton('actualSize', () => this.toggleActualSize());
            }
            if (options.rotate) {
                addButton('rotateLeft', () => this.rotate(-90));
                addButton('rotateRight', () => this.rotate(90));
                addButton('flipHorizontal', () => this.flip('x'));
                addButton('flipVertical', () => this.flip('y'));
            }
            if (options.autoplay && multiple) {
                this.playButton = addButton('play', () => this.toggleAutoplay(), { 'aria-pressed': 'false' });
            }
            if (options.fullscreen && document.fullscreenEnabled) {
                this.fullscreenButton = addButton('fullscreen', () => this.toggleFullscreen(), { 'aria-pressed': 'false' });
            }
            if (options.download) {
                this.downloadLink = createElement('a', {
                    className: 'msl-btn msl-btn--download',
                    href: '#',
                    download: true,
                    'aria-label': labels.download,
                    title: labels.download,
                }, [createIcon('download')]);
                tools.append(this.downloadLink);
            }
            this.closeButton = addButton('close', () => this.close());

            this.toolbar = createElement('div', { className: 'msl-toolbar msl-bar' }, [this.counter, tools]);

            this.progress = createElement('div', { className: 'msl-progress' });
            const progressTrack = createElement('div', { className: 'msl-progress-track' }, [this.progress]);
            progressTrack.hidden = !(options.autoplay && multiple);

            this.slides = this.items.map((item, index) => this.buildSlide(item, index));
            this.stage = createElement('div', { className: 'msl-stage' }, this.slides);

            this.prevButton = createElement('button', {
                type: 'button', className: 'msl-arrow msl-arrow--prev msl-bar', 'aria-label': labels.prev, title: labels.prev,
            }, [createIcon('prev')]);
            this.nextButton = createElement('button', {
                type: 'button', className: 'msl-arrow msl-arrow--next msl-bar', 'aria-label': labels.next, title: labels.next,
            }, [createIcon('next')]);
            this.prevButton.addEventListener('click', () => this.prev());
            this.nextButton.addEventListener('click', () => this.next());
            this.prevButton.hidden = !multiple;
            this.nextButton.hidden = !multiple;

            this.caption = createElement('div', { className: 'msl-caption msl-bar' });

            const children = [
                createElement('div', { className: 'msl-backdrop' }),
                this.stage,
                progressTrack,
                this.toolbar,
                this.prevButton,
                this.nextButton,
                this.caption,
                this.status,
            ];
            if (options.thumbnails && multiple) {
                children.push(this.buildThumbnails());
                this.root.classList.toggle('msl--thumbs-open', options.thumbnailsVisible);
            }
            this.root.append(...children);
        }

        buildSlide(item, index) {
            const image = createElement('img', {
                className: 'msl-image',
                alt: item.alt,
                draggable: 'false',
                decoding: 'async',
            });
            const frame = createElement('div', { className: 'msl-frame' }, [image]);
            const slide = createElement('div', {
                className: 'msl-slide',
                role: 'group',
                'aria-roledescription': 'slide',
                'aria-label': format(this.labels.status, { index: index + 1, total: this.items.length }),
                'aria-hidden': 'true',
            }, [frame, createElement('div', { className: 'msl-spinner', 'aria-hidden': 'true' })]);
            slide.msl = { frame, image, loaded: false };

            return slide;
        }

        buildThumbnails() {
            this.thumbStrip = createElement('div', { className: 'msl-thumbs-strip' });
            this.thumbButtons = this.items.map((item, index) => {
                const label = format(this.labels.goTo, { index: index + 1 });
                const button = createElement('button', {
                    type: 'button', className: 'msl-thumb', 'aria-label': label, title: item.caption || label,
                }, [createElement('img', { src: item.thumb, alt: '', loading: 'lazy', draggable: 'false' })]);
                button.addEventListener('click', (event) => {
                    if (this.thumbDragged) {
                        event.preventDefault();

                        return;
                    }
                    this.goTo(index);
                });
                this.thumbStrip.append(button);

                return button;
            });

            this.thumbToggle = createElement('button', {
                type: 'button',
                className: 'msl-thumbs-toggle',
                'aria-label': this.labels.thumbnails,
                title: this.labels.thumbnails,
                'aria-expanded': String(this.options.thumbnailsVisible),
            }, [createIcon('thumbnails')]);
            this.thumbToggle.addEventListener('click', () => this.toggleThumbnails());

            this.enableThumbDrag();

            return createElement('div', { className: 'msl-thumbs' }, [this.thumbToggle, this.thumbStrip]);
        }

        // ------------------------------------------------------------ page state

        lockPage() {
            const html = document.documentElement;
            const scrollbarWidth = window.innerWidth - html.clientWidth;
            this.pageStyles = {
                overflow: html.style.overflow,
                paddingRight: document.body.style.paddingRight,
            };
            html.style.overflow = 'hidden';
            if (scrollbarWidth > 0) {
                const current = Number.parseFloat(window.getComputedStyle(document.body).paddingRight) || 0;
                document.body.style.paddingRight = (current + scrollbarWidth) + 'px';
            }
            document.body.classList.add('msl-page-open');

            for (const element of Array.from(document.body.children)) {
                if (!element.inert && element.tagName !== 'SCRIPT') {
                    element.inert = true;
                    this.inertElements.push(element);
                }
            }
        }

        unlockPage() {
            document.documentElement.style.overflow = this.pageStyles.overflow;
            document.body.style.paddingRight = this.pageStyles.paddingRight;
            document.body.classList.remove('msl-page-open');
            for (const element of this.inertElements) {
                element.inert = false;
            }
            this.inertElements = [];
        }

        bindEvents() {
            this.onKeyDown = this.onKeyDown.bind(this);
            this.onActivity = this.showBars.bind(this);
            this.onResize = this.onResize.bind(this);
            this.onFullscreenChange = this.onFullscreenChange.bind(this);

            document.addEventListener('keydown', this.onKeyDown, true);
            document.addEventListener('fullscreenchange', this.onFullscreenChange);
            window.addEventListener('resize', this.onResize);
            this.root.addEventListener('pointermove', this.onActivity);
            this.root.addEventListener('pointerdown', this.onActivity);

            this.stage.addEventListener('pointerdown', (event) => this.onPointerDown(event));
            this.stage.addEventListener('pointermove', (event) => this.onPointerMove(event));
            this.stage.addEventListener('pointerup', (event) => this.onPointerUp(event, false));
            this.stage.addEventListener('pointercancel', (event) => this.onPointerUp(event, true));
            this.stage.addEventListener('wheel', (event) => this.onWheel(event), { passive: false });
            this.stage.addEventListener('dragstart', (event) => event.preventDefault());
        }

        unbindEvents() {
            document.removeEventListener('keydown', this.onKeyDown, true);
            document.removeEventListener('fullscreenchange', this.onFullscreenChange);
            window.removeEventListener('resize', this.onResize);
        }

        dispatch(name) {
            this.gallery.eventTarget.dispatchEvent(new CustomEvent('ms-lightbox:' + name, {
                bubbles: true,
                detail: { gallery: this.gallery, index: this.index, item: this.items[this.index] },
            }));
        }

        // ------------------------------------------------------------ navigation

        get count() {
            return this.items.length;
        }

        neighbourIndex(direction) {
            const target = this.index + direction;
            if (target >= 0 && target < this.count) {
                return target;
            }
            if (this.options.loop && this.count > 1) {
                return (target + this.count) % this.count;
            }

            return -1;
        }

        next(fromAutoplay) {
            this.step(1, fromAutoplay === true);
        }

        prev() {
            this.step(-1, false);
        }

        step(direction, fromAutoplay) {
            const target = this.neighbourIndex(direction);
            if (target === -1) {
                this.bounce(direction);

                return;
            }
            this.show(target, { direction, fromAutoplay });
        }

        goTo(index) {
            const target = clamp(Number(index) || 0, 0, this.count - 1);
            if (target !== this.index) {
                this.show(target, { direction: target > this.index ? 1 : -1 });
            }
        }

        show(index, settings) {
            const options = settings || {};
            const previous = this.index;
            if (!options.initial && index === previous) {
                return;
            }

            this.resetZoom(false);
            window.clearTimeout(this.hideSlidesTimer);

            const incoming = this.slides[index];
            if (options.initial) {
                this.makeVisible(incoming);
                this.place(incoming, 0, 0, false);
                incoming.classList.add('msl-slide--start');
                window.setTimeout(() => incoming.classList.remove('msl-slide--start'), this.speed + 50);
            } else {
                const direction = options.direction || (index > previous ? 1 : -1);
                const outgoing = this.slides[previous];
                if (!options.fromDrag) {
                    this.makeVisible(incoming);
                    this.place(incoming, direction * 100, 0, false);
                    void incoming.offsetWidth;
                }
                this.place(incoming, 0, 0, true);
                this.place(outgoing, -direction * 100, 0, true);
            }

            for (const slide of this.slides) {
                slide.setAttribute('aria-hidden', slide === incoming ? 'false' : 'true');
            }
            this.hideSlidesTimer = window.setTimeout(() => this.hideInactiveSlides(), this.speed + 20);

            this.index = index;
            this.update();
            this.loadAround(index);

            if (this.playing) {
                if (options.fromAutoplay) {
                    this.scheduleAutoplay();
                } else if (!options.initial) {
                    this.stopAutoplay();
                }
            }
            if (!options.initial) {
                if (this.options.hash) {
                    window.history.replaceState(window.history.state, '', buildHashUrl(this.gallery.id, index));
                }
                this.dispatch('change');
            }
        }

        update() {
            const item = this.items[this.index];
            const position = { index: this.index + 1, total: this.count };

            this.counter.textContent = position.index + ' / ' + position.total;
            this.caption.textContent = item.caption;
            this.caption.hidden = item.caption === '';
            this.status.textContent = format(this.labels.status, position) + (item.caption ? ': ' + item.caption : '');

            if (this.downloadLink) {
                this.downloadLink.hidden = item.downloadUrl === '';
                this.downloadLink.href = item.downloadUrl || '#';
            }

            const atStart = !this.options.loop && this.index === 0;
            const atEnd = !this.options.loop && this.index === this.count - 1;
            this.prevButton.classList.toggle('msl-arrow--disabled', atStart);
            this.nextButton.classList.toggle('msl-arrow--disabled', atEnd);
            this.prevButton.setAttribute('aria-disabled', String(atStart));
            this.nextButton.setAttribute('aria-disabled', String(atEnd));

            if (this.thumbButtons) {
                this.thumbButtons.forEach((button, index) => {
                    const current = index === this.index;
                    button.classList.toggle('msl-thumb--active', current);
                    if (current) {
                        button.setAttribute('aria-current', 'true');
                    } else {
                        button.removeAttribute('aria-current');
                    }
                });
                this.centerThumbnail();
            }

            this.updateZoomButtons();
        }

        makeVisible(slide) {
            slide.classList.add('msl-slide--visible');
            this.visibleSlides.add(slide);
        }

        hideInactiveSlides() {
            const current = this.slides[this.index];
            for (const slide of this.visibleSlides) {
                if (slide !== current) {
                    slide.classList.remove('msl-slide--visible');
                    this.visibleSlides.delete(slide);
                }
            }
        }

        /** Positions a slide at offset percent of the stage width plus pixels. */
        place(slide, percent, pixels, animate) {
            slide.style.transitionDuration = animate ? this.speed + 'ms' : '0ms';
            slide.style.transform = 'translate3d(calc(' + percent + '% + ' + pixels + 'px), 0, 0)';
        }

        bounce(direction) {
            const frame = this.slides[this.index].msl.frame;
            if (this.speed === 0 || typeof frame.animate !== 'function') {
                return;
            }
            frame.animate([
                { translate: '0 0' },
                { translate: (-direction * 40) + 'px 0' },
                { translate: '0 0' },
            ], { duration: 300, easing: 'ease-out' });
        }

        loadAround(index) {
            this.loadSlide(index);
            for (let distance = 1; distance <= this.options.preload; distance++) {
                for (const direction of [1, -1]) {
                    const target = index + direction * distance;
                    if (target >= 0 && target < this.count) {
                        this.loadSlide(target);
                    } else if (this.options.loop) {
                        this.loadSlide((target + this.count) % this.count);
                    }
                }
            }
        }

        loadSlide(index) {
            const slide = this.slides[index];
            const state = slide.msl;
            if (state.loaded) {
                return;
            }
            state.loaded = true;
            state.image.addEventListener('load', () => {
                slide.classList.add('msl-slide--loaded');
                if (index === this.index) {
                    this.updateZoomButtons();
                }
            }, { once: true });
            state.image.addEventListener('error', () => {
                slide.classList.add('msl-slide--error');
                slide.append(createElement('p', { className: 'msl-error', text: this.labels.error }));
            }, { once: true });
            state.image.src = this.items[index].src;
            this.applyImageTransform(index);
        }

        // ------------------------------------------------------------ toolbar features

        showBars() {
            this.root.classList.remove('msl--bars-hidden');
            window.clearTimeout(this.hideTimer);
            if (this.options.hideBarsDelay > 0) {
                this.hideTimer = window.setTimeout(() => {
                    const focused = document.activeElement;
                    const keyboardFocus = focused instanceof Element && focused.closest('.msl-bar') !== null
                        && focused.matches(':focus-visible');
                    if (keyboardFocus || this.root.querySelector('.msl-bar:hover, .msl-thumbs:hover')) {
                        this.showBars();

                        return;
                    }
                    this.root.classList.add('msl--bars-hidden');
                }, this.options.hideBarsDelay);
            }
        }

        toggleThumbnails(force) {
            const open = typeof force === 'boolean' ? force : !this.root.classList.contains('msl--thumbs-open');
            this.root.classList.toggle('msl--thumbs-open', open);
            if (this.thumbToggle) {
                this.thumbToggle.setAttribute('aria-expanded', String(open));
            }
            window.setTimeout(() => {
                this.clampPan();
                this.applyZoom(false);
                this.centerThumbnail();
            }, this.speed);
        }

        centerThumbnail() {
            const button = this.thumbButtons && this.thumbButtons[this.index];
            if (!button || !this.thumbStrip) {
                return;
            }
            const left = button.offsetLeft - (this.thumbStrip.clientWidth - button.offsetWidth) / 2;
            if (typeof this.thumbStrip.scrollTo === 'function') {
                this.thumbStrip.scrollTo({ left: Math.max(0, left), behavior: this.speed > 0 ? 'smooth' : 'auto' });
            } else {
                this.thumbStrip.scrollLeft = Math.max(0, left);
            }
        }

        enableThumbDrag() {
            let start = null;
            const strip = this.thumbStrip;
            strip.addEventListener('pointerdown', (event) => {
                if (event.pointerType !== 'mouse' || event.button !== 0) {
                    return;
                }
                start = { x: event.clientX, scroll: strip.scrollLeft };
                this.thumbDragged = false;
            });
            strip.addEventListener('pointermove', (event) => {
                if (!start) {
                    return;
                }
                const delta = event.clientX - start.x;
                if (Math.abs(delta) > 5) {
                    this.thumbDragged = true;
                    strip.classList.add('msl-thumbs-strip--dragging');
                }
                strip.scrollLeft = start.scroll - delta;
            });
            const end = () => {
                start = null;
                strip.classList.remove('msl-thumbs-strip--dragging');
                window.setTimeout(() => {
                    this.thumbDragged = false;
                }, 0);
            };
            strip.addEventListener('pointerup', end);
            strip.addEventListener('pointerleave', end);
        }

        toggleAutoplay() {
            if (this.playing) {
                this.stopAutoplay();
            } else {
                this.startAutoplay();
            }
        }

        startAutoplay() {
            if (!this.playButton) {
                return;
            }
            this.playing = true;
            this.updatePlayButton();
            this.scheduleAutoplay();
        }

        stopAutoplay() {
            this.playing = false;
            window.clearTimeout(this.autoplayTimer);
            this.progress.style.transition = 'none';
            this.progress.style.transform = 'scaleX(0)';
            this.root.classList.remove('msl--playing');
            this.updatePlayButton();
        }

        scheduleAutoplay() {
            window.clearTimeout(this.autoplayTimer);
            const interval = Math.max(this.options.autoplayInterval, this.speed + 100);
            this.root.classList.add('msl--playing');
            this.progress.style.transition = 'none';
            this.progress.style.transform = 'scaleX(0)';
            void this.progress.offsetWidth;
            this.progress.style.transition = 'transform ' + interval + 'ms linear';
            this.progress.style.transform = 'scaleX(1)';
            this.autoplayTimer = window.setTimeout(() => {
                if (this.neighbourIndex(1) === -1) {
                    this.stopAutoplay();

                    return;
                }
                this.next(true);
            }, interval);
        }

        updatePlayButton() {
            if (!this.playButton) {
                return;
            }
            const name = this.playing ? 'pause' : 'play';
            this.playButton.setAttribute('aria-pressed', String(this.playing));
            this.playButton.setAttribute('aria-label', this.labels[name]);
            this.playButton.title = this.labels[name];
            this.playButton.replaceChildren(createIcon(name));
        }

        toggleFullscreen() {
            if (document.fullscreenElement) {
                document.exitFullscreen().catch(() => {});
            } else if (this.root.requestFullscreen) {
                this.root.requestFullscreen().catch(() => {});
            }
        }

        onFullscreenChange() {
            if (!this.fullscreenButton) {
                return;
            }
            const active = document.fullscreenElement === this.root;
            const name = active ? 'exitFullscreen' : 'fullscreen';
            this.fullscreenButton.setAttribute('aria-pressed', String(active));
            this.fullscreenButton.setAttribute('aria-label', this.labels[name]);
            this.fullscreenButton.title = this.labels[name];
            this.fullscreenButton.replaceChildren(createIcon(name));
        }

        rotate(degrees) {
            const transform = this.transforms[this.index];
            transform.rotate += degrees;
            this.resetZoom(false);
            this.applyImageTransform(this.index);
        }

        flip(axis) {
            const transform = this.transforms[this.index];
            // A flip of a sideways image mirrors the other screen axis.
            const sideways = Math.abs(transform.rotate / 90) % 2 === 1;
            const flipX = (axis === 'x') !== sideways;
            if (flipX) {
                transform.flipX *= -1;
            } else {
                transform.flipY *= -1;
            }
            this.applyImageTransform(this.index);
        }

        applyImageTransform(index) {
            const transform = this.transforms[index];
            const slide = this.slides[index];
            const sideways = Math.abs(transform.rotate / 90) % 2 === 1;
            slide.classList.toggle('msl-slide--sideways', sideways);
            slide.msl.image.style.transform = 'rotate(' + transform.rotate + 'deg) scale('
                + transform.flipX + ', ' + transform.flipY + ')';
        }

        // ------------------------------------------------------------ zoom

        currentFrame() {
            return this.slides[this.index].msl.frame;
        }

        /** Size of the image on screen at zoom 1, taking rotation into account. */
        baseSize() {
            const image = this.slides[this.index].msl.image;
            const sideways = Math.abs(this.transforms[this.index].rotate / 90) % 2 === 1;

            return sideways
                ? { width: image.offsetHeight, height: image.offsetWidth }
                : { width: image.offsetWidth, height: image.offsetHeight };
        }

        actualSizeScale() {
            const image = this.slides[this.index].msl.image;
            if (!image.naturalWidth || !image.offsetWidth) {
                return 1;
            }

            return clamp(image.naturalWidth / image.offsetWidth, 1, this.options.maxZoom);
        }

        zoomBy(steps) {
            this.zoomTo(this.zoom.scale + steps, null, null, true);
        }

        toggleActualSize() {
            if (this.zoom.scale > 1) {
                this.resetZoom(true);

                return;
            }
            const scale = this.actualSizeScale();
            this.zoomTo(scale > 1.05 ? scale : 2, null, null, true);
        }

        /** Zooms to a scale, keeping the given client point (default: centre) in place. */
        zoomTo(scale, clientX, clientY, animate) {
            if (!this.options.zoom) {
                return;
            }
            const target = clamp(scale, 1, this.options.maxZoom);
            const frame = this.currentFrame();
            const rect = frame.getBoundingClientRect();
            const centreX = rect.left + rect.width / 2 - this.zoom.x;
            const centreY = rect.top + rect.height / 2 - this.zoom.y;
            const pointX = clientX === null || clientX === undefined ? centreX : clientX;
            const pointY = clientY === null || clientY === undefined ? centreY : clientY;
            const offsetX = pointX - centreX;
            const offsetY = pointY - centreY;
            const ratio = target / this.zoom.scale;

            this.zoom.x = offsetX - (offsetX - this.zoom.x) * ratio;
            this.zoom.y = offsetY - (offsetY - this.zoom.y) * ratio;
            this.zoom.scale = target;
            this.clampPan();
            this.applyZoom(animate);
        }

        resetZoom(animate) {
            this.zoom = { scale: 1, x: 0, y: 0 };
            if (this.slides) {
                this.applyZoom(animate);
            }
        }

        clampPan() {
            const frame = this.currentFrame();
            const size = this.baseSize();
            const maxX = Math.max(0, (size.width * this.zoom.scale - frame.clientWidth) / 2);
            const maxY = Math.max(0, (size.height * this.zoom.scale - frame.clientHeight) / 2);
            this.zoom.x = clamp(this.zoom.x, -maxX, maxX);
            this.zoom.y = clamp(this.zoom.y, -maxY, maxY);
        }

        applyZoom(animate) {
            const frame = this.currentFrame();
            frame.style.transitionDuration = animate ? Math.min(this.speed, 300) + 'ms' : '0ms';
            frame.style.transform = this.zoom.scale === 1
                ? ''
                : 'translate3d(' + this.zoom.x + 'px, ' + this.zoom.y + 'px, 0) scale(' + this.zoom.scale + ')';
            this.root.classList.toggle('msl--zoomed', this.zoom.scale > 1);
            this.updateZoomButtons();
        }

        updateZoomButtons() {
            if (!this.zoomInButton) {
                return;
            }
            this.zoomInButton.disabled = this.zoom.scale >= this.options.maxZoom;
            this.zoomOutButton.disabled = this.zoom.scale <= 1;
        }

        // ------------------------------------------------------------ gestures

        onPointerDown(event) {
            if (this.closing || (event.pointerType === 'mouse' && event.button !== 0)) {
                return;
            }
            if (typeof this.stage.setPointerCapture === 'function') {
                try {
                    this.stage.setPointerCapture(event.pointerId);
                } catch {
                    // pointer already released
                }
            }
            this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

            if (this.pointers.size === 2 && this.options.zoom) {
                const [first, second] = Array.from(this.pointers.values());
                this.gesture = {
                    type: 'pinch',
                    distance: Math.hypot(second.x - first.x, second.y - first.y) || 1,
                    scale: this.zoom.scale,
                };

                return;
            }
            if (this.pointers.size === 1) {
                this.gesture = {
                    type: this.zoom.scale > 1 ? 'pan' : 'swipe',
                    startX: event.clientX,
                    startY: event.clientY,
                    lastX: event.clientX,
                    lastY: event.clientY,
                    axis: null,
                    moved: false,
                    onImage: event.target instanceof Element && event.target.closest('.msl-image') !== null,
                    neighbour: -1,
                };
            }
        }

        onPointerMove(event) {
            if (!this.pointers.has(event.pointerId) || !this.gesture) {
                return;
            }
            this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
            const gesture = this.gesture;

            if (gesture.type === 'pinch') {
                const [first, second] = Array.from(this.pointers.values());
                const distance = Math.hypot(second.x - first.x, second.y - first.y);
                this.zoomTo(gesture.scale * distance / gesture.distance, (first.x + second.x) / 2, (first.y + second.y) / 2, false);

                return;
            }

            const dx = event.clientX - gesture.startX;
            const dy = event.clientY - gesture.startY;
            if (Math.hypot(dx, dy) > TAP_DISTANCE) {
                gesture.moved = true;
            }

            if (gesture.type === 'pan') {
                this.zoom.x += event.clientX - gesture.lastX;
                this.zoom.y += event.clientY - gesture.lastY;
                gesture.lastX = event.clientX;
                gesture.lastY = event.clientY;
                this.clampPan();
                this.applyZoom(false);

                return;
            }

            if (gesture.axis === null && gesture.moved) {
                gesture.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
            }
            if (gesture.axis === 'x' && this.count > 1) {
                this.dragTo(dx);
            }
        }

        dragTo(dx) {
            const gesture = this.gesture;
            const direction = dx < 0 ? 1 : -1;
            const neighbour = this.neighbourIndex(direction);
            const current = this.slides[this.index];
            // Rubber band at the ends when not looping.
            const offset = neighbour === -1 ? dx / 3 : dx;

            if (gesture.neighbour !== -1 && gesture.neighbour !== neighbour) {
                const old = this.slides[gesture.neighbour];
                if (old !== current) {
                    old.classList.remove('msl-slide--visible');
                    this.visibleSlides.delete(old);
                }
            }
            gesture.neighbour = neighbour;
            gesture.direction = direction;

            this.place(current, 0, offset, false);
            if (neighbour !== -1 && neighbour !== this.index) {
                const slide = this.slides[neighbour];
                this.makeVisible(slide);
                this.loadSlide(neighbour);
                this.place(slide, direction * 100, offset, false);
            }
        }

        onPointerUp(event, cancelled) {
            if (!this.pointers.has(event.pointerId)) {
                return;
            }
            this.pointers.delete(event.pointerId);
            const gesture = this.gesture;
            if (!gesture) {
                return;
            }

            if (gesture.type === 'pinch') {
                if (this.pointers.size === 1) {
                    const [remaining] = Array.from(this.pointers.values());
                    this.gesture = {
                        type: 'pan', startX: remaining.x, startY: remaining.y, lastX: remaining.x, lastY: remaining.y,
                        moved: true, axis: null, onImage: false, neighbour: -1,
                    };
                } else if (this.pointers.size === 0) {
                    this.gesture = null;
                }
                if (this.zoom.scale < 1.05) {
                    this.resetZoom(true);
                }

                return;
            }
            if (this.pointers.size > 0) {
                return;
            }
            this.gesture = null;

            if (gesture.type === 'swipe' && gesture.axis === 'x' && this.count > 1) {
                const dx = event.clientX - gesture.startX;
                if (!cancelled && Math.abs(dx) >= this.options.swipeThreshold && gesture.neighbour !== -1) {
                    this.show(gesture.neighbour, { direction: gesture.direction, fromDrag: true });
                } else {
                    this.snapBack(gesture);
                }

                return;
            }
            if (!cancelled && !gesture.moved) {
                this.onTap(event, gesture);
            }
        }

        snapBack(gesture) {
            this.place(this.slides[this.index], 0, 0, true);
            if (gesture.neighbour !== -1 && gesture.neighbour !== this.index) {
                this.place(this.slides[gesture.neighbour], gesture.direction * 100, 0, true);
            }
            window.clearTimeout(this.hideSlidesTimer);
            this.hideSlidesTimer = window.setTimeout(() => this.hideInactiveSlides(), this.speed + 20);
        }

        onTap(event, gesture) {
            const now = Date.now();
            const last = this.lastTap;
            if (gesture.onImage && last && now - last.time < DOUBLE_TAP_DELAY
                && Math.hypot(event.clientX - last.x, event.clientY - last.y) < TAP_DISTANCE * 3) {
                this.lastTap = null;
                if (this.zoom.scale > 1) {
                    this.resetZoom(true);
                } else {
                    const scale = this.actualSizeScale();
                    this.zoomTo(scale > 1.05 ? scale : 2, event.clientX, event.clientY, true);
                }

                return;
            }
            this.lastTap = { time: now, x: event.clientX, y: event.clientY };
            if (!gesture.onImage && this.options.closable && this.zoom.scale === 1) {
                this.close();
            }
        }

        onWheel(event) {
            event.preventDefault();
            if (event.ctrlKey && this.options.zoom) {
                // Trackpad pinch reports as ctrl+wheel.
                this.zoomTo(this.zoom.scale * Math.exp(-event.deltaY * 0.01), event.clientX, event.clientY, false);

                return;
            }
            if (this.zoom.scale > 1) {
                this.zoom.x -= event.deltaX;
                this.zoom.y -= event.deltaY;
                this.clampPan();
                this.applyZoom(false);

                return;
            }
            if (!this.options.mousewheel) {
                return;
            }
            const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
            const now = Date.now();
            if (Math.abs(delta) < 4 || now - this.lastWheel < Math.max(WHEEL_DELAY, this.speed)) {
                return;
            }
            this.lastWheel = now;
            if (delta > 0) {
                this.next();
            } else {
                this.prev();
            }
        }

        onKeyDown(event) {
            if (activeLightbox !== this || this.closing) {
                return;
            }
            this.showBars();
            if (event.key === 'Tab') {
                this.trapFocus(event);

                return;
            }
            if (event.key === 'Escape' && this.options.escKey) {
                if (document.fullscreenElement) {
                    return;
                }
                event.preventDefault();
                this.close();

                return;
            }
            if (!this.options.keyboard || event.altKey || event.ctrlKey || event.metaKey) {
                return;
            }
            const actions = {
                ArrowLeft: () => this.prev(),
                ArrowRight: () => this.next(),
                Home: () => this.goTo(0),
                End: () => this.goTo(this.count - 1),
                '+': () => this.zoomBy(1),
                '=': () => this.zoomBy(1),
                '-': () => this.zoomBy(-1),
            };
            if (actions[event.key]) {
                event.preventDefault();
                actions[event.key]();
            }
        }

        trapFocus(event) {
            // Moves focus manually: browsers differ in what Tab reaches (Safari skips buttons by default).
            event.preventDefault();
            const focusable = Array.from(this.root.querySelectorAll(FOCUSABLE))
                .filter((element) => !element.hidden && element.getClientRects().length > 0);
            if (focusable.length === 0) {
                return;
            }
            const current = focusable.indexOf(document.activeElement);
            const next = current === -1
                ? (event.shiftKey ? focusable.length - 1 : 0)
                : (current + (event.shiftKey ? -1 : 1) + focusable.length) % focusable.length;
            focusable[next].focus();
        }

        onResize() {
            if (this.zoom.scale > 1) {
                this.clampPan();
                this.applyZoom(false);
            }
            this.centerThumbnail();
        }

        // ------------------------------------------------------------ close

        close(settings) {
            const options = settings || {};
            if (this.closing) {
                return;
            }
            this.closing = true;
            if (activeLightbox === this) {
                activeLightbox = null;
            }
            this.stopAutoplay();
            window.clearTimeout(this.hideTimer);
            window.clearTimeout(this.hideSlidesTimer);
            this.unbindEvents();

            if (document.fullscreenElement === this.root) {
                document.exitFullscreen().catch(() => {});
            }

            if (this.options.hash && !options.fromHistory) {
                if (this.ownsHistoryEntry && window.history.state && window.history.state.msLightbox === this.gallery.id) {
                    window.history.back();
                } else {
                    window.history.replaceState(window.history.state, '', urlWithoutHash());
                }
            }

            const finish = () => {
                this.root.remove();
                this.unlockPage();
                // Return to the link of the image the visitor ended on, so keyboard users continue from there.
                const current = this.items[this.index].element;
                const focusTarget = current && current.isConnected ? current : this.restoreFocus;
                if (focusTarget && typeof focusTarget.focus === 'function') {
                    focusTarget.focus({ preventScroll: true });
                }
                this.dispatch('close');
            };

            this.root.classList.remove('msl--open');
            this.root.classList.add('msl--closing');
            if (options.immediate || this.speed === 0) {
                finish();
            } else {
                window.setTimeout(finish, Math.min(this.speed, 300));
            }
        }
    }

    // ---------------------------------------------------------------- public API

    function init(container, options) {
        if (!(container instanceof Element)) {
            throw new TypeError('MsLightbox.init() expects an element.');
        }
        const existing = elementGalleries.get(container);
        if (existing && existing.root === container) {
            existing.destroy();
        }

        return new Gallery(container, null, normalizeOptions(
            readGlobalDefaults(),
            parseJson(container.getAttribute('data-ms-lightbox')),
            options,
        ));
    }

    function initElements(elements, options) {
        return new Gallery(null, Array.from(elements), normalizeOptions(readGlobalDefaults(), options));
    }

    function openFromHash() {
        const hash = parseHash();
        if (!hash || activeLightbox) {
            return;
        }
        const gallery = galleries.get(hash.id);
        if (gallery && gallery.options.hash) {
            gallery.open(hash.slide, { fromHash: true });
        }
    }

    function onHistoryChange() {
        const hash = parseHash();
        if (activeLightbox) {
            if (!hash || hash.id !== activeLightbox.gallery.id) {
                activeLightbox.close({ fromHistory: true });
            } else if (hash.slide !== activeLightbox.index && hash.slide >= 0 && hash.slide < activeLightbox.count) {
                activeLightbox.goTo(hash.slide);
            }

            return;
        }
        openFromHash();
    }

    /** Initialises every [data-ms-lightbox] container and groups the remaining loose links. */
    function autoInit() {
        const containers = document.querySelectorAll('[data-ms-lightbox]');
        for (const container of containers) {
            if (!elementGalleries.has(container)) {
                init(container);
            }
        }

        const defaults = normalizeOptions(readGlobalDefaults());
        const groups = new Map();
        for (const element of document.querySelectorAll(defaults.selector)) {
            if (elementGalleries.has(element) || element.closest('[data-ms-lightbox]')) {
                continue;
            }
            const key = element.getAttribute('data-ms-lightbox-group') || element.getAttribute('rel') || '';
            if (!groups.has(key)) {
                groups.set(key, []);
            }
            groups.get(key).push(element);
        }
        for (const elements of groups.values()) {
            initElements(elements);
        }

        openFromHash();
    }

    window.addEventListener('popstate', onHistoryChange);
    window.addEventListener('hashchange', onHistoryChange);

    window.MsLightbox = {
        version: VERSION,
        defaults: DEFAULTS,
        labels: LABELS,
        init,
        initElements,
        autoInit,
        get: (element) => elementGalleries.get(element) || null,
        getActive: () => activeLightbox,
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', autoInit, { once: true });
    } else {
        autoInit();
    }
})(window, document);
