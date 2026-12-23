export const hasAmapKey = __AMAP_KEY__ !== '';

let loading: Promise<typeof AMap> | null = null;

function appendScript(): Promise<typeof AMap> {
  // 보안 키는 여기에 없습니다. netlify/functions/amap-service.mts가 서버에서 붙입니다.
  window._AMapSecurityConfig = { serviceHost: `${window.location.origin}/_AMapService` };

  return new Promise((resolve, reject) => {
    const params = new URLSearchParams({
      v: '2.0',
      key: __AMAP_KEY__,
      plugin: 'AMap.ToolBar,AMap.Geolocation',
    });
    const script = document.createElement('script');
    const fail = () => {
      script.remove();
      reject(new Error('고덕지도 스크립트를 불러오지 못했습니다.'));
    };
    script.src = `https://webapi.amap.com/maps?${params}`;
    script.onload = () => (window.AMap ? resolve(window.AMap) : fail());
    script.onerror = fail;
    document.head.append(script);
  });
}

/** 고덕 스크립트를 한 번만 불러옵니다. 실패하면 다음 호출에서 다시 시도합니다. */
export function loadAmap(): Promise<typeof AMap> {
  loading ??= appendScript().catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}
