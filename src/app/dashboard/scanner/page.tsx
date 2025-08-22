"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { QrCode, Camera, CameraOff, CheckCircle, XCircle, Clock, User, MapPin, Wifi, WifiOff, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { useOfflineScanner } from "@/hooks/useOfflineScanner"
import jsQR from "jsqr"

interface ScanResult {
  success: boolean
  message: string
  reason?: string
  scan?: {
    id: string
    timestamp: string
    type: string
    ticket: {
      id: string
      code: string
      participant: {
        fullName: string
        division?: string
        team?: string
      }
      event: {
        name: string
        code: string
      }
    }
    session?: {
      id: string
      name: string
      location?: string
    }
  }
}

export default function ScannerPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [events, setEvents] = useState<any[]>([])
  const [sessions, setSessions] = useState<any[]>([])
  const [selectedEvent, setSelectedEvent] = useState("")
  const [selectedSession, setSelectedSession] = useState("")
  const [scanning, setScanning] = useState(false)
  const scanningRef = useRef(false)
  
  // Debug scanning state changes
  useEffect(() => {
    console.log("🔄 Scanning state changed to:", scanning)
    scanningRef.current = scanning
  }, [scanning])
  const [lastScan, setLastScan] = useState<ScanResult | null>(null)
  const [showResultDialog, setShowResultDialog] = useState(false)
  const [location, setLocation] = useState("")
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  
  const { isOnline, pendingScans, syncing, scanOffline, syncPendingScans } = useOfflineScanner()

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin")
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      fetchEvents()
    }
  }, [session])

  useEffect(() => {
    if (selectedEvent) {
      fetchSessions()
    } else {
      setSessions([])
      setSelectedSession("")
    }
  }, [selectedEvent])

  const fetchEvents = async () => {
    try {
      const response = await fetch("/api/events")
      if (response.ok) {
        const data = await response.json()
        setEvents(data)
        if (data.length > 0) {
          setSelectedEvent(data[0].id)
        }
      }
    } catch (error) {
      toast.error("Failed to fetch events")
    }
  }

  const fetchSessions = async () => {
    if (!selectedEvent) return
    
    try {
      const response = await fetch(`/api/sessions?eventId=${selectedEvent}`)
      if (response.ok) {
        const data = await response.json()
        setSessions(data)
      }
    } catch (error) {
      toast.error("Failed to fetch sessions")
    }
  }

  const startCamera = async () => {
    console.log("=== START CAMERA CLICKED ===")
    console.log("Current scanning state:", scanning)
    console.log("VideoRef current:", videoRef.current)
    
    // Immediately set scanning to true to show video element
    setScanning(true)
    
    // Check if getUserMedia is supported
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      console.error("getUserMedia not supported")
      toast.error("Camera not supported in this browser")
      console.log("❌ Setting scanning to false - getUserMedia not supported")
      setScanning(false)
      return
    }
    
    try {
      console.log("Requesting camera access...")
      
      // Try with basic video constraints first
      let stream
      try {
        console.log("Trying environment camera...")
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: "environment" } 
        })
        console.log("Environment camera success:", stream)
      } catch (envError) {
        console.log("Environment camera failed, trying any camera:", envError)
        // Fallback to any available camera
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: true 
        })
        console.log("Any camera success:", stream)
      }
      
      console.log("Camera stream obtained:", stream)
      console.log("Stream tracks:", stream.getTracks())
      
      if (videoRef.current) {
        console.log("Setting video srcObject...")
        videoRef.current.srcObject = stream
        streamRef.current = stream
        
        // Force video to play
        try {
          await videoRef.current.play()
          console.log("Video play() called successfully")
        } catch (playError) {
          console.log("Video play() failed:", playError)
        }
        
        // Ensure scanning is true before starting the loop
        console.log("📹 Setting scanning to true after camera success")
        setScanning(true)
        // Use setTimeout to ensure state update is processed before scanFrame
         setTimeout(() => {
           console.log("🚀 Starting scanFrame after state update")
           requestAnimationFrame(scanFrame)
         }, 10)
        toast.success("Camera started successfully")
        
        // Add event listeners for debugging
        videoRef.current.onloadedmetadata = () => {
          console.log("=== VIDEO METADATA LOADED ===")
          console.log("Video dimensions:", videoRef.current?.videoWidth, "x", videoRef.current?.videoHeight)
        }
        
        videoRef.current.oncanplay = () => {
          console.log("Video can play")
        }
        
        videoRef.current.onplaying = () => {
          console.log("Video is playing")
        }
        
        videoRef.current.onerror = (error) => {
          console.error("Video error:", error)
          console.log("❌ Setting scanning to false - video error")
          setScanning(false)
        }
      } else {
        console.error("VideoRef is null!")
        console.log("❌ Setting scanning to false - video element not found")
        toast.error("Video element not found")
        setScanning(false)
      }
    } catch (error) {
      console.error("=== CAMERA ACCESS FAILED ===")
      console.error("Error name:", error.name)
      console.error("Error message:", error.message)
      console.error("Full error:", error)
      
      // Reset scanning state on error
      console.log("❌ Setting scanning to false - camera access error:", error.name)
      setScanning(false)
      
      let errorMessage = "Failed to access camera"
      
      if (error.name === 'NotAllowedError') {
        errorMessage = "Camera permission denied. Please allow camera access and try again."
      } else if (error.name === 'NotFoundError') {
        errorMessage = "No camera found on this device."
      } else if (error.name === 'NotSupportedError') {
        errorMessage = "Camera not supported on this browser."
      } else if (error.name === 'NotReadableError') {
        errorMessage = "Camera is already in use by another application."
      } else if (error.name === 'OverconstrainedError') {
        errorMessage = "Camera constraints not supported."
      } else {
        errorMessage = `Failed to access camera: ${error.message}`
      }
      
      toast.error(errorMessage)
    }
  }

  const stopCamera = () => {
    console.log("🛑 stopCamera called")
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    console.log("❌ Setting scanning to false - stopCamera")
    setScanning(false)
  }

  const scanFrame = async () => {
    // console.log("🔄 scanFrame called - State check:", { 
    //   scanning, 
    //   scanningRef: scanningRef.current,
    //   hasVideo: !!videoRef.current, 
    //   hasCanvas: !!canvasRef.current,
    //   timestamp: new Date().toISOString()
    // })
    
    if (!scanningRef.current || !videoRef.current || !canvasRef.current) {
      console.log("🚫 scanFrame stopped:", { scanning, scanningRef: scanningRef.current, hasVideo: !!videoRef.current, hasCanvas: !!canvasRef.current })
      return
    }

    const video = videoRef.current
    const canvas = canvasRef.current
    const context = canvas.getContext("2d")

    // Debug video state
    // console.log("📹 Video state:", {
    //   readyState: video.readyState,
    //   videoWidth: video.videoWidth,
    //   videoHeight: video.videoHeight,
    //   currentTime: video.currentTime,
    //   paused: video.paused
    // })

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      context?.drawImage(video, 0, 0, canvas.width, canvas.height)

      // console.log("🖼️ Canvas updated:", {
      //   width: canvas.width,
      //   height: canvas.height,
      //   hasContext: !!context
      // })

      try {
        // Get image data for QR code detection
        const imageData = context?.getImageData(0, 0, canvas.width, canvas.height)
        
        if (imageData) {
          // console.log("📊 Image data obtained:", {
          //   width: imageData.width,
          //   height: imageData.height,
          //   dataLength: imageData.data.length,
          //   firstPixels: Array.from(imageData.data.slice(0, 12))
          // })
          
          // Use jsQR to detect QR codes
          const qrCode = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "dontInvert",
          })
          
          // console.log("🔍 jsQR result:", qrCode ? "QR FOUND!" : "No QR detected")
          
          if (qrCode) {
            console.log("🎯 QR Code berhasil terdeteksi!", {
              data: qrCode.data,
              location: qrCode.location,
              timestamp: new Date().toISOString()
            })
            
            // Show visual feedback
            toast.info("QR Code terdeteksi: " + qrCode.data.substring(0, 20) + "...")
            
            // Process the detected QR code
            let ticketCode = qrCode.data
            
            // Handle different QR code formats
            try {
              // Try to parse as JSON (for dynamic QR codes)
              const qrData = JSON.parse(qrCode.data)
              console.log("📋 QR Code dalam format JSON:", qrData)
              if (qrData.ticketId || qrData.code) {
                ticketCode = qrData.code || qrData.ticketId
                console.log("🎫 Ticket code dari JSON:", ticketCode)
              }
            } catch {
              // If not JSON, use the raw data as ticket code
              console.log("📝 QR Code dalam format plain text:", qrCode.data)
              ticketCode = qrCode.data
            }
            
            // Stop scanning temporarily to prevent multiple scans
            setScanning(false)
            console.log("⏸️ Scanning dihentikan sementara untuk memproses...")
            
            // Process the scan
            console.log("🔄 Memproses scan untuk ticket:", ticketCode)
            await processScan(ticketCode)
            
            // Resume scanning after a short delay
            setTimeout(() => {
              if (streamRef.current) {
                console.log("▶️ Melanjutkan scanning...")
                console.log("🔄 Setting scanning to true after QR detection timeout")
                setScanning(true)
                // Restart the scanning loop
                requestAnimationFrame(scanFrame)
              }
            }, 2000)
            
            return // Exit early to prevent continuous scanning
          }
        } else {
          console.log("❌ Failed to get image data from canvas")
        }
      } catch (error) {
        console.error("💥 Scan error:", error)
      }
    } else {
      console.log("⏳ Video not ready, readyState:", video.readyState)
    }

    if (scanningRef.current) {
      // console.log("🔁 Scheduling next scanFrame with requestAnimationFrame")
      requestAnimationFrame(scanFrame)
    } else {
      console.log("⏹️ Not scheduling next scanFrame - scanningRef is false")
    }
  }

  const processScan = async (ticketCode: string) => {
    try {
      console.log("🔍 Memulai proses scan dengan parameter:", {
        ticketCode,
        selectedSession,
        selectedEvent,
        location
      })
      
      const result = await scanOffline(
        ticketCode,
        selectedSession || null,
        "CHECKIN",
        "QR",
        undefined,
        location || "Scanner Location"
      )
      
      console.log("📊 Hasil scan dari scanOffline:", result)
      
      // Create a mock scan result for display
      const mockScanResult: ScanResult = {
        success: result.success,
        message: result.message,
        scan: result.success ? {
          id: "temp-id",
          timestamp: new Date().toISOString(),
          type: "CHECKIN",
          ticket: {
            id: "temp-ticket-id",
            code: ticketCode,
            participant: {
              fullName: "Sample Participant",
              division: "Sample Division",
              team: "Sample Team"
            },
            event: {
              name: events.find(e => e.id === selectedEvent)?.name || "Sample Event",
              code: events.find(e => e.id === selectedEvent)?.code || "SAMPLE"
            }
          },
          session: selectedSession ? {
            id: selectedSession,
            name: sessions.find(s => s.id === selectedSession)?.name || "Sample Session"
          } : undefined
        } : undefined
      }
      
      console.log("💾 Mock scan result yang akan ditampilkan:", mockScanResult)
      
      setLastScan(mockScanResult)
      setShowResultDialog(true)
      
      console.log("🎭 Dialog hasil scan akan ditampilkan")

      if (result.success) {
        console.log("✅ Scan berhasil - menampilkan toast success")
        toast.success(result.message)
      } else {
        console.log("❌ Scan gagal - menampilkan toast error")
        toast.error(result.message)
      }
    } catch (error) {
      console.error("💥 Error saat memproses scan:", error)
      toast.error("Failed to process scan")
    }
  }

  const handleManualInput = () => {
    const ticketCode = prompt("Enter ticket code:")
    if (ticketCode) {
      processScan(ticketCode)
    }
  }

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
      }
    }
  }, [])

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center py-6">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm" className="mr-4">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900">Scanner</h1>
              <p className="text-gray-600">Scan QR codes for event check-in</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Scanner Configuration */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Scanner Configuration
              <div className="flex items-center space-x-2">
                {isOnline ? (
                  <Badge variant="default" className="bg-green-100 text-green-800">
                    <Wifi className="h-3 w-3 mr-1" />
                    Online
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="bg-orange-100 text-orange-800">
                    <WifiOff className="h-3 w-3 mr-1" />
                    Offline
                  </Badge>
                )}
                {pendingScans > 0 && (
                  <Badge variant="outline" className="border-blue-500 text-blue-700">
                    {pendingScans} pending
                  </Badge>
                )}
              </div>
            </CardTitle>
            <CardDescription>Configure the scanner for your event</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Event</label>
                <Select value={selectedEvent} onValueChange={setSelectedEvent}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select event" />
                  </SelectTrigger>
                  <SelectContent>
                    {events.map((event) => (
                      <SelectItem key={event.id} value={event.id}>
                        {event.name} ({event.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-700">Session (Optional)</label>
                <Select value={selectedSession} onValueChange={setSelectedSession}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select session" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General Entry</SelectItem>
                    {sessions.map((session) => (
                      <SelectItem key={session.id} value={session.id}>
                        {session.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-700">Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Enter location"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            
            {!isOnline && pendingScans > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-800 font-medium">
                      {pendingScans} scan{pendingScans !== 1 ? 's' : ''} pending sync
                    </p>
                    <p className="text-blue-600 text-sm">
                      Scans will be automatically synced when you're back online
                    </p>
                  </div>
                  <Button
                    onClick={syncPendingScans}
                    disabled={syncing}
                    size="sm"
                    variant="outline"
                  >
                    {syncing ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4" />
                    )}
                    Sync Now
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Scanner Interface */}
        <Card>
          <CardHeader>
            <CardTitle>QR Scanner</CardTitle>
            <CardDescription>
              Point your camera at a QR code to scan
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative bg-black rounded-lg overflow-hidden" style={{ aspectRatio: "4/3" }}>
              {!scanning ? (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
                  <div className="text-center text-white">
                    <QrCode className="mx-auto h-16 w-16 mb-4" />
                    <p className="text-lg mb-4">Camera is off</p>
                    <Button 
                      onClick={startCamera} 
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Camera className="h-4 w-4 mr-2" />
                      Start Camera
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <video 
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <canvas ref={canvasRef} className="hidden" />
                  
                  {/* Scanning overlay */}
                  <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute inset-0 border-4 border-white border-opacity-20 rounded-lg m-8">
                      <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                        <div className="w-12 h-1 bg-blue-500"></div>
                      </div>
                      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2">
                        <div className="w-12 h-1 bg-blue-500"></div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Stop camera button */}
                  <Button
                    onClick={stopCamera}
                    className="absolute top-4 right-4 bg-red-600 hover:bg-red-700"
                  >
                    <CameraOff className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
            
            <div className="mt-4 flex justify-center space-x-4">
              <Button
                variant="outline"
                onClick={handleManualInput}
                disabled={!selectedEvent}
              >
                Manual Entry
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Scan Result Dialog */}
      <Dialog open={showResultDialog} onOpenChange={(open) => {
        setShowResultDialog(open)
        // Resume scanning when dialog is closed
        if (!open && streamRef.current) {
          console.log("🔄 Dialog ditutup - mengaktifkan kembali scanning")
          setScanning(true)
          requestAnimationFrame(scanFrame)
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center">
              {lastScan?.success ? (
                <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
              ) : (
                <XCircle className="h-5 w-5 text-red-600 mr-2" />
              )}
              Scan Result
            </DialogTitle>
          </DialogHeader>
          
          {lastScan && (
            <div className="space-y-4">
              <div className={`text-center p-4 rounded-lg ${
                lastScan.success ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
              }`}>
                <p className="font-medium">{lastScan.message}</p>
              </div>
              
              {lastScan.scan && (
                <div className="space-y-3">
                  <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                    <User className="h-5 w-5 text-gray-400" />
                    <div>
                      <p className="font-medium">{lastScan.scan.ticket.participant.fullName}</p>
                      <p className="text-sm text-gray-500">
                        {lastScan.scan.ticket.participant.division} • {lastScan.scan.ticket.participant.team}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                    <QrCode className="h-5 w-5 text-gray-400" />
                    <div>
                      <p className="font-mono text-sm">{lastScan.scan.ticket.code}</p>
                      <p className="text-sm text-gray-500">{lastScan.scan.ticket.event.name}</p>
                    </div>
                  </div>
                  
                  {lastScan.scan.session && (
                    <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                      <MapPin className="h-5 w-5 text-gray-400" />
                      <div>
                        <p className="font-medium">{lastScan.scan.session.name}</p>
                        <p className="text-sm text-gray-500">{lastScan.scan.session.location}</p>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                    <Clock className="h-5 w-5 text-gray-400" />
                    <div>
                      <p className="text-sm">
                        {new Date(lastScan.scan.timestamp).toLocaleString()}
                      </p>
                      <p className="text-sm text-gray-500">
                        {lastScan.scan.type === "CHECKIN" ? "Check-in" : "Check-out"}
                      </p>
                    </div>
                  </div>
                </div>
              )}
              
              <div className="flex justify-end">
                <Button onClick={() => {
                  setShowResultDialog(false)
                  // Resume scanning when Close button is clicked
                  if (streamRef.current) {
                    console.log("🔄 Tombol Close diklik - mengaktifkan kembali scanning")
                    setScanning(true)
                    requestAnimationFrame(scanFrame)
                  }
                }}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}