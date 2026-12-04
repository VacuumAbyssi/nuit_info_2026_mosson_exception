import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  DEFAULT_NAMIB_COORDS,
  calculateBearingDegrees,
  calculateDistanceMeters,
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

export const useNavigationStore = defineStore('navigation', () => {
  const userCoords = ref<[number, number]>([...DEFAULT_NAMIB_COORDS])
  const gpsStatus = ref<'loading' | 'live' | 'fallback'>('loading')
  const traveledMeters = ref(0)
  const lastTrackedCoords = ref<[number, number] | null>(null)
  const destination = ref<DestinationPoint | null>(null)
  const destinationOriginCoords = ref<[number, number] | null>(null)
  const legStartTraveledMeters = ref(0)

  function updatePosition(coords: [number, number], status: 'live' | 'fallback' = 'live') {
    const prev = lastTrackedCoords.value
    if (prev && status === 'live') {
      const delta = calculateDistanceMeters(prev, coords)
      // Ignore tiny GPS jitter (< 3 m) and unrealistic jumps (> 50 km on first lock)
      if (delta >= 3 && delta < 50_000) {
        traveledMeters.value += delta
        lastTrackedCoords.value = [...coords]
      } else if (delta >= 50_000) {
        // First real GPS lock far from fallback Namib coordinates: reset tracking origin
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
  }

  function applyRemoteExplorerState(
    coords: [number, number],
    status: 'loading' | 'live' | 'fallback',
    remoteTraveledMeters: number,
  ) {
    userCoords.value = [coords[0], coords[1]]
    gpsStatus.value = status
    traveledMeters.value = remoteTraveledMeters
    lastTrackedCoords.value = [coords[0], coords[1]]
  }

  function setDestination(next: DestinationPoint) {
    destination.value = {
      ...next,
      coords: [next.coords[0], next.coords[1]],
    }
    destinationOriginCoords.value = [...userCoords.value]
    legStartTraveledMeters.value = traveledMeters.value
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
    if (!destinationOriginCoords.value) {
      destinationOriginCoords.value = [...userCoords.value]
      legStartTraveledMeters.value = traveledMeters.value
    }
  }

  function clearDestination() {
    destination.value = null
    destinationOriginCoords.value = null
  }

  const remainingMeters = computed<number | null>(() => {
    if (!destination.value) return null
    return calculateDistanceMeters(userCoords.value, destination.value.coords)
  })

  const legTraveledMeters = computed(() => {
    if (!destination.value) return traveledMeters.value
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
