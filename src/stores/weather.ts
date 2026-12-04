import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { DEFAULT_NAMIB_COORDS } from '@/data/mapMarkers'

export interface WeatherTelemetry {
  airTempC: number
  soilTempC: number
  windSpeedKmh: number
  windDirection: string
  humidityPct: number
  stormRiskPct: number
  conditionLabel: string
}

export interface DailyForecastItem {
  date: string
  dayLabel: string
  conditionLabel: string
  weatherCode: number
  tempMinC: number
  tempMaxC: number
  windMaxKmh: number
  stormRiskPct: number
}

interface OpenMeteoResponse {
  current?: {
    time?: string
    temperature_2m?: number
    relative_humidity_2m?: number
    wind_speed_10m?: number
    wind_direction_10m?: number
    weather_code?: number
  }
  hourly?: {
    time?: string[]
    precipitation_probability?: (number | null)[]
    soil_temperature_0cm?: (number | null)[]
  }
  daily?: {
    time?: string[]
    weather_code?: (number | null)[]
    temperature_2m_max?: (number | null)[]
    temperature_2m_min?: (number | null)[]
    precipitation_probability_max?: (number | null)[]
    wind_speed_10m_max?: (number | null)[]
  }
}

const FALLBACK_WEATHER: WeatherTelemetry = {
  airTempC: 42.5,
  soilTempC: 64.0,
  windSpeedKmh: 18,
  windDirection: 'SO',
  humidityPct: 11,
  stormRiskPct: 5,
  conditionLabel: 'Ciel dégagé',
}

function buildFallbackForecast(): DailyForecastItem[] {
  const presets = [
    { tempMin: 21.0, tempMax: 43.2, wind: 20, storm: 5, code: 0 },
    { tempMin: 22.4, tempMax: 44.8, wind: 26, storm: 12, code: 2 },
    { tempMin: 19.8, tempMax: 41.5, wind: 32, storm: 20, code: 3 },
  ]
  const base = new Date()

  return presets.map((preset, idx) => {
    const dateObj = new Date(base)
    dateObj.setDate(base.getDate() + idx + 1)
    const iso = dateObj.toISOString().slice(0, 10)
    return {
      date: iso,
      dayLabel: formatDayLabel(iso, idx),
      conditionLabel: decodeWeatherCode(preset.code),
      weatherCode: preset.code,
      tempMinC: preset.tempMin,
      tempMaxC: preset.tempMax,
      windMaxKmh: preset.wind,
      stormRiskPct: preset.storm,
    }
  })
}

function formatDayLabel(isoDate: string, offsetFromTomorrow: number): string {
  if (offsetFromTomorrow === 0) return 'Demain'
  const parsed = new Date(`${isoDate}T12:00:00`)
  if (Number.isNaN(parsed.getTime())) return `J+${offsetFromTomorrow + 1}`
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  }).format(parsed)
}

function degreesToCompass(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'] as const
  const idx = Math.round(((deg % 360) + 360) / 45) % 8
  return dirs[idx] ?? 'N'
}

function decodeWeatherCode(code: number): string {
  if (code === 0) return 'Ciel dégagé'
  if (code <= 3) return 'Peu nuageux'
  if (code === 45 || code === 48) return 'Brouillard / Brume'
  if (code >= 51 && code <= 67) return 'Pluie / Bruine'
  if (code >= 71 && code <= 77) return 'Neige / Grésil'
  if (code >= 80 && code <= 82) return 'Averses'
  if (code >= 95) return 'Orage'
  return 'Conditions variables'
}

function findCurrentHourIndex(times: string[] | undefined, currentIso: string | undefined): number {
  if (!times || times.length === 0) return 0
  if (!currentIso) return 0
  const hourPrefix = currentIso.slice(0, 13)
  const found = times.findIndex((t) => t.startsWith(hourPrefix))
  return found >= 0 ? found : 0
}

export const useWeatherStore = defineStore('weather', () => {
  const coords = ref<[number, number]>([...DEFAULT_NAMIB_COORDS])
  const gpsMode = ref<'namib' | 'live'>('namib')
  const status = ref<'idle' | 'loading' | 'live' | 'error'>('idle')
  const rawWeather = ref<WeatherTelemetry>({ ...FALLBACK_WEATHER })
  const forecast3Days = ref<DailyForecastItem[]>(buildFallbackForecast())
  const stormSimulated = ref(false)
  const lastUpdated = ref<string>('—')

  let hasRequestedGeo = false

  const activeWeather = computed<WeatherTelemetry>(() => {
    if (!stormSimulated.value) return rawWeather.value
    return {
      airTempC: Number((rawWeather.value.airTempC - 4).toFixed(1)),
      soilTempC: Number((rawWeather.value.soilTempC - 8).toFixed(1)),
      windSpeedKmh: Math.max(rawWeather.value.windSpeedKmh + 44, 62),
      windDirection: rawWeather.value.windDirection,
      humidityPct: Math.min(rawWeather.value.humidityPct + 55, 92),
      stormRiskPct: 88,
      conditionLabel: 'Orage de sable imminent',
    }
  })

  const riskScore = computed(() => {
    if (stormSimulated.value) return 78
    const w = activeWeather.value
    let score = 15
    if (w.airTempC >= 38) score += 20
    else if (w.airTempC >= 30) score += 10
    if (w.windSpeedKmh >= 40) score += 25
    else if (w.windSpeedKmh >= 25) score += 10
    if (w.stormRiskPct >= 50) score += 25
    else if (w.stormRiskPct >= 20) score += 10
    if (w.humidityPct <= 15) score += 5
    return Math.min(score, 95)
  })

  const riskAssessment = computed(() => {
    const score = riskScore.value
    if (score >= 65) {
      return {
        label: 'CRITIQUE',
        advice:
          'Tempête / conditions extrêmes détectées. Mettez-vous à l’abri immédiatement et sécurisez le matériel.',
        tone: 'rose' as const,
      }
    }
    if (score >= 40) {
      return {
        label: 'VIGILANCE',
        advice:
          'Contrainte thermique ou vent soutenu. Réduisez l’allure et augmentez l’hydratation.',
        tone: 'amber' as const,
      }
    }
    return {
      label: 'FAIBLE',
      advice: 'Conditions stables. Maintenez une hydratation de 250 ml toutes les 30 min.',
      tone: 'emerald' as const,
    }
  })

  async function fetchWeather(targetCoords: [number, number] = coords.value) {
    const [lat, lng] = targetCoords
    status.value = 'loading'

    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
      '&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code' +
      '&hourly=precipitation_probability,soil_temperature_0cm' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max' +
      '&timezone=auto&forecast_days=4'

    try {
      const response = await fetch(url)
      if (!response.ok) {
        throw new Error(`Open-Meteo HTTP ${response.status}`)
      }
      const data = (await response.json()) as OpenMeteoResponse
      const cur = data.current
      if (!cur || typeof cur.temperature_2m !== 'number') {
        throw new Error('Réponse Open-Meteo incomplète')
      }

      const hourIdx = findCurrentHourIndex(data.hourly?.time, cur.time)
      const hourlySoil = data.hourly?.soil_temperature_0cm?.[hourIdx]
      const hourlyStorm = data.hourly?.precipitation_probability?.[hourIdx]

      const airTemp = Number(cur.temperature_2m.toFixed(1))
      const soilTemp =
        typeof hourlySoil === 'number'
          ? Number(hourlySoil.toFixed(1))
          : Number((airTemp + 12).toFixed(1))

      rawWeather.value = {
        airTempC: airTemp,
        soilTempC: soilTemp,
        windSpeedKmh: Math.round(cur.wind_speed_10m ?? 0),
        windDirection: degreesToCompass(cur.wind_direction_10m ?? 0),
        humidityPct: Math.round(cur.relative_humidity_2m ?? 0),
        stormRiskPct: Math.round(
          hourlyStorm ?? (cur.weather_code && cur.weather_code >= 95 ? 85 : 5),
        ),
        conditionLabel: decodeWeatherCode(cur.weather_code ?? 0),
      }

      const daily = data.daily
      if (daily?.time && daily.time.length >= 4) {
        const next3: DailyForecastItem[] = []
        for (let i = 1; i <= 3; i++) {
          const date = daily.time[i]
          if (!date) continue
          const code = daily.weather_code?.[i] ?? 0
          next3.push({
            date,
            dayLabel: formatDayLabel(date, i - 1),
            conditionLabel: decodeWeatherCode(code),
            weatherCode: code,
            tempMinC: Number((daily.temperature_2m_min?.[i] ?? airTemp - 12).toFixed(1)),
            tempMaxC: Number((daily.temperature_2m_max?.[i] ?? airTemp).toFixed(1)),
            windMaxKmh: Math.round(daily.wind_speed_10m_max?.[i] ?? 15),
            stormRiskPct: Math.round(daily.precipitation_probability_max?.[i] ?? 0),
          })
        }
        if (next3.length > 0) {
          forecast3Days.value = next3
        }
      }

      status.value = 'live'
      lastUpdated.value = new Date().toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      status.value = 'error'
    }
  }

  function setCoords(newCoords: [number, number], mode: 'namib' | 'live' = 'live') {
    const latDiff = Math.abs(coords.value[0] - newCoords[0])
    const lngDiff = Math.abs(coords.value[1] - newCoords[1])
    coords.value = [...newCoords]
    gpsMode.value = mode

    if (status.value === 'live' && latDiff < 0.005 && lngDiff < 0.005) {
      return
    }
    void fetchWeather(newCoords)
  }

  function initWeather() {
    if (status.value === 'idle') {
      void fetchWeather(coords.value)
    }
    if (!hasRequestedGeo && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      hasRequestedGeo = true
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords([pos.coords.latitude, pos.coords.longitude], 'live')
        },
        () => {
          // Keep current sector coords if geolocation is denied or unavailable
        },
        { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 },
      )
    }
  }

  function toggleStormSimulation() {
    stormSimulated.value = !stormSimulated.value
  }

  return {
    coords,
    gpsMode,
    status,
    activeWeather,
    forecast3Days,
    stormSimulated,
    lastUpdated,
    riskScore,
    riskAssessment,
    fetchWeather,
    setCoords,
    initWeather,
    toggleStormSimulation,
  }
})
