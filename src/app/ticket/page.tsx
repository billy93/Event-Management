"use client"

import { useSession } from "next-auth/react"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState, Suspense } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { QrCode, Download, Share } from "lucide-react"
import { toast } from "sonner"

interface TicketData {
  id: string
  code: string
  status: string
  event: {
    id: string
    name: string
    code: string
    startsAt: string
    endsAt: string
    venue: string
  }
  participant: {
    id: string
    fullName: string
    email: string
    division: string
    team: string
    category: string
  }
}

function TicketContent() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [ticketData, setTicketData] = useState<TicketData | null>(null)
  const [qrCode, setQrCode] = useState<string>("")
  const [loading, setLoading] = useState(true)

  const ticketCode = searchParams.get("code")

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin")
    }
  }, [status, router])

  useEffect(() => {
    if (session && ticketCode) {
      fetchTicket()
    }
  }, [session, ticketCode])

  const fetchTicket = async () => {
    try {
      const response = await fetch(`/api/tickets/${ticketCode}`)
      if (response.ok) {
        const data = await response.json()
        setTicketData(data.ticket)
        setQrCode(data.qrCode)
      } else {
        toast.error("Ticket not found")
        router.push("/")
      }
    } catch (error) {
      toast.error("Failed to fetch ticket")
      router.push("/")
    } finally {
      setLoading(false)
    }
  }

  const downloadQRCode = () => {
    if (!qrCode) return
    
    const link = document.createElement("a")
    link.download = `ticket-${ticketData?.code}.png`
    link.href = qrCode
    link.click()
  }

  const shareTicket = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Ticket for ${ticketData?.event.name}`,
          text: `Your ticket for ${ticketData?.event.name}`,
          url: window.location.href
        })
      } catch (error) {
        toast.error("Failed to share ticket")
      }
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(window.location.href)
      toast.success("Ticket link copied to clipboard")
    }
  }

  if (status === "loading" || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!session || !ticketData) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Event Ticket</CardTitle>
            <CardDescription>Your digital ticket for event access</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* QR Code */}
            <div className="text-center">
              <div className="inline-block p-4 bg-white rounded-lg shadow-md">
                {qrCode ? (
                  <img 
                    src={qrCode} 
                    alt="Ticket QR Code" 
                    className="w-64 h-64 mx-auto"
                  />
                ) : (
                  <div className="w-64 h-64 bg-gray-200 flex items-center justify-center">
                    <QrCode className="h-12 w-12 text-gray-400" />
                  </div>
                )}
              </div>
              <div className="mt-4 flex justify-center space-x-2">
                <Button onClick={downloadQRCode} variant="outline">
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
                <Button onClick={shareTicket} variant="outline">
                  <Share className="h-4 w-4 mr-2" />
                  Share
                </Button>
              </div>
            </div>

            {/* Ticket Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div>
                  <h3 className="font-semibold text-lg">{ticketData.event.name}</h3>
                  <p className="text-sm text-gray-600">{ticketData.event.code}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Date & Time</p>
                  <p className="text-sm">
                    {new Date(ticketData.event.startsAt).toLocaleDateString()} - {new Date(ticketData.event.endsAt).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Venue</p>
                  <p className="text-sm">{ticketData.event.venue}</p>
                </div>
              </div>
              
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-gray-500">Ticket Code</p>
                  <p className="text-sm font-mono">{ticketData.code}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Status</p>
                  <Badge variant={ticketData.status === "ISSUED" ? "default" : "secondary"}>
                    {ticketData.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Holder</p>
                  <p className="text-sm">{ticketData.participant.fullName}</p>
                  <p className="text-xs text-gray-500">{ticketData.participant.email}</p>
                </div>
              </div>
            </div>

            {/* Participant Details */}
            <div className="border-t pt-4">
              <h4 className="font-medium mb-3">Participant Information</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Full Name</p>
                  <p className="font-medium">{ticketData.participant.fullName}</p>
                </div>
                <div>
                  <p className="text-gray-500">Email</p>
                  <p className="font-medium">{ticketData.participant.email}</p>
                </div>
                <div>
                  <p className="text-gray-500">Division</p>
                  <p className="font-medium">{ticketData.participant.division || "-"}</p>
                </div>
                <div>
                  <p className="text-gray-500">Team</p>
                  <p className="font-medium">{ticketData.participant.team || "-"}</p>
                </div>
                <div>
                  <p className="text-gray-500">Category</p>
                  <p className="font-medium">{ticketData.participant.category}</p>
                </div>
              </div>
            </div>

            {/* Instructions */}
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">Instructions</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Show this QR code at the event entrance</li>
                <li>• Keep this ticket safe - do not share with others</li>
                <li>• Arrive at least 30 minutes before the event</li>
                <li>• Bring a valid ID for verification</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function TicketPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    }>
      <TicketContent />
    </Suspense>
  )
}