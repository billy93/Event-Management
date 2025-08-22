export interface OfflineScan {
  id: string
  ticketCode: string
  sessionId?: string
  type: "CHECKIN" | "CHECKOUT"
  source: "QR" | "MANUAL"
  deviceId?: string
  location?: string
  timestamp: number
  synced: boolean
}

class OfflineStorage {
  private readonly STORE_NAME = 'offline_scans'

  async initDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('ASCAttendanceDB', 1)

      request.onerror = () => reject(request.error)

      request.onsuccess = () => resolve(request.result)

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result
        
        if (!db.objectStoreNames.contains(this.STORE_NAME)) {
          const store = db.createObjectStore(this.STORE_NAME, { keyPath: 'id' })
          store.createIndex('timestamp', 'timestamp', { unique: false })
          store.createIndex('synced', 'synced', { unique: false })
        }
      }
    })
  }

  async saveScan(scan: Omit<OfflineScan, 'id' | 'timestamp' | 'synced'>): Promise<string> {
    const db = await this.initDB()
    const offlineScan: OfflineScan = {
      ...scan,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      synced: false
    }

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([this.STORE_NAME], 'readwrite')
      const store = transaction.objectStore(this.STORE_NAME)
      const request = store.add(offlineScan)

      request.onsuccess = () => resolve(offlineScan.id)
      request.onerror = () => reject(request.error)
    })
  }

  async getPendingScans(): Promise<OfflineScan[]> {
    const db = await this.initDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([this.STORE_NAME], 'readonly')
      const store = transaction.objectStore(this.STORE_NAME)
      const request = store.getAll()

      request.onsuccess = () => {
        const allScans = request.result as OfflineScan[]
        const pendingScans = allScans.filter(scan => !scan.synced)
        resolve(pendingScans)
      }
      request.onerror = () => reject(request.error)
    })
  }

  async markAsSynced(scanId: string): Promise<void> {
    const db = await this.initDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([this.STORE_NAME], 'readwrite')
      const store = transaction.objectStore(this.STORE_NAME)
      const request = store.get(scanId)

      request.onsuccess = () => {
        const scan = request.result
        if (scan) {
          scan.synced = true
          const updateRequest = store.put(scan)
          updateRequest.onsuccess = () => resolve(undefined)
          updateRequest.onerror = () => reject(updateRequest.error)
        } else {
          resolve(undefined)
        }
      }
      request.onerror = () => reject(request.error)
    })
  }

  async clearSyncedScans(): Promise<void> {
    const db = await this.initDB()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([this.STORE_NAME], 'readwrite')
      const store = transaction.objectStore(this.STORE_NAME)
      const index = store.index('synced')
      const request = index.openCursor(IDBKeyRange.only(true))

      request.onsuccess = () => {
        const cursor = request.result
        if (cursor) {
          cursor.delete()
          cursor.continue()
        } else {
          resolve(undefined)
        }
      }
      request.onerror = () => reject(request.error)
    })
  }

  async isOnline(): Promise<boolean> {
    try {
      const response = await fetch('/api/health', { 
        method: 'HEAD',
        cache: 'no-cache'
      })
      return response.ok
    } catch {
      return false
    }
  }
}

export const offlineStorage = new OfflineStorage()