import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

let MsLightbox;

function render(html) {
    document.body.innerHTML = html;
    MsLightbox.autoInit();
}

const ALBUM = `
    <div id="album" data-ms-lightbox='{"speed":0,"hideBarsDelay":0}' data-ms-lightbox-id="album-7">
        <a id="a1" href="/img/1.jpg" title="First" data-ms-lightbox-item data-download-url="/orig/1.jpg"><img src="/thumb/1.jpg" alt="Alt 1"></a>
        <a id="a2" href="/img/2.jpg" data-ms-lightbox-item><img src="/thumb/2.jpg" alt="Alt 2"></a>
        <a id="a3" href="/img/3.jpg" data-caption="Third" data-ms-lightbox-item><img src="/thumb/3.jpg" alt=""></a>
    </div>`;

function click(element, init = {}) {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });
    element.dispatchEvent(event);

    return event;
}

function key(name) {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
}

function root() {
    return document.querySelector('.msl');
}

function counter() {
    return root().querySelector('.msl-counter').textContent;
}

beforeAll(async () => {
    await import('../../../Resources/Public/JavaScript/ms-lightbox.js');
    MsLightbox = window.MsLightbox;
});

beforeEach(() => {
    document.documentElement.lang = 'en';
    window.history.replaceState(null, '', '/gallery');
});

afterEach(() => {
    const active = MsLightbox.getActive();
    if (active) {
        active.close({ immediate: true, fromHistory: true });
    }
    document.body.innerHTML = '';
});

describe('initialisation', () => {
    it('exposes the API', () => {
        expect(MsLightbox.version).toMatch(/^\d+\.\d+\.\d+$/);
        expect(typeof MsLightbox.init).toBe('function');
    });

    it('binds containers and reads the items', () => {
        render(ALBUM);
        const gallery = MsLightbox.get(document.getElementById('album'));
        expect(gallery).not.toBeNull();
        expect(gallery.id).toBe('album-7');

        const items = gallery.getItems();
        expect(items).toHaveLength(3);
        expect(items[0]).toMatchObject({ caption: 'First', alt: 'Alt 1' });
        expect(items[0].src).toMatch(/\/img\/1\.jpg$/);
        expect(items[0].thumb).toMatch(/\/thumb\/1\.jpg$/);
        expect(items[0].downloadUrl).toMatch(/\/orig\/1\.jpg$/);
        expect(items[1].caption).toBe('Alt 2');
        expect(items[1].downloadUrl).toBe(items[1].src);
        expect(items[2].caption).toBe('Third');
    });

    it('coerces options from the data attribute and global defaults', () => {
        render(`
            <script type="application/json" data-ms-lightbox-defaults>{"loop":"0","speed":"250","zoom":"false","hash":"","galleryId":""}</script>
            <div id="c" data-ms-lightbox='{"zoom":1,"autoplayInterval":"abc"}'><a href="/a.jpg" data-ms-lightbox-item></a></div>`);
        const { options } = MsLightbox.get(document.getElementById('c'));
        expect(options.loop).toBe(false);
        expect(options.speed).toBe(250);
        expect(options.zoom).toBe(true);
        expect(options.autoplayInterval).toBe(5000);
        // An empty string is how TypoScript renders a false site setting.
        expect(options.hash).toBe(false);
        expect(options.galleryId).toBe('');
    });

    it('ignores invalid JSON', () => {
        render('<div id="c" data-ms-lightbox="{nope"><a href="/a.jpg" data-ms-lightbox-item></a></div>');
        expect(MsLightbox.get(document.getElementById('c')).options.loop).toBe(true);
    });

    it('groups loose links by rel', () => {
        render(`
            <a id="n1" class="ms-lightbox-item" rel="news" href="/n1.jpg"></a>
            <a id="n2" class="ms-lightbox-item" rel="news" href="/n2.jpg"></a>
            <a id="o1" class="ms-lightbox-item" href="/o1.jpg"></a>`);
        const news = MsLightbox.get(document.getElementById('n1'));
        expect(news).toBe(MsLightbox.get(document.getElementById('n2')));
        expect(news.getItems()).toHaveLength(2);
        expect(MsLightbox.get(document.getElementById('o1'))).not.toBe(news);
    });

    it('drops items with unsafe URLs', () => {
        render('<a id="x" class="ms-lightbox-item" href="javascript:alert(1)"></a>');
        expect(MsLightbox.get(document.getElementById('x')).getItems()).toHaveLength(0);
    });
});

describe('opening and navigation', () => {
    it('opens on click at the clicked image', () => {
        render(ALBUM);
        const event = click(document.getElementById('a2'));
        expect(event.defaultPrevented).toBe(true);
        expect(root()).not.toBeNull();
        expect(root().getAttribute('role')).toBe('dialog');
        expect(counter()).toBe('2 / 3');
    });

    it('leaves modified clicks to the browser', () => {
        render(ALBUM);
        const event = click(document.getElementById('a1'), { ctrlKey: true });
        expect(event.defaultPrevented).toBe(false);
        expect(root()).toBeNull();
    });

    it('navigates with buttons and keys, looping by default', () => {
        render(ALBUM);
        click(document.getElementById('a3'));
        root().querySelector('.msl-arrow--next').click();
        expect(counter()).toBe('1 / 3');
        key('ArrowLeft');
        expect(counter()).toBe('3 / 3');
        key('Home');
        expect(counter()).toBe('1 / 3');
        key('End');
        expect(counter()).toBe('3 / 3');
    });

    it('stops at the ends without loop', () => {
        render(ALBUM.replace('"speed":0', '"speed":0,"loop":false'));
        click(document.getElementById('a1'));
        key('ArrowLeft');
        expect(counter()).toBe('1 / 3');
        expect(root().querySelector('.msl-arrow--prev').getAttribute('aria-disabled')).toBe('true');
    });

    it('shows captions as text only', () => {
        render('<div data-ms-lightbox=\'{"speed":0}\'><a id="x" href="/a.jpg" title="<b>bold</b>" data-ms-lightbox-item></a></div>');
        click(document.getElementById('x'));
        const caption = root().querySelector('.msl-caption');
        expect(caption.textContent).toBe('<b>bold</b>');
        expect(caption.querySelector('b')).toBeNull();
    });

    it('points the download button at the download URL', () => {
        render(ALBUM);
        click(document.getElementById('a1'));
        const link = root().querySelector('.msl-btn--download');
        expect(link.getAttribute('href')).toMatch(/\/orig\/1\.jpg$/);
        expect(link.hasAttribute('download')).toBe(true);
    });

    it('loads the current image and its neighbours only', () => {
        render(ALBUM.replace('</div>', '<a href="/img/4.jpg" data-ms-lightbox-item></a><a href="/img/5.jpg" data-ms-lightbox-item></a></div>'));
        click(document.getElementById('a1'));
        const sources = Array.from(root().querySelectorAll('.msl-image')).map((image) => image.getAttribute('src'));
        expect(sources[0]).toMatch(/1\.jpg$/);
        expect(sources[1]).toMatch(/2\.jpg$/);
        expect(sources[4]).toMatch(/5\.jpg$/);
        expect(sources[2]).toBeNull();
        expect(sources[3]).toBeNull();
    });

    it('dispatches events', () => {
        render(ALBUM);
        const seen = [];
        const album = document.getElementById('album');
        for (const name of ['open', 'change', 'close']) {
            album.addEventListener('ms-lightbox:' + name, (event) => seen.push(name + ':' + event.detail.index));
        }
        click(document.getElementById('a1'));
        key('ArrowRight');
        MsLightbox.getActive().close({ immediate: true });
        expect(seen).toEqual(['open:0', 'change:1', 'close:1']);
    });
});

describe('closing', () => {
    it('closes with Escape, unlocks the page and restores focus', () => {
        render(ALBUM);
        const link = document.getElementById('a1');
        link.focus();
        click(link);
        expect(document.documentElement.style.overflow).toBe('hidden');
        key('Escape');
        expect(root()).toBeNull();
        expect(document.documentElement.style.overflow).toBe('');
        expect(document.activeElement).toBe(link);
        expect(MsLightbox.getActive()).toBeNull();
    });

    it('closes with the close button', () => {
        render(ALBUM);
        click(document.getElementById('a1'));
        root().querySelector('.msl-btn--close').click();
        expect(root()).toBeNull();
    });
});

describe('features', () => {
    it('renders the toolbar buttons of the enabled features', () => {
        render(ALBUM);
        click(document.getElementById('a1'));
        for (const name of ['zoomIn', 'zoomOut', 'actualSize', 'rotateLeft', 'rotateRight', 'flipHorizontal', 'flipVertical', 'play', 'download', 'close']) {
            expect(root().querySelector('.msl-btn--' + name), name).not.toBeNull();
        }
    });

    it('omits disabled features', () => {
        render(ALBUM.replace('"speed":0', '"speed":0,"zoom":false,"rotate":false,"autoplay":false,"download":false,"thumbnails":false,"counter":false'));
        click(document.getElementById('a1'));
        for (const name of ['zoomIn', 'rotateLeft', 'play', 'download']) {
            expect(root().querySelector('.msl-btn--' + name), name).toBeNull();
        }
        expect(root().querySelector('.msl-thumbs')).toBeNull();
        expect(root().querySelector('.msl-counter').hidden).toBe(true);
    });

    it('toggles the thumbnail strip, hidden by default', () => {
        render(ALBUM);
        click(document.getElementById('a2'));
        expect(root().classList.contains('msl--thumbs-open')).toBe(false);
        const thumbs = root().querySelectorAll('.msl-thumb');
        expect(thumbs).toHaveLength(3);
        expect(thumbs[1].getAttribute('aria-current')).toBe('true');
        root().querySelector('.msl-thumbs-toggle').click();
        expect(root().classList.contains('msl--thumbs-open')).toBe(true);
        thumbs[2].click();
        expect(counter()).toBe('3 / 3');
    });

    it('rotates and flips the current image', () => {
        render(ALBUM);
        click(document.getElementById('a1'));
        root().querySelector('.msl-btn--rotateRight').click();
        const image = root().querySelector('.msl-image');
        expect(image.style.transform).toBe('rotate(90deg) scale(1, 1)');
        // Sideways, a horizontal flip mirrors the image's own vertical axis.
        root().querySelector('.msl-btn--flipHorizontal').click();
        expect(image.style.transform).toBe('rotate(90deg) scale(1, -1)');
        expect(image.closest('.msl-slide').classList.contains('msl-slide--sideways')).toBe(true);
    });

    it('toggles the slideshow', () => {
        render(ALBUM);
        click(document.getElementById('a1'));
        const button = root().querySelector('.msl-btn--play');
        button.click();
        expect(button.getAttribute('aria-pressed')).toBe('true');
        expect(root().classList.contains('msl--playing')).toBe(true);
        key('ArrowRight');
        expect(button.getAttribute('aria-pressed')).toBe('false');
    });

    it('uses the labels of the page language', () => {
        document.documentElement.lang = 'cs-CZ';
        render(ALBUM);
        click(document.getElementById('a1'));
        expect(root().querySelector('.msl-btn--close').getAttribute('aria-label')).toBe('Zavřít');
    });
});

describe('hash', () => {
    it('writes the open image to the URL and removes it on close', () => {
        render(ALBUM);
        click(document.getElementById('a1'));
        expect(window.location.hash).toBe('#lg=album-7&slide=0');
        key('ArrowRight');
        expect(window.location.hash).toBe('#lg=album-7&slide=1');
        MsLightbox.getActive().close({ immediate: true, fromHistory: true });
    });

    it('opens the gallery from the URL', () => {
        window.history.replaceState(null, '', '/gallery#lg=album-7&slide=2');
        render(ALBUM);
        expect(root()).not.toBeNull();
        expect(counter()).toBe('3 / 3');
        MsLightbox.getActive().close({ immediate: true });
        expect(window.location.hash).toBe('');
    });

    it('does not touch the URL when disabled', () => {
        render(ALBUM.replace('"speed":0', '"speed":0,"hash":false'));
        click(document.getElementById('a1'));
        expect(window.location.hash).toBe('');
    });
});
