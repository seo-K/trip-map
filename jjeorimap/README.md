# 쩌리맵 (가칭)

인터넷이 끊겨도 열리는 중국 여행 후기 지도입니다. 첫 도시는 상하이입니다.
상위 폴더의 칭다오 일정 사이트와 코드가 분리되어 있고, 배포만 같은 사이트의 `/jjeorimap/` 경로를 씁니다.

## 실행

```sh
npm install
npm run dev      # 개발 서버 (오프라인 저장은 동작하지 않음)
npm test
npm run build && npm run preview   # 오프라인 저장까지 확인
```

## 구조

```text
src/
├─ data/shanghai.ts   장소와 후기 데이터
├─ types/place.ts     데이터 구조
├─ lib/               고덕 링크, 좌표 변환, 지도 스타일
├─ hooks/             지도, 복사, 오프라인 상태, 주소(#) 처리
├─ components/        화면 조각 (BEM)
└─ styles/main.scss
netlify/functions/    고덕 보안 키 프록시
public/map/           오프라인 지도, 글꼴, 아이콘
```

## 후기 추가

`src/data/shanghai.ts`에서 장소의 `review`를 채웁니다. 사진은 `public/photos/`에 넣고 `/photos/파일명`으로 적습니다.

```ts
review: {
  verdict: 'again', // again: 또 갈래요, once: 한 번이면 충분, skip: 안 가도 돼요
  summary: '한 줄 결론',
  good: '좋았던 점',
  bad: '아쉬운 점',
  tip: '팁',
  visitedAt: '2025-01',
},
```

`coord`는 고덕 기준(GCJ-02) `[경도, 위도]`입니다. 배경 지도에 그릴 때만 WGS84로 바꿉니다.

## 배포

저장소에 연결된 칭다오 사이트의 `/jjeorimap/` 경로에 함께 배포합니다. 설정은 상위 폴더의 `netlify.toml`과 `scripts/build-site.sh`에 있습니다. 다른 경로로 옮길 때는 빌드할 때 `SITE_BASE`를 바꿉니다.

환경 변수는 칭다오 사이트에 있는 값을 같이 씁니다. 값은 저장소에 적지 않습니다.

| 이름 | 값 |
|---|---|
| `AMAP_KEY` | API 키 (브라우저에 공개되는 값) |
| `AMAP_SECURITY_CODE` | 보안 키. 범위에 Functions 포함 |

- 온라인이면 고덕지도를, 키가 없거나 연결에 실패하면 오프라인 지도를 보여 줍니다. 지도 오른쪽 아래 버튼으로 직접 바꿀 수도 있습니다.
- 보안 키는 `netlify/functions/amap-service.mts`가 서버에서 붙입니다. 다만 칭다오 화면이 쓰는 `amap.config.js`에는 보안 키가 들어 있습니다.
- 고덕 콘솔에서 키에 도메인 제한을 걸었다면 사이트 주소를 추가해야 합니다.

## 지도 데이터

`public/map/shanghai.pmtiles`는 [Protomaps](https://protomaps.com) 배경 지도에서 상하이 시내와 주가각만 잘라 낸 파일입니다(최대 확대 14).

- 지도 데이터: © OpenStreetMap contributors, ODbL
- 글꼴과 아이콘: [protomaps/basemaps-assets](https://github.com/protomaps/basemaps-assets) (Noto Sans는 SIL OFL)
