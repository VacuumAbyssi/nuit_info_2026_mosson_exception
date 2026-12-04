<script setup lang="ts">
import { computed, ref } from 'vue'
import { useMissionStore } from '@/stores/missionStore'
import type { AlertSeverity, AlertType, HqOrderAction, Role } from '@/types/mission'

const store = useMissionStore()

const roomIdInput = ref<string>('namib-demo-01')
const selectedRole = ref<Role>('explorer')
const connectionError = ref<string>('')
const isBusy = ref<boolean>(false)

const selectedAlertType = ref<AlertType>('heatstroke')
const selectedAlertSeverity = ref<AlertSeverity>('critical')
const alertMessageInput = ref<string>('Température critique détectée sur secteur Nord')

const chatInput = ref<string>('')

const selectedOrderAction = ref<HqOrderAction>('pause')
const orderMessageInput = ref<string>('Halte immédiate — contrôle hydratation et liaison QRX-16')

const isSessionActive = computed(() => store.status !== 'disconnected')

function randomBetween(min: number, max: number, decimals = 1): number {
  const factor = 10 ** decimals
  return Math.round((min + Math.random() * (max - min)) * factor) / factor
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

async function handleToggleConnection(): Promise<void> {
  connectionError.value = ''
  isBusy.value = true

  try {
    if (isSessionActive.value) {
      await store.disconnect()
    } else {
      const targetRoom = roomIdInput.value.trim()
      if (!targetRoom) {
        connectionError.value = 'Veuillez saisir un roomId.'
        return
      }
      await store.connect(targetRoom, selectedRole.value)
    }
  } catch (error: unknown) {
    connectionError.value = error instanceof Error ? error.message : 'Erreur de connexion P2P'
  } finally {
    isBusy.value = false
  }
}

async function handleSendFakeTelemetry(): Promise<void> {
  const baseLat = store.telemetry?.lat ?? -24.7274
  const baseLng = store.telemetry?.lng ?? 15.2943

  await store.publishTelemetry({
    lat: Math.round((baseLat + randomBetween(-0.002, 0.002, 5)) * 100000) / 100000,
    lng: Math.round((baseLng + randomBetween(-0.002, 0.002, 5)) * 100000) / 100000,
    heartRate: Math.round(randomBetween(72, 138, 0)),
    vigilance: Math.round(randomBetween(55, 100, 0)),
    speed: randomBetween(1.2, 5.8, 1),
    visorBattery: Math.round(randomBetween(20, 100, 0)),
    waterLevel: Math.round(randomBetween(15, 100, 0)),
    foodLevel: Math.round(randomBetween(30, 100, 0)),
    globalBattery: Math.round(randomBetween(25, 100, 0)),
  })
}

async function handleTriggerAlert(): Promise<void> {
  const message = alertMessageInput.value.trim() || `Alerte ${selectedAlertType.value}`
  await store.sendAlert({
    type: selectedAlertType.value,
    severity: selectedAlertSeverity.value,
    message,
    ...(store.telemetry ? { lat: store.telemetry.lat, lng: store.telemetry.lng } : {}),
  })
}

async function handleSendChat(): Promise<void> {
  const sent = await store.sendMessage(chatInput.value)
  if (sent) {
    chatInput.value = ''
  }
}

async function handleSendHqOrder(): Promise<void> {
  const message = orderMessageInput.value.trim() || `Ordre QG : ${selectedOrderAction.value}`
  await store.sendHqOrder(selectedOrderAction.value, message)
}
</script>

<template>
  <main class="debug-shell">
    <header class="debug-header">
      <div>
        <h1>Namib-Link — Debug P2P WebRTC (MQTT)</h1>
        <p class="muted">
          Self ID : <code>{{ store.selfId }}</code> · Room active :
          <code>{{ store.roomId || 'aucune' }}</code> · Rôle :
          <strong>{{ store.role === 'explorer' ? 'Explorateur' : 'QG' }}</strong>
        </p>
      </div>
      <div class="status-group">
        <span class="badge" :class="`badge-${store.status}`">{{ store.status }}</span>
        <span class="badge badge-peers">Pairs : {{ store.peerCount }}</span>
      </div>
    </header>

    <!-- Connexion -->
    <section class="panel">
      <h2>1. Connexion Room</h2>
      <div class="row">
        <label class="field">
          <span>Room ID</span>
          <input
            v-model="roomIdInput"
            type="text"
            placeholder="ex: namib-demo-01"
            :disabled="isSessionActive || isBusy"
          />
        </label>

        <label class="field">
          <span>Rôle</span>
          <select v-model="selectedRole" :disabled="isSessionActive || isBusy">
            <option value="explorer">Explorateur</option>
            <option value="hq">QG</option>
          </select>
        </label>

        <button
          type="button"
          class="btn"
          :class="isSessionActive ? 'btn-danger' : 'btn-primary'"
          :disabled="isBusy"
          @click="handleToggleConnection"
        >
          {{ isSessionActive ? 'Disconnect' : 'Connect' }}
        </button>

        <button
          type="button"
          class="btn btn-secondary"
          :disabled="!store.roomId"
          @click="store.clearLocalData()"
        >
          Vider IndexedDB (room)
        </button>
      </div>

      <p v-if="connectionError" class="error-text">{{ connectionError }}</p>

      <div class="peers-box">
        <strong>Pairs connectés ({{ store.peerCount }}) :</strong>
        <span v-if="store.peers.length === 0" class="muted">Aucun pair détecté</span>
        <ul v-else class="peer-list">
          <li v-for="peerId in store.peers" :key="peerId">
            <code>{{ peerId }}</code>
          </li>
        </ul>
      </div>
    </section>

    <div class="grid">
      <!-- Télémétrie -->
      <section class="panel">
        <div class="panel-head">
          <h2>2. Télémétrie ({{ store.telemetryHistory.length }}/60)</h2>
          <button type="button" class="btn btn-primary" @click="handleSendFakeTelemetry">
            Envoyer fausse télémétrie
          </button>
        </div>

        <div v-if="store.telemetry" class="telemetry-grid">
          <div>
            <span class="muted">GPS</span>
            <strong>{{ store.telemetry.lat }}, {{ store.telemetry.lng }}</strong>
          </div>
          <div>
            <span class="muted">BPM</span>
            <strong>{{ store.telemetry.heartRate }} bpm</strong>
          </div>
          <div>
            <span class="muted">Vigilance</span>
            <strong>{{ store.telemetry.vigilance }}%</strong>
          </div>
          <div>
            <span class="muted">Vitesse</span>
            <strong>{{ store.telemetry.speed }} km/h</strong>
          </div>
          <div>
            <span class="muted">Eau</span>
            <strong>{{ store.telemetry.waterLevel }}%</strong>
          </div>
          <div>
            <span class="muted">Nourriture</span>
            <strong>{{ store.telemetry.foodLevel }}%</strong>
          </div>
          <div>
            <span class="muted">Visière</span>
            <strong>{{ store.telemetry.visorBattery }}%</strong>
          </div>
          <div>
            <span class="muted">Batterie glob.</span>
            <strong>{{ store.telemetry.globalBattery }}%</strong>
          </div>
          <div>
            <span class="muted">Horodatage</span>
            <strong>{{ formatTime(store.telemetry.timestamp) }}</strong>
          </div>
        </div>
        <p v-else class="muted">Aucune télémétrie reçue ou envoyée.</p>
      </section>

      <!-- Check-list -->
      <section class="panel">
        <div class="panel-head">
          <h2>
            3. Check-list ({{ store.checklistProgress.done }}/{{ store.checklistProgress.total }} ·
            {{ store.checklistProgress.percent }}%)
          </h2>
          <button type="button" class="btn btn-secondary" @click="store.syncChecklist()">
            Sync complète
          </button>
        </div>

        <ul class="checklist">
          <li v-for="item in store.checklist" :key="item.id">
            <label class="check-row">
              <input
                type="checkbox"
                :checked="item.done"
                @change="store.toggleChecklistItem(item.id)"
              />
              <span class="tag">{{ item.category }}</span>
              <span :class="{ done: item.done }">{{ item.label }}</span>
            </label>
          </li>
        </ul>
      </section>

      <!-- Alertes -->
      <section class="panel">
        <h2>4. Alertes ({{ store.alerts.length }})</h2>
        <div class="row">
          <select v-model="selectedAlertType">
            <option value="heatstroke">heatstroke</option>
            <option value="snake">snake</option>
            <option value="storm">storm</option>
            <option value="sos">sos</option>
            <option value="battery">battery</option>
          </select>

          <select v-model="selectedAlertSeverity">
            <option value="warning">warning</option>
            <option value="critical">critical</option>
          </select>

          <input
            v-model="alertMessageInput"
            type="text"
            class="grow"
            placeholder="Message d'alerte..."
          />

          <button type="button" class="btn btn-danger" @click="handleTriggerAlert">
            Déclencher alerte
          </button>
        </div>

        <ul v-if="store.alerts.length > 0" class="feed">
          <li
            v-for="alert in store.alerts"
            :key="alert.id"
            class="feed-item"
            :class="`alert-${alert.severity}`"
          >
            <div>
              <strong>[{{ alert.severity.toUpperCase() }} / {{ alert.type }}]</strong>
              {{ alert.message }}
              <span class="muted">· {{ formatTime(alert.timestamp) }}</span>
              <span v-if="alert.lat !== undefined && alert.lng !== undefined" class="muted">
                · ({{ alert.lat }}, {{ alert.lng }})
              </span>
            </div>
            <button
              v-if="!alert.acknowledged"
              type="button"
              class="btn btn-small"
              @click="store.acknowledgeAlert(alert.id)"
            >
              Acquitter
            </button>
            <span v-else class="tag">Acquittée</span>
          </li>
        </ul>
        <p v-else class="muted">Aucune alerte.</p>
      </section>

      <!-- Ordre QG -->
      <section class="panel">
        <h2>5. Ordre QG</h2>
        <div class="row">
          <select v-model="selectedOrderAction">
            <option value="pause">pause</option>
            <option value="recall_qrx16">recall_qrx16</option>
            <option value="return_base">return_base</option>
          </select>

          <input
            v-model="orderMessageInput"
            type="text"
            class="grow"
            placeholder="Message de l'ordre..."
          />

          <button type="button" class="btn btn-warning" @click="handleSendHqOrder">Ordre QG</button>
        </div>

        <div v-if="store.activeOrder" class="active-order">
          <div>
            <strong>Ordre actif : {{ store.activeOrder.action }}</strong>
            <p>{{ store.activeOrder.message }}</p>
            <small class="muted">Reçu à {{ formatTime(store.activeOrder.timestamp) }}</small>
          </div>
          <button type="button" class="btn btn-small" @click="store.clearActiveOrder()">
            Effacer
          </button>
        </div>
        <p v-else class="muted">Aucun ordre QG actif.</p>
      </section>
    </div>

    <!-- Mini-chat -->
    <section class="panel">
      <h2>6. Mini-Chat ({{ store.messages.length }})</h2>
      <ul v-if="store.messages.length > 0" class="feed chat-feed">
        <li v-for="msg in store.messages" :key="msg.id" class="feed-item">
          <div>
            <span class="tag">{{ msg.sender === 'explorer' ? 'Explorateur' : 'QG' }}</span>
            <span>{{ msg.text }}</span>
          </div>
          <small class="muted">{{ formatTime(msg.timestamp) }}</small>
        </li>
      </ul>
      <p v-else class="muted">Aucun message échangé.</p>

      <form class="row" @submit.prevent="handleSendChat">
        <input v-model="chatInput" type="text" class="grow" placeholder="Écrire un message..." />
        <button type="submit" class="btn btn-primary">Envoyer</button>
      </form>
    </section>
  </main>
</template>

<style scoped>
.debug-shell {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  background-color: #020617;
  color: #f8fafc;
}

.debug-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  border-bottom: 1px solid #1e293b;
  padding-bottom: 1rem;
}

h1 {
  margin: 0 0 0.25rem;
  font-size: 1.35rem;
}

h2 {
  margin: 0 0 0.75rem;
  font-size: 1.05rem;
  color: #e2e8f0;
}

.muted {
  color: #94a3b8;
  font-size: 0.875rem;
}

.error-text {
  color: #f87171;
  margin: 0.5rem 0 0;
  font-size: 0.875rem;
}

.status-group {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.badge {
  padding: 0.3rem 0.65rem;
  border-radius: 9999px;
  font-size: 0.8rem;
  font-weight: 700;
  text-transform: uppercase;
  border: 1px solid #334155;
}

.badge-disconnected {
  background: #1e293b;
  color: #cbd5e1;
}

.badge-connecting {
  background: #422006;
  color: #fde047;
  border-color: #ca8a04;
}

.badge-connected {
  background: #052e16;
  color: #4ade80;
  border-color: #16a34a;
}

.badge-peers {
  background: #0f172a;
  color: #38bdf8;
  border-color: #0284c7;
}

.panel {
  background: #0f172a;
  border: 1px solid #1e293b;
  border-radius: 0.5rem;
  padding: 1rem;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}

.panel-head h2 {
  margin: 0;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
  gap: 1rem;
}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: flex-end;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.8rem;
  color: #cbd5e1;
}

.grow {
  flex: 1 1 180px;
}

input[type='text'],
select {
  background: #020617;
  color: #f8fafc;
  border: 1px solid #334155;
  border-radius: 0.375rem;
  padding: 0.45rem 0.65rem;
  font-size: 0.875rem;
}

input:disabled,
select:disabled {
  opacity: 0.55;
}

.btn {
  border: 1px solid transparent;
  border-radius: 0.375rem;
  padding: 0.48rem 0.85rem;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  color: #f8fafc;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: #0284c7;
}

.btn-secondary {
  background: #334155;
}

.btn-danger {
  background: #dc2626;
}

.btn-warning {
  background: #d97706;
}

.btn-small {
  background: #334155;
  padding: 0.25rem 0.55rem;
  font-size: 0.75rem;
}

.peers-box {
  margin-top: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px solid #1e293b;
  font-size: 0.875rem;
}

.peer-list {
  margin: 0.35rem 0 0;
  padding-left: 1.2rem;
}

.telemetry-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.6rem;
}

.telemetry-grid > div {
  background: #020617;
  border: 1px solid #1e293b;
  border-radius: 0.375rem;
  padding: 0.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.checklist,
.feed {
  list-style: none;
  margin: 0.75rem 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.chat-feed {
  max-height: 220px;
  overflow-y: auto;
  margin-bottom: 0.75rem;
}

.check-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  font-size: 0.875rem;
}

.done {
  text-decoration: line-through;
  color: #64748b;
}

.tag {
  background: #1e293b;
  color: #93c5fd;
  padding: 0.1rem 0.4rem;
  border-radius: 0.25rem;
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
}

.feed-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  background: #020617;
  border: 1px solid #1e293b;
  border-radius: 0.375rem;
  padding: 0.5rem 0.65rem;
  font-size: 0.85rem;
}

.alert-warning {
  border-left: 3px solid #f59e0b;
}

.alert-critical {
  border-left: 3px solid #ef4444;
}

.active-order {
  margin-top: 0.75rem;
  padding: 0.75rem;
  background: #451a03;
  border: 1px solid #d97706;
  border-radius: 0.375rem;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.75rem;
}

.active-order p {
  margin: 0.25rem 0;
}
</style>
