<script setup lang="ts">
import { computed, ref } from 'vue'
import { useInventoryStore } from '@/stores/inventory'
import { useMissionStore } from '@/stores/missionStore'
import AppPanel from './AppPanel.vue'
import VitalGauge from './VitalGauge.vue'

withDefaults(
  defineProps<{
    showBattery?: boolean
    showVisorBattery?: boolean
  }>(),
  {
    showBattery: true,
    showVisorBattery: false,
  },
)

const inventory = useInventoryStore()
const missionStore = useMissionStore()
const waterInput = ref('0.5')
const foodInput = ref('1')

const globalBatteryPct = computed(() => missionStore.telemetry?.globalBattery ?? 84)
const visorBatteryPct = computed(() => missionStore.telemetry?.visorBattery ?? 76)

function parseAmount(raw: string): number {
  const num = Number.parseFloat(raw.replace(',', '.'))
  return Number.isFinite(num) && num >= 0 ? num : 0
}

function handleWater(action: 'add' | 'consume' | 'set') {
  const amount = parseAmount(waterInput.value)
  if (action === 'add') inventory.addWater(amount)
  else if (action === 'consume') inventory.consumeWater(amount)
  else inventory.setWater(amount)
}

function handleFood(action: 'add' | 'consume' | 'set') {
  const amount = parseAmount(foodInput.value)
  if (action === 'add') inventory.addFood(amount)
  else if (action === 'consume') inventory.consumeFood(amount)
  else inventory.setFood(amount)
}
</script>

<template>
  <AppPanel class="space-y-4 p-4">
    <div>
      <span class="tech-label">Inventaire</span>
      <h2 class="font-bold">Ressources vitales</h2>
    </div>

    <div class="space-y-2.5">
      <VitalGauge
        label="Eau restante"
        :value="inventory.waterLabel"
        :pct="inventory.waterPct"
        :tone="inventory.waterPct <= 25 ? 'rose' : 'sky'"
        icon="droplet"
      />

      <div class="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          class="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700"
          @click="inventory.consumeWater(0.25)"
        >
          −0.25 L
        </button>
        <button
          type="button"
          class="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700"
          @click="inventory.consumeWater(0.5)"
        >
          −0.5 L
        </button>
        <button
          type="button"
          class="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-700"
          @click="inventory.addWater(0.5)"
        >
          +0.5 L
        </button>
        <button
          type="button"
          class="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-700"
          @click="inventory.addWater(1.0)"
        >
          +1 L
        </button>
      </div>

      <div class="flex items-center gap-1.5">
        <input
          v-model="waterInput"
          type="number"
          step="0.05"
          min="0"
          :max="inventory.maxWaterLiters"
          class="h-9 w-20 rounded-xl border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs font-semibold outline-none focus:border-sky-500 focus:bg-white"
          aria-label="Quantité d’eau en litres"
        />
        <button
          type="button"
          class="h-9 flex-1 rounded-xl bg-sky-600 px-2 text-[11px] font-bold text-white transition hover:bg-sky-700"
          @click="handleWater('add')"
        >
          + Ajouter
        </button>
        <button
          type="button"
          class="h-9 flex-1 rounded-xl border border-slate-200 bg-white px-2 text-[11px] font-bold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
          @click="handleWater('consume')"
        >
          − Conso.
        </button>
        <button
          type="button"
          class="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100"
          title="Définir la quantité exacte d’eau"
          @click="handleWater('set')"
        >
          MàJ
        </button>
      </div>
    </div>

    <div class="space-y-2.5 border-t border-slate-100 pt-4">
      <VitalGauge
        label="Rations nourriture"
        :value="inventory.foodLabel"
        :pct="inventory.foodPct"
        :tone="inventory.foodPct <= 25 ? 'rose' : 'emerald'"
        icon="food"
      />

      <div class="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          class="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700"
          @click="inventory.consumeFood(0.5)"
        >
          −0.5
        </button>
        <button
          type="button"
          class="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700"
          @click="inventory.consumeFood(1)"
        >
          −1 ration
        </button>
        <button
          type="button"
          class="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
          @click="inventory.addFood(1)"
        >
          +1 ration
        </button>
      </div>

      <div class="flex items-center gap-1.5">
        <input
          v-model="foodInput"
          type="number"
          step="0.5"
          min="0"
          :max="inventory.maxFoodRations"
          class="h-9 w-20 rounded-xl border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs font-semibold outline-none focus:border-sky-500 focus:bg-white"
          aria-label="Quantité de rations de nourriture"
        />
        <button
          type="button"
          class="h-9 flex-1 rounded-xl bg-emerald-600 px-2 text-[11px] font-bold text-white transition hover:bg-emerald-700"
          @click="handleFood('add')"
        >
          + Ajouter
        </button>
        <button
          type="button"
          class="h-9 flex-1 rounded-xl border border-slate-200 bg-white px-2 text-[11px] font-bold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
          @click="handleFood('consume')"
        >
          − Conso.
        </button>
        <button
          type="button"
          class="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100"
          title="Définir le nombre exact de rations"
          @click="handleFood('set')"
        >
          MàJ
        </button>
      </div>
    </div>

    <div v-if="showBattery || showVisorBattery" class="space-y-4 border-t border-slate-100 pt-4">
      <VitalGauge
        v-if="showBattery"
        label="Batterie globale"
        :value="`${globalBatteryPct} %`"
        :pct="globalBatteryPct"
        :tone="globalBatteryPct <= 20 ? 'rose' : 'emerald'"
        icon="battery"
      />
      <VitalGauge
        v-if="showVisorBattery"
        label="Batterie Visor"
        :value="`${visorBatteryPct} %`"
        :pct="visorBatteryPct"
        :tone="visorBatteryPct <= 15 ? 'rose' : 'emerald'"
        icon="glasses"
      />
    </div>
  </AppPanel>
</template>
