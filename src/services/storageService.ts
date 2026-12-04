import { del, get, set } from 'idb-keyval'
import type { PersistedMissionState } from '@/types/mission'

const STORAGE_KEY_PREFIX = 'namib-link:mission:'
const DEFAULT_DEBOUNCE_MS = 300

const pendingTimers = new Map<string, ReturnType<typeof setTimeout>>()
const pendingStates = new Map<string, PersistedMissionState>()

function getStorageKey(roomId: string): string {
  return `${STORAGE_KEY_PREFIX}${roomId}`
}

/**
 * Produit une copie sérialisable afin d'éviter les DataCloneError IndexedDB
 * lorsqu'un état réactif Vue/Pinia (Proxy) est passé au service.
 */
function toPlainState(state: PersistedMissionState): PersistedMissionState {
  return JSON.parse(JSON.stringify(state)) as PersistedMissionState
}

async function persistNow(roomId: string, state: PersistedMissionState): Promise<void> {
  try {
    await set(getStorageKey(roomId), state)
  } catch (error: unknown) {
    console.error(`[storageService] Échec de sauvegarde pour la room "${roomId}":`, error)
  }
}

export async function loadMissionState(roomId: string): Promise<PersistedMissionState | null> {
  if (!roomId.trim()) {
    return null
  }

  try {
    const stored = await get<PersistedMissionState>(getStorageKey(roomId))
    return stored ?? null
  } catch (error: unknown) {
    console.error(`[storageService] Échec de chargement pour la room "${roomId}":`, error)
    return null
  }
}

export function saveMissionState(
  roomId: string,
  state: PersistedMissionState,
  debounceMs = DEFAULT_DEBOUNCE_MS,
): void {
  if (!roomId.trim()) {
    return
  }

  const existingTimer = pendingTimers.get(roomId)
  if (existingTimer !== undefined) {
    clearTimeout(existingTimer)
  }

  const snapshot = toPlainState(state)
  pendingStates.set(roomId, snapshot)

  const timer = setTimeout(() => {
    pendingTimers.delete(roomId)
    const latestState = pendingStates.get(roomId)
    pendingStates.delete(roomId)

    if (latestState !== undefined) {
      void persistNow(roomId, latestState)
    }
  }, debounceMs)

  pendingTimers.set(roomId, timer)
}

export async function saveMissionStateImmediate(
  roomId: string,
  state: PersistedMissionState,
): Promise<void> {
  if (!roomId.trim()) {
    return
  }

  const existingTimer = pendingTimers.get(roomId)
  if (existingTimer !== undefined) {
    clearTimeout(existingTimer)
    pendingTimers.delete(roomId)
  }

  pendingStates.delete(roomId)
  await persistNow(roomId, toPlainState(state))
}

export async function flushPendingSaves(roomId?: string): Promise<void> {
  if (roomId !== undefined) {
    const existingTimer = pendingTimers.get(roomId)
    if (existingTimer !== undefined) {
      clearTimeout(existingTimer)
      pendingTimers.delete(roomId)
    }

    const pendingState = pendingStates.get(roomId)
    pendingStates.delete(roomId)

    if (pendingState !== undefined) {
      await persistNow(roomId, pendingState)
    }
    return
  }

  const entries = Array.from(pendingStates.entries())
  for (const [id, timer] of pendingTimers.entries()) {
    clearTimeout(timer)
    pendingTimers.delete(id)
  }
  pendingStates.clear()

  await Promise.all(entries.map(([id, state]) => persistNow(id, state)))
}

export async function clearMissionState(roomId: string): Promise<void> {
  if (!roomId.trim()) {
    return
  }

  const existingTimer = pendingTimers.get(roomId)
  if (existingTimer !== undefined) {
    clearTimeout(existingTimer)
    pendingTimers.delete(roomId)
  }

  pendingStates.delete(roomId)

  try {
    await del(getStorageKey(roomId))
  } catch (error: unknown) {
    console.error(`[storageService] Échec de suppression pour la room "${roomId}":`, error)
  }
}

export const storageService = {
  loadMissionState,
  saveMissionState,
  saveMissionStateImmediate,
  flushPendingSaves,
  clearMissionState,
}
