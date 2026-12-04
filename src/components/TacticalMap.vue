<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  DEFAULT_NAMIB_COORDS,
  buildDesertPointsAround,
  buildHazardZone,
  buildMissionRoute,
  calculateDistanceMeters,
  formatDistance,
  type MarkerTone,
  type TacticalMapPoint,
} from '@/data/mapMarkers'
import { useWeatherStore } from '@/stores/weather'
import AppIcon from './AppIcon.vue'

withDefaults(
  defineProps<{
    desktop?: boolean
  }>(),
  {
    desktop: false,
  },
)

const weatherStore = useWeatherStore()
const mapContainer = ref<HTMLElement | null>(null)
const userCoords = ref<[number, number]>([...DEFAULT_NAMIB_COORDS])
const currentCenter = ref<[number, number]>([...DEFAULT_NAMIB_COORDS])
const gpsStatus = ref<'loading' | 'live' | 'fallback'>('loading')

let map: L.Map | null = null
let tacticalLayer: L.LayerGroup | null = null
let resizeObserver: ResizeObserver | null = null
let watchId: number | null = null
const markerById = new Map<string, L.Marker>()

const dotColors: Record<MarkerTone, string> = {
  emerald: '#059669',
  sky: '#0284c7',
  amber: '#d97706',
  slate: '#334155',
  rose: '#e11d48',
}

const tagBadges: Record<MarkerTone, { bg: string; fg: string; border: string }> = {
  emerald: { bg: '#ecfdf5', fg: '#047857', border: '#6ee7b7' },
  sky: { bg: '#f0f9ff', fg: '#0369a1', border: '#7dd3fc' },
  amber: { bg: '#fffbeb', fg: '#b45309', border: '#fcd34d' },
  slate: { bg: 'rgba(255,255,255,0.95)', fg: '#0f172a', border: '#cbd5e1' },
  rose: { bg: '#fff1f2', fg: '#be123c', border: '#fda4af' },
}

const desertPoints = computed(() => buildDesertPointsAround(userCoords.value))

const nearestWater = computed(() =>
  desertPoints.value
    .filter((p) => p.kind === 'water')
    .sort(
      (a, b) =>
        calculateDistanceMeters(userCoords.value, a.coords) -
        calculateDistanceMeters(userCoords.value, b.coords),
    )[0],
)

const nearestFood = computed(() =>
  desertPoints.value.find((p) => p.kind === 'food'),
)

const nearestShelter = computed(() =>
  desertPoints.value.find((p) => p.kind === 'shelter'),
)

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function createTacticalIcon(point: TacticalMapPoint): L.DivIcon {
  const color = dotColors[point.tone]
  const badge = tagBadges[point.tone]
  const pulseRing = point.pulse
    ? 'box-shadow:0 0 0 6px rgba(14,165,233,0.35),0 2px 6px rgba(15,23,42,0.35);'
    : 'box-shadow:0 2px 6px rgba(15,23,42,0.35);'

  return L.divIcon({
    className: 'namib-tactical-marker',
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);">
        <span style="width:14px;height:14px;border-radius:9999px;border:2px solid #fff;background:${color};${pulseRing}"></span>
        <span style="margin-top:4px;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;border-radius:6px;padding:2px 6px;font-family:'Space Grotesk',sans-serif;font-size:10px;font-weight:700;background:${badge.bg};color:${badge.fg};border:1px solid ${badge.border};box-shadow:0 1px 3px rgba(15,23,42,0.16);">
          <span style="font-family:'JetBrains Mono',monospace;font-size:8px;font-weight:800;opacity:0.85;">${escapeHtml(point.tag)}</span>
          <span>${escapeHtml(point.label)}</span>
        </span>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  })
}

function formatCoord(value: number, posLabel: string, negLabel: string): string {
  const dir = value >= 0 ? posLabel : negLabel
  return `${Math.abs(value).toFixed(4)}° ${dir}`
}

function renderTacticalOverlays() {
  if (!map || !tacticalLayer) return
  tacticalLayer.clearLayers()
  markerById.clear()

  const center = userCoords.value
  const route = buildMissionRoute(center)
  const hazard = buildHazardZone(center)

  L.polyline(route, {
    color: '#0284c7',
    weight: 3,
    dashArray: '7 6',
  }).addTo(tacticalLayer)

  L.circle(hazard.center, {
    radius: hazard.radiusMeters,
    color: '#e11d48',
    weight: 2,
    dashArray: '5 4',
    fillColor: '#e11d48',
    fillOpacity: 0.14,
  })
    .addTo(tacticalLayer)
    .bindPopup(
      `<strong>${escapeHtml(hazard.title)}</strong><br/><span>${escapeHtml(hazard.subtitle)}</span>`,
    )

  for (const point of desertPoints.value) {
    const dist =
      point.kind === 'explorer'
        ? 'Position actuelle'
        : `Distance : ${formatDistance(calculateDistanceMeters(center, point.coords))}`

    const marker = L.marker(point.coords, {
      icon: createTacticalIcon(point),
    }).addTo(tacticalLayer)

    marker.bindPopup(
      `<strong>${escapeHtml(point.label)}</strong><br/><span>${escapeHtml(point.details)}</span><br/><strong>${escapeHtml(dist)}</strong><br/><small>${formatCoord(point.coords[0], 'N', 'S')} · ${formatCoord(point.coords[1], 'E', 'O')}</small>`,
    )

    markerById.set(point.id, marker)
  }
}

function applyUserPosition(coords: [number, number], fly = true) {
  const firstLiveUpdate = gpsStatus.value !== 'live'
  userCoords.value = coords
  gpsStatus.value = 'live'
  weatherStore.setCoords(coords, 'live')
  renderTacticalOverlays()
  if (map && (fly || firstLiveUpdate)) {
    currentCenter.value = [...coords]
    map.flyTo(coords, 15, { duration: 0.6 })
  }
}

function requestLiveLocation(fly = true) {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    gpsStatus.value = 'fallback'
    if (fly && map) {
      map.flyTo(userCoords.value, 15, { duration: 0.6 })
    }
    return
  }

  gpsStatus.value = 'loading'
  navigator.geolocation.getCurrentPosition(
    (position) => {
      applyUserPosition([position.coords.latitude, position.coords.longitude], fly)
    },
    () => {
      gpsStatus.value = 'fallback'
      if (fly && map) {
        map.flyTo(userCoords.value, 15, { duration: 0.6 })
      }
    },
    { enableHighAccuracy: true, timeout: 8000, maximumAge: 10000 },
  )
}

function focusPoint(point?: TacticalMapPoint) {
  if (!map || !point) return
  map.flyTo(point.coords, 16, { duration: 0.5 })
  markerById.get(point.id)?.openPopup()
}

onMounted(() => {
  if (!mapContainer.value) return

  map = L.map(mapContainer.value, {
    center: userCoords.value,
    zoom: 15,
    zoomControl: true,
  })

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  }).addTo(map)

  L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map)

  tacticalLayer = L.layerGroup().addTo(map)
  renderTacticalOverlays()

  map.on('move', () => {
    if (!map) return
    const center = map.getCenter()
    currentCenter.value = [center.lat, center.lng]
  })

  resizeObserver = new ResizeObserver(() => {
    map?.invalidateSize()
  })
  resizeObserver.observe(mapContainer.value)

  requestLiveLocation(true)

  if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
    watchId = navigator.geolocation.watchPosition(
      (position) => {
        applyUserPosition([position.coords.latitude, position.coords.longitude], false)
      },
      () => {
        if (gpsStatus.value === 'loading') {
          gpsStatus.value = 'fallback'
        }
      },
      { enableHighAccuracy: true, maximumAge: 15000 },
    )
  }
})

onBeforeUnmount(() => {
  if (watchId !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
    navigator.geolocation.clearWatch(watchId)
  }
  resizeObserver?.disconnect()
  resizeObserver = null
  map?.remove()
  map = null
  tacticalLayer = null
  markerById.clear()
})
</script>

<template>
  <div
    :class="[
      'relative isolate overflow-hidden border border-slate-300 bg-[#f1eadc]',
      desktop ? 'h-full min-h-[390px] rounded-xl' : 'h-[500px]',
    ]"
  >
    <div ref="mapContainer" class="h-full w-full" aria-label="Carte interactive OpenStreetMap" />

    <div
      class="pointer-events-none absolute left-14 top-3 z-[450] flex flex-wrap items-center gap-1.5"
    >
      <span
        class="rounded-md border border-slate-200 bg-white/95 px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-900 shadow"
      >
        {{ formatCoord(currentCenter[0], 'N', 'S') }} ·
        {{ formatCoord(currentCenter[1], 'E', 'O') }}
      </span>
      <span
        :class="[
          'rounded-md border px-2 py-1 font-mono text-[9px] font-extrabold shadow',
          gpsStatus === 'live'
            ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
            : gpsStatus === 'loading'
              ? 'border-sky-300 bg-sky-50 text-sky-700'
              : 'border-amber-300 bg-amber-50 text-amber-800',
        ]"
      >
        {{
          gpsStatus === 'live'
            ? 'GPS RÉEL ACTIF'
            : gpsStatus === 'loading'
              ? 'LOCALISATION…'
              : 'SECTEUR NAMIB'
        }}
      </span>
    </div>

    <button
      type="button"
      class="absolute right-3 top-3 z-[450] flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white/95 px-2.5 text-[11px] font-bold text-slate-900 shadow transition hover:border-sky-600 hover:text-sky-700"
      aria-label="Recentrer sur ma position"
      @click="requestLiveLocation(true)"
    >
      <AppIcon name="compass" class="h-4 w-4 text-sky-700" />
      <span>Ma position</span>
    </button>

    <div
      class="absolute bottom-7 right-3 z-[450] flex max-w-[calc(100%-24px)] flex-wrap justify-end gap-1.5"
    >
      <button
        v-if="nearestWater"
        type="button"
        class="flex min-h-9 items-center gap-1.5 rounded-lg border border-sky-300 bg-white/95 px-2.5 text-[10px] font-bold text-sky-800 shadow transition hover:bg-sky-50"
        @click="focusPoint(nearestWater)"
      >
        <AppIcon name="droplet" class="h-3.5 w-3.5 text-sky-600" />
        <span>
          Source d’eau ·
          {{ formatDistance(calculateDistanceMeters(userCoords, nearestWater.coords)) }}
        </span>
      </button>

      <button
        v-if="nearestFood"
        type="button"
        class="flex min-h-9 items-center gap-1.5 rounded-lg border border-amber-300 bg-white/95 px-2.5 text-[10px] font-bold text-amber-800 shadow transition hover:bg-amber-50"
        @click="focusPoint(nearestFood)"
      >
        <AppIcon name="food" class="h-3.5 w-3.5 text-amber-600" />
        <span>
          Nourriture ·
          {{ formatDistance(calculateDistanceMeters(userCoords, nearestFood.coords)) }}
        </span>
      </button>

      <button
        v-if="nearestShelter"
        type="button"
        class="flex min-h-9 items-center gap-1.5 rounded-lg border border-emerald-300 bg-white/95 px-2.5 text-[10px] font-bold text-emerald-800 shadow transition hover:bg-emerald-50"
        @click="focusPoint(nearestShelter)"
      >
        <AppIcon name="shield" class="h-3.5 w-3.5 text-emerald-600" />
        <span>
          Abri ombre ·
          {{ formatDistance(calculateDistanceMeters(userCoords, nearestShelter.coords)) }}
        </span>
      </button>
    </div>
  </div>
</template>
