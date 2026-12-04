<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<template>
  <main>
    <h1>NAMIB-42</h1>
    <p>Accueil / Portail</p>

    <nav aria-label="Navigation principale">
      <button type="button" @click="router.push('/explorateur')">Explorateur</button>
      <button type="button" @click="router.push('/qg')">QG</button>
    </nav>
  </main>
</template>

<style scoped></style>
