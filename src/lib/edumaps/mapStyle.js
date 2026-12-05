/* ==========================================================================
   mapStyle.js — Style MapLibre GL JS pour EduMaps (Haïti)
   - Plan vectoriel OpenFreeMap (OpenMapTiles) + repli raster OSM
   - Imagerie Satellite Esri World Imagery + étiquettes hybrides
   - Bâtiments 3D extrudés (fill-extrusion)
   - Relief DEM Terrarium + ombrage (hillshade)
   - Limites des 10 départements d'Haïti & grands axes nationaux
   ========================================================================== */
import {
  HAITI_TRUNK_CORRIDORS_GEOJSON,
  getDepartmentLabelsGeoJSON,
  getDepartmentsGeoJSON,
} from '../../data/edumaps/departments'

export function buildEduMapsStyle({ basemap = 'plan', dark = false, show3D = false, showRelief = false, showTraffic = false }) {
  const isSat = basemap === 'satellite'

  const bg = dark && !isSat ? '#0E0B26' : '#F4F3FD'
  const landColor = dark ? '#161139' : '#FFFFFF'
  const waterColor = dark ? '#1C1652' : '#DCD8FB'
  const parkColor = dark ? '#122925' : '#DCFCE7'
  const roadCasing = dark ? '#25204D' : '#D5D2EB'
  const roadMinor = dark ? '#1C1742' : '#FFFFFF'
  const roadMajor = dark ? '#312A6B' : '#FFFFFF'
  const highwayColor = dark ? '#5141DF' : '#F6C945'
  const highwayCasing = dark ? '#21165F' : '#B8890D'
  const buildingColor = dark ? '#1E1850' : '#E7E4FC'
  const building3DColor = dark ? '#2B226E' : '#D4CEF9'
  const textColor = isSat ? '#FFFFFF' : dark ? '#F2F0FF' : '#141033'
  const textHalo = isSat ? 'rgba(13,9,38,0.88)' : dark ? '#0E0B26' : '#FFFFFF'

  const layers = [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': isSat ? '#0E0B26' : bg },
    },
  ]

  if (isSat) {
    layers.push({
      id: 'satellite-tiles',
      type: 'raster',
      source: 'esri-satellite',
      paint: { 'raster-opacity': 1 },
    })
  } else {
    layers.push(
      {
        id: 'landuse-residential',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landuse',
        filter: ['in', ['get', 'class'], ['literal', ['residential', 'suburb', 'neighbourhood']]],
        paint: {
          'fill-color': landColor,
          'fill-opacity': 0.85,
        },
      },
      {
        id: 'park',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'park',
        paint: {
          'fill-color': parkColor,
          'fill-opacity': 0.75,
        },
      },
      {
        id: 'landcover-wood',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        filter: ['in', ['get', 'class'], ['literal', ['wood', 'forest', 'grass']]],
        paint: {
          'fill-color': parkColor,
          'fill-opacity': 0.5,
        },
      },
      {
        id: 'water',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'water',
        paint: { 'fill-color': waterColor },
      },
      {
        id: 'waterway',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'waterway',
        paint: {
          'line-color': waterColor,
          'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1, 14, 3],
        },
      },
    )
  }

  // Ombrage du relief (hillshade) visible en mode 3D ou lorsque le relief est activé
  layers.push({
    id: 'terrain-hillshade',
    type: 'hillshade',
    source: 'terrain-hillshade-dem',
    layout: { visibility: show3D || showRelief ? 'visible' : 'none' },
    paint: {
      'hillshade-exaggeration': isSat ? 0.45 : 0.55,
      'hillshade-shadow-color': dark || isSat ? '#090620' : '#21165F',
      'hillshade-highlight-color': isSat ? '#FEF3C7' : '#FFFFFF',
      'hillshade-accent-color': '#5141DF',
    },
  })

  // Limites des 10 départements d'Haïti (toujours nettes et fidèles)
  layers.push(
    {
      id: 'haiti-dept-fill',
      type: 'fill',
      source: 'haiti-departments',
      paint: {
        'fill-color': '#5141DF',
        'fill-opacity': isSat ? 0.04 : 0.045,
      },
    },
    {
      id: 'haiti-dept-borders',
      type: 'line',
      source: 'haiti-departments',
      paint: {
        'line-color': isSat ? '#F6C945' : '#5141DF',
        'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.2, 11, 2.2],
        'line-dasharray': [3, 2],
        'line-opacity': isSat ? 0.78 : 0.45,
      },
    },
  )

  if (!isSat) {
    layers.push(
      {
        id: 'boundary-admin',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'boundary',
        filter: ['<=', ['get', 'admin_level'], 6],
        paint: {
          'line-color': dark ? '#475569' : '#94A3B8',
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.8, 12, 1.6],
          'line-dasharray': [2, 2],
        },
      },
      {
        id: 'road-minor-casing',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        minzoom: 12,
        filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'track']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': roadCasing,
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1.5, 16, 7],
        },
      },
      {
        id: 'road-minor',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        minzoom: 12,
        filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'track']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': roadMinor,
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.8, 16, 5.2],
        },
      },
      {
        id: 'road-major-casing',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['secondary', 'tertiary']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': roadCasing,
          'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1.5, 16, 10],
        },
      },
      {
        id: 'road-major',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['secondary', 'tertiary']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': roadMajor,
          'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.8, 16, 8],
        },
      },
      {
        id: 'road-highway-casing',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': highwayCasing,
          'line-width': ['interpolate', ['linear'], ['zoom'], 7, 2.2, 16, 13],
        },
      },
      {
        id: 'road-highway',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': highwayColor,
          'line-width': ['interpolate', ['linear'], ['zoom'], 7, 1.2, 16, 10],
        },
      },
      // Bâtiments 2D
      {
        id: 'buildings-2d',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'building',
        minzoom: 14,
        layout: { visibility: show3D ? 'none' : 'visible' },
        paint: {
          'fill-color': buildingColor,
          'fill-outline-color': dark ? '#383075' : '#B5AEF7',
          'fill-opacity': 0.85,
        },
      },
    )
  } else {
    // En mode satellite : routes translucides pour garder les repères
    layers.push({
      id: 'sat-roads',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'transportation',
      filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary']]],
      paint: {
        'line-color': 'rgba(255,255,255,0.45)',
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.8, 15, 2.8],
      },
    })
  }

  // Bâtiments 3D (extrusion OSM — actifs en 3D sur Plan ET Satellite)
  layers.push({
    id: 'buildings-3d',
    type: 'fill-extrusion',
    source: 'openmaptiles',
    'source-layer': 'building',
    minzoom: 14,
    layout: { visibility: show3D ? 'visible' : 'none' },
    paint: {
      'fill-extrusion-color': isSat ? 'rgba(219, 234, 254, 0.72)' : building3DColor,
      'fill-extrusion-height': [
        'interpolate',
        ['linear'],
        ['zoom'],
        14,
        0,
        14.5,
        ['coalesce', ['get', 'render_height'], 10],
      ],
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      'fill-extrusion-opacity': isSat ? 0.65 : 0.88,
    },
  })

  // Grands axes nationaux (couche Circulation / Axes indicatifs)
  layers.push({
    id: 'haiti-trunk-corridors',
    type: 'line',
    source: 'haiti-corridors',
    layout: {
      visibility: showTraffic ? 'visible' : 'none',
      'line-cap': 'round',
      'line-join': 'round',
    },
    paint: {
      'line-color': '#F6C945',
      'line-width': ['interpolate', ['linear'], ['zoom'], 7, 3, 13, 5],
      'line-dasharray': [2, 1.5],
      'line-opacity': 0.9,
    },
  })

  // Étiquettes des rues & villes
  layers.push(
    {
      id: 'road-labels',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'transportation_name',
      minzoom: 13,
      layout: {
        'symbol-placement': 'line',
        'text-field': ['coalesce', ['get', 'name:fr'], ['get', 'name']],
        'text-font': ['Noto Sans Regular'],
        'text-size': 11,
      },
      paint: {
        'text-color': textColor,
        'text-halo-color': textHalo,
        'text-halo-width': 1.4,
      },
    },
    {
      id: 'place-labels',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'place',
      filter: ['in', ['get', 'class'], ['literal', ['city', 'town', 'village', 'suburb', 'neighbourhood']]],
      layout: {
        'text-field': ['coalesce', ['get', 'name:fr'], ['get', 'name']],
        'text-font': ['Noto Sans Bold'],
        'text-size': [
          'match',
          ['get', 'class'],
          'city', 14,
          'town', 12,
          'village', 11,
          10.5,
        ],
      },
      paint: {
        'text-color': textColor,
        'text-halo-color': textHalo,
        'text-halo-width': 1.8,
      },
    },
    {
      id: 'haiti-dept-labels',
      type: 'symbol',
      source: 'haiti-department-labels',
      maxzoom: 10.5,
      layout: {
        'text-field': ['get', 'name'],
        'text-font': ['Noto Sans Bold'],
        'text-size': 12,
        'text-transform': 'uppercase',
        'text-letter-spacing': 0.08,
      },
      paint: {
        'text-color': isSat ? '#F6C945' : '#21165F',
        'text-halo-color': textHalo,
        'text-halo-width': 2,
      },
    },
  )

  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      openmaptiles: {
        type: 'vector',
        url: 'https://tiles.openfreemap.org/planet',
      },
      'esri-satellite': {
        type: 'raster',
        tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
        tileSize: 256,
        maxzoom: 18,
        attribution: '© Esri, Maxar, Earthstar Geographics',
      },
      'terrain-dem': {
        type: 'raster-dem',
        tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
        tileSize: 256,
        maxzoom: 14,
        encoding: 'terrarium',
      },
      'terrain-hillshade-dem': {
        type: 'raster-dem',
        tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
        tileSize: 256,
        maxzoom: 14,
        encoding: 'terrarium',
      },
      'haiti-departments': {
        type: 'geojson',
        data: getDepartmentsGeoJSON(),
      },
      'haiti-department-labels': {
        type: 'geojson',
        data: getDepartmentLabelsGeoJSON(),
      },
      'haiti-corridors': {
        type: 'geojson',
        data: HAITI_TRUNK_CORRIDORS_GEOJSON,
      },
    },
    layers,
  }
}
