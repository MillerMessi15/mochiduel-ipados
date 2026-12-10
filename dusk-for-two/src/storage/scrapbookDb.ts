import type { CustomCard, IssuedVoucher, SavedDrawing, SessionGazette } from '../types'

const DB_NAME = 'dusk_for_two_db'
const DB_VERSION = 1

export type ScrapbookStoreName = 'drawings' | 'vouchers' | 'gazettes' | 'customCards'

interface MemoryStore {
  drawings: Map<string, SavedDrawing>
  vouchers: Map<string, IssuedVoucher>
  gazettes: Map<string, SessionGazette>
  customCards: Map<string, CustomCard>
}

const memoryFallback: MemoryStore = {
  drawings: new Map(),
  vouchers: new Map(),
  gazettes: new Map(),
  customCards: new Map(),
}

function hasIndexedDb(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null
  } catch {
    return false
  }
}

function openDb(): Promise<IDBDatabase | null> {
  if (!hasIndexedDb()) return Promise.resolve(null)
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION)
      request.onupgradeneeded = () => {
        const db = request.result
        const stores: ScrapbookStoreName[] = ['drawings', 'vouchers', 'gazettes', 'customCards']
        for (const name of stores) {
          if (!db.objectStoreNames.contains(name)) {
            db.createObjectStore(name, { keyPath: 'id' })
          }
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

async function getAllFromStore<T extends { id: string; createdAt: number }>(
  storeName: ScrapbookStoreName,
): Promise<T[]> {
  const db = await openDb()
  if (!db) {
    return [...(memoryFallback[storeName] as unknown as Map<string, T>).values()].sort(
      (a, b) => b.createdAt - a.createdAt,
    )
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly')
      const req = tx.objectStore(storeName).getAll()
      req.onsuccess = () => {
        const list = (req.result as T[]) ?? []
        list.sort((a, b) => b.createdAt - a.createdAt)
        resolve(list)
      }
      req.onerror = () => resolve([])
    } catch {
      resolve([])
    }
  })
}

async function putInStore<T extends { id: string }>(
  storeName: ScrapbookStoreName,
  item: T,
): Promise<void> {
  const mem = memoryFallback[storeName] as unknown as Map<string, T>
  mem.set(item.id, item)
  const db = await openDb()
  if (!db) return
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite')
      tx.objectStore(storeName).put(item)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    } catch {
      resolve()
    }
  })
}

async function deleteFromStore(storeName: ScrapbookStoreName, id: string): Promise<void> {
  memoryFallback[storeName].delete(id)
  const db = await openDb()
  if (!db) return
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite')
      tx.objectStore(storeName).delete(id)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    } catch {
      resolve()
    }
  })
}

async function clearStore(storeName: ScrapbookStoreName): Promise<void> {
  memoryFallback[storeName].clear()
  const db = await openDb()
  if (!db) return
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite')
      tx.objectStore(storeName).clear()
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    } catch {
      resolve()
    }
  })
}

export const scrapbookDb = {
  getDrawings: () => getAllFromStore<SavedDrawing>('drawings'),
  saveDrawing: (item: SavedDrawing) => putInStore('drawings', item),
  deleteDrawing: (id: string) => deleteFromStore('drawings', id),

  getVouchers: () => getAllFromStore<IssuedVoucher>('vouchers'),
  saveVoucher: (item: IssuedVoucher) => putInStore('vouchers', item),
  deleteVoucher: (id: string) => deleteFromStore('vouchers', id),

  getGazettes: () => getAllFromStore<SessionGazette>('gazettes'),
  saveGazette: (item: SessionGazette) => putInStore('gazettes', item),
  deleteGazette: (id: string) => deleteFromStore('gazettes', id),

  getCustomCards: () => getAllFromStore<CustomCard>('customCards'),
  saveCustomCard: (item: CustomCard) => putInStore('customCards', item),
  deleteCustomCard: (id: string) => deleteFromStore('customCards', id),

  async clearAll(): Promise<void> {
    await Promise.all([
      clearStore('drawings'),
      clearStore('vouchers'),
      clearStore('gazettes'),
      clearStore('customCards'),
    ])
  },
}
