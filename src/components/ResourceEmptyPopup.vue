<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useInventoryStore } from '@/stores/inventory'
import AppIcon from './AppIcon.vue'

const router = useRouter()
const inventory = useInventoryStore()

const isCriticalEmpty = computed(
  () => inventory.waterSeverity === 'empty' || inventory.foodSeverity === 'empty',
)

const title = computed(() => {
  if (inventory.emptyAlert === 'both') {
    return inventory.waterSeverity === 'empty' && inventory.foodSeverity === 'empty'
      ? 'Eau & rations épuisées'
      : 'Eau & nourriture en manque'
  }
  if (inventory.emptyAlert === 'water') {
    return inventory.waterSeverity === 'empty'
      ? 'Réserve d’eau épuisée'
      : 'Manque d’eau critique'
  }
  return inventory.foodSeverity === 'empty'
    ? 'Plus de rations alimentaires'
    : 'Manque de nourriture'
})

const description = computed(() => {
  if (inventory.emptyAlert === 'both') {
    return `Vos réserves sont critiques (Eau : ${inventory.waterLabel}, Rations : ${inventory.foodLabel}). Rejoignez un point de ravitaillement sur la carte.`
  }
  if (inventory.emptyAlert === 'water') {
    return inventory.waterSeverity === 'empty'
      ? 'Votre gourde est vide (0.0 L). Dirigez-vous vers la source d’eau ou le condenseur le plus proche.'
      : `Votre réserve d’eau est très basse (${inventory.waterLabel}). Pensez à vous réapprovisionner rapidement.`
  }
  return inventory.foodSeverity === 'empty'
    ? 'Vous n’avez plus de rations (0). Consultez la carte pour localiser la cache de vivres la plus proche.'
    : `Vos rations alimentaires sont faibles (${inventory.foodLabel}). Localisez un dépôt de vivres sur la carte.`
})

function goToMap() {
  inventory.dismissEmptyAlert()
  void router.push('/explorateur/carte')
}
</script>

<template>
  <div
    v-if="inventory.emptyAlert"
    role="dialog"
    aria-modal="true"
    aria-label="Alerte manque de ressources"
    class="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/35 p-4 backdrop-blur-[2px] sm:items-center"
  >
    <div
      :class="[
        'w-full max-w-sm rounded-2xl border bg-white p-4 shadow-2xl',
        isCriticalEmpty ? 'border-rose-300' : 'border-amber-300',
      ]"
    >
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <span
            :class="[
              'grid h-10 w-10 shrink-0 place-items-center rounded-xl',
              isCriticalEmpty ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600',
            ]"
          >
            <AppIcon name="alert" class="h-5 w-5" />
          </span>
          <div>
            <span :class="['tech-label', isCriticalEmpty ? 'text-rose-700' : 'text-amber-700']">
              {{ isCriticalEmpty ? 'Ressource épuisée' : 'Manque de ressource (≤ 25%)' }}
            </span>
            <h2 class="text-sm font-bold text-slate-950">{{ title }}</h2>
          </div>
        </div>

        <button
          type="button"
          class="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Fermer l’alerte ressource"
          @click="inventory.dismissEmptyAlert()"
        >
          <AppIcon name="x" class="h-4 w-4" />
        </button>
      </div>

      <p class="mt-3 text-xs leading-5 text-slate-600">
        {{ description }}
      </p>

      <div class="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 font-mono text-[11px]">
        <div>
          <span class="tech-label block">Eau</span>
          <strong :class="inventory.waterSeverity !== 'ok' ? 'text-rose-700' : 'text-slate-900'">
            {{ inventory.waterLabel }}
          </strong>
        </div>
        <div>
          <span class="tech-label block">Nourriture</span>
          <strong :class="inventory.foodSeverity !== 'ok' ? 'text-rose-700' : 'text-slate-900'">
            {{ inventory.foodLabel }}
          </strong>
        </div>
      </div>

      <div class="mt-4 flex gap-2">
        <button
          type="button"
          class="min-h-10 flex-1 rounded-xl bg-slate-950 px-3 text-xs font-bold text-white transition hover:bg-sky-700"
          @click="goToMap"
        >
          Voir sur la carte
        </button>
        <button
          type="button"
          class="min-h-10 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          @click="inventory.dismissEmptyAlert()"
        >
          Fermer
        </button>
      </div>
    </div>
  </div>
</template>
