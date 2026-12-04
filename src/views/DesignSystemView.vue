<script setup lang="ts">
import { useRouter } from 'vue-router'
import AppBrand from '@/components/AppBrand.vue'
import AppPanel from '@/components/AppPanel.vue'

const router = useRouter()

const swatches = [
  ['Canvas', '#F8FAFC', 'bg-slate-50'],
  ['Texte', '#0F172A', 'bg-slate-900'],
  ['Nominal', '#059669', 'bg-emerald-600'],
  ['Vigilance', '#D97706', 'bg-amber-600'],
  ['Télémétrie', '#0284C7', 'bg-sky-600'],
  ['Critique', '#E11D48', 'bg-rose-600'],
] as const
</script>

<template>
  <main class="min-h-screen bg-slate-50 p-5 md:p-10">
    <div class="mx-auto max-w-6xl">
      <header class="flex items-center justify-between border-b border-slate-300 pb-5">
        <AppBrand />
        <button
          type="button"
          class="min-h-12 rounded-lg border border-slate-300 bg-white px-4 text-xs font-bold"
          @click="router.push('/')"
        >
          Retour au portail
        </button>
      </header>

      <div class="py-10">
        <span class="tech-label text-sky-700">Fondations UI · Version 1.0</span>
        <h1 class="mt-2 text-4xl font-bold">Light Tactical System</h1>
        <p class="mt-3 text-slate-600">
          Haute lisibilité solaire · Glanceability &lt; 2 s · Touch targets ≥ 48 px
        </p>
      </div>

      <div class="grid gap-5 lg:grid-cols-2">
        <AppPanel class="p-5">
          <span class="tech-label">Couleurs sémantiques</span>
          <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div v-for="[name, hex, bgClass] in swatches" :key="name">
              <div :class="['h-16 rounded-lg border border-slate-300', bgClass]" />
              <b class="mt-2 block text-xs">{{ name }}</b>
              <span class="font-mono text-[10px] text-slate-500">{{ hex }}</span>
            </div>
          </div>
        </AppPanel>

        <AppPanel class="p-5">
          <span class="tech-label">Typographie opérationnelle</span>
          <h2 class="mt-5 text-3xl font-bold">Space Grotesk Bold</h2>
          <p class="mt-2 text-sm text-slate-600">Titres, commandes et labels d’interface</p>
          <div class="my-5 border-t border-slate-200" />
          <p class="font-mono text-4xl tabular-nums">42.5°C</p>
          <p class="mt-2 font-mono text-xs text-slate-500">JETBRAINS MONO · DONNÉES TEMPS RÉEL</p>
        </AppPanel>

        <AppPanel class="p-5">
          <span class="tech-label">Contrôles</span>
          <div class="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              class="min-h-12 rounded-lg bg-slate-950 px-5 text-xs font-bold text-white"
            >
              ACTION PRIMAIRE
            </button>
            <button
              type="button"
              class="min-h-12 rounded-lg border border-slate-300 px-5 text-xs font-bold"
            >
              SECONDAIRE
            </button>
            <button
              type="button"
              class="min-h-12 rounded-lg bg-rose-600 px-5 text-xs font-bold text-white"
            >
              URGENCE
            </button>
          </div>
        </AppPanel>

        <AppPanel class="p-5">
          <span class="tech-label">États &amp; badges</span>
          <div class="mt-4 flex flex-wrap gap-3">
            <span class="status-pill">● NOMINAL</span>
            <span class="rounded bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700">
              ● VIGILANCE
            </span>
            <span class="rounded bg-sky-50 px-3 py-2 text-xs font-bold text-sky-700">
              ● CONNECTÉ
            </span>
            <span class="rounded bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
              ● CRITIQUE
            </span>
          </div>
        </AppPanel>
      </div>
    </div>
  </main>
</template>
