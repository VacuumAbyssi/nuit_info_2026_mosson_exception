import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useMissionStore } from '@/stores/missionStore'
import { useNavigationStore } from '@/stores/navigation'
import type { HqOrder, TelemetryData } from '@/types/mission'
import { startAlertSiren, stopAlertSiren } from '@/utils/alertAudio'

export type AlertCategory = 'vitals' | 'storm' | 'disaster' | 'sos' | 'hq_order'

export interface CriticalAlert {
  id: number
  category: AlertCategory
  badge: string
  title: string
  subtitle: string
  metrics: [string, string, string][]
  orderText: string
  etaText: string
  confirmLabel: string
}

export interface MissionEventItem {
  id: number
  time: string
  title: string
  desc: string
  tone: 'rose' | 'amber' | 'sky' | 'emerald'
}

export const useAlertStore = defineStore('alerts', () => {
  const missionStore = useMissionStore()
  const navigationStore = useNavigationStore()

  const heartRateBpm = ref(118)
  const vigilancePct = ref(82)
  const speedKmh = ref(3.8)
  const visorBatteryPct = ref(76)

  const activeAlert = ref<CriticalAlert | null>(null)
  const soundEnabled = ref(true)

  const eventLog = ref<MissionEventItem[]>([
    {
      id: 1,
      time: '14:15',
      title: 'CH2019',
      desc: 'Balise télémétrie secteur Nord-Est active',
      tone: 'sky',
    },
    {
      id: 2,
      time: '14:10',
      title: 'Navigation',
      desc: 'Waypoint #2 atteint',
      tone: 'sky',
    },
    {
      id: 3,
      time: '13:45',
      title: 'Mission',
      desc: 'Départ du camp',
      tone: 'emerald',
    },
  ])

  const hasVitalAnomaly = computed(
    () => heartRateBpm.value > 155 || vigilancePct.value < 40 || visorBatteryPct.value < 15,
  )

  function currentTimeLabel(): string {
    return new Date().toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  function logEvent(title: string, desc: string, tone: MissionEventItem['tone'] = 'rose') {
    eventLog.value.unshift({
      id: Date.now() + Math.random(),
      time: currentTimeLabel(),
      title,
      desc,
      tone,
    })
  }

  function presentAlert(alert: Omit<CriticalAlert, 'id'>) {
    activeAlert.value = {
      ...alert,
      id: Date.now(),
    }
    if (soundEnabled.value) {
      startAlertSiren()
    }
  }

  function syncFromTelemetry(point: TelemetryData) {
    heartRateBpm.value = point.heartRate
    vigilancePct.value = point.vigilance
    speedKmh.value = point.speed
    visorBatteryPct.value = point.visorBattery
  }

  function triggerVitalsAlert(customBpm?: number, customVigilance?: number, broadcast = true) {
    if (typeof customBpm === 'number') heartRateBpm.value = customBpm
    if (typeof customVigilance === 'number') vigilancePct.value = customVigilance

    const bpm = heartRateBpm.value
    const vig = vigilancePct.value
    logEvent('Alerte vitale', `Pouls ${bpm} bpm · Vigilance ${vig}%`, 'rose')

    presentAlert({
      category: 'vitals',
      badge: 'SIGNES VITAUX CRITIQUES',
      title: 'ARRÊT IMMÉDIAT',
      subtitle: 'COUP DE CHALEUR & BAISSE DE VIGILANCE',
      metrics: [
        ['Pouls', `${bpm}`, bpm > 155 ? 'BPM · CRITIQUE' : 'BPM'],
        ['Vigilance', `${vig}%`, vig < 40 ? 'CRITIQUE' : 'SURVEILLANCE'],
      ],
      orderText: 'ARRÊT IMMÉDIAT À L’OMBRE. ROBOT QrX16 EN ROUTE AVEC EAU FRAÎCHE.',
      etaText: 'ETA : 04 MIN',
      confirmLabel: 'CONFIRMER ARRÊT & PRISE D’EAU',
    })

    if (broadcast) {
      const [lat, lng] = navigationStore.userCoords
      void missionStore.sendAlert({
        type: 'heatstroke',
        severity: 'critical',
        message: `Dépassement de seuil physiologique détecté (Pouls ${bpm} bpm · Vigilance ${vig}%).`,
        lat,
        lng,
      })
    }
  }

  function triggerStormAlert(windKmh: number, stormRiskPct: number, broadcast = true) {
    logEvent('Orage / Tempête', `Vent ${windKmh} km/h · Risque ${stormRiskPct}%`, 'amber')

    presentAlert({
      category: 'storm',
      badge: 'ALERTE MÉTÉO EXTRÊME',
      title: 'ORAGE IMMINENT',
      subtitle: 'TEMPÊTE DE SABLE & RAFALES DANGEREUSES',
      metrics: [
        ['Vent rafales', `${windKmh} km/h`, 'DANGER SABLE'],
        ['Risque orage', `${stormRiskPct}%`, 'ALERTE ROUGE'],
      ],
      orderText:
        'METTEZ-VOUS À L’ABRI ROCHEUX IMMÉDIATEMENT. PROTÉGEZ LE CASQUE ET COUPURE PANNEAU SOLAIRE.',
      etaText: 'IMPACT ESTIMÉ : < 10 MIN',
      confirmLabel: 'CONFIRMER MISE À L’ABRI',
    })

    if (broadcast) {
      const [lat, lng] = navigationStore.userCoords
      void missionStore.sendAlert({
        type: 'storm',
        severity: 'warning',
        message: `Orage de sable imminent (Vent ${windKmh} km/h · Risque ${stormRiskPct}%).`,
        lat,
        lng,
      })
    }
  }

  function triggerDisasterAlert(
    disasterType = 'CRUE ÉCLAIR & SÉISME SECTEUR KUISEB',
    broadcast = true,
  ) {
    logEvent('Catastrophe naturelle', disasterType, 'rose')

    presentAlert({
      category: 'disaster',
      badge: 'CATASTROPHE NATURELLE',
      title: 'ÉVACUATION D’URGENCE',
      subtitle: disasterType,
      metrics: [
        ['Niveau alerte', 'NIVEAU 4', 'CRITIQUE'],
        ['Zone sûre', 'HÉLISURFACE', 'POINT HAUT'],
      ],
      orderText:
        'QUITTEZ LE LIT DE L’OUED IMMÉDIATEMENT. REJOIGNEZ L’HÉLISURFACE SUR LE PLATEAU NORD.',
      etaText: 'BALISE D’ÉVACUATION ACTIVÉE',
      confirmLabel: 'CONFIRMER ÉVACUATION EN COURS',
    })

    if (broadcast) {
      const [lat, lng] = navigationStore.userCoords
      void missionStore.sendAlert({
        type: 'sos',
        severity: 'critical',
        message: `Catastrophe naturelle : ${disasterType}`,
        lat,
        lng,
      })
    }
  }

  function triggerSosAlert(broadcast = true) {
    logEvent('SOS Explorateur', 'Rappel d’urgence robot QrX16', 'rose')

    presentAlert({
      category: 'sos',
      badge: 'SIGNAL SOS ÉMIS',
      title: 'SECOURS ACTIVÉS',
      subtitle: 'LIAISON PRIORITAIRE QG & ROBOT QrX16',
      metrics: [
        ['Pouls', `${heartRateBpm.value}`, 'BPM'],
        ['Robot QrX16', 'EN ROUTE', '120 M'],
      ],
      orderText: 'RESTEZ SUR PLACE. LE ROBOT QrX16 CONVERGE VERS VOTRE POSITION GPS.',
      etaText: 'ETA : 02 MIN',
      confirmLabel: 'ACQUITTER L’ALERTE SOS',
    })

    if (broadcast) {
      const [lat, lng] = navigationStore.userCoords
      void missionStore.sendAlert({
        type: 'sos',
        severity: 'critical',
        message: 'SOS déclenché par l’Explorateur — rappel urgent du robot mule QrX16.',
        lat,
        lng,
      })
    }
  }

  function triggerHqOrderAlert(order: HqOrder) {
    const titleByAction = {
      pause: 'PAUSE HYDRATATION ORDONNÉE',
      recall_qrx16: 'RAPPEL ROBOT MULE QrX16',
      return_base: 'ÉVACUATION / RETOUR CAMP',
    } as const

    const etaByAction = {
      pause: 'ARRÊT IMMÉDIAT REQUIS',
      recall_qrx16: 'ETA QrX16 : 04 MIN',
      return_base: 'CAP CAMP DE BASE ACTIVÉ',
    } as const

    logEvent('Ordre QG Star Command', order.message, 'rose')

    presentAlert({
      category: 'hq_order',
      badge: 'ORDRE PRIORITAIRE STAR COMMAND',
      title: titleByAction[order.action],
      subtitle: 'TÉLÉ-ASSISTANCE P2P WEBRTC',
      metrics: [
        ['Pouls', `${heartRateBpm.value}`, 'BPM · SURVEILLANCE'],
        ['Vigilance', `${vigilancePct.value}%`, 'NIVEAU VISOR'],
      ],
      orderText: order.message,
      etaText: etaByAction[order.action],
      confirmLabel: 'CONFIRMER RÉCEPTION DE L’ORDRE',
    })
  }

  function updateVitals(
    next: Partial<{ heartRateBpm: number; vigilancePct: number; visorBatteryPct: number }>,
  ) {
    if (typeof next.heartRateBpm === 'number') heartRateBpm.value = next.heartRateBpm
    if (typeof next.vigilancePct === 'number') vigilancePct.value = next.vigilancePct
    if (typeof next.visorBatteryPct === 'number') visorBatteryPct.value = next.visorBatteryPct

    if (hasVitalAnomaly.value && !activeAlert.value) {
      triggerVitalsAlert()
    }
  }

  function toggleSound() {
    soundEnabled.value = !soundEnabled.value
    if (!soundEnabled.value) {
      stopAlertSiren()
    } else if (activeAlert.value) {
      startAlertSiren()
    }
  }

  async function acknowledgeAlert() {
    if (activeAlert.value?.category === 'vitals') {
      heartRateBpm.value = 118
      vigilancePct.value = 82
      if (visorBatteryPct.value < 15) visorBatteryPct.value = 76
    }

    stopAlertSiren()
    activeAlert.value = null

    const unackedCritical = missionStore.unacknowledgedAlerts.filter(
      (alert) => alert.severity === 'critical',
    )
    for (const alert of unackedCritical) {
      await missionStore.acknowledgeAlert(alert.id)
    }

    if (missionStore.activeOrder && missionStore.role === 'explorer') {
      const action = missionStore.activeOrder.action
      await missionStore.sendMessage(`Explorateur : ordre « ${action} » confirmé.`)
      missionStore.clearActiveOrder()
    }
  }

  return {
    heartRateBpm,
    vigilancePct,
    speedKmh,
    visorBatteryPct,
    hasVitalAnomaly,
    activeAlert,
    soundEnabled,
    eventLog,
    logEvent,
    syncFromTelemetry,
    updateVitals,
    triggerVitalsAlert,
    triggerStormAlert,
    triggerDisasterAlert,
    triggerSosAlert,
    triggerHqOrderAlert,
    toggleSound,
    acknowledgeAlert,
  }
})
