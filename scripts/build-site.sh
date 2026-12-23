#!/bin/sh
set -eu

# 칭다오 일정은 사이트 첫 화면에, 쩌리맵은 /jjeorimap/ 경로에 배포합니다.
# 저장소 전체 대신 필요한 파일만 site 폴더에 모읍니다.
sh scripts/build-config.sh

rm -rf site
mkdir -p site
cp index.html app.js amap.config.js ./*.css site/
cp -R images site/images

npm --prefix jjeorimap ci --include=dev
SITE_BASE=/jjeorimap/ npm --prefix jjeorimap run build
cp -R jjeorimap/dist site/jjeorimap
