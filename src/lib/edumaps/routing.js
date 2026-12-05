/* ==========================================================================
   routing.js — Calcul d'itinéraires multi-modes via OSRM (OpenStreetMap)
   avec estimations réalistes pour Haïti et repli hors-ligne transparent.
   ========================================================================== */

const OSRM_BASE = 'https://router.project-osrm.org/route/v1'

export const TRAVEL_MODES = [
  {
    id: 'driving',
    label: 'Voiture',
    osrmProfile: 'driving',
    speedFactor: 1.15,
    note: 'Temps estimé selon la voirie OpenStreetMap (hors embouteillages ponctuels).',
  },
  {
    id: 'moto',
    label: 'Moto',
    osrmProfile: 'driving',
    speedFactor: 0.85,
    note: 'Estimation moto : temps indicatif adapté aux déplacements urbains ; les routes haïtiennes peuvent présenter des passages difficiles.',
  },
  {
    id: 'bike',
    label: 'À vélo',
    osrmProfile: 'bike',
    speedFactor: 1.05,
    note: 'Estimation vélo sur les axes praticables ; vérifier le dénivelé en relief 3D.',
  },
  {
    id: 'foot',
    label: 'À pied',
    osrmProfile: 'foot',
    speedFactor: 1.0,
    note: 'Temps de marche estimé (~4,8 km/h) ; tenir compte des pentes et trottoirs.',
  },
]

export function haversineKm([lng1, lat1], [lng2, lat2]) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function formatDistance(meters, unit = 'km') {
  if (!Number.isFinite(meters)) return '—'
  if (unit === 'mi') {
    const miles = meters / 1609.344
    return miles < 0.2 ? `${Math.round(meters * 3.28084)} pi` : `${miles.toFixed(1)} mi`
  }
  if (meters < 1000) return `${Math.round(meters)} m`
  const km = meters / 1000
  return `${km >= 100 ? Math.round(km) : km.toFixed(1)} km`
}

export function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—'
  const totalMin = Math.max(1, Math.round(seconds / 60))
  if (totalMin < 60) return `${totalMin} min`
  const hours = Math.floor(totalMin / 60)
  const mins = totalMin % 60
  return mins > 0 ? `${hours} h ${String(mins).padStart(2, '0')}` : `${hours} h`
}

function translateManeuver(step) {
  const type = step?.maneuver?.type || ''
  const mod = step?.maneuver?.modifier || ''
  const road = step?.name ? ` sur ${step.name}` : ''

  const modLabel =
    mod === 'left'
      ? 'à gauche'
      : mod === 'sharp left'
        ? 'franchement à gauche'
        : mod === 'slight left'
          ? 'légèrement à gauche'
          : mod === 'right'
            ? 'à droite'
            : mod === 'sharp right'
              ? 'franchement à droite'
              : mod === 'slight right'
                ? 'légèrement à droite'
                : mod === 'uturn'
                  ? 'demi-tour'
                  : 'tout droit'

  if (type === 'depart') return `Départ${road ? ` depuis ${step.name}` : ''}`
  if (type === 'arrive') return `Arrivée à destination${road}`
  if (type === 'roundabout' || type === 'rotary') {
    const exit = step?.maneuver?.exit ? ` (${step.maneuver.exit}e sortie)` : ''
    return `Au rond-point, prendre la sortie${exit}${road}`
  }
  if (type === 'fork') return `À l’embranchement, rester ${modLabel}${road}`
  if (type === 'merge') return `Rejoindre la voie${road}`
  if (type === 'end of road') return `En bout de rue, tourner ${modLabel}${road}`
  if (type === 'new name' || type === 'continue') return `Continuer ${modLabel}${road}`
  if (type === 'turn') return `Tourner ${modLabel}${road}`
  return `Poursuivre ${modLabel}${road}`
}

function maneuverDirectionKey(step) {
  const type = step?.maneuver?.type || ''
  const mod = step?.maneuver?.modifier || ''
  if (type === 'arrive') return 'arrive'
  if (type === 'depart') return 'depart'
  if (type === 'roundabout' || type === 'rotary') return 'roundabout'
  if (mod.includes('left')) return 'left'
  if (mod.includes('right')) return 'right'
  if (mod === 'uturn') return 'uturn'
  return 'straight'
}

function buildFallbackRoute(origin, destination, modeConfig) {
  const straightKm = haversineKm(origin, destination)
  const roadFactor = 1.32
  const distanceMeters = Math.max(120, Math.round(straightKm * roadFactor * 1000))
  const avgSpeedKmh =
    modeConfig.id === 'foot' ? 4.5 : modeConfig.id === 'bike' ? 13 : modeConfig.id === 'moto' ? 28 : 24
  const durationSeconds = Math.round(((distanceMeters / 1000) / avgSpeedKmh) * 3600)

  const midLng = (origin[0] + destination[0]) / 2
  const midLat = (origin[1] + destination[1]) / 2

  return {
    id: 'fallback-estimate',
    isFallback: true,
    mode: modeConfig.id,
    distanceMeters,
    durationSeconds,
    summary: 'Estimation géographique (données routières indisponibles)',
    notice:
      'Le moteur OSRM n’a pas pu calculer un tracé routier exact pour ce tronçon. Distance et temps estimés de façon indicative ; vérifier l’état de la route localement.',
    geometry: {
      type: 'LineString',
      coordinates: [origin, [midLng, midLat], destination],
    },
    steps: [
      {
        id: 'step-0',
        instruction: 'Départ depuis le point d’origine',
        direction: 'depart',
        distanceMeters,
        durationSeconds,
        location: origin,
        roadName: '',
      },
      {
        id: 'step-1',
        instruction: 'Arrivée estimée vers l’établissement',
        direction: 'arrive',
        distanceMeters: 0,
        durationSeconds: 0,
        location: destination,
        roadName: '',
      },
    ],
  }
}

export async function calculateRoute({
  origin,
  destination,
  mode = 'driving',
  avoidMotorways = false,
  avoidFerries = false,
  signal,
}) {
  const modeConfig = TRAVEL_MODES.find((m) => m.id === mode) || TRAVEL_MODES[0]
  const profile = modeConfig.osrmProfile
  const coords = `${origin[0].toFixed(6)},${origin[1].toFixed(6)};${destination[0].toFixed(6)},${destination[1].toFixed(6)}`

  const excludes = []
  if (avoidMotorways && profile === 'driving') excludes.push('motorway')
  if (avoidFerries) excludes.push('ferry')

  const params = new URLSearchParams({
    overview: 'full',
    geometries: 'geojson',
    steps: 'true',
    alternatives: 'true',
  })
  if (excludes.length > 0) params.set('exclude', excludes.join(','))

  const url = `${OSRM_BASE}/${profile}/${coords}?${params.toString()}`

  try {
    const response = await fetch(url, { signal })
    if (!response.ok) throw new Error(`OSRM ${response.status}`)
    const data = await response.json()
    if (data?.code !== 'Ok' || !Array.isArray(data?.routes) || data.routes.length === 0) {
      throw new Error(data?.message || 'No route found')
    }

    const routes = data.routes.slice(0, 3).map((route, idx) => {
      const legs = route.legs || []
      const rawSteps = legs.flatMap((leg) => leg.steps || [])
      const steps = rawSteps.map((step, stepIndex) => ({
        id: `step-${idx}-${stepIndex}`,
        instruction: translateManeuver(step),
        direction: maneuverDirectionKey(step),
        distanceMeters: step.distance || 0,
        durationSeconds: Math.round((step.duration || 0) * modeConfig.speedFactor),
        location: step?.maneuver?.location || origin,
        roadName: step?.name || '',
      }))

      const baseDuration = route.duration || 0
      const adjustedDuration = Math.max(60, Math.round(baseDuration * modeConfig.speedFactor))
      const summaryName =
        legs.map((l) => l.summary).filter(Boolean).join(' · ') || `Itinéraire ${idx + 1}`

      return {
        id: `osrm-${idx}`,
        isFallback: false,
        mode: modeConfig.id,
        distanceMeters: route.distance || 0,
        durationSeconds: adjustedDuration,
        summary: summaryName,
        notice: modeConfig.note,
        geometry: route.geometry,
        steps,
      }
    })

    return { routes, fallback: false }
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    return {
      routes: [buildFallbackRoute(origin, destination, modeConfig)],
      fallback: true,
    }
  }
}
