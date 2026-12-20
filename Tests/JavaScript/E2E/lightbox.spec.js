import { expect, test } from '@playwright/test';

const FIXTURE = '/Tests/JavaScript/Fixtures/index.html';

const lightbox = (page) => page.locator('.msl');
const counter = (page) => page.locator('.msl-counter');
const currentSlide = (page) => page.locator('.msl-slide[aria-hidden="false"]');

async function openAlbum(page, index = 0) {
    await page.goto(FIXTURE);
    await page.locator('#album a').nth(index).click();
    await expect(lightbox(page)).toBeVisible();
    await expect(currentSlide(page)).toHaveClass(/msl-slide--loaded/);
    // Wait for the opening zoom animation, which changes the image's box.
    await expect(page.locator('.msl-slide--start')).toHaveCount(0);
}

test.describe('desktop', () => {
    test.skip(({ isMobile }) => isMobile, 'desktop interactions');

    test('opens, navigates and closes with the keyboard', async ({ page }) => {
        await openAlbum(page, 1);
        await expect(counter(page)).toHaveText('2 / 4');
        await expect(page.locator('.msl-caption')).toHaveText('Second image');

        await page.keyboard.press('ArrowRight');
        await expect(counter(page)).toHaveText('3 / 4');
        await page.keyboard.press('End');
        await page.keyboard.press('ArrowRight');
        await expect(counter(page)).toHaveText('1 / 4');

        await page.keyboard.press('Escape');
        await expect(lightbox(page)).toHaveCount(0);
        await expect(page.locator('#album a').nth(0)).toBeFocused();
    });

    test('keeps focus inside the dialog', async ({ page }) => {
        await openAlbum(page);
        await expect(lightbox(page)).toBeFocused();
        for (let i = 0; i < 20; i++) {
            await page.keyboard.press('Tab');
            const inside = await page.evaluate(() => document.querySelector('.msl').contains(document.activeElement));
            expect(inside).toBe(true);
        }
    });

    test('closes on a click beside the image but not on the image', async ({ page }) => {
        await openAlbum(page);
        const box = await currentSlide(page).locator('.msl-image').boundingBox();
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await page.waitForTimeout(400);
        await expect(lightbox(page)).toHaveCount(1);

        await page.mouse.click(box.x / 2, box.y + 30);
        await expect(lightbox(page)).toHaveCount(0);
    });

    test('changes the image by dragging with the mouse', async ({ page }) => {
        await openAlbum(page);
        const viewport = page.viewportSize();
        const y = viewport.height / 2;
        await page.mouse.move(viewport.width * 0.7, y);
        await page.mouse.down();
        await page.mouse.move(viewport.width * 0.5, y, { steps: 8 });
        await page.mouse.move(viewport.width * 0.3, y, { steps: 8 });
        await page.mouse.up();
        await expect(counter(page)).toHaveText('2 / 4');
    });

    test('changes the image with the mouse wheel', async ({ page }) => {
        await openAlbum(page);
        const viewport = page.viewportSize();
        await page.mouse.move(viewport.width / 2, viewport.height / 2);
        await page.mouse.wheel(0, 120);
        await expect(counter(page)).toHaveText('2 / 4');
    });

    test('zooms in, pans and resets', async ({ page }) => {
        await openAlbum(page);
        const frame = currentSlide(page).locator('.msl-frame');
        await page.locator('.msl-btn--zoomIn').click();
        await expect(frame).toHaveAttribute('style', /scale\(2\)/);
        await expect(lightbox(page)).toHaveClass(/msl--zoomed/);

        const box = await frame.boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width / 2 + 100, box.y + box.height / 2, { steps: 5 });
        await page.mouse.up();
        await expect(frame).toHaveAttribute('style', /translate3d\((?!0px)/);
        await expect(counter(page)).toHaveText('1 / 4');

        await page.locator('.msl-btn--zoomOut').click();
        await expect(lightbox(page)).not.toHaveClass(/msl--zoomed/);
    });

    test('zooms on double click', async ({ page }) => {
        await openAlbum(page);
        const image = currentSlide(page).locator('.msl-image');
        await image.dblclick();
        await expect(lightbox(page)).toHaveClass(/msl--zoomed/);
        await image.dblclick();
        await expect(lightbox(page)).not.toHaveClass(/msl--zoomed/);
    });

    test('rotates the image', async ({ page }) => {
        await openAlbum(page);
        await page.locator('.msl-btn--rotateLeft').click();
        await expect(currentSlide(page).locator('.msl-image')).toHaveAttribute('style', /rotate\(-90deg\)/);
        await page.locator('.msl-btn--flipVertical').click();
        await expect(currentSlide(page).locator('.msl-image')).toHaveAttribute('style', /scale\(-1, 1\)/);
    });

    test('shows the thumbnail strip on demand', async ({ page }) => {
        await openAlbum(page);
        const thumbs = page.locator('.msl-thumbs');
        await expect(lightbox(page)).not.toHaveClass(/msl--thumbs-open/);
        await page.locator('.msl-thumbs-toggle').click();
        await expect(lightbox(page)).toHaveClass(/msl--thumbs-open/);
        await expect(thumbs.locator('.msl-thumb')).toHaveCount(4);
        await thumbs.locator('.msl-thumb').nth(3).click();
        await expect(counter(page)).toHaveText('4 / 4');
        await expect(thumbs.locator('.msl-thumb').nth(3)).toHaveClass(/msl-thumb--active/);
    });

    test('plays a slideshow', async ({ page }) => {
        await openAlbum(page);
        await page.evaluate(() => {
            window.MsLightbox.getActive().options.autoplayInterval = 500;
        });
        await page.locator('.msl-btn--play').click();
        await expect(counter(page)).toHaveText('2 / 4', { timeout: 3000 });
        await page.locator('.msl-btn--play').click();
        await expect(page.locator('.msl-btn--play')).toHaveAttribute('aria-pressed', 'false');
    });

    test('renders captions as plain text', async ({ page }) => {
        let dialogOpened = false;
        page.on('dialog', (dialog) => {
            dialogOpened = true;
            dialog.dismiss();
        });
        await openAlbum(page, 3);
        await expect(page.locator('.msl-caption')).toHaveText('<img src=x onerror=alert(1)>');
        await expect(page.locator('.msl-caption img')).toHaveCount(0);
        expect(dialogOpened).toBe(false);
    });

    test('groups loose news links into their own gallery', async ({ page }) => {
        await page.goto(FIXTURE);
        await page.locator('.news-img-wrap a').nth(1).click();
        await expect(counter(page)).toHaveText('2 / 2');
        await expect(page.locator('.msl-caption')).toHaveText('News six');
    });

    test('links to the open image and closes on back', async ({ page }) => {
        await openAlbum(page);
        await expect(page).toHaveURL(/#lg=album-1&slide=0$/);
        await page.keyboard.press('ArrowRight');
        await expect(page).toHaveURL(/#lg=album-1&slide=1$/);
        await page.goBack();
        await expect(lightbox(page)).toHaveCount(0);
        await expect(page).not.toHaveURL(/#lg=/);

        await page.goto(FIXTURE + '#lg=album-1&slide=2');
        await expect(counter(page)).toHaveText('3 / 4');
    });

    test('hides the bars after inactivity', async ({ page }) => {
        await page.goto(FIXTURE);
        await page.evaluate(() => {
            const album = document.getElementById('album');
            album.setAttribute('data-ms-lightbox', '{"speed":200,"hideBarsDelay":500}');
            window.MsLightbox.init(album);
        });
        await page.locator('#album a').first().click();
        const viewport = page.viewportSize();
        await page.mouse.move(viewport.width / 2, viewport.height / 2);
        await expect(lightbox(page)).toHaveClass(/msl--bars-hidden/, { timeout: 3000 });
        await page.mouse.move(viewport.width / 2 + 50, viewport.height / 2);
        await expect(lightbox(page)).not.toHaveClass(/msl--bars-hidden/);
    });
});

test.describe('touch', () => {
    test.skip(({ isMobile }) => !isMobile, 'touch interactions');

    async function swipe(page, fromX, toX) {
        const viewport = page.viewportSize();
        const y = viewport.height / 2;
        await page.locator('.msl-stage').evaluate((stage, { fromX, toX, y }) => {
            const fire = (type, x) => stage.dispatchEvent(new PointerEvent(type, {
                pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true,
            }));
            fire('pointerdown', fromX);
            for (let i = 1; i <= 10; i++) {
                fire('pointermove', fromX + (toX - fromX) * i / 10);
            }
            fire('pointerup', toX);
        }, { fromX, toX, y });
    }

    test('swipes between images', async ({ page }) => {
        await openAlbum(page);
        const { width } = page.viewportSize();
        await swipe(page, width * 0.8, width * 0.2);
        await expect(counter(page)).toHaveText('2 / 4');
        await swipe(page, width * 0.2, width * 0.8);
        await expect(counter(page)).toHaveText('1 / 4');
    });

    test('a short swipe snaps back', async ({ page }) => {
        await openAlbum(page);
        const { width } = page.viewportSize();
        await swipe(page, width * 0.5, width * 0.5 - 20);
        await expect(counter(page)).toHaveText('1 / 4');
        await expect(currentSlide(page)).toHaveAttribute('style', /translate3d\(calc\(0% \+ 0px\)/);
    });
});
