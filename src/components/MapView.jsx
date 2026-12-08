import { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { LocateFixed, Pause, Play, RotateCcw } from 'lucide-react';
import { buildPathIndex, pointAtDistance } from '../utils/animation.js';
import { formatKm } from '../utils/distance.js';

// Atur URL worker MapLibre secara eksplisit agar berfungsi di Vite dev & build
maplibregl.setWorkerUrl(maplibreWorkerUrl);

const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

function createEmptyFeatureCollection() {
  return {
    type: 'FeatureCollection',
    features: [],
  };
}

function createLineFeatureCollection(coordinates) {
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    return createEmptyFeatureCollection();
  }
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates,
        },
      },
    ],
  };
}

/**
 * Mengatur visibilitas seluruh layer bangunan 3D (fill-extrusion) pada peta MapLibre.
 */
function syncBuildingExtrusionVisibility(map, visible) {
  if (!map || !map.isStyleLoaded()) return;
  const style = map.getStyle();
  if (!style || !Array.isArray(style.layers)) return;

  const targetVisibility = visible ? 'visible' : 'none';
  for (const layer of style.layers) {
    if (layer.type === 'fill-extrusion') {
      try {
        map.setLayoutProperty(layer.id, 'visibility', targetVisibility);
      } catch {
        // Abaikan apabila layer belum siap dimodifikasi
      }
    }
  }
}

/**
 * Komponen Peta interaktif berbasis MapLibre GL JS dengan dukungan toggle 2D/3D,
 * marker drag-and-drop, gambar polyline rute, serta simulasi animasi kendaraan.
 */
export default function MapView({
  t,
  defaultCenter,
  defaultZoom,
  start,
  destinations,
  pickMode,
  is3D,
  result,
  mode,
  focusTrigger,
  onMapClick,
  onDragStartPoint,
  onDragDestination,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const vehicleMarkerRef = useRef(null);
  const vehicleArrowRef = useRef(null);

  // Ref callback & state terbaru agar event listener MapLibre tidak memakai closure usang
  const onMapClickRef = useRef(onMapClick);
  const pickModeRef = useRef(pickMode);
  const is3DRef = useRef(is3D);
  const resultRef = useRef(result);
  const modeRef = useRef(mode);
  const onDragStartRef = useRef(onDragStartPoint);
  const onDragDestRef = useRef(onDragDestination);

  onMapClickRef.current = onMapClick;
  pickModeRef.current = pickMode;
  is3DRef.current = is3D;
  resultRef.current = result;
  modeRef.current = mode;
  onDragStartRef.current = onDragStartPoint;
  onDragDestRef.current = onDragDestination;

  const [mapReady, setMapReady] = useState(false);

  // State simulasi kendaraan
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [simDistance, setSimDistance] = useState(0);
  const [followCamera, setFollowCamera] = useState(false);

  const simDistRef = useRef(0);
  const speedRef = useRef(speedMultiplier);
  const followCamRef = useRef(followCamera);
  const rafRef = useRef(null);

  speedRef.current = speedMultiplier;
  followCamRef.current = followCamera;

  const activeRoute = result ? result[mode] : null;
  const inactiveMode = mode === 'greedy' ? 'sequential' : 'greedy';
  const inactiveRoute = result ? result[inactiveMode] : null;

  const pathIndex = useMemo(
    () => buildPathIndex(activeRoute?.coordinates || []),
    [activeRoute]
  );

  // Memastikan source dan layer rute serta bangunan 3D selalu terpasang setelah style dimuat
  const ensureLayers = (map) => {
    if (!map) return;

    const style = map.getStyle();
    const layers = style?.layers || [];
    const hasExtrusion = layers.some((layer) => layer.type === 'fill-extrusion');

    if (!hasExtrusion && map.getSource('openmaptiles')) {
      try {
        map.addLayer({
          id: 'buildings-3d',
          source: 'openmaptiles',
          'source-layer': 'building',
          type: 'fill-extrusion',
          minzoom: 14,
          paint: {
            'fill-extrusion-color': '#cbd5e1',
            'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 10],
            'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
            'fill-extrusion-opacity': 0.78,
          },
        });
      } catch {
        // Sumber tile mungkin berbeda jika style gagal memuat sumber openmaptiles
      }
    }

    syncBuildingExtrusionVisibility(map, is3DRef.current);

    if (!map.getSource('route-inactive')) {
      map.addSource('route-inactive', {
        type: 'geojson',
        data: createEmptyFeatureCollection(),
      });
    }

    if (!map.getLayer('route-inactive-line')) {
      map.addLayer({
        id: 'route-inactive-line',
        type: 'line',
        source: 'route-inactive',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#64748b',
          'line-width': 3.5,
          'line-opacity': 0.5,
          'line-dasharray': [2, 2],
        },
      });
    }

    if (!map.getSource('route-active')) {
      map.addSource('route-active', {
        type: 'geojson',
        data: createEmptyFeatureCollection(),
      });
    }

    if (!map.getLayer('route-active-casing')) {
      map.addLayer({
        id: 'route-active-casing',
        type: 'line',
        source: 'route-active',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#ffffff',
          'line-width': 9,
          'line-opacity': 0.95,
        },
      });
    }

    if (!map.getLayer('route-active-line')) {
      map.addLayer({
        id: 'route-active-line',
        type: 'line',
        source: 'route-active',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#2563eb',
          'line-width': 5.5,
          'line-opacity': 0.95,
        },
      });
    }

    // Sinkronkan ulang data rute apabila style baru saja reload
    const currentResult = resultRef.current;
    if (currentResult) {
      const currentMode = modeRef.current;
      const curActive = currentResult[currentMode];
      const curInactive = currentResult[currentMode === 'greedy' ? 'sequential' : 'greedy'];
      map.getSource('route-active')?.setData(
        createLineFeatureCollection(curActive?.coordinates)
      );
      map.getSource('route-inactive')?.setData(
        createLineFeatureCollection(curInactive?.coordinates)
      );
    }
  };

  // Inisialisasi MapLibre GL JS (sekali saat mount, dengan cleanup bersih untuk StrictMode)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const map = new maplibregl.Map({
      container,
      style: OPENFREEMAP_STYLE,
      center: [defaultCenter.lng, defaultCenter.lat],
      zoom: defaultZoom,
      pitch: is3DRef.current ? 60 : 0,
      bearing: is3DRef.current ? -20 : 0,
      maxPitch: 85,
      attributionControl: true,
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

    const handleStyleLoad = () => {
      ensureLayers(map);
      setMapReady(true);
    };

    const handleClick = (e) => {
      if (onMapClickRef.current) {
        onMapClickRef.current(e.lngLat.lat, e.lngLat.lng, pickModeRef.current);
      }
    };

    map.on('style.load', handleStyleLoad);
    map.on('click', handleClick);

    // ResizeObserver menjaga peta tetap proporsional saat sidebar di-collapse/expand
    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });
    resizeObserver.observe(container);

    mapRef.current = map;

    return () => {
      resizeObserver.disconnect();
      map.off('style.load', handleStyleLoad);
      map.off('click', handleClick);

      if (vehicleMarkerRef.current) {
        vehicleMarkerRef.current.remove();
        vehicleMarkerRef.current = null;
      }
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [defaultCenter.lat, defaultCenter.lng, defaultZoom]);

  // Perubahan cursor sesuai mode klik peta
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor = 'crosshair';
  }, [pickMode, mapReady]);

  // Toggle Mode 2D (pitch 0°) vs 3D (pitch 60° + bangunan 3D)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    syncBuildingExtrusionVisibility(map, is3D);
    map.easeTo({
      pitch: is3D ? 60 : 0,
      bearing: is3D ? -20 : 0,
      duration: 700,
    });
  }, [is3D, mapReady]);

  // Fokus ulang ke Kampus ITS saat tombol ditekan
  useEffect(() => {
    if (focusTrigger === 0) return;
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({
      center: [defaultCenter.lng, defaultCenter.lat],
      zoom: defaultZoom,
      pitch: is3DRef.current ? 60 : 0,
      bearing: is3DRef.current ? -20 : 0,
      duration: 800,
    });
  }, [focusTrigger, defaultCenter.lat, defaultCenter.lng, defaultZoom]);

  // Sinkronisasi marker Start & Destinations (termasuk lencana urutan kunjungan)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const activeOrder = activeRoute?.routeOrder || null;

    // Marker Titik Awal (Pin Hijau)
    if (start) {
      const wrapper = document.createElement('div');
      wrapper.className = 'marker-pin-wrapper';
      wrapper.title = start.name;
      wrapper.addEventListener('click', (e) => e.stopPropagation());

      const box = document.createElement('div');
      box.className = 'marker-pin-box';

      const pulse = document.createElement('div');
      pulse.className = 'marker-start-pulse';

      const pin = document.createElement('div');
      pin.className = 'marker-start';

      const inner = document.createElement('span');
      inner.className = 'marker-start-inner';
      inner.textContent = 'S';

      pin.appendChild(inner);
      box.appendChild(pulse);
      box.appendChild(pin);
      wrapper.appendChild(box);

      const marker = new maplibregl.Marker({
        element: wrapper,
        anchor: 'bottom',
        draggable: true,
      })
        .setLngLat([start.lng, start.lat])
        .setPopup(
          new maplibregl.Popup({ offset: 28, closeButton: false }).setText(
            `Start: ${start.name}`
          )
        )
        .addTo(map);

      marker.on('dragend', () => {
        const lngLat = marker.getLngLat();
        onDragStartRef.current?.(lngLat.lat, lngLat.lng);
      });

      markersRef.current.push(marker);
    }

    // Marker Titik Tujuan (Pin Merah bernomor urut input + lencana biru urutan kunjungan)
    destinations.forEach((dest, idx) => {
      const inputNumber = idx + 1;
      const wrapper = document.createElement('div');
      wrapper.className = 'marker-pin-wrapper';
      wrapper.title = `${inputNumber}. ${dest.name}`;
      wrapper.addEventListener('click', (e) => e.stopPropagation());

      const box = document.createElement('div');
      box.className = 'marker-pin-box';

      const pin = document.createElement('div');
      pin.className = 'marker-dest';

      const inner = document.createElement('span');
      inner.className = 'marker-dest-inner';
      inner.textContent = String(inputNumber);
      pin.appendChild(inner);
      box.appendChild(pin);

      if (activeOrder) {
        const visitPos = activeOrder.indexOf(inputNumber);
        if (visitPos > 0) {
          const badge = document.createElement('span');
          badge.className = 'marker-visit-badge';
          badge.textContent = `#${visitPos}`;
          box.appendChild(badge);
        }
      }

      wrapper.appendChild(box);

      const marker = new maplibregl.Marker({
        element: wrapper,
        anchor: 'bottom',
        draggable: true,
      })
        .setLngLat([dest.lng, dest.lat])
        .setPopup(
          new maplibregl.Popup({ offset: 28, closeButton: false }).setText(
            `${inputNumber}. ${dest.name}`
          )
        )
        .addTo(map);

      marker.on('dragend', () => {
        const lngLat = marker.getLngLat();
        onDragDestRef.current?.(dest.id, lngLat.lat, lngLat.lng);
      });

      markersRef.current.push(marker);
    });
  }, [start, destinations, activeRoute]);

  // Menggambar garis rute aktif & pembanding pada peta
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    ensureLayers(map);

    const activeSource = map.getSource('route-active');
    const inactiveSource = map.getSource('route-inactive');

    if (activeSource) {
      activeSource.setData(createLineFeatureCollection(activeRoute?.coordinates));
    }
    if (inactiveSource) {
      inactiveSource.setData(createLineFeatureCollection(inactiveRoute?.coordinates));
    }
  }, [result, mode, mapReady]);

  // Menyesuaikan viewport (fitBounds) saat hasil perhitungan rute baru tiba
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !result) return;

    const coords = result[modeRef.current]?.coordinates || [];
    const bounds = new maplibregl.LngLatBounds();
    let hasCoords = false;

    for (const c of coords) {
      bounds.extend(c);
      hasCoords = true;
    }
    for (const node of result.nodes || []) {
      bounds.extend([node.lng, node.lat]);
      hasCoords = true;
    }

    if (hasCoords) {
      map.fitBounds(bounds, {
        padding: { top: 80, bottom: 135, left: 60, right: 60 },
        maxZoom: 16,
        duration: 750,
      });
    }
  }, [result, mapReady]);

  // Memposisikan atau membersihkan marker kendaraan ketika rute aktif berubah
  useEffect(() => {
    const map = mapRef.current;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    setIsPlaying(false);
    simDistRef.current = 0;
    setSimDistance(0);

    if (!map || !activeRoute || pathIndex.coords.length < 2) {
      if (vehicleMarkerRef.current) {
        vehicleMarkerRef.current.remove();
        vehicleMarkerRef.current = null;
        vehicleArrowRef.current = null;
      }
      return;
    }

    const startPose = pointAtDistance(pathIndex, 0);
    if (!startPose) return;

    if (!vehicleMarkerRef.current) {
      const el = document.createElement('div');
      el.className = 'vehicle-marker';
      el.innerHTML = `
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="12 2 19 21 12 17 5 21 12 2" fill="#3b82f6" />
        </svg>
      `;
      vehicleArrowRef.current = el.querySelector('svg');
      vehicleMarkerRef.current = new maplibregl.Marker({
        element: el,
        anchor: 'center',
      })
        .setLngLat([startPose.lng, startPose.lat])
        .addTo(map);
    } else {
      vehicleMarkerRef.current.setLngLat([startPose.lng, startPose.lat]);
    }

    if (vehicleArrowRef.current) {
      vehicleArrowRef.current.style.transform = `rotate(${startPose.bearing}deg)`;
    }
  }, [activeRoute, pathIndex]);

  // Loop animasi requestAnimationFrame untuk simulasi kendaraan menyusuri rute
  useEffect(() => {
    if (!isPlaying || !pathIndex || pathIndex.totalLength <= 0) {
      return undefined;
    }

    let lastTimestamp = null;
    let lastUiUpdate = 0;

    // Kecepatan dasar menyelesaikan seluruh rute dalam ~30 detik pada kecepatan 1x
    const baseSpeedMps = Math.max(pathIndex.totalLength / 30, 15);

    const step = (timestamp) => {
      if (lastTimestamp === null) {
        lastTimestamp = timestamp;
      }

      const dt = Math.min(0.1, (timestamp - lastTimestamp) / 1000);
      lastTimestamp = timestamp;

      const nextDist = Math.min(
        pathIndex.totalLength,
        simDistRef.current + baseSpeedMps * speedRef.current * dt
      );
      simDistRef.current = nextDist;

      const pose = pointAtDistance(pathIndex, nextDist);
      if (pose && vehicleMarkerRef.current) {
        vehicleMarkerRef.current.setLngLat([pose.lng, pose.lat]);
        if (vehicleArrowRef.current) {
          vehicleArrowRef.current.style.transform = `rotate(${pose.bearing}deg)`;
        }
        if (followCamRef.current && mapRef.current) {
          mapRef.current.setCenter([pose.lng, pose.lat]);
        }
      }

      if (timestamp - lastUiUpdate > 50 || nextDist >= pathIndex.totalLength) {
        setSimDistance(nextDist);
        lastUiUpdate = timestamp;
      }

      if (nextDist >= pathIndex.totalLength) {
        setIsPlaying(false);
        rafRef.current = null;
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isPlaying, pathIndex]);

  const handleTogglePlay = () => {
    if (!pathIndex || pathIndex.totalLength <= 0) return;

    // Jika sudah sampai garis akhir dan user menekan Play lagi, mulai ulang dari 0
    if (!isPlaying && simDistRef.current >= pathIndex.totalLength) {
      simDistRef.current = 0;
      setSimDistance(0);
      const pose = pointAtDistance(pathIndex, 0);
      if (pose && vehicleMarkerRef.current) {
        vehicleMarkerRef.current.setLngLat([pose.lng, pose.lat]);
        if (vehicleArrowRef.current) {
          vehicleArrowRef.current.style.transform = `rotate(${pose.bearing}deg)`;
        }
      }
    }

    setIsPlaying((prev) => !prev);
  };

  const handleResetSim = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsPlaying(false);
    simDistRef.current = 0;
    setSimDistance(0);

    const startPose = pointAtDistance(pathIndex, 0);
    if (startPose && vehicleMarkerRef.current) {
      vehicleMarkerRef.current.setLngLat([startPose.lng, startPose.lat]);
      if (vehicleArrowRef.current) {
        vehicleArrowRef.current.style.transform = `rotate(${startPose.bearing}deg)`;
      }
    }
  };

  const progressPct =
    pathIndex.totalLength > 0
      ? Math.min(100, Math.round((simDistance / pathIndex.totalLength) * 100))
      : 0;

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-200">
      <div ref={containerRef} className="w-full h-full" />

      {/* Legenda Peta Ringkas */}
      <div className="hidden sm:flex items-center gap-3 absolute top-14 left-3 z-10 bg-white/90 backdrop-blur-xs border border-slate-200 rounded-xl px-3 py-1.5 shadow-sm text-[11px] font-medium text-slate-700 pointer-events-none">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
          {t('legendStart')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" />
          {t('legendDest')}
        </span>
        {activeRoute && (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-1 rounded-full bg-blue-600 inline-block" />
              {t('legendActiveRoute')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-0.5 border-t-2 border-dashed border-slate-500 inline-block" />
              {t('legendAltRoute')}
            </span>
          </>
        )}
      </div>

      {/* Panel Simulasi Perjalanan Mengambang (Bawah-Tengah, aman dari tombol zoom di HP) */}
      {activeRoute && pathIndex.coords.length >= 2 && (
        <div className="absolute bottom-3 left-3 right-14 sm:bottom-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-[calc(100%-1.5rem)] sm:max-w-lg z-20 bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl shadow-lg px-3 py-2.5 sm:px-4 sm:py-3 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>{t('simPause')}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>{t('simPlay')}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleResetSim}
                title={t('simReset')}
                aria-label={t('simReset')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('simReset')}</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-500 font-medium hidden sm:inline">
                {t('simSpeed')}:
              </span>
              {[1, 2, 4].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setSpeedMultiplier(spd)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    speedMultiplier === spd
                      ? 'bg-blue-100 text-blue-800 border border-blue-300'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-transparent'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>

          {/* Progress bar + label jarak tempuh */}
          <div className="space-y-1">
            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-[width] duration-75"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-600">
              <span className="font-semibold">
                {progressPct}%{' '}
                {progressPct >= 100 && (
                  <span className="text-emerald-600 ml-1">({t('simFinished')})</span>
                )}
              </span>

              <span className="font-mono font-medium">
                {t('simDistanceLabel', {
                  done: formatKm(simDistance),
                  total: formatKm(pathIndex.totalLength),
                })}
              </span>

              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={followCamera}
                  onChange={(e) => setFollowCamera(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700">
                  <LocateFixed className="w-3 h-3 text-slate-500" />
                  {t('simFollowCamera')}
                </span>
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
