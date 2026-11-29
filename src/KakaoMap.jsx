import { useEffect, useRef, useState } from "react";

export function KakaoMap({ appKey, address }) {
  const container = useRef(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let active = true;
    let marker;
    const script = document.createElement("script");
    const sdk = new URL("https://dapi.kakao.com/v2/maps/sdk.js");
    sdk.search = new URLSearchParams({ appkey: appKey, autoload: "false", libraries: "services" });

    function finish(nextStatus) {
      window.clearTimeout(timeout);
      setStatus(nextStatus);
    }

    const timeout = window.setTimeout(() => finish("error"), 10000);
    script.onload = () => {
      const maps = window.kakao?.maps;
      if (!maps?.load) {
        finish("error");
        return;
      }

      maps.load(() => {
        if (!active) return;
        if (!maps.services?.Geocoder) {
          finish("error");
          return;
        }
        const geocoder = new maps.services.Geocoder();
        geocoder.addressSearch(address, (results, code) => {
          if (!active) return;
          const location = results?.[0];
          if (code !== maps.services.Status.OK || !location) {
            finish("error");
            return;
          }

          const center = new maps.LatLng(Number(location.y), Number(location.x));
          const map = new maps.Map(container.current, { center, level: 4, scrollwheel: false });
          map.addControl(new maps.ZoomControl(), maps.ControlPosition.RIGHT);
          marker = new maps.Marker({ position: center, map, title: "하주상사" });
          finish("ready");
        });
      });
    };
    script.onerror = () => finish("error");
    script.src = sdk.href;
    script.async = true;
    document.head.append(script);

    return () => {
      active = false;
      window.clearTimeout(timeout);
      script.onload = null;
      script.onerror = null;
      script.remove();
      marker?.setMap(null);
    };
  }, [appKey, address]);

  return (
    <div className="visit-map">
      <div ref={container} className="visit-map-canvas" role="region" aria-label="하주상사 위치 지도" />
      {status !== "ready" && (
        <p className="visit-map-status" role="status">
          {status === "loading" ? "지도를 불러오는 중입니다." : "지도를 불러오지 못했습니다. 카카오맵에서 위치를 확인해 주세요."}
        </p>
      )}
    </div>
  );
}
