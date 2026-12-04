<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<template>
  <main>
    <nav aria-label="Navigation">
      <button type="button" @click="router.push('/')">Accueil / Portail</button>
      <button type="button" @click="router.push('/explorateur')">Explorateur</button>
    </nav>

    <h1>QG Star Command</h1>
  </main>
</template>

<style scoped></style>
