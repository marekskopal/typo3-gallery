#!/usr/bin/env bash
# Builds a throwaway TYPO3 v14 project on SQLite with this extension, a site using the gallery
# site set and a few albums, so run-tests.sh can check the rendered frontend.
#
# Environment:
#   TYPO3_PROJECT_PATH  where to create the project (required)
#   EXTENSION_PATH      path of this extension (default: repository root)
#   TYPO3_VERSION       composer constraint for TYPO3 (default: ^14.3)
#   GFX_PROCESSOR       ImageMagick or GraphicsMagick (default: ImageMagick)
#   GFX_PROCESSOR_PATH  directory of the processor binaries (default: /usr/bin/)
set -euo pipefail

: "${TYPO3_PROJECT_PATH:?TYPO3_PROJECT_PATH is required}"
EXTENSION_PATH="${EXTENSION_PATH:-$(cd "$(dirname "$0")/../.." && pwd)}"
TYPO3_VERSION="${TYPO3_VERSION:-^14.3}"
GFX_PROCESSOR="${GFX_PROCESSOR:-ImageMagick}"
GFX_PROCESSOR_PATH="${GFX_PROCESSOR_PATH:-/usr/bin/}"
BASE_URL="${BASE_URL:-http://127.0.0.1:8765/}"

rm -rf "$TYPO3_PROJECT_PATH"
mkdir -p "$TYPO3_PROJECT_PATH"
cd "$TYPO3_PROJECT_PATH"

cat > composer.json <<JSON
{
    "name": "local/gallery-integration",
    "type": "project",
    "repositories": [{ "type": "path", "url": "$EXTENSION_PATH", "options": { "symlink": true } }],
    "require": {
        "marekskopal/typo3-gallery": "@dev",
        "typo3/cms-backend": "$TYPO3_VERSION",
        "typo3/cms-fluid-styled-content": "$TYPO3_VERSION",
        "typo3/cms-install": "$TYPO3_VERSION"
    },
    "minimum-stability": "dev",
    "prefer-stable": true,
    "config": {
        "allow-plugins": { "typo3/class-alias-loader": true, "typo3/cms-composer-installers": true }
    }
}
JSON
composer install --no-progress --no-interaction

vendor/bin/typo3 setup \
    --driver=sqlite \
    --admin-username=admin \
    --admin-user-password='Integration-Test-1!' \
    --admin-email=admin@example.com \
    --project-name='Gallery integration' \
    --create-site="$BASE_URL" \
    --server-type=other \
    --no-interaction \
    --force

cat > config/system/additional.php <<PHP
<?php
\$GLOBALS['TYPO3_CONF_VARS']['GFX']['processor'] = '$GFX_PROCESSOR';
\$GLOBALS['TYPO3_CONF_VARS']['GFX']['processor_path'] = '$GFX_PROCESSOR_PATH';
\$GLOBALS['TYPO3_CONF_VARS']['SYS']['trustedHostsPattern'] = '.*';
PHP

# Add the gallery site set and its storage page to the generated site.
SITE_CONFIG=$(ls config/sites/*/config.yaml | head -n 1)
php -r '
$file = $argv[1];
$config = file_get_contents($file);
$config = str_replace("dependencies:\n", "dependencies:\n  - marekskopal/typo3-gallery\n", $config);
$config .= "settings:\n  msgallery:\n    storagePid: \x271\x27\n";
file_put_contents($file, $config);
' "$SITE_CONFIG"
cat >> "$(dirname "$SITE_CONFIG")/setup.typoscript" <<'TS'

page.meta.viewport = width=device-width, initial-scale=1
TS

# Images: 1, 2, 4 and 5 landscape, 3 portrait.
mkdir -p public/fileadmin/gallery
if [ "$GFX_PROCESSOR" = GraphicsMagick ]; then
    CONVERT=("${GFX_PROCESSOR_PATH%/}/gm" convert)
else
    CONVERT=("${GFX_PROCESSOR_PATH%/}/convert")
fi
COLORS=(c0392b 2980b9 27ae60 8e44ad d35400)
for i in 1 2 3 4 5; do
    SIZE=2400x1500
    if [ "$i" = 3 ]; then SIZE=1000x1600; fi
    "${CONVERT[@]}" -size "$SIZE" "xc:#${COLORS[$((i - 1))]}" "public/fileadmin/gallery/$i.jpg"
done

DB=$(ls var/sqlite/*.sqlite | head -n 1)
NOW=$(date +%s)
sha1() {
    if command -v sha1sum >/dev/null; then
        printf %s "$1" | sha1sum | cut -d' ' -f1
    else
        printf %s "$1" | shasum | cut -d' ' -f1
    fi
}
{
    echo "INSERT INTO sys_file_storage (uid,pid,name,driver,configuration,is_default,is_browsable,is_public,is_writable,is_online,auto_extract_metadata,processingfolder) VALUES (1,0,'fileadmin','Local','<?xml version=\"1.0\" encoding=\"utf-8\" standalone=\"yes\" ?><T3FlexForms><data><sheet index=\"sDEF\"><language index=\"lDEF\"><field index=\"basePath\"><value index=\"vDEF\">fileadmin/</value></field><field index=\"pathType\"><value index=\"vDEF\">relative</value></field><field index=\"caseSensitive\"><value index=\"vDEF\">1</value></field></language></sheet></data></T3FlexForms>',1,1,1,1,1,1,'');"
    for i in 1 2 3 4 5; do
        IDENTIFIER="/gallery/$i.jpg"
        SIZE=$(wc -c < "public/fileadmin/gallery/$i.jpg" | tr -d ' ')
        echo "INSERT INTO sys_file (uid,pid,storage,type,identifier,identifier_hash,folder_hash,extension,mime_type,name,sha1,size,tstamp,creation_date,modification_date) VALUES ($i,0,1,'2','$IDENTIFIER','$(sha1 "$IDENTIFIER")','$(sha1 /gallery/)','jpg','image/jpeg','$i.jpg','',$SIZE,$NOW,$NOW,$NOW);"
    done
    # Album 2 has no slug yet, so the upgrade wizard has something to do.
    echo "INSERT INTO tx_msgallery_domain_model_album (uid,pid,title,slug,description,sorting,images,crdate,tstamp) VALUES (1,1,'Summer trip','summer-trip','<p>Photos from the <strong>summer</strong>.</p>',256,4,$NOW,$NOW),(2,1,'Winter','','',512,1,$((NOW - 100)),$NOW),(3,1,'Hidden album','hidden-album','',768,0,$NOW,$NOW);"
    echo "UPDATE tx_msgallery_domain_model_album SET hidden=1 WHERE uid=3;"
    for i in 1 2 3 4; do
        echo "INSERT INTO sys_file_reference (uid,pid,uid_local,uid_foreign,tablenames,fieldname,sorting_foreign,title,tstamp,crdate) VALUES ($i,1,$i,1,'tx_msgallery_domain_model_album','images',$i,'Photo $i',$NOW,$NOW);"
    done
    echo "INSERT INTO sys_file_reference (uid,pid,uid_local,uid_foreign,tablenames,fieldname,sorting_foreign,tstamp,crdate) VALUES (5,1,5,2,'tx_msgallery_domain_model_album','images',1,$NOW,$NOW);"
    echo "DELETE FROM tt_content;"
    echo "INSERT INTO tt_content (uid,pid,CType,header,colPos,sorting,tstamp,crdate) VALUES (10,1,'msgallery_gallery','Gallery',0,256,$NOW,$NOW);"
    echo "INSERT INTO pages (uid,pid,title,slug,doktype,tstamp,crdate,sorting) VALUES (2,1,'Fixed album','/fixed-album',1,$NOW,$NOW,256);"
    echo "INSERT INTO tt_content (uid,pid,CType,header,colPos,sorting,tstamp,crdate,pi_flexform) VALUES (11,2,'msgallery_gallery','Fixed',0,256,$NOW,$NOW,'<?xml version=\"1.0\" encoding=\"utf-8\" standalone=\"yes\" ?><T3FlexForms><data><sheet index=\"sDEF\"><language index=\"lDEF\"><field index=\"settings.showAlbumUid\"><value index=\"vDEF\">2</value></field></language></sheet></data></T3FlexForms>');"
} | sqlite3 "$DB"

vendor/bin/typo3 upgrade:mark:undone msGalleryAlbumSlug
vendor/bin/typo3 upgrade:run msGalleryAlbumSlug --no-interaction
vendor/bin/typo3 cache:flush

cat > router.php <<'PHP'
<?php
if (is_file(__DIR__ . '/public' . parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH))) {
    return false;
}
$_SERVER['SCRIPT_NAME'] = '/index.php';
$_SERVER['SCRIPT_FILENAME'] = __DIR__ . '/public/index.php';
require __DIR__ . '/public/index.php';
PHP

echo "TYPO3 project ready in $TYPO3_PROJECT_PATH. Serve it with:"
echo "  php -S 127.0.0.1:8765 -t $TYPO3_PROJECT_PATH/public $TYPO3_PROJECT_PATH/router.php"
