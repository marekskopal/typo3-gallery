#!/usr/bin/env bash
# Checks the frontend of the project built by setup-typo3.sh, served at BASE_URL.
set -uo pipefail

BASE_URL="${BASE_URL:-http://127.0.0.1:8765}"
FAILURES=0
BODY=$(mktemp)

check() {
    local name="$1" path="$2" status="$3"
    shift 3
    local actual
    actual=$(curl -s -o "$BODY" -w '%{http_code}' "$BASE_URL$path")
    if [ "$actual" != "$status" ]; then
        echo "FAIL $name: $path returned $actual, expected $status"
        FAILURES=$((FAILURES + 1))
        return
    fi
    for pattern in "$@"; do
        if [[ "$pattern" == '!'* ]]; then
            if grep -qF -- "${pattern:1}" "$BODY"; then
                echo "FAIL $name: $path contains '${pattern:1}'"
                FAILURES=$((FAILURES + 1))
                return
            fi
        elif ! grep -qF -- "$pattern" "$BODY"; then
            echo "FAIL $name: $path does not contain '$pattern'"
            FAILURES=$((FAILURES + 1))
            return
        fi
    done
    echo "ok   $name"
}

check 'album list' / 200 \
    'class="ms-gallery-list"' 'href="/summer-trip"' 'href="/winter"' 'Photos: 4' '!Hidden album' 'Css/ms-gallery.css'
check 'album detail' /summer-trip 200 \
    'ms-gallery-album__title">Summer trip' '<strong>summer</strong>' 'data-ms-lightbox="{&quot;loop&quot;:true' \
    'data-ms-lightbox-id="album-1"' 'data-ms-lightbox-item=""' 'title="Photo 1"' \
    'data-download-url="/fileadmin/gallery/1.jpg"' 'JavaScript/ms-lightbox.js' 'Css/ms-lightbox.css' 'Back to albums'
check 'slug from upgrade wizard' /winter 200 'ms-gallery-album__title">Winter'
check 'fixed album' /fixed-album 200 'ms-gallery-album__title">Winter' '!Back to albums'
check 'unknown album' /no-such-album 404
check 'hidden album' /hidden-album 404
check 'album by unknown uid' '/?tx_msgallery_gallery%5Baction%5D=show&tx_msgallery_gallery%5Balbum%5D=999' 404

LIGHTBOX_URL=$(curl -s "$BASE_URL/summer-trip" | grep -o '/_assets/[^"]*ms-lightbox.js[^"]*' | head -n 1)
check 'lightbox script is served' "$LIGHTBOX_URL" 200 'window.MsLightbox'

rm -f "$BODY"
if [ "$FAILURES" -gt 0 ]; then
    echo "$FAILURES check(s) failed"
    exit 1
fi
echo 'All checks passed'
