export type MarkerTone = 'emerald' | 'sky' | 'amber' | 'slate' | 'rose'

export type DesertPointKind =
  'explorer' | 'water' | 'food' | 'shelter' | 'camp' | 'robot' | 'beacon' | 'hazard'

export interface TacticalMapPoint {
  id: string
  kind: DesertPointKind
  tag: string
  label: string
  details: string
  coords: [number, number]
  tone: MarkerTone
  pulse?: boolean
}

interface RelativeDesertPoint {
  id: string
  kind: Exclude<DesertPointKind, 'explorer'>
  tag: string
  label: string
  details: string
  dLat: number
  dLng: number
  tone: MarkerTone
}

export const DEFAULT_NAMIB_COORDS: [number, number] = [-24.7521, 15.2914]

const RELATIVE_DESERT_POINTS: RelativeDesertPoint[] = [
  {
    id: 'water-oasis',
    kind: 'water',
    tag: 'EAU',
    label: 'Source d’eau · Puits Kuiseb',
    details: 'Nappe phréatique filtrée · Eau potable disponible (débit 12 L/h)',
    dLat: 0.0024,
    dLng: -0.0031,
    tone: 'sky',
  },
  {
    id: 'water-condenser',
    kind: 'water',
    tag: 'EAU',
    label: 'Condenseur atmosphérique #2',
    details: 'Réserve d’eau fraîche 18 L · Accès libre mission',
    dLat: -0.0032,
    dLng: 0.0021,
    tone: 'sky',
  },
  {
    id: 'food-cache',
    kind: 'food',
    tag: 'VIVRES',
    label: 'Dépôt nourriture · Cache B2',
    details: 'Rations lyophilisées (8 packs) + sels électrolytes',
    dLat: 0.0018,
    dLng: 0.0034,
    tone: 'amber',
  },
  {
    id: 'shelter-shade',
    kind: 'shelter',
    tag: 'ABRI',
    label: 'Abri thermique · Faille rocheuse',
    details: 'Zone d’ombre naturelle (-11 °C par rapport au soleil)',
    dLat: -0.0011,
    dLng: -0.0038,
    tone: 'emerald',
  },
  {
    id: 'base-camp',
    kind: 'camp',
    tag: 'CAMP',
    label: 'Camp de Base',
    details: 'Point de départ · Station solaire & infirmerie',
    dLat: -0.0044,
    dLng: -0.0062,
    tone: 'emerald',
  },
  {
    id: 'qrx16',
    kind: 'robot',
    tag: 'ROBOT',
    label: 'QrX16 · Mule autonome',
    details: 'Transporte 6 L d’eau et kit médical d’urgence',
    dLat: -0.0013,
    dLng: 0.0014,
    tone: 'sky',
  },
  {
    id: 'ch2019',
    kind: 'beacon',
    tag: 'BALISE',
    label: 'Station CH2019',
    details: 'Relais météo & télémétrie P2P secteur Nord-Est',
    dLat: 0.0041,
    dLng: 0.0064,
    tone: 'slate',
  },
  {
    id: 'viper',
    kind: 'hazard',
    tag: 'DANGER',
    label: 'VIPÈRE DÉTECTÉE',
    details: 'Secteur B4 · Éviter la zone (rayon 220 m)',
    dLat: -0.0011,
    dLng: 0.0052,
    tone: 'rose',
  },
]

export function buildDesertPointsAround(center: [number, number]): TacticalMapPoint[] {
  const [lat, lng] = center

  const explorerPoint: TacticalMapPoint = {
    id: 'explorer',
    kind: 'explorer',
    tag: 'VOUS',
    label: 'Votre position',
    details: 'Position GPS active · Canal P2P connecté',
    coords: [lat, lng],
    tone: 'sky',
    pulse: true,
  }

  const keyPoints: TacticalMapPoint[] = RELATIVE_DESERT_POINTS.map((point) => ({
    id: point.id,
    kind: point.kind,
    tag: point.tag,
    label: point.label,
    details: point.details,
    coords: [lat + point.dLat, lng + point.dLng],
    tone: point.tone,
  }))

  return [explorerPoint, ...keyPoints]
}

export function buildMissionRoute(center: [number, number]): [number, number][] {
  const [lat, lng] = center
  return [
    [lat - 0.0044, lng - 0.0062], // Camp de Base
    [lat - 0.0022, lng - 0.0032],
    [lat, lng], // Votre position
    [lat + 0.0024, lng - 0.0031], // Source d'eau
    [lat + 0.0018, lng + 0.0034], // Dépôt nourriture
    [lat + 0.0041, lng + 0.0064], // Station CH2019
  ]
}

export function buildHazardZone(center: [number, number]) {
  const [lat, lng] = center
  return {
    center: [lat - 0.0011, lng + 0.0052] as [number, number],
    radiusMeters: 220,
    title: 'VIPÈRE DÉTECTÉE',
    subtitle: 'Secteur B4 · Périmètre signalé par CH2019',
  }
}

export function calculateDistanceMeters(a: [number, number], b: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const earthRadius = 6_371_000
  const dLat = toRad(b[0] - a[0])
  const dLng = toRad(b[1] - a[1])
  const sinLat = Math.sin(dLat / 2)
  const sinLng = Math.sin(dLng / 2)
  const h = sinLat * sinLat + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * sinLng * sinLng
  return 2 * earthRadius * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

export function formatDistance(meters: number): string {
  const rounded = Math.round(meters)
  if (rounded < 1000) return `${rounded} m`
  return `${(meters / 1000).toFixed(2)} km`
}

export function calculateBearingDegrees(from: [number, number], to: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const toDeg = (rad: number) => (rad * 180) / Math.PI
  const lat1 = toRad(from[0])
  const lat2 = toRad(to[0])
  const dLng = toRad(to[1] - from[1])
  const y = Math.sin(dLng) * Math.cos(lat2)
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng)
  return Math.round((toDeg(Math.atan2(y, x)) + 360) % 360)
}

export function formatBearing(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'] as const
  const idx = Math.round(((deg % 360) + 360) / 45) % 8
  return `${deg}° ${dirs[idx] ?? 'N'}`
}

export function formatEta(meters: number, speedKmh = 4.2): string {
  if (meters < 15) return 'Arrivé'
  const minutes = Math.max(1, Math.ceil((meters / 1000 / speedKmh) * 60))
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const remMinutes = minutes % 60
  return `${hours}h${String(remMinutes).padStart(2, '0')}`
}
