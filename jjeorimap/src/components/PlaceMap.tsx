import 'maplibre-gl/dist/maplibre-gl.css';
import { useRef } from 'react';
import { usePlaceMap, type NumberedPlace } from '../hooks/usePlaceMap';

interface PlaceMapProps {
  items: NumberedPlace[];
  selectedId: string | null;
}

export default function PlaceMap({ items, selectedId }: PlaceMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const state = usePlaceMap(container, items, selectedId);

  return (
    <>
      <div className="place-map__canvas" ref={container} />
      {state === 'loading' && <p className="place-map__status">지도를 불러오는 중입니다.</p>}
      {state === 'failed' && (
        <p className="place-map__status" role="alert">
          지도를 불러오지 못했습니다. 목록과 중국어 주소는 그대로 쓸 수 있습니다.
        </p>
      )}
    </>
  );
}
