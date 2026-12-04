import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'

const STORAGE_KEY = 'namib_inventory_v1'
const LOW_THRESHOLD_PCT = 25

export type ResourceSeverity = 'ok' | 'low' | 'empty'

interface StoredInventory {
  waterLiters: number
  maxWaterLiters: number
  foodRations: number
  maxFoodRations: number
}

function round2(val: number): number {
  return Math.round(val * 100) / 100
}

function formatLiters(val: number): string {
  return Math.abs(val * 10 - Math.round(val * 10)) > 0.001 ? val.toFixed(2) : val.toFixed(1)
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

function getSeverity(value: number, max: number): ResourceSeverity {
  if (value <= 0) return 'empty'
  const pct = (value / Math.max(0.1, max)) * 100
  if (pct <= LOW_THRESHOLD_PCT) return 'low'
  return 'ok'
}

function loadInitialInventory(): StoredInventory {
  const defaults: StoredInventory = {
    waterLiters: 4.2,
    maxWaterLiters: 6.0,
    foodRations: 3,
    maxFoodRations: 4,
  }

  if (typeof window === 'undefined') return defaults

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw) as Partial<StoredInventory>
    return {
      waterLiters:
        typeof parsed.waterLiters === 'number'
          ? round2(clamp(parsed.waterLiters, 0, defaults.maxWaterLiters))
          : defaults.waterLiters,
      maxWaterLiters: defaults.maxWaterLiters,
      foodRations:
        typeof parsed.foodRations === 'number'
          ? round2(clamp(parsed.foodRations, 0, defaults.maxFoodRations))
          : defaults.foodRations,
      maxFoodRations: defaults.maxFoodRations,
    }
  } catch {
    return defaults
  }
}

export const useInventoryStore = defineStore('inventory', () => {
  const initial = loadInitialInventory()

  const waterLiters = ref(initial.waterLiters)
  const maxWaterLiters = ref(initial.maxWaterLiters)
  const foodRations = ref(initial.foodRations)
  const maxFoodRations = ref(initial.maxFoodRations)
  const emptyAlert = ref<'water' | 'food' | 'both' | null>(null)

  watch(
    [waterLiters, maxWaterLiters, foodRations, maxFoodRations],
    ([w, maxW, f, maxF]) => {
      if (typeof window === 'undefined') return
      try {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            waterLiters: w,
            maxWaterLiters: maxW,
            foodRations: f,
            maxFoodRations: maxF,
          }),
        )
      } catch {
        // Ignore storage quota errors
      }
    },
    { deep: false },
  )

  const waterPct = computed(() =>
    Math.round((waterLiters.value / Math.max(0.1, maxWaterLiters.value)) * 100),
  )

  const foodPct = computed(() =>
    Math.round((foodRations.value / Math.max(1, maxFoodRations.value)) * 100),
  )

  const waterSeverity = computed<ResourceSeverity>(() =>
    getSeverity(waterLiters.value, maxWaterLiters.value),
  )

  const foodSeverity = computed<ResourceSeverity>(() =>
    getSeverity(foodRations.value, maxFoodRations.value),
  )

  const waterLabel = computed(
    () => `${formatLiters(waterLiters.value)} L / ${maxWaterLiters.value.toFixed(1)} L`,
  )

  const foodLabel = computed(() => `${foodRations.value} / ${maxFoodRations.value}`)

  function triggerLowAlert(triggerKind: 'water' | 'food') {
    const lowWater = waterSeverity.value !== 'ok'
    const lowFood = foodSeverity.value !== 'ok'
    if (lowWater && lowFood) {
      emptyAlert.value = 'both'
    } else if (triggerKind === 'water' && lowWater) {
      emptyAlert.value = 'water'
    } else if (triggerKind === 'food' && lowFood) {
      emptyAlert.value = 'food'
    }
  }

  function dismissEmptyAlert() {
    emptyAlert.value = null
  }

  function setWater(amount: number) {
    if (!Number.isFinite(amount)) return
    const prevSeverity = waterSeverity.value
    const next = round2(clamp(amount, 0, maxWaterLiters.value))
    waterLiters.value = next
    const nextSeverity = getSeverity(next, maxWaterLiters.value)

    if (
      (prevSeverity === 'ok' && nextSeverity !== 'ok') ||
      (prevSeverity === 'low' && nextSeverity === 'empty')
    ) {
      triggerLowAlert('water')
    } else if (nextSeverity === 'ok') {
      if (emptyAlert.value === 'water') emptyAlert.value = null
      else if (emptyAlert.value === 'both') {
        emptyAlert.value = foodSeverity.value !== 'ok' ? 'food' : null
      }
    }
    waterLiters.value = round2(clamp(amount, 0, maxWaterLiters.value))
  }

  function addWater(amount: number) {
    if (!Number.isFinite(amount) || amount <= 0) return
    setWater(waterLiters.value + amount)
  }

  function consumeWater(amount: number) {
    if (!Number.isFinite(amount) || amount <= 0) return
    setWater(waterLiters.value - amount)
  }

  function setFood(amount: number) {
    if (!Number.isFinite(amount)) return
    const prevSeverity = foodSeverity.value
    const next = round2(clamp(amount, 0, maxFoodRations.value))
    foodRations.value = next
    const nextSeverity = getSeverity(next, maxFoodRations.value)

    if (
      (prevSeverity === 'ok' && nextSeverity !== 'ok') ||
      (prevSeverity === 'low' && nextSeverity === 'empty')
    ) {
      triggerLowAlert('food')
    } else if (nextSeverity === 'ok') {
      if (emptyAlert.value === 'food') emptyAlert.value = null
      else if (emptyAlert.value === 'both') {
        emptyAlert.value = waterSeverity.value !== 'ok' ? 'water' : null
      }
    }
    foodRations.value = round2(clamp(amount, 0, maxFoodRations.value))
  }

  function addFood(amount: number) {
    if (!Number.isFinite(amount) || amount <= 0) return
    setFood(foodRations.value + amount)
  }

  function consumeFood(amount: number) {
    if (!Number.isFinite(amount) || amount <= 0) return
    setFood(foodRations.value - amount)
  }

  return {
    waterLiters,
    maxWaterLiters,
    foodRations,
    maxFoodRations,
    waterPct,
    foodPct,
    waterSeverity,
    foodSeverity,
    waterLabel,
    foodLabel,
    emptyAlert,
    dismissEmptyAlert,
    setWater,
    addWater,
    consumeWater,
    setFood,
    addFood,
    consumeFood,
  }
})
