import {
  AttributionControl,
  GeolocateControl,
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  NavigationControl,
} from 'maplibre-gl';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { toMapCoord } from '../lib/coords';
import { createMapStyle, loadMapArchive } from '../lib/mapStyle';
import { placeHref } from '../lib/route';
import type { Place } from '../types/place';

export type MapState = 'loading' | 'ready' | 'failed';

export interface NumberedPlace {
  place: Place;
  number: number;
}

function createPin({ place, number }: NumberedPlace): HTMLAnchorElement {
  const pin = document.createElement('a');
  pin.className = 'map-pin';
  pin.href = placeHref(place.id);
  pin.textContent = String(number);
  pin.setAttribute('aria-label', `${number}번 ${place.name}`);
  return pin;
}

export function usePlaceMap(
  container: RefObject<HTMLDivElement | null>,
  items: NumberedPlace[],
  selectedId: string | null,
): MapState {
  const [state, setState] = useState<MapState>('loading');
  const mapRef = useRef<MapLibreMap | null>(null);
  const pins = useRef(new Map<string, HTMLAnchorElement>());

  useEffect(() => {
    let cancelled = false;

    loadMapArchive()
      .then(() => {
        if (cancelled || !container.current) return;
        const map = new MapLibreMap({
          container: container.current,
          style: createMapStyle(),
          center: [121.465, 31.222],
          zoom: 12,
          minZoom: 9,
          maxZoom: 17,
          attributionControl: false,
          dragRotate: false,
          pitchWithRotate: false,
          localIdeographFontFamily: "'PingFang SC', 'Noto Sans SC', 'Noto Sans KR', sans-serif",
          locale: {
            'NavigationControl.ZoomIn': '확대',
            'NavigationControl.ZoomOut': '축소',
            'GeolocateControl.FindMyLocation': '내 위치',
            'GeolocateControl.LocationNotAvailable': '위치를 확인할 수 없음',
            'AttributionControl.ToggleAttribution': '지도 출처',
          },
        });
        map.touchZoomRotate.disableRotation();
        map.addControl(new AttributionControl({ compact: true }), 'bottom-left');
        map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
        map.addControl(new GeolocateControl({ trackUserLocation: true }), 'top-right');
        mapRef.current = map;
        setState('ready');
      })
      .catch(() => {
        if (!cancelled) setState('failed');
      });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [container]);

  useEffect(() => {
    const map = mapRef.current;
    if (state !== 'ready' || !map) return;

    const markers = items.map((item) => {
      const pin = createPin(item);
      pins.current.set(item.place.id, pin);
      return new Marker({ element: pin }).setLngLat(toMapCoord(item.place.coord)).addTo(map);
    });

    return () => {
      markers.forEach((marker) => marker.remove());
      pins.current.clear();
    };
  }, [items, state]);

  useEffect(() => {
    const map = mapRef.current;
    if (state !== 'ready' || !map) return;

    pins.current.forEach((pin, id) => {
      pin.classList.toggle('map-pin--active', id === selectedId);
      if (id === selectedId) pin.setAttribute('aria-current', 'true');
      else pin.removeAttribute('aria-current');
    });

    const selected = items.find(({ place }) => place.id === selectedId);
    if (selected) {
      map.jumpTo({ center: toMapCoord(selected.place.coord), zoom: 14.5 });
      return;
    }
    // 근교까지 한 화면에 넣으면 시내 핀이 겹치므로, 시내 장소가 있으면 시내에 맞춥니다.
    const downtown = items.filter(({ place }) => place.category !== 'suburb');
    const targets = downtown.length > 0 ? downtown : items;
    if (targets.length === 0) return;
    const bounds = new LngLatBounds();
    targets.forEach(({ place }) => bounds.extend(toMapCoord(place.coord)));
    map.fitBounds(bounds, { padding: 44, maxZoom: 14.5, animate: false });
  }, [items, selectedId, state]);

  return state;
}
