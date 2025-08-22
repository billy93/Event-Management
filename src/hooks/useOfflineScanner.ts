import { useState, useEffect } from 'react'
import { offlineStorage, OfflineScan } from '@/lib/offline/storage'

export function useOfflineScanner() {
  const [isOnline, setIsOnline] = useState(true)
  const [pendingScans, setPendingScans] = useState<OfflineScan[]>([])
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    // Check online status
    const checkOnlineStatus = async () => {
      const online = await offlineStorage.isOnline()
      setIsOnline(online)
    }

    checkOnlineStatus()
    const interval = setInterval(checkOnlineStatus, 30000) // Check every 30 seconds

    // Load pending scans
    loadPendingScans()

    // Listen for online/offline events
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      clearInterval(interval)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  useEffect(() => {
    // Auto-sync when coming back online
    if (isOnline && pendingScans.length > 0) {
      syncPendingScans()
    }
  }, [isOnline, pendingScans])

  const loadPendingScans = async () => {
    try {
      const scans = await offlineStorage.getPendingScans()
      setPendingScans(scans)
    } catch (error) {
      console.error('Failed to load pending scans:', error)
    }
  }

  const scanOffline = async (
    ticketCode: string,
    sessionId?: string,
    type: "CHECKIN" | "CHECKOUT" = "CHECKIN",
    source: "QR" | "MANUAL" = "QR",
    deviceId?: string,
    location?: string
  ): Promise<{ success: boolean; scanId?: string; message: string }> => {
    try {
      if (isOnline) {
        // Try online first
        const response = await fetch('/api/scan', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            ticketCode,
            sessionId,
            type,
            source,
            deviceId,
            location
          })
        })

        const result = await response.json()
        return {
          success: result.success,
          message: result.message
        }
      } else {
        // Save offline
        const scanId = await offlineStorage.saveScan({
          ticketCode,
          sessionId,
          type,
          source,
          deviceId,
          location
        })
        
        await loadPendingScans()
        
        return {
          success: true,
          scanId,
          message: 'Scan saved offline. Will sync when online.'
        }
      }
    } catch (error) {
      // If online request fails, save offline
      try {
        const scanId = await offlineStorage.saveScan({
          ticketCode,
          sessionId,
          type,
          source,
          deviceId,
          location
        })
        
        await loadPendingScans()
        
        return {
          success: true,
          scanId,
          message: 'Scan saved offline due to network error. Will sync when online.'
        }
      } catch (offlineError) {
        console.error('Failed to save scan offline:', offlineError)
        return {
          success: false,
          message: 'Failed to process scan. Please try again.'
        }
      }
    }
  }

  const syncPendingScans = async (): Promise<void> => {
    if (syncing || pendingScans.length === 0) return

    setSyncing(true)
    try {
      for (const scan of pendingScans) {
        try {
          const response = await fetch('/api/scan', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              ticketCode: scan.ticketCode,
              sessionId: scan.sessionId,
              type: scan.type,
              source: scan.source,
              deviceId: scan.deviceId,
              location: scan.location
            })
          })

          if (response.ok) {
            await offlineStorage.markAsSynced(scan.id)
          }
        } catch (error) {
          console.error('Failed to sync scan:', scan.id, error)
        }
      }

      // Clear synced scans and reload pending
      await offlineStorage.clearSyncedScans()
      await loadPendingScans()
    } catch (error) {
      console.error('Failed to sync pending scans:', error)
    } finally {
      setSyncing(false)
    }
  }

  return {
    isOnline,
    pendingScans: pendingScans.length,
    syncing,
    scanOffline,
    syncPendingScans,
    loadPendingScans
  }
}