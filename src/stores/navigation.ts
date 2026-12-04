import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  DEFAULT_NAMIB_COORDS,
  buildOptimizedDesertPath,
  calculateBearingDegrees,
  calculateDistanceMeters,
  calculatePolylineMeters,
  formatBearing,
  formatDistance,
  formatEta,
} from '@/data/mapMarkers'
import type { Role } from '@/types/mission'

export interface DestinationPoint {
  label: string
  coords: [number, number]
  source: 'search' | 'long-press' | 'hq'
  setBy?: Role
}

interface OsrmRouteResponse {
  routes?: {
    distance?: number
    geometry?: {
      coordinates?: [number, number][]
    }
  }[]
}

export const useNavigationStore = defineStore('navigation', () => {
  const userCoords = ref<[number, number]>([...DEFAULT_NAMIB_COORDS])
  const gpsStatus = ref<'loading' | 'live' | 'fallback'>('loading')
  const traveledMeters = ref(0)
  const lastTrackedCoords = ref<[number, number] | null>(null)
  const destination = ref<DestinationPoint | null>(null)
  const destinationOriginCoords = ref<[number, number] | null>(null)
  const legStartTraveledMeters = ref(0)

  const routePath = ref<[number, number][]>([])
  const routeDistanceMeters = ref<number | null>(null)
  const routeLoading = ref(false)

  let activeRouteRequestId = 0

  async function computeOptimizedRoute(from: [number, number], to: [number, number]) {
    const requestId = ++activeRouteRequestId
    routeLoading.value = true

    // Immediate non-straight fallback while querying OSRM
    const fallbackPath = buildOptimizedDesertPath(from, to)
    routePath.value = fallbackPath
    routeDistanceMeters.value = calculatePolylineMeters(fallbackPath)

    const url =
      `https://router.project-osrm.org/route/v1/foot/` +
      `${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`

    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`OSRM HTTP ${response.status}`)
      const data = (await response.json()) as OsrmRouteResponse
      if (requestId !== activeRouteRequestId || !destination.value) return

      const route = data.routes?.[0]
      const rawCoords = route?.geometry?.coordinates
      if (rawCoords && rawCoords.length >= 3) {
        const mapped: [number, number][] = rawCoords.map(([lng, lat]) => [lat, lng])
        routePath.value = mapped
        routeDistanceMeters.value =
          typeof route?.distance === 'number' ? route.distance : calculatePolylineMeters(mapped)
      }
    } catch {
      // Keep curved desert fallback path when OSRM is unreachable
    } finally {
      if (requestId === activeRouteRequestId) {
        routeLoading.value = false
      }
    }
  }

  function updatePosition(coords: [number, number], status: 'live' | 'fallback' = 'live') {
    const prev = lastTrackedCoords.value
    if (prev && status === 'live') {
      const delta = calculateDistanceMeters(prev, coords)
      if (delta >= 3 && delta < 50_000) {
        traveledMeters.value += delta
        lastTrackedCoords.value = [...coords]
      } else if (delta >= 50_000) {
        lastTrackedCoords.value = [...coords]
        traveledMeters.value = 0
        if (destinationOriginCoords.value) {
          destinationOriginCoords.value = [...coords]
          legStartTraveledMeters.value = 0
        }
      }
    } else if (!prev && status === 'live') {
      lastTrackedCoords.value = [...coords]
    }

    userCoords.value = [...coords]
    gpsStatus.value = status

    if (destination.value) {
      void computeOptimizedRoute(coords, destination.value.coords)
    }
  }

  function applyRemoteExplorerState(
    coords: [number, number],
    status: 'loading' | 'live' | 'fallback',
    remoteTraveledMeters: number,
  ) {
    const moved = calculateDistanceMeters(userCoords.value, coords)
    userCoords.value = [coords[0], coords[1]]
    gpsStatus.value = status
    traveledMeters.value = remoteTraveledMeters
    lastTrackedCoords.value = [coords[0], coords[1]]

    if (destination.value && (routePath.value.length < 2 || moved >= 15)) {
      void computeOptimizedRoute(coords, destination.value.coords)
    }
  }

  function setDestination(next: DestinationPoint) {
    destination.value = {
      ...next,
      coords: [next.coords[0], next.coords[1]],
    }
    destinationOriginCoords.value = [...userCoords.value]
    legStartTraveledMeters.value = traveledMeters.value
    void computeOptimizedRoute(userCoords.value, next.coords)
  }

  function applyRemoteDestination(next: DestinationPoint | null) {
    if (!next) {
      clearDestination()
      return
    }
    const sameTarget =
      destination.value !== null &&
      destination.value.label === next.label &&
      destination.value.coords[0] === next.coords[0] &&
      destination.value.coords[1] === next.coords[1] &&
      destination.value.setBy === next.setBy

    if (sameTarget) return

    destination.value = {
      ...next,
      coords: [next.coords[0], next.coords[1]],
    }
    destinationOriginCoords.value = [...userCoords.value]
    legStartTraveledMeters.value = traveledMeters.value
    void computeOptimizedRoute(userCoords.value, next.coords)
  }

  function clearDestination() {
    activeRouteRequestId++
    destination.value = null
    destinationOriginCoords.value = null
    traveledMeters.value = 0
    legStartTraveledMeters.value = 0
    lastTrackedCoords.value = [...userCoords.value]
    routePath.value = []
    routeDistanceMeters.value = null
    routeLoading.value = false
  }

  const remainingMeters = computed<number | null>(() => {
    if (!destination.value) return null
    if (routeDistanceMeters.value !== null) return routeDistanceMeters.value
    return calculateDistanceMeters(userCoords.value, destination.value.coords)
  })

  const legTraveledMeters = computed(() => {
    if (!destination.value) return 0
    return Math.max(0, traveledMeters.value - legStartTraveledMeters.value)
  })

  const totalLegMeters = computed(() => {
    if (!destination.value || !destinationOriginCoords.value) return null
    return calculateDistanceMeters(destinationOriginCoords.value, destination.value.coords)
  })

  const progressPct = computed(() => {
    if (!destination.value || remainingMeters.value === null) return 0
    const denom = legTraveledMeters.value + remainingMeters.value
    if (denom <= 0) return 100
    return Math.min(100, Math.round((legTraveledMeters.value / denom) * 100))
  })

  const traveledLabel = computed(() => formatDistance(legTraveledMeters.value))

  const remainingLabel = computed(() =>
    remainingMeters.value === null ? '—' : formatDistance(remainingMeters.value),
  )

  const bearingLabel = computed(() => {
    if (!destination.value) return '—'
    const deg = calculateBearingDegrees(userCoords.value, destination.value.coords)
    return formatBearing(deg)
  })

  const etaLabel = computed(() => {
    if (remainingMeters.value === null) return '—'
    return formatEta(remainingMeters.value)
  })

  return {
    userCoords,
    gpsStatus,
    traveledMeters,
    destination,
    routePath,
    routeLoading,
    remainingMeters,
    legTraveledMeters,
    totalLegMeters,
    progressPct,
    traveledLabel,
    remainingLabel,
    bearingLabel,
    etaLabel,
    updatePosition,
    applyRemoteExplorerState,
    setDestination,
    applyRemoteDestination,
    clearDestination,
  }
})
