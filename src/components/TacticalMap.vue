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
import { useMissionStore } from '@/stores/missionStore'
import { useNavigationStore } from '@/stores/navigation'
import { useWeatherStore } from '@/stores/weather'
import type { Role, SharedMarkerKind } from '@/types/mission'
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
    role?: Role
  }>(),
  {
    desktop: false,
  },
)

const missionStore = useMissionStore()
const navigationStore = useNavigationStore()
const weatherStore = useWeatherStore()

const effectiveRole = computed<Role>(() => props.role ?? (props.desktop ? 'hq' : missionStore.role))
const isHqMode = computed(() => effectiveRole.value === 'hq')

const mapContainer = ref<HTMLElement | null>(null)
const currentCenter = ref<[number, number]>([...navigationStore.userCoords])
const poiAnchorCoords = ref<[number, number]>([...navigationStore.userCoords])
const followExplorer = ref(true)
const pinPaletteOpen = ref(false)
const pendingPinKind = ref<SharedMarkerKind | null>(null)

const searchQuery = ref('')
const searchResults = ref<NominatimResult[]>([])
const searching = ref(false)
const searchError = ref('')

let map: L.Map | null = null
let tacticalLayer: L.LayerGroup | null = null
let trailLayer: L.LayerGroup | null = null
let resizeObserver: ResizeObserver | null = null
let watchId: number | null = null
let longPressTimer: number | null = null
let pressStartPoint: { x: number; y: number } | null = null
let lastLongPressAt = 0
let lastPositionBroadcastAt = 0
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

const SHARED_MARKER_PRESETS: Record<
  SharedMarkerKind,
  { label: string; tag: string; tone: MarkerTone; details: string }
> = {
  hazard: {
    label: 'Zone de danger',
    tag: 'DANGER',
    tone: 'rose',
    details: 'Danger signalé sur le canal P2P',
  },
  water: {
    label: 'Point d’eau vérifié',
    tag: 'EAU',
    tone: 'sky',
    details: 'Ressource hydrique partagée',
  },
  shelter: {
    label: 'Zone d’abri / ombre',
    tag: 'ABRI',
    tone: 'emerald',
    details: 'Point de repli thermique partagé',
  },
  waypoint: {
    label: 'Point de ralliement',
    tag: 'RALLIEMENT',
    tone: 'amber',
    details: 'Étape tactique synchronisée',
  },
}

function syncPoiAnchor(coords: [number, number]) {
  if (calculateDistanceMeters(poiAnchorCoords.value, coords) >= 50_000) {
    poiAnchorCoords.value = [coords[0], coords[1]]
  }
}

const desertPoints = computed(() => {
  const points = buildDesertPointsAround(poiAnchorCoords.value)
  return points.map((point) => {
    if (point.kind !== 'explorer') return point
    return {
      ...point,
      coords: [navigationStore.userCoords[0], navigationStore.userCoords[1]] as [number, number],
      tag: isHqMode.value ? 'EXP' : 'VOUS',
      label: isHqMode.value ? 'Explorateur · Terrain' : 'Votre position',
      details:
        missionStore.status === 'connected'
          ? 'Position GPS synchronisée · Canal WebRTC actif'
          : 'Position locale · En attente de pair P2P',
    }
  })
})

const nearestWater = computed(
  () =>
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

const sharedMarkersCount = computed(() => missionStore.mapState.markers.length)

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function createTacticalIcon(point: {
  tag: string
  label: string
  tone: MarkerTone
  pulse?: boolean
}): L.DivIcon {
  const color = dotColors[point.tone]
  const badge = tagBadges[point.tone]
  const pulseRing = point.pulse
    ? `box-shadow:0 0 0 6px ${point.tone === 'rose' ? 'rgba(225,29,72,0.35)' : 'rgba(14,165,233,0.35)'},0 2px 6px rgba(15,23,42,0.35);`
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

function createDestinationIcon(label: string, setBy?: Role): L.DivIcon {
  const originTag = setBy === 'hq' ? 'CIBLE QG · ' : ''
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
        <span style="margin-top:3px;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-radius:6px;padding:2px 6px;font-family:'Space Grotesk',sans-serif;font-size:10px;font-weight:800;background:#0f172a;color:#fff;border:1px solid #334155;box-shadow:0 2px 5px rgba(15,23,42,0.28);">
          ${escapeHtml(originTag + label)}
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

function formatShortTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

function renderTrailOverlay() {
  if (!map || !trailLayer) return
  trailLayer.clearLayers()

  if (missionStore.telemetryHistory.length >= 2) {
    const trailCoords: [number, number][] = missionStore.telemetryHistory.map((pt) => [
      pt.lat,
      pt.lng,
    ])
    L.polyline(trailCoords, {
      color: '#059669',
      weight: 4,
      opacity: 0.9,
    }).addTo(trailLayer)
  }
}

function renderTacticalOverlays() {
  if (!map || !tacticalLayer) return
  tacticalLayer.clearLayers()
  markerById.clear()

  const center = navigationStore.userCoords
  const anchor = poiAnchorCoords.value
  const route = buildMissionRoute(anchor)
  const hazard = buildHazardZone(anchor)

  L.polyline(route, {
    color: '#0284c7',
    weight: 3,
    dashArray: '7 6',
    opacity: 0.7,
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
        ? isHqMode.value
          ? 'Position Explorateur (P2P)'
          : 'Position actuelle'
        : `Distance : ${formatDistance(calculateDistanceMeters(center, point.coords))}`

    const marker = L.marker(point.coords, {
      icon: createTacticalIcon(point),
      zIndexOffset: point.kind === 'explorer' ? 400 : 0,
    }).addTo(tacticalLayer)

    marker.bindPopup(
      `<strong>${escapeHtml(point.label)}</strong><br/><span>${escapeHtml(point.details)}</span><br/><strong>${escapeHtml(dist)}</strong><br/><small>${formatCoord(point.coords[0], 'N', 'S')} · ${formatCoord(point.coords[1], 'E', 'O')}</small>`,
    )

    markerById.set(point.id, marker)
  }

  // Marqueurs tactiques partagés en P2P
  for (const shared of missionStore.mapState.markers) {
    const preset = SHARED_MARKER_PRESETS[shared.kind]
    const author = shared.createdBy === 'hq' ? 'QG Star Command' : 'Explorateur'
    const dist = formatDistance(calculateDistanceMeters(center, shared.coords))

    const pinMarker = L.marker(shared.coords, {
      icon: createTacticalIcon({
        tag: `P2P · ${preset.tag}`,
        label: shared.label,
        tone: preset.tone,
        pulse: shared.kind === 'hazard',
      }),
      zIndexOffset: 450,
    }).addTo(tacticalLayer)

    pinMarker.bindPopup(
      `<strong>${escapeHtml(shared.label)}</strong><br/>` +
        `<span>${escapeHtml(shared.details || preset.details)}</span><br/>` +
        `<strong>Distance : ${escapeHtml(dist)}</strong> · <small>Par ${escapeHtml(author)} (${formatShortTime(shared.timestamp)})</small><br/>` +
        `<button type="button" data-remove-marker-id="${escapeHtml(shared.id)}" style="margin-top:6px;padding:4px 8px;border-radius:6px;border:1px solid #fda4af;background:#fff1f2;color:#be123c;font-size:11px;font-weight:700;cursor:pointer;">Supprimer ce repère</button>`,
    )
    markerById.set(shared.id, pinMarker)
  }

  // Alertes critiques géolocalisées
  for (const alert of missionStore.alerts) {
    if (alert.lat === undefined || alert.lng === undefined) continue
    const alertCoords: [number, number] = [alert.lat, alert.lng]
    const alertMarker = L.marker(alertCoords, {
      icon: createTacticalIcon({
        tag: alert.type.toUpperCase(),
        label: alert.acknowledged ? 'Alerte acquittée' : 'ALERTE ACTIVE',
        tone: alert.severity === 'critical' ? 'rose' : 'amber',
        pulse: !alert.acknowledged,
      }),
      zIndexOffset: 480,
    }).addTo(tacticalLayer)

    alertMarker.bindPopup(
      `<strong>[${escapeHtml(alert.type.toUpperCase())}]</strong><br/>` +
        `<span>${escapeHtml(alert.message)}</span><br/>` +
        `<small>${formatShortTime(alert.timestamp)} · ${formatCoord(alert.lat, 'N', 'S')} · ${formatCoord(alert.lng, 'E', 'O')}</small>`,
    )
    markerById.set(alert.id, alertMarker)
  }

  const dest = navigationStore.destination
  if (dest) {
    L.polyline([center, dest.coords], {
      color: '#0f172a',
      weight: 3.5,
      dashArray: '8 6',
    }).addTo(tacticalLayer)

    const destMarker = L.marker(dest.coords, {
      icon: createDestinationIcon(dest.label, dest.setBy),
      zIndexOffset: 500,
    }).addTo(tacticalLayer)

    const destAuthor = dest.setBy === 'hq' ? 'Définie par le QG' : 'Définie par l’Explorateur'
    destMarker.bindPopup(
      `<strong>Destination : ${escapeHtml(dest.label)}</strong><br/>` +
        `<small>${escapeHtml(destAuthor)}</small><br/>` +
        `<span>Restante : <b>${escapeHtml(navigationStore.remainingLabel)}</b> · Cap : <b>${escapeHtml(navigationStore.bearingLabel)}</b> · ETA : <b>${escapeHtml(navigationStore.etaLabel)}</b></span><br/>` +
        `<small>${formatCoord(dest.coords[0], 'N', 'S')} · ${formatCoord(dest.coords[1], 'E', 'O')}</small>`,
    )
    markerById.set('destination', destMarker)
  }
}

function broadcastExplorerPositionIfNeeded(
  coords: [number, number],
  status: 'live' | 'fallback',
  force = false,
) {
  if (isHqMode.value) return
  const now = Date.now()
  if (!force && now - lastPositionBroadcastAt < 1500) return
  lastPositionBroadcastAt = now
  void missionStore.syncExplorerPosition(coords, status, navigationStore.traveledMeters)
}

function applyUserPosition(coords: [number, number], fly = true) {
  if (isHqMode.value) return
  const firstLiveUpdate = navigationStore.gpsStatus !== 'live'
  syncPoiAnchor(coords)
  navigationStore.updatePosition(coords, 'live')
  weatherStore.setCoords(coords, 'live')
  renderTacticalOverlays()
  broadcastExplorerPositionIfNeeded(coords, 'live', fly || firstLiveUpdate)

  if (map && (fly || firstLiveUpdate)) {
    currentCenter.value = [...coords]
    map.flyTo(coords, 15, { duration: 0.6 })
  }
}

function requestLiveLocation(fly = true) {
  if (isHqMode.value) {
    followExplorer.value = true
    if (map) {
      map.flyTo(navigationStore.userCoords, 15, { duration: 0.6 })
    }
    return
  }

  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    navigationStore.updatePosition(navigationStore.userCoords, 'fallback')
    broadcastExplorerPositionIfNeeded(navigationStore.userCoords, 'fallback', true)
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
      broadcastExplorerPositionIfNeeded(navigationStore.userCoords, 'fallback', true)
      if (fly && map) {
        map.flyTo(navigationStore.userCoords, 15, { duration: 0.6 })
      }
    },
    { enableHighAccuracy: true, timeout: 8000, maximumAge: 10000 },
  )
}

function toggleFollowExplorer() {
  followExplorer.value = !followExplorer.value
  if (followExplorer.value && map) {
    map.flyTo(navigationStore.userCoords, 15, { duration: 0.5 })
  }
}

function focusPoint(point?: TacticalMapPoint) {
  if (!map || !point) return
  if (isHqMode.value) followExplorer.value = false
  map.flyTo(point.coords, 16, { duration: 0.5 })
  markerById.get(point.id)?.openPopup()
}

function focusCoords(coords: [number, number], zoom = 16) {
  if (!map) return
  if (isHqMode.value) followExplorer.value = false
  map.flyTo(coords, zoom, { duration: 0.5 })
}

function selectPinKind(kind: SharedMarkerKind) {
  pendingPinKind.value = kind
  pinPaletteOpen.value = false
}

function cancelPinMode() {
  pendingPinKind.value = null
  pinPaletteOpen.value = false
}

function placeSharedMarkerAt(coords: [number, number], kind: SharedMarkerKind) {
  const preset = SHARED_MARKER_PRESETS[kind]
  pendingPinKind.value = null
  void missionStore.addSharedMarker({
    kind,
    label: preset.label,
    details: preset.details,
    coords,
  })
}

function placeDestinationAt(
  coords: [number, number],
  label: string,
  source: 'search' | 'long-press' | 'hq',
) {
  const normalizedSource = isHqMode.value && source === 'long-press' ? 'hq' : source
  navigationStore.setDestination({
    coords,
    label,
    source: normalizedSource,
    setBy: effectiveRole.value,
  })
  void missionStore.setSharedDestination({
    coords,
    label,
    source: normalizedSource,
  })
  renderTacticalOverlays()
  if (map) {
    const bounds = L.latLngBounds([navigationStore.userCoords, coords])
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 16 })
    markerById.get('destination')?.openPopup()
  }
}

function handleClearDestination() {
  navigationStore.clearDestination()
  void missionStore.clearSharedDestination()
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

  // Si un mode placement de repère P2P est actif, un simple clic pose le repère
  if (pendingPinKind.value) {
    const target = event.target as HTMLElement | null
    if (target?.closest('.leaflet-popup') || target?.closest('.leaflet-control')) return
    const rect = mapContainer.value.getBoundingClientRect()
    const containerPoint = L.point(event.clientX - rect.left, event.clientY - rect.top)
    const latlng = map.containerPointToLatLng(containerPoint)
    placeSharedMarkerAt([latlng.lat, latlng.lng], pendingPinKind.value)
    return
  }

  clearLongPressTimer()
  pressStartPoint = { x: event.clientX, y: event.clientY }
  const rect = mapContainer.value.getBoundingClientRect()
  const containerPoint = L.point(event.clientX - rect.left, event.clientY - rect.top)

  longPressTimer = window.setTimeout(() => {
    if (!map) return
    lastLongPressAt = Date.now()
    const latlng = map.containerPointToLatLng(containerPoint)
    placeDestinationAt(
      [latlng.lat, latlng.lng],
      isHqMode.value ? 'Point cible QG' : 'Point cible (appui long)',
      isHqMode.value ? 'hq' : 'long-press',
    )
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
  placeDestinationAt(
    [latlng.lat, latlng.lng],
    isHqMode.value ? 'Point cible QG' : 'Point cible',
    isHqMode.value ? 'hq' : 'long-press',
  )
}

function handleMapContainerClick(event: MouseEvent) {
  const target = event.target as HTMLElement | null
  const removeBtn = target?.closest<HTMLElement>('[data-remove-marker-id]')
  const markerId = removeBtn?.dataset.removeMarkerId
  if (markerId) {
    void missionStore.removeSharedMarker(markerId)
  }
}

// Synchronisation P2P -> Carte (position Explorateur côté QG)
watch(
  () =>
    [
      missionStore.mapState.explorerCoords,
      missionStore.mapState.gpsStatus,
      missionStore.mapState.traveledMeters,
    ] as const,
  ([coords, remoteGpsStatus, remoteTraveled]) => {
    if (!isHqMode.value || !coords) return
    syncPoiAnchor(coords)
    navigationStore.applyRemoteExplorerState(coords, remoteGpsStatus, remoteTraveled)
    weatherStore.setCoords(coords, 'live')
    renderTacticalOverlays()
    if (map && followExplorer.value) {
      currentCenter.value = [coords[0], coords[1]]
      map.panTo(coords, { animate: true, duration: 0.4 })
    }
  },
  { immediate: true },
)

// Synchronisation P2P -> Destination bidirectionnelle
watch(
  () => missionStore.mapState.destination,
  (sharedDest) => {
    if (!sharedDest) {
      navigationStore.applyRemoteDestination(null)
    } else {
      navigationStore.applyRemoteDestination({
        label: sharedDest.label,
        coords: [sharedDest.coords[0], sharedDest.coords[1]],
        source: sharedDest.source,
        setBy: sharedDest.setBy,
      })
    }
    renderTacticalOverlays()
  },
  { immediate: true, deep: true },
)

// Redessiner les marqueurs/overlays dès que les marqueurs partagés, alertes ou destination changent
watch(
  () => [missionStore.mapState.markers, missionStore.alerts, navigationStore.destination],
  () => {
    renderTacticalOverlays()
  },
  { deep: true },
)

// Mettre à jour uniquement la trace GPS sans détruire les popups ouverts (y compris au-delà de 60 points)
watch(
  () => [missionStore.telemetry?.timestamp, missionStore.telemetryHistory.length],
  () => {
    renderTrailOverlay()
  },
)

defineExpose({
  focusCoords,
})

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

  trailLayer = L.layerGroup().addTo(map)
  tacticalLayer = L.layerGroup().addTo(map)
  renderTrailOverlay()
  renderTacticalOverlays()

  map.on('move', () => {
    if (!map) return
    const center = map.getCenter()
    currentCenter.value = [center.lat, center.lng]
  })

  map.on('dragstart', () => {
    if (isHqMode.value) {
      followExplorer.value = false
    }
  })

  resizeObserver = new ResizeObserver(() => {
    map?.invalidateSize()
  })
  resizeObserver.observe(mapContainer.value)

  if (!isHqMode.value) {
    requestLiveLocation(true)

    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          applyUserPosition([position.coords.latitude, position.coords.longitude], false)
        },
        () => {
          if (navigationStore.gpsStatus === 'loading') {
            navigationStore.updatePosition(navigationStore.userCoords, 'fallback')
            broadcastExplorerPositionIfNeeded(navigationStore.userCoords, 'fallback', true)
          }
        },
        { enableHighAccuracy: true, maximumAge: 15000 },
      )
    }
  } else if (missionStore.mapState.explorerCoords) {
    map.setView(missionStore.mapState.explorerCoords, 15)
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
  trailLayer = null
  markerById.clear()
})
</script>

<template>
  <div
    :class="[
      'flex flex-col overflow-hidden border border-slate-200 bg-white',
      props.desktop ? 'h-full min-h-[390px] rounded-2xl' : 'h-[540px]',
    ]"
  >
    <div class="relative z-20 border-b border-slate-200 bg-white p-2.5">
      <form class="flex gap-1.5" @submit.prevent="searchDestination">
        <input
          v-model="searchQuery"
          type="text"
          class="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs outline-none focus:border-sky-600 focus:bg-white"
          :placeholder="
            isHqMode
              ? 'Assigner une destination à l’explorateur (ou clic droit)…'
              : 'Chercher une destination ou appui long sur carte…'
          "
          aria-label="Rechercher une destination"
        />
        <button
          v-if="navigationStore.destination"
          type="button"
          class="grid min-h-10 min-w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:border-rose-300 hover:text-rose-700"
          aria-label="Effacer la destination"
          @click="handleClearDestination"
        >
          <AppIcon name="x" class="h-4 w-4" />
        </button>
        <button
          type="submit"
          class="min-h-10 rounded-xl bg-slate-950 px-3.5 text-xs font-bold text-white transition hover:bg-sky-700"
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
        :class="['h-full w-full select-none', pendingPinKind ? 'cursor-crosshair' : '']"
        aria-label="Carte interactive OpenStreetMap"
        @pointerdown="handlePointerDown"
        @pointermove="handlePointerMove"
        @pointerup="clearLongPressTimer"
        @pointercancel="clearLongPressTimer"
        @contextmenu="handleContextMenu"
        @click="handleMapContainerClick"
      />

      <div
        class="pointer-events-none absolute left-14 top-3 z-[450] flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/90 px-2.5 py-1.5 font-mono text-[10px] font-semibold text-slate-800 shadow-sm backdrop-blur-md"
      >
        <span>
          {{ formatCoord(currentCenter[0], 'N', 'S') }} ·
          {{ formatCoord(currentCenter[1], 'E', 'O') }}
        </span>
        <span
          :class="[
            'rounded-md px-1.5 py-0.5 text-[9px] font-extrabold',
            navigationStore.gpsStatus === 'live'
              ? 'bg-emerald-50 text-emerald-700'
              : navigationStore.gpsStatus === 'loading'
                ? 'bg-sky-50 text-sky-700'
                : 'bg-amber-50 text-amber-800',
          ]"
        >
          {{
            isHqMode
              ? missionStore.mapState.explorerCoords
                ? 'GPS EXPLORATEUR P2P'
                : 'EN ATTENTE GPS'
              : navigationStore.gpsStatus === 'live'
                ? 'GPS RÉEL ACTIF'
                : navigationStore.gpsStatus === 'loading'
                  ? 'LOCALISATION…'
                  : 'SECTEUR NAMIB'
          }}
        </span>
        <span
          v-if="missionStore.status === 'connected'"
          class="rounded-md border border-sky-300 bg-sky-50 px-2 py-1 font-mono text-[9px] font-extrabold text-sky-700 shadow"
        >
          CARTE P2P SYNC<template v-if="sharedMarkersCount > 0">
            · {{ sharedMarkersCount }}</template
          >
        </span>
      </div>

      <div class="absolute right-3 top-3 z-[450] flex flex-col items-end gap-1.5">
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            :class="[
              'flex min-h-10 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-bold shadow transition',
              pinPaletteOpen || pendingPinKind
                ? 'border-sky-600 bg-sky-600 text-white'
                : 'border-slate-300 bg-white/95 text-slate-900 hover:border-sky-600 hover:text-sky-700',
            ]"
            aria-label="Partager un repère tactique sur la carte"
            @click="pendingPinKind ? cancelPinMode() : (pinPaletteOpen = !pinPaletteOpen)"
          >
            <AppIcon :name="pendingPinKind ? 'x' : 'map'" class="h-4 w-4" />
            <span>{{ pendingPinKind ? 'Annuler repère' : '+ Repère P2P' }}</span>
          </button>

          <button
            v-if="isHqMode"
            type="button"
            :class="[
              'flex min-h-10 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-bold shadow transition',
              followExplorer
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-slate-300 bg-white/95 text-slate-900 hover:border-emerald-600 hover:text-emerald-700',
            ]"
            aria-label="Suivre l'explorateur sur la carte"
            @click="toggleFollowExplorer"
          >
            <AppIcon name="compass" class="h-4 w-4" />
            <span>{{ followExplorer ? 'Suivi actif' : 'Suivre expl.' }}</span>
          </button>

          <button
            v-else
            type="button"
            class="flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white/95 px-2.5 text-[11px] font-bold text-slate-900 shadow transition hover:border-sky-600 hover:text-sky-700"
            aria-label="Recentrer sur ma position"
            @click="requestLiveLocation(true)"
          >
            <AppIcon name="compass" class="h-4 w-4 text-sky-700" />
            <span>Ma position</span>
          </button>
        </div>

        <div
          v-if="pinPaletteOpen"
          class="flex flex-wrap justify-end gap-1 rounded-lg border border-slate-300 bg-white/95 p-1.5 shadow-lg"
        >
          <button
            type="button"
            class="rounded-md border border-rose-300 bg-rose-50 px-2 py-1.5 text-[10px] font-extrabold text-rose-700 hover:bg-rose-100"
            @click="selectPinKind('hazard')"
          >
            Danger
          </button>
          <button
            type="button"
            class="rounded-md border border-sky-300 bg-sky-50 px-2 py-1.5 text-[10px] font-extrabold text-sky-700 hover:bg-sky-100"
            @click="selectPinKind('water')"
          >
            Eau
          </button>
          <button
            type="button"
            class="rounded-md border border-emerald-300 bg-emerald-50 px-2 py-1.5 text-[10px] font-extrabold text-emerald-700 hover:bg-emerald-100"
            @click="selectPinKind('shelter')"
          >
            Abri
          </button>
          <button
            type="button"
            class="rounded-md border border-amber-300 bg-amber-50 px-2 py-1.5 text-[10px] font-extrabold text-amber-800 hover:bg-amber-100"
            @click="selectPinKind('waypoint')"
          >
            Ralliement
          </button>
        </div>
      </div>

      <div
        v-if="pendingPinKind"
        class="pointer-events-none absolute left-3 top-16 z-[450] rounded-md bg-sky-700 px-2.5 py-1.5 text-[10px] font-bold text-white shadow"
      >
        Touchez la carte pour poser le repère « {{ SHARED_MARKER_PRESETS[pendingPinKind].label }} »
        (partagé en P2P)
      </div>
      <div
        v-else-if="!navigationStore.destination"
        class="pointer-events-none absolute left-3 top-16 z-[450] rounded-md bg-slate-950/80 px-2 py-1 text-[10px] font-semibold text-white shadow"
      >
        Appui long (ou clic droit) pour placer une destination partagée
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
