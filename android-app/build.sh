#!/usr/bin/env bash
# Construit l'APK du site. Lancé par GitHub Actions (.github/workflows/build-apk.yml) ; utilisable aussi à la main
# (Node 18+, Java 17 et Android SDK requis). SKIP_GRADLE=1 : prépare le projet Android sans le compiler.
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$(cd .. && pwd)"
RUN="${GITHUB_RUN_NUMBER:-1}"
VERSION_NAME="${APK_VERSION_NAME:-$(date -u +%Y.%m.%d)}"

echo "▶ 1/6 dépendances"
npm install --no-audit --no-fund

echo "▶ 2/6 copie du site dans www/"
rm -rf www android dist && mkdir -p www dist
tar -C "$ROOT" --exclude=./.git --exclude=./.github --exclude=./android-app --exclude=./tests --exclude=./README.md --exclude=./node_modules -cf - . | tar -C www -xf -
test -f www/index.html

echo "▶ 3/6 projet Android"
npx cap add android
npx cap sync android

echo "▶ 4/6 icônes et écran de démarrage"
RES=android/app/src/main/res
declare -A LEG=([mdpi]=48 [hdpi]=72 [xhdpi]=96 [xxhdpi]=144 [xxxhdpi]=192)
declare -A FG=([mdpi]=108 [hdpi]=162 [xhdpi]=216 [xxhdpi]=324 [xxxhdpi]=432)
for d in "${!LEG[@]}"; do
  s=${LEG[$d]}; f=${FG[$d]}
  convert "$ROOT/assets/icon-512.png" -resize ${s}x${s} "$RES/mipmap-$d/ic_launcher.png"
  convert "$ROOT/assets/icon-512.png" -resize ${s}x${s} \( +clone -alpha extract -fill black -colorize 100 -fill white -draw "circle $((s/2)),$((s/2)) $((s/2)),1" \) -alpha off -compose CopyOpacity -composite "$RES/mipmap-$d/ic_launcher_round.png"
  convert "$ROOT/assets/icon-maskable-512.png" -resize ${f}x${f} "$RES/mipmap-$d/ic_launcher_foreground.png"
done
mkdir -p "$RES/values"
cat > "$RES/values/ic_launcher_background.xml" <<'XML'
<?xml version="1.0" encoding="utf-8"?>
<resources><color name="ic_launcher_background">#162538</color></resources>
XML
find "$RES" -name 'splash*.png' | while read -r f; do
  convert -size 2732x2732 xc:'#162538' \( "$ROOT/assets/icon-512.png" -resize 560x560 \) -gravity center -composite "$f"
done

echo "▶ 5/6 version et signature"
python3 - "$RUN" "$VERSION_NAME" <<'PY'
import re,sys
run,vname=sys.argv[1],sys.argv[2]
p='android/app/build.gradle'; s=open(p).read()
s=re.sub(r'versionCode \d+','versionCode '+run,s)
s=re.sub(r'versionName "[^"]*"','versionName "%s"'%vname,s)
sign='''    signingConfigs {
        release {
            storeFile file("../../signing.jks")
            storePassword "zakat-app"
            keyAlias "zakat"
            keyPassword "zakat-app"
        }
    }
'''
if 'signingConfigs' not in s:
    s=s.replace('    buildTypes {',sign+'    buildTypes {',1)
s=re.sub(r'(buildTypes \{\s*release \{)',r'\1\n            signingConfig signingConfigs.release',s,count=1)
open(p,'w').write(s)
PY
grep -n "signingConfig\|versionCode\|versionName" android/app/build.gradle

if [ "${SKIP_GRADLE:-0}" = "1" ]; then echo "SKIP_GRADLE=1 : arrêt avant la compilation"; exit 0; fi

echo "▶ 6/6 compilation"
( cd android && chmod +x gradlew && ./gradlew --no-daemon assembleRelease )
cp android/app/build/outputs/apk/release/app-release.apk dist/Zakat.apk
ls -la dist
