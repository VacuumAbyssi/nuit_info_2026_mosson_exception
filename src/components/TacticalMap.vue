<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  buildDesertPointsAround,
  buildHazardZone,
  buildMissionRoute,
  calculateDistanceMeters,
  formatDistance,
  type MarkerTone,
  type TacticalMapPoint,
} from '@/data/mapMarkers'
import { useNavigationStore } from '@/stores/navigation'
import { useWeatherStore } from '@/stores/weather'
import AppIcon from './AppIcon.vue'

interface NominatimResult {
  place_id: number
  display_name: string
  lat: string
  lon: string
}

const props = withDefaults(
  defineProps<{
    desktop?: boolean
  }>(),
  {
    desktop: false,
  },
)

const navigationStore = useNavigationStore()
const weatherStore = useWeatherStore()

const mapContainer = ref<HTMLElement | null>(null)
const currentCenter = ref<[number, number]>([...navigationStore.userCoords])

const searchQuery = ref('')
const searchResults = ref<NominatimResult[]>([])
const searching = ref(false)
const searchError = ref('')

let map: L.Map | null = null
let tacticalLayer: L.LayerGroup | null = null
let resizeObserver: ResizeObserver | null = null
let watchId: number | null = null
let longPressTimer: number | null = null
let pressStartPoint: { x: number; y: number } | null = null
let lastLongPressAt = 0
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

const desertPoints = computed(() => buildDesertPointsAround(navigationStore.userCoords))

const nearestWater = computed(() =>
  desertPoints.value
    .filter((p) => p.kind === 'water')
    .sort(
      (a, b) =>
        calculateDistanceMeters(navigationStore.userCoords, a.coords) -
        calculateDistanceMeters(navigationStore.userCoords, b.coords),
    )[0],
)

const nearestFood = computed(() => desertPoints.value.find((p) => p.kind === 'food'))
const nearestShelter = computed(() => desertPoints.value.find((p) => p.kind === 'shelter'))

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

function createDestinationIcon(label: string): L.DivIcon {
  return L.divIcon({
    className: 'namib-tactical-marker',
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
        <div style="display:grid;place-items:center;width:32px;height:32px;border-radius:9999px;background:#0f172a;color:#fff;border:2.5px solid #fff;box-shadow:0 4px 10px rgba(15,23,42,0.4);">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
            <line x1="4" y1="22" x2="4" y2="15" />
          </svg>
        </div>
        <span style="margin-top:3px;max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-radius:6px;padding:2px 6px;font-family:'Space Grotesk',sans-serif;font-size:10px;font-weight:800;background:#0f172a;color:#fff;border:1px solid #334155;box-shadow:0 2px 5px rgba(15,23,42,0.28);">
          ${escapeHtml(label)}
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

  const center = navigationStore.userCoords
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

  const dest = navigationStore.destination
  if (dest) {
    L.polyline([center, dest.coords], {
      color: '#0f172a',
      weight: 3.5,
      dashArray: '8 6',
    }).addTo(tacticalLayer)

    const destMarker = L.marker(dest.coords, {
      icon: createDestinationIcon(dest.label),
      zIndexOffset: 500,
    }).addTo(tacticalLayer)

    destMarker.bindPopup(
      `<strong>Destination : ${escapeHtml(dest.label)}</strong><br/>` +
        `<span>Restante : <b>${escapeHtml(navigationStore.remainingLabel)}</b> · Cap : <b>${escapeHtml(navigationStore.bearingLabel)}</b> · ETA : <b>${escapeHtml(navigationStore.etaLabel)}</b></span><br/>` +
        `<small>${formatCoord(dest.coords[0], 'N', 'S')} · ${formatCoord(dest.coords[1], 'E', 'O')}</small>`,
    )
    markerById.set('destination', destMarker)
  }
}

function applyUserPosition(coords: [number, number], fly = true) {
  const firstLiveUpdate = navigationStore.gpsStatus !== 'live'
  navigationStore.updatePosition(coords, 'live')
  weatherStore.setCoords(coords, 'live')
  renderTacticalOverlays()
  if (map && (fly || firstLiveUpdate)) {
    currentCenter.value = [...coords]
    map.flyTo(coords, 15, { duration: 0.6 })
  }
}

function requestLiveLocation(fly = true) {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    navigationStore.updatePosition(navigationStore.userCoords, 'fallback')
    if (fly && map) {
      map.flyTo(navigationStore.userCoords, 15, { duration: 0.6 })
    }
    return
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      applyUserPosition([position.coords.latitude, position.coords.longitude], fly)
    },
    () => {
      navigationStore.updatePosition(navigationStore.userCoords, 'fallback')
      if (fly && map) {
        map.flyTo(navigationStore.userCoords, 15, { duration: 0.6 })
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

function placeDestinationAt(coords: [number, number], label: string, source: 'search' | 'long-press') {
  navigationStore.setDestination({ coords, label, source })
  renderTacticalOverlays()
  if (map) {
    const bounds = L.latLngBounds([navigationStore.userCoords, coords])
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 16 })
    markerById.get('destination')?.openPopup()
  }
}

async function searchDestination() {
  const q = searchQuery.value.trim()
  if (!q) return

  searching.value = true
  searchError.value = ''
  searchResults.value = []

  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=5&accept-language=fr`

  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as NominatimResult[]
    searchResults.value = data
    if (data.length === 0) {
      searchError.value = 'Aucun lieu trouvé pour cette recherche.'
    }
  } catch {
    searchError.value = 'Impossible de joindre le service de recherche OpenStreetMap.'
  } finally {
    searching.value = false
  }
}

function selectSearchResult(result: NominatimResult) {
  const lat = Number.parseFloat(result.lat)
  const lng = Number.parseFloat(result.lon)
  if (Number.isNaN(lat) || Number.isNaN(lng)) return

  const shortLabel = result.display_name.split(',')[0]?.trim() || result.display_name
  searchQuery.value = shortLabel
  searchResults.value = []
  searchError.value = ''
  placeDestinationAt([lat, lng], shortLabel, 'search')
}

function clearLongPressTimer() {
  if (longPressTimer !== null) {
    window.clearTimeout(longPressTimer)
    longPressTimer = null
  }
  pressStartPoint = null
}

function handlePointerDown(event: PointerEvent) {
  if (!map || !mapContainer.value) return
  if (event.pointerType === 'mouse' && event.button !== 0) return

  clearLongPressTimer()
  pressStartPoint = { x: event.clientX, y: event.clientY }
  const rect = mapContainer.value.getBoundingClientRect()
  const containerPoint = L.point(event.clientX - rect.left, event.clientY - rect.top)

  longPressTimer = window.setTimeout(() => {
    if (!map) return
    lastLongPressAt = Date.now()
    const latlng = map.containerPointToLatLng(containerPoint)
    placeDestinationAt([latlng.lat, latlng.lng], 'Point cible (appui long)', 'long-press')
    clearLongPressTimer()
  }, 550)
}

function handlePointerMove(event: PointerEvent) {
  if (!pressStartPoint) return
  const dx = event.clientX - pressStartPoint.x
  const dy = event.clientY - pressStartPoint.y
  if (Math.hypot(dx, dy) > 10) {
    clearLongPressTimer()
  }
}

function handleContextMenu(event: MouseEvent) {
  event.preventDefault()
  if (!map || !mapContainer.value) return
  if (Date.now() - lastLongPressAt < 700) return

  const rect = mapContainer.value.getBoundingClientRect()
  const containerPoint = L.point(event.clientX - rect.left, event.clientY - rect.top)
  const latlng = map.containerPointToLatLng(containerPoint)
  placeDestinationAt([latlng.lat, latlng.lng], 'Point cible', 'long-press')
}

watch(
  () => navigationStore.destination,
  () => {
    renderTacticalOverlays()
  },
)

onMounted(() => {
  if (!mapContainer.value) return

  map = L.map(mapContainer.value, {
    center: navigationStore.userCoords,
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
        if (navigationStore.gpsStatus === 'loading') {
          navigationStore.updatePosition(navigationStore.userCoords, 'fallback')
        }
      },
      { enableHighAccuracy: true, maximumAge: 15000 },
    )
  }
})

onBeforeUnmount(() => {
  clearLongPressTimer()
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
      'flex flex-col overflow-hidden border border-slate-300 bg-white',
      props.desktop ? 'h-full min-h-[390px] rounded-xl' : 'h-[540px]',
    ]"
  >
    <div class="relative z-20 border-b border-slate-200 bg-white p-2">
      <form class="flex gap-1.5" @submit.prevent="searchDestination">
        <input
          v-model="searchQuery"
          type="text"
          class="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs outline-none focus:border-sky-600 focus:bg-white"
          placeholder="Chercher une destination ou appui long sur carte…"
          aria-label="Rechercher une destination"
        />
        <button
          v-if="navigationStore.destination"
          type="button"
          class="grid min-h-10 min-w-10 place-items-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:border-rose-400 hover:text-rose-700"
          aria-label="Effacer la destination"
          @click="navigationStore.clearDestination()"
        >
          <AppIcon name="x" class="h-4 w-4" />
        </button>
        <button
          type="submit"
          class="min-h-10 rounded-lg bg-slate-950 px-3 text-xs font-bold text-white transition hover:bg-sky-700"
          :disabled="searching"
        >
          {{ searching ? '…' : 'Aller' }}
        </button>
      </form>

      <div
        v-if="searchResults.length > 0"
        class="mt-1.5 max-h-44 overflow-y-auto rounded-lg border border-slate-300 bg-white shadow-lg"
      >
        <button
          v-for="res in searchResults"
          :key="res.place_id"
          type="button"
          class="flex w-full items-center justify-between gap-2 border-b border-slate-100 px-3 py-2 text-left text-xs last:border-0 hover:bg-sky-50"
          @click="selectSearchResult(res)"
        >
          <span class="truncate font-medium text-slate-900">{{ res.display_name }}</span>
          <span class="shrink-0 font-mono text-[10px] font-bold text-sky-700">
            {{
              formatDistance(
                calculateDistanceMeters(navigationStore.userCoords, [
                  Number(res.lat),
                  Number(res.lon),
                ]),
              )
            }}
          </span>
        </button>
      </div>

      <p v-else-if="searchError" class="mt-1 text-[11px] font-semibold text-rose-600">
        {{ searchError }}
      </p>
    </div>

    <div class="relative isolate min-h-0 flex-1 bg-[#f1eadc]">
      <div
        ref="mapContainer"
        class="h-full w-full select-none"
        aria-label="Carte interactive OpenStreetMap"
        @pointerdown="handlePointerDown"
        @pointermove="handlePointerMove"
        @pointerup="clearLongPressTimer"
        @pointercancel="clearLongPressTimer"
        @contextmenu="handleContextMenu"
      />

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
            navigationStore.gpsStatus === 'live'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
              : navigationStore.gpsStatus === 'loading'
                ? 'border-sky-300 bg-sky-50 text-sky-700'
                : 'border-amber-300 bg-amber-50 text-amber-800',
          ]"
        >
          {{
            navigationStore.gpsStatus === 'live'
              ? 'GPS RÉEL ACTIF'
              : navigationStore.gpsStatus === 'loading'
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
        v-if="!navigationStore.destination"
        class="pointer-events-none absolute left-3 top-16 z-[450] rounded-md bg-slate-950/80 px-2 py-1 text-[10px] font-semibold text-white shadow"
      >
        Appui long (ou clic droit) pour placer une destination
      </div>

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
            {{
              formatDistance(
                calculateDistanceMeters(navigationStore.userCoords, nearestWater.coords),
              )
            }}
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
            {{
              formatDistance(
                calculateDistanceMeters(navigationStore.userCoords, nearestFood.coords),
              )
            }}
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
            {{
              formatDistance(
                calculateDistanceMeters(navigationStore.userCoords, nearestShelter.coords),
              )
            }}
          </span>
        </button>
      </div>
    </div>
  </div>
</template>
