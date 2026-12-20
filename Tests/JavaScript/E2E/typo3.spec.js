import { expect, test } from '@playwright/test';

// Runs against the TYPO3 project of Tests/Integration/setup-typo3.sh when TYPO3_BASE_URL is set.
const BASE_URL = process.env.TYPO3_BASE_URL;

test.describe('TYPO3 frontend', () => {
    test.skip(!BASE_URL, 'TYPO3_BASE_URL is not set');

    test('opens the album images in the lightbox', async ({ page }) => {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));

        await page.goto(BASE_URL + '/summer-trip');
        await expect(page.locator('.ms-gallery-grid img').first()).toBeVisible();
        await page.locator('.ms-gallery-grid a').nth(1).click();

        await expect(page.locator('.msl-counter')).toHaveText('2 / 4');
        await expect(page.locator('.msl-caption')).toHaveText('Photo 2');
        await expect(page.locator('.msl-slide[aria-hidden="false"]')).toHaveClass(/msl-slide--loaded/);
        await expect(page.locator('.msl-btn--download')).toHaveAttribute('href', /\/fileadmin\/gallery\/2\.jpg$/);
        await expect(page).toHaveURL(/#lg=album-1&slide=1$/);

        await page.keyboard.press('Escape');
        await expect(page.locator('.msl')).toHaveCount(0);
        expect(errors).toEqual([]);
    });

    test('navigates from the album list to an album', async ({ page }) => {
        await page.goto(BASE_URL + '/');
        await page.getByRole('link', { name: /Winter/ }).click();
        await expect(page).toHaveURL(/\/winter$/);
        await expect(page.locator('.ms-gallery-album__title')).toHaveText('Winter');
    });
});
