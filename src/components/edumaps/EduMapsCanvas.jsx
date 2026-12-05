import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { AttributionControl, LngLat, LngLatBounds, Map as MapLibreMap, Popup, setWorkerUrl } from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { buildEduMapsStyle } from '../../lib/edumaps/mapStyle'
import { CATEGORY_MAP } from '../../data/edumaps/categories'
import { HAITI_BOUNDS, HAITI_CENTER, HAITI_MAX_BOUNDS } from '../../data/edumaps/departments'

setWorkerUrl(maplibreWorkerUrl)

function clampToHaiti([lng, lat]) {
  return [
    Math.min(HAITI_MAX_BOUNDS[1][0], Math.max(HAITI_MAX_BOUNDS[0][0], lng)),
    Math.min(HAITI_MAX_BOUNDS[1][1], Math.max(HAITI_MAX_BOUNDS[0][1], lat)),
  ]
}

function getHaitiMinZoom() {
  if (typeof window === 'undefined') return 7.2
  return window.innerWidth >= 1024 ? 7.2 : 6.2
}

function buildEstablishmentsGeoJSON(establishments, selectedId) {
  return {
    type: 'FeatureCollection',
    features: establishments.map((item) => {
      const cat = CATEGORY_MAP[item.category] || { color: '#5141DF', shortLabel: 'École' }
      return {
        type: 'Feature',
        id: item.id,
        properties: {
          id: item.id,
          name: item.name,
          shortName: item.shortName || item.name,
          category: item.category,
          categoryLabel: cat.shortLabel,
          color: cat.color,
          commune: item.commune,
          department: item.department,
          verificationStatus: item.verificationStatus,
          selected: item.id === selectedId ? 1 : 0,
        },
        geometry: {
          type: 'Point',
          coordinates: item.coordinates,
        },
      }
    }),
  }
}

function buildRoutesGeoJSON(routes = [], activeRouteIndex = 0) {
  return {
    type: 'FeatureCollection',
    features: routes
      .filter((r) => r?.geometry?.coordinates?.length >= 2)
      .map((route, idx) => ({
        type: 'Feature',
        properties: {
          idx,
          isActive: idx === activeRouteIndex ? 1 : 0,
          isFallback: route.isFallback ? 1 : 0,
        },
        geometry: route.geometry,
      })),
  }
}

function buildRouteEndpointsGeoJSON(origin, destination) {
  const features = []
  if (Array.isArray(origin) && origin.length === 2) {
    features.push({
      type: 'Feature',
      properties: { kind: 'origin', label: 'Départ' },
      geometry: { type: 'Point', coordinates: origin },
    })
  }
  if (Array.isArray(destination) && destination.length === 2) {
    features.push({
      type: 'Feature',
      properties: { kind: 'destination', label: 'Arrivée' },
      geometry: { type: 'Point', coordinates: destination },
    })
  }
  return { type: 'FeatureCollection', features }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const EduMapsCanvas = forwardRef(function EduMapsCanvas(
  {
    establishments,
    selectedEstablishment,
    onSelectEstablishment,
    basemap,
    dark,
    viewMode,
    reliefEnabled,
    trafficEnabled,
    routes,
    activeRouteIndex,
    onSelectRouteIndex,
    routeOrigin,
    routeDestination,
    userLocation,
    pickingOriginOnMap,
    onPickOriginCoord,
    onCameraChange,
    activeNavStep,
  },
  ref,
) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const popupRef = useRef(null)
  const styleSignatureRef = useRef('')
  const styleReadyRef = useRef(false)

  const latestPropsRef = useRef({
    establishments,
    selectedEstablishment,
    routes,
    activeRouteIndex,
    routeOrigin,
    routeDestination,
    userLocation,
    activeNavStep,
    viewMode,
    reliefEnabled,
    trafficEnabled,
    pickingOriginOnMap,
    onSelectEstablishment,
    onSelectRouteIndex,
    onPickOriginCoord,
  })
  latestPropsRef.current = {
    establishments,
    selectedEstablishment,
    routes,
    activeRouteIndex,
    routeOrigin,
    routeDestination,
    userLocation,
    activeNavStep,
    viewMode,
    reliefEnabled,
    trafficEnabled,
    pickingOriginOnMap,
    onSelectEstablishment,
    onSelectRouteIndex,
    onPickOriginCoord,
  }

  const syncDynamicLayers = (map, force = false) => {
    if (!map || (!force && !styleReadyRef.current)) return
    const p = latestPropsRef.current

    // 1. Routes (alternatives + principale)
    const routesData = buildRoutesGeoJSON(p.routes, p.activeRouteIndex)
    if (!map.getSource('edumaps-routes')) {
      map.addSource('edumaps-routes', { type: 'geojson', data: routesData })
      map.addLayer({
        id: 'edumaps-routes-alt',
        type: 'line',
        source: 'edumaps-routes',
        filter: ['==', ['get', 'isActive'], 0],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#5F5B7D',
          'line-width': 5,
          'line-opacity': 0.55,
          'line-dasharray': [2, 1],
        },
      })
      map.addLayer({
        id: 'edumaps-routes-casing',
        type: 'line',
        source: 'edumaps-routes',
        filter: ['==', ['get', 'isActive'], 1],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#21165F',
          'line-width': 10,
          'line-opacity': 0.92,
        },
      })
      map.addLayer({
        id: 'edumaps-routes-active',
        type: 'line',
        source: 'edumaps-routes',
        filter: ['==', ['get', 'isActive'], 1],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#5141DF',
          'line-width': 6,
          'line-opacity': 1,
        },
      })
    } else {
      map.getSource('edumaps-routes').setData(routesData)
    }

    // 2. Extrémités d'itinéraire
    const endpointsData = buildRouteEndpointsGeoJSON(p.routeOrigin, p.routeDestination)
    if (!map.getSource('edumaps-endpoints')) {
      map.addSource('edumaps-endpoints', { type: 'geojson', data: endpointsData })
      map.addLayer({
        id: 'edumaps-endpoints-layer',
        type: 'circle',
        source: 'edumaps-endpoints',
        paint: {
          'circle-radius': 8,
          'circle-color': ['match', ['get', 'kind'], 'origin', '#F6C945', '#D14343'],
          'circle-stroke-width': 3,
          'circle-stroke-color': '#FFFFFF',
        },
      })
    } else {
      map.getSource('edumaps-endpoints').setData(endpointsData)
    }

    // 3. Étape active de navigation
    const stepData = {
      type: 'FeatureCollection',
      features: p.activeNavStep?.location
        ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: p.activeNavStep.location } }]
        : [],
    }
    if (!map.getSource('edumaps-nav-step')) {
      map.addSource('edumaps-nav-step', { type: 'geojson', data: stepData })
      map.addLayer({
        id: 'edumaps-nav-step-halo',
        type: 'circle',
        source: 'edumaps-nav-step',
        paint: {
          'circle-radius': 18,
          'circle-color': '#F6C945',
          'circle-opacity': 0.38,
        },
      })
      map.addLayer({
        id: 'edumaps-nav-step-dot',
        type: 'circle',
        source: 'edumaps-nav-step',
        paint: {
          'circle-radius': 7,
          'circle-color': '#F6C945',
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#21165F',
        },
      })
    } else {
      map.getSource('edumaps-nav-step').setData(stepData)
    }

    // 4. Position utilisateur GPS (halo violet pulsé)
    const userData = {
      type: 'FeatureCollection',
      features: p.userLocation
        ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [p.userLocation.lng, p.userLocation.lat] } }]
        : [],
    }
    if (!map.getSource('edumaps-user-loc')) {
      map.addSource('edumaps-user-loc', { type: 'geojson', data: userData })
      map.addLayer({
        id: 'edumaps-user-halo',
        type: 'circle',
        source: 'edumaps-user-loc',
        paint: {
          'circle-radius': 20,
          'circle-color': '#5141DF',
          'circle-opacity': 0.24,
        },
      })
      map.addLayer({
        id: 'edumaps-user-dot',
        type: 'circle',
        source: 'edumaps-user-loc',
        paint: {
          'circle-radius': 7.5,
          'circle-color': '#5141DF',
          'circle-stroke-width': 3,
          'circle-stroke-color': '#FFFFFF',
        },
      })
    } else {
      map.getSource('edumaps-user-loc').setData(userData)
    }

    // 5. Établissements éducatifs + halo sélectionné
    const estData = buildEstablishmentsGeoJSON(p.establishments, p.selectedEstablishment?.id)
    if (!map.getSource('edumaps-schools')) {
      map.addSource('edumaps-schools', {
        type: 'geojson',
        data: estData,
        cluster: true,
        clusterMaxZoom: 12,
        clusterRadius: 42,
      })

      map.addLayer({
        id: 'edumaps-clusters',
        type: 'circle',
        source: 'edumaps-schools',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': '#5141DF',
          'circle-radius': ['step', ['get', 'point_count'], 17, 8, 21, 20, 25],
          'circle-stroke-width': 3,
          'circle-stroke-color': '#F6C945',
        },
      })

      map.addLayer({
        id: 'edumaps-cluster-count',
        type: 'symbol',
        source: 'edumaps-schools',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 12,
        },
        paint: { 'text-color': '#FFFFFF' },
      })

      map.addLayer({
        id: 'edumaps-school-selected-halo',
        type: 'circle',
        source: 'edumaps-schools',
        filter: ['all', ['!', ['has', 'point_count']], ['==', ['get', 'selected'], 1]],
        paint: {
          'circle-radius': 20,
          'circle-color': '#F6C945',
          'circle-opacity': 0.44,
          'circle-stroke-width': 2,
          'circle-stroke-color': '#D9A71C',
        },
      })

      map.addLayer({
        id: 'edumaps-school-points',
        type: 'circle',
        source: 'edumaps-schools',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-radius': ['case', ['==', ['get', 'selected'], 1], 11, 8],
          'circle-color': ['get', 'color'],
          'circle-stroke-width': ['case', ['==', ['get', 'selected'], 1], 3.5, 2.5],
          'circle-stroke-color': ['case', ['==', ['get', 'selected'], 1], '#F6C945', '#FFFFFF'],
        },
      })

      map.addLayer({
        id: 'edumaps-school-labels',
        type: 'symbol',
        source: 'edumaps-schools',
        minzoom: 10.5,
        filter: ['!', ['has', 'point_count']],
        layout: {
          'text-field': ['get', 'shortName'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 11,
          'text-offset': [0, 1.35],
          'text-anchor': 'top',
          'text-optional': true,
        },
        paint: {
          'text-color': '#141033',
          'text-halo-color': '#FFFFFF',
          'text-halo-width': 2,
        },
      })
    } else {
      map.getSource('edumaps-schools').setData(estData)
    }
  }

  // Initialisation unique du moteur MapLibre
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const initialStyle = buildEduMapsStyle({
      basemap,
      dark,
      show3D: viewMode === '3d',
      showRelief: reliefEnabled,
      showTraffic: trafficEnabled,
    })
    styleSignatureRef.current = `${basemap}-${dark}`

    const map = new MapLibreMap({
      container: containerRef.current,
      style: initialStyle,
      center: HAITI_CENTER,
      zoom: 7.8,
      minZoom: getHaitiMinZoom(),
      maxZoom: 18.5,
      renderWorldCopies: false,
      transformConstrain: (lngLat, zoom) => {
        const minZ = getHaitiMinZoom()
        const [lng, lat] = clampToHaiti([lngLat.lng, lngLat.lat])
        return {
          center: new LngLat(lng, lat),
          zoom: Math.max(minZ, Math.min(18.5, zoom ?? 7.8)),
        }
      },
      pitch: viewMode === '3d' ? 56 : 0,
      bearing: viewMode === '3d' ? -15 : 0,
      maxPitch: 75,
      attributionControl: false,
    })

    map.addControl(new AttributionControl({ compact: true }), 'bottom-right')
    mapRef.current = map

    const popup = new Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 14,
      className: 'edumaps-popup',
    })
    popupRef.current = popup

    const handleStyleLoad = () => {
      styleReadyRef.current = true
      syncDynamicLayers(map, true)
      const p = latestPropsRef.current
      const enableTerrain = p.viewMode === '3d' || p.reliefEnabled
      if (enableTerrain && map.getSource('terrain-dem')) {
        map.setTerrain({ source: 'terrain-dem', exaggeration: 1.45 })
      }
      if (map.getLayer('terrain-hillshade')) {
        map.setLayoutProperty('terrain-hillshade', 'visibility', enableTerrain ? 'visible' : 'none')
      }
      if (map.getLayer('buildings-3d')) {
        map.setLayoutProperty('buildings-3d', 'visibility', p.viewMode === '3d' ? 'visible' : 'none')
      }
      if (map.getLayer('buildings-2d')) {
        map.setLayoutProperty('buildings-2d', 'visibility', p.viewMode === '3d' ? 'none' : 'visible')
      }
      if (map.getLayer('haiti-trunk-corridors')) {
        map.setLayoutProperty('haiti-trunk-corridors', 'visibility', p.trafficEnabled ? 'visible' : 'none')
      }
    }

    map.on('style.load', handleStyleLoad)
    map.on('error', (event) => {
      const msg = String(event?.error?.message || '')
      if (msg.includes('Failed to fetch') || msg.includes('AJAXError')) return
      console.warn('[EduMaps]', event?.error || event)
    })

    map.on('click', (event) => {
      const p = latestPropsRef.current
      if (p.pickingOriginOnMap) {
        p.onPickOriginCoord?.([event.lngLat.lng, event.lngLat.lat])
        return
      }

      const schoolFeatures = map.getLayer('edumaps-school-points')
        ? map.queryRenderedFeatures(event.point, { layers: ['edumaps-school-points'] })
        : []
      if (schoolFeatures.length > 0) {
        const id = schoolFeatures[0]?.properties?.id
        const found = p.establishments.find((item) => item.id === id)
        if (found) {
          p.onSelectEstablishment?.(found)
          return
        }
      }

      const clusterFeatures = map.getLayer('edumaps-clusters')
        ? map.queryRenderedFeatures(event.point, { layers: ['edumaps-clusters'] })
        : []
      if (clusterFeatures.length > 0) {
        const coords = clusterFeatures[0].geometry.coordinates
        map.easeTo({ center: coords, zoom: map.getZoom() + 2.2, duration: 500 })
        return
      }

      const altRouteFeatures = map.getLayer('edumaps-routes-alt')
        ? map.queryRenderedFeatures(event.point, { layers: ['edumaps-routes-alt'] })
        : []
      if (altRouteFeatures.length > 0) {
        const idx = Number(altRouteFeatures[0]?.properties?.idx)
        if (Number.isFinite(idx)) p.onSelectRouteIndex?.(idx)
      }
    })

    map.on('mousemove', (event) => {
      const p = latestPropsRef.current
      if (p.pickingOriginOnMap) {
        map.getCanvas().style.cursor = 'crosshair'
        popup.remove()
        return
      }

      const features = map.getLayer('edumaps-school-points')
        ? map.queryRenderedFeatures(event.point, { layers: ['edumaps-school-points'] })
        : []
      if (features.length > 0) {
        map.getCanvas().style.cursor = 'pointer'
        const props = features[0].properties || {}
        const coords = features[0].geometry.coordinates
        const statusText =
          props.verificationStatus === 'confirmed'
            ? 'Confirmé'
            : props.verificationStatus === 'partial'
              ? 'Partiel'
              : 'À vérifier'
        popup
          .setLngLat(coords)
          .setHTML(
            `<div style="font-family:Inter,sans-serif;padding:2px 4px;max-width:230px;">
              <div style="font-weight:700;font-size:12px;color:#141033;line-height:1.3;">${escapeHtml(props.name)}</div>
              <div style="font-size:12px;color:#5F5B7D;margin-top:2px;">${escapeHtml(props.categoryLabel)} · ${escapeHtml(props.commune)} · ${statusText}</div>
            </div>`,
          )
          .addTo(map)
      } else {
        const clusters = map.getLayer('edumaps-clusters')
          ? map.queryRenderedFeatures(event.point, { layers: ['edumaps-clusters'] })
          : []
        map.getCanvas().style.cursor = clusters.length > 0 ? 'pointer' : ''
        popup.remove()
      }
    })

    const emitCamera = () => {
      onCameraChange?.({
        zoom: map.getZoom(),
        pitch: map.getPitch(),
        bearing: map.getBearing(),
      })
    }

    const handleResize = () => {
      map.setMinZoom(getHaitiMinZoom())
    }

    map.on('resize', handleResize)
    map.on('moveend', emitCamera)
    map.on('rotate', emitCamera)
    map.on('pitch', emitCamera)

    return () => {
      styleReadyRef.current = false
      popup.remove()
      map.remove()
      mapRef.current = null
    }
  }, [])

  // Changement de fond de carte (Plan / Satellite) ou thème sans recharger la page
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const sig = `${basemap}-${dark}`
    if (styleSignatureRef.current === sig) return
    styleSignatureRef.current = sig
    styleReadyRef.current = false
    const nextStyle = buildEduMapsStyle({
      basemap,
      dark,
      show3D: viewMode === '3d',
      showRelief: reliefEnabled,
      showTraffic: trafficEnabled,
    })
    map.setStyle(nextStyle)
  }, [basemap, dark])

  // Bascule fluide 2D <-> 3D, Relief DEM & Trafic
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const is3D = viewMode === '3d'
    const enableTerrain = is3D || reliefEnabled

    map.easeTo({
      pitch: is3D ? 58 : 0,
      bearing: is3D ? (Math.abs(map.getBearing()) < 2 ? -18 : map.getBearing()) : 0,
      duration: 700,
    })

    if (styleReadyRef.current) {
      if (map.getSource('terrain-dem')) {
        map.setTerrain(enableTerrain ? { source: 'terrain-dem', exaggeration: 1.45 } : null)
      }
      if (map.getLayer('terrain-hillshade')) {
        map.setLayoutProperty('terrain-hillshade', 'visibility', enableTerrain ? 'visible' : 'none')
      }
      if (map.getLayer('buildings-3d')) {
        map.setLayoutProperty('buildings-3d', 'visibility', is3D ? 'visible' : 'none')
      }
      if (map.getLayer('buildings-2d')) {
        map.setLayoutProperty('buildings-2d', 'visibility', is3D ? 'none' : 'visible')
      }
      if (map.getLayer('haiti-trunk-corridors')) {
        map.setLayoutProperty('haiti-trunk-corridors', 'visibility', trafficEnabled ? 'visible' : 'none')
      }
    }
  }, [viewMode, reliefEnabled, trafficEnabled])

  // Mise à jour des données dynamiques (marqueurs, sélection, itinéraire, position GPS)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    syncDynamicLayers(map)
  }, [
    establishments,
    selectedEstablishment,
    routes,
    activeRouteIndex,
    routeOrigin,
    routeDestination,
    userLocation,
    activeNavStep,
  ])

  useImperativeHandle(ref, () => ({
    zoomIn: () => mapRef.current?.zoomIn({ duration: 280 }),
    zoomOut: () => mapRef.current?.zoomOut({ duration: 280 }),
    resetNorth: () => mapRef.current?.easeTo({ bearing: 0, duration: 400 }),
    setTilt: (pitch) => mapRef.current?.easeTo({ pitch, duration: 450 }),
    rotateBy: (delta) =>
      mapRef.current?.easeTo({ bearing: (mapRef.current?.getBearing() || 0) + delta, duration: 350 }),
    resetHaiti: () => {
      const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024
      mapRef.current?.fitBounds(HAITI_BOUNDS, {
        padding: isDesktop ? { top: 64, bottom: 40, left: 380, right: 48 } : 32,
        pitch: viewMode === '3d' ? 40 : 0,
        duration: 700,
      })
    },
    flyTo: (coords, zoom = 14, options = {}) =>
      mapRef.current?.flyTo({
        center: clampToHaiti(coords),
        zoom: Math.max(getHaitiMinZoom(), Math.min(18.5, zoom)),
        pitch: options.pitch ?? (viewMode === '3d' ? 58 : 0),
        bearing: options.bearing ?? mapRef.current?.getBearing() ?? 0,
        duration: 850,
      }),
    fitRouteBounds: (coordinates) => {
      const map = mapRef.current
      if (!map || !coordinates?.length) return
      const bounds = coordinates.reduce(
        (b, coord) => b.extend(coord),
        new LngLatBounds(coordinates[0], coordinates[0]),
      )
      const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024
      map.fitBounds(bounds, {
        padding: isDesktop
          ? { top: 100, bottom: 100, left: 390, right: 90 }
          : { top: 90, bottom: 260, left: 36, right: 36 },
        maxZoom: 15.5,
        duration: 750,
      })
    },
    getBounds: () => mapRef.current?.getBounds() || null,
  }))

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" aria-label="Carte interactive d’Haïti EduMaps" />
      {pickingOriginOnMap && (
        <div className="pointer-events-none absolute left-1/2 top-20 z-30 -translate-x-1/2 rounded-xl border border-accent bg-accent-soft px-4 py-2 text-xs font-semibold text-on-accent shadow-lift">
          Clique sur la carte pour définir ton point de départ
        </div>
      )}
    </div>
  )
})

export default EduMapsCanvas
