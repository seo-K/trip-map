const PREFIX = '/_AMapService';

/** 고덕 문서의 프록시 규칙입니다. https://lbs.amap.com/api/javascript-api-v2/guide/abc/jscode */
function upstreamFor(path) {
  if (path.startsWith('/v4/map/styles')) return 'https://webapi.amap.com';
  if (path.startsWith('/v3/vectormap')) return 'https://fmap01.amap.com';
  return 'https://restapi.amap.com';
}

/** 고덕 오류 응답에는 요청에 쓴 보안 키가 들어올 수 있어 지웁니다. */
async function withoutSecret(response, contentType, secret) {
  const isText = /json|text|javascript/.test(contentType);
  return isText ? (await response.text()).replaceAll(secret, '') : response.body;
}

/**
 * callback이 있는 응답은 브라우저가 스크립트로 실행합니다(JSONP).
 * Netlify가 nosniff를 붙이므로 스크립트 형식으로 알리지 않으면 실행이 막힙니다.
 */
function contentTypeFor(response, callback) {
  if (callback !== null) return 'text/javascript; charset=utf-8';
  return response.headers.get('content-type') ?? 'application/octet-stream';
}

const ATTEMPT_LIMIT = 3;
const ATTEMPT_TIMEOUT_MS = 3000;

/** 고덕 연결이 가끔 응답 없이 멈춰, 짧게 끊고 다시 요청합니다. 함수 제한 시간 10초 안에 끝나야 합니다. */
async function fetchWithRetry(url, options) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await fetch(url, { ...options, signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS) });
    } catch (error) {
      if (attempt >= ATTEMPT_LIMIT) throw error;
    }
  }
}

/** 보안 키를 브라우저에 내려보내지 않고 서버에서 붙여 고덕으로 전달합니다. */
export default async function amapService(request) {
  const key = process.env.AMAP_KEY;
  // Netlify에 securityJsCode라는 이름으로 등록된 경우도 허용합니다.
  const securityCode = process.env.AMAP_SECURITY_CODE || process.env.securityJsCode;
  if (!key || !securityCode) return new Response('AMap keys are not configured', { status: 503 });

  const { pathname, searchParams } = new URL(request.url);
  // 다른 사람의 키로 이 프록시를 쓰지 못하게 합니다.
  const requestKey = searchParams.get('key');
  if (requestKey !== null && requestKey !== key) return new Response('Forbidden', { status: 403 });

  const callback = searchParams.get('callback');
  if (callback !== null && !/^[\w$.]+$/.test(callback)) return new Response('Bad Request', { status: 400 });

  const path = pathname.slice(PREFIX.length);
  const target = new URL(upstreamFor(path));
  target.pathname = path;
  searchParams.set('jscode', securityCode);
  target.search = searchParams.toString();

  try {
    // 고덕은 Referer로 키에 허용된 도메인인지 확인합니다.
    const referer = request.headers.get('referer');
    const upstream = await fetchWithRetry(target, { headers: referer ? { referer } : {} });
    const contentType = contentTypeFor(upstream, callback);
    return new Response(await withoutSecret(upstream, contentType, securityCode), {
      status: upstream.status,
      headers: {
        'content-type': contentType,
        'cache-control': 'no-store',
      },
    });
  } catch {
    // 오류 내용에는 보안 키가 담긴 주소가 섞일 수 있어 내보내지 않습니다.
    return new Response('AMap request failed', { status: 502 });
  }
}

// Netlify가 배포할 때 코드를 실행하지 않고 읽으므로 path에 변수를 쓰지 않습니다.
export const config = { path: '/_AMapService/*', method: 'GET' };
