import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// 다른 사이트의 하위 경로에 배포할 때 SITE_BASE로 경로를 지정합니다. 예: /jjeorimap/
const base = process.env.SITE_BASE ?? '/';

export default defineConfig({
  base,
  // 보안 키(AMAP_SECURITY_CODE)는 브라우저 코드에 넣지 않습니다. Netlify 함수에서만 읽습니다.
  define: { __AMAP_KEY__: JSON.stringify(process.env.AMAP_KEY?.trim() ?? '') },
  worker: { format: 'es' },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: '쩌리맵 - 상하이 여행 지도',
        short_name: '쩌리맵',
        description: '인터넷이 끊겨도 열리는 상하이 여행 지도',
        lang: 'ko',
        display: 'standalone',
        start_url: base,
        background_color: '#f3f5f4',
        theme_color: '#12406b',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // 지도 데이터와 글꼴까지 첫 방문 때 모두 저장해야 현지에서 오프라인으로 열립니다.
        globPatterns: ['**/*.{html,js,css,png,json,pbf,pmtiles}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      },
    }),
  ],
});
