/* Couverture territoriale complète d'Haïti : 10 départements, chefs-lieux,
   communes principales et polygones géographiques pour MapLibre. */

export const HAITI_BOUNDS = [
  [-74.52, 17.98],
  [-71.58, 20.12],
]

// Limites strictes du territoire haïtien (de Dame-Marie à Ouanaminthe/Anse-à-Pitres, de Port-Salut à la Tortue)
export const HAITI_MAX_BOUNDS = [
  [-74.55, 17.98],
  [-71.55, 20.14],
]

export const HAITI_CENTER = [-72.65, 18.95]

export function isWithinHaitiBounds([lng, lat]) {
  return (
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    lng >= HAITI_MAX_BOUNDS[0][0] &&
    lng <= HAITI_MAX_BOUNDS[1][0] &&
    lat >= HAITI_MAX_BOUNDS[0][1] &&
    lat <= HAITI_MAX_BOUNDS[1][1]
  )
}

export const HAITI_DEPARTMENTS = [
  {
    id: 'Ouest',
    name: 'Ouest',
    capital: 'Port-au-Prince',
    center: [-72.3388, 18.5465],
    zoom: 11.4,
    polygon: [
      [-72.92, 18.42], [-72.75, 18.56], [-72.52, 18.62], [-72.42, 18.88],
      [-72.18, 18.93], [-71.88, 18.78], [-71.82, 18.46], [-72.02, 18.35],
      [-72.48, 18.38], [-72.92, 18.42],
    ],
  },
  {
    id: 'Nord',
    name: 'Nord',
    capital: 'Cap-Haïtien',
    center: [-72.2015, 19.758],
    zoom: 11.2,
    polygon: [
      [-72.54, 19.83], [-72.32, 19.86], [-72.08, 19.78], [-71.97, 19.65],
      [-72.06, 19.45], [-72.35, 19.42], [-72.58, 19.56], [-72.54, 19.83],
    ],
  },
  {
    id: 'Nord-Est',
    name: 'Nord-Est',
    capital: 'Fort-Liberté',
    center: [-71.838, 19.662],
    zoom: 11,
    polygon: [
      [-72.08, 19.78], [-71.75, 19.74], [-71.68, 19.54], [-71.76, 19.35],
      [-72.04, 19.42], [-72.08, 19.78],
    ],
  },
  {
    id: 'Nord-Ouest',
    name: 'Nord-Ouest',
    capital: 'Port-de-Paix',
    center: [-72.833, 19.939],
    zoom: 10.6,
    polygon: [
      [-73.45, 19.82], [-73.12, 20.02], [-72.62, 19.96], [-72.54, 19.83],
      [-72.62, 19.65], [-73.12, 19.62], [-73.45, 19.82],
    ],
  },
  {
    id: 'Artibonite',
    name: 'Artibonite',
    capital: 'Gonaïves',
    center: [-72.689, 19.446],
    zoom: 10.2,
    polygon: [
      [-72.88, 19.66], [-72.58, 19.56], [-72.35, 19.42], [-72.28, 19.12],
      [-72.42, 18.88], [-72.72, 19.04], [-72.86, 19.36], [-72.88, 19.66],
    ],
  },
  {
    id: 'Centre',
    name: 'Centre',
    capital: 'Hinche',
    center: [-72.012, 19.146],
    zoom: 10.4,
    polygon: [
      [-72.35, 19.42], [-71.76, 19.35], [-71.66, 19.04], [-71.88, 18.78],
      [-72.18, 18.93], [-72.28, 19.12], [-72.35, 19.42],
    ],
  },
  {
    id: 'Sud',
    name: 'Sud',
    capital: 'Les Cayes',
    center: [-73.749, 18.195],
    zoom: 10.5,
    polygon: [
      [-74.46, 18.28], [-74.12, 18.42], [-73.65, 18.42], [-73.42, 18.28],
      [-73.52, 18.14], [-73.96, 18.08], [-74.46, 18.28],
    ],
  },
  {
    id: 'Sud-Est',
    name: 'Sud-Est',
    capital: 'Jacmel',
    center: [-72.536, 18.234],
    zoom: 10.6,
    polygon: [
      [-73.02, 18.35], [-72.48, 18.38], [-72.02, 18.35], [-71.75, 18.18],
      [-72.12, 18.12], [-72.62, 18.18], [-73.02, 18.35],
    ],
  },
  {
    id: "Grand'Anse",
    name: "Grand'Anse",
    capital: 'Jérémie',
    center: [-74.118, 18.645],
    zoom: 10.6,
    polygon: [
      [-74.48, 18.54], [-74.18, 18.69], [-73.76, 18.62], [-73.75, 18.42],
      [-74.12, 18.42], [-74.46, 18.28], [-74.48, 18.54],
    ],
  },
  {
    id: 'Nippes',
    name: 'Nippes',
    capital: 'Miragoâne',
    center: [-73.089, 18.442],
    zoom: 10.8,
    polygon: [
      [-73.76, 18.52], [-73.32, 18.52], [-72.92, 18.48], [-72.92, 18.42],
      [-73.42, 18.28], [-73.75, 18.42], [-73.76, 18.52],
    ],
  },
]

export const HAITI_CITIES = [
  { name: 'Port-au-Prince', department: 'Ouest', coordinates: [-72.3388, 18.5465], zoom: 13 },
  { name: 'Pétion-Ville', department: 'Ouest', coordinates: [-72.2853, 18.5125], zoom: 13.5 },
  { name: 'Delmas', department: 'Ouest', coordinates: [-72.3025, 18.5447], zoom: 13.5 },
  { name: 'Tabarre', department: 'Ouest', coordinates: [-72.2636, 18.5764], zoom: 13.5 },
  { name: 'Carrefour', department: 'Ouest', coordinates: [-72.4002, 18.5411], zoom: 13 },
  { name: 'Croix-des-Bouquets', department: 'Ouest', coordinates: [-72.2269, 18.5769], zoom: 13 },
  { name: 'Léogâne', department: 'Ouest', coordinates: [-72.6333, 18.5108], zoom: 13 },
  { name: 'Petit-Goâve', department: 'Ouest', coordinates: [-72.8669, 18.4314], zoom: 13 },
  { name: 'Kenscoff', department: 'Ouest', coordinates: [-72.2839, 18.4478], zoom: 13 },
  { name: 'Cabaret', department: 'Ouest', coordinates: [-72.4167, 18.7333], zoom: 13 },
  { name: 'Arcahaie', department: 'Ouest', coordinates: [-72.5106, 18.7697], zoom: 13 },
  { name: 'Cap-Haïtien', department: 'Nord', coordinates: [-72.2015, 19.758], zoom: 13 },
  { name: 'Limonade', department: 'Nord', coordinates: [-72.125, 19.6694], zoom: 13 },
  { name: 'Milot', department: 'Nord', coordinates: [-72.2128, 19.6083], zoom: 13 },
  { name: 'Plaisance', department: 'Nord', coordinates: [-72.4667, 19.5969], zoom: 13 },
  { name: 'Limbé', department: 'Nord', coordinates: [-72.4003, 19.7042], zoom: 13 },
  { name: 'Fort-Liberté', department: 'Nord-Est', coordinates: [-71.838, 19.662], zoom: 13 },
  { name: 'Ouanaminthe', department: 'Nord-Est', coordinates: [-71.7236, 19.5489], zoom: 13 },
  { name: 'Trou-du-Nord', department: 'Nord-Est', coordinates: [-72.0206, 19.6156], zoom: 13 },
  { name: 'Port-de-Paix', department: 'Nord-Ouest', coordinates: [-72.833, 19.939], zoom: 13 },
  { name: 'Saint-Louis-du-Nord', department: 'Nord-Ouest', coordinates: [-72.7219, 19.9333], zoom: 13 },
  { name: 'Jean-Rabel', department: 'Nord-Ouest', coordinates: [-73.1925, 19.8533], zoom: 13 },
  { name: 'Gonaïves', department: 'Artibonite', coordinates: [-72.689, 19.446], zoom: 13 },
  { name: 'Saint-Marc', department: 'Artibonite', coordinates: [-72.6939, 19.1082], zoom: 13 },
  { name: 'Gros-Morne', department: 'Artibonite', coordinates: [-72.6775, 19.6708], zoom: 13 },
  { name: 'Verrettes', department: 'Artibonite', coordinates: [-72.4658, 19.0503], zoom: 13 },
  { name: 'Hinche', department: 'Centre', coordinates: [-72.012, 19.146], zoom: 13 },
  { name: 'Mirebalais', department: 'Centre', coordinates: [-72.1053, 18.8333], zoom: 13 },
  { name: 'Lascahobas', department: 'Centre', coordinates: [-71.9364, 18.8292], zoom: 13 },
  { name: 'Les Cayes', department: 'Sud', coordinates: [-73.749, 18.195], zoom: 13 },
  { name: 'Aquin', department: 'Sud', coordinates: [-73.3944, 18.2833], zoom: 13 },
  { name: 'Port-Salut', department: 'Sud', coordinates: [-73.9222, 18.0744], zoom: 13 },
  { name: 'Camp-Perrin', department: 'Sud', coordinates: [-73.8583, 18.3278], zoom: 13 },
  { name: 'Jacmel', department: 'Sud-Est', coordinates: [-72.536, 18.234], zoom: 13 },
  { name: 'Bainet', department: 'Sud-Est', coordinates: [-72.7478, 18.1833], zoom: 13 },
  { name: 'Belle-Anse', department: 'Sud-Est', coordinates: [-72.0667, 18.2383], zoom: 13 },
  { name: 'Jérémie', department: "Grand'Anse", coordinates: [-74.118, 18.645], zoom: 13 },
  { name: 'Dame-Marie', department: "Grand'Anse", coordinates: [-74.4167, 18.5667], zoom: 13 },
  { name: 'Anse-d’Hainault', department: "Grand'Anse", coordinates: [-74.4514, 18.4917], zoom: 13 },
  { name: 'Miragoâne', department: 'Nippes', coordinates: [-73.089, 18.442], zoom: 13 },
  { name: 'Anse-à-Veau', department: 'Nippes', coordinates: [-73.3447, 18.5011], zoom: 13 },
  { name: 'Baradères', department: 'Nippes', coordinates: [-73.6386, 18.4817], zoom: 13 },
]

export function getDepartmentsGeoJSON() {
  return {
    type: 'FeatureCollection',
    features: HAITI_DEPARTMENTS.map((dept) => ({
      type: 'Feature',
      id: dept.id,
      properties: {
        id: dept.id,
        name: dept.name,
        capital: dept.capital,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [dept.polygon],
      },
    })),
  }
}

export function getDepartmentLabelsGeoJSON() {
  return {
    type: 'FeatureCollection',
    features: HAITI_DEPARTMENTS.map((dept) => ({
      type: 'Feature',
      properties: {
        id: dept.id,
        name: dept.name,
        capital: dept.capital,
      },
      geometry: {
        type: 'Point',
        coordinates: dept.center,
      },
    })),
  }
}

/* Grands axes routiers nationaux (à titre indicatif géographique — pas de trafic temps réel). */
export const HAITI_TRUNK_CORRIDORS_GEOJSON = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { ref: 'RN1', name: 'Route Nationale 1 (Port-au-Prince — Saint-Marc — Gonaïves — Cap-Haïtien)', status: 'Axe principal Nord' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [-72.3388, 18.5465], [-72.4167, 18.7333], [-72.5106, 18.7697],
          [-72.6939, 19.1082], [-72.689, 19.446], [-72.4667, 19.5969],
          [-72.4003, 19.7042], [-72.2015, 19.758],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { ref: 'RN2', name: 'Route Nationale 2 (Port-au-Prince — Miragoâne — Aquin — Les Cayes)', status: 'Axe principal Sud' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [-72.3388, 18.5465], [-72.4002, 18.5411], [-72.6333, 18.5108],
          [-72.8669, 18.4314], [-73.089, 18.442], [-73.3944, 18.2833],
          [-73.749, 18.195],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { ref: 'RN3', name: 'Route Nationale 3 (Port-au-Prince — Mirebalais — Hinche — Cap-Haïtien)', status: 'Axe Plateau Central' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [-72.3388, 18.5465], [-72.2269, 18.5769], [-72.1053, 18.8333],
          [-72.012, 19.146], [-72.125, 19.6694], [-72.2015, 19.758],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { ref: 'RN4', name: 'Route Nationale 4 (Carrefour — Jacmel)', status: 'Axe Sud-Est' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [-72.4002, 18.5411], [-72.52, 18.38], [-72.536, 18.234],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { ref: 'RN5', name: 'Route Nationale 5 (Gonaïves — Gros-Morne — Port-de-Paix)', status: 'Axe Nord-Ouest' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [-72.689, 19.446], [-72.6775, 19.6708], [-72.833, 19.939],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { ref: 'RN6', name: 'Route Nationale 6 (Cap-Haïtien — Limonade — Fort-Liberté — Ouanaminthe)', status: 'Axe Nord-Est' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [-72.2015, 19.758], [-72.125, 19.6694], [-72.0206, 19.6156],
          [-71.838, 19.662], [-71.7236, 19.5489],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { ref: 'RN7', name: "Route Nationale 7 (Les Cayes — Camp-Perrin — Jérémie)", status: "Axe Grand'Anse" },
      geometry: {
        type: 'LineString',
        coordinates: [
          [-73.749, 18.195], [-73.8583, 18.3278], [-74.118, 18.645],
        ],
      },
    },
  ],
}
