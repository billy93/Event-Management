"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { QrCode, Download, Plus, Users } from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

interface Ticket {
  id: string
  code: string
  status: string
  issuedAt: string
  participant: {
    id: string
    fullName: string
    email?: string
    division?: string
    team?: string
  }
  event: {
    id: string
    name: string
    code: string
  }
}

interface Participant {
  id: string
  fullName: string
  email?: string
  division?: string
  team?: string
}

export default function TicketsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [participants, setParticipants] = useState<Participant[]>([])
  const [events, setEvents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedEvent, setSelectedEvent] = useState("")
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([])
  const [isGenerateDialogOpen, setIsGenerateDialogOpen] = useState(false)
  const [qrDialogTicket, setQrDialogTicket] = useState<Ticket | null>(null)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin")
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      fetchEvents()
      fetchParticipants()
    }
  }, [session])

  useEffect(() => {
    if (selectedEvent) {
      fetchTickets()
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

  const fetchParticipants = async () => {
    try {
      const response = await fetch("/api/participants")
      if (response.ok) {
        const data = await response.json()
        setParticipants(data)
      }
    } catch (error) {
      toast.error("Failed to fetch participants")
    }
  }

  const fetchTickets = async () => {
    if (!selectedEvent) return
    
    setLoading(true)
    try {
      const response = await fetch(`/api/tickets?eventId=${selectedEvent}`)
      if (response.ok) {
        const data = await response.json()
        setTickets(data)
      }
    } catch (error) {
      toast.error("Failed to fetch tickets")
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateTickets = async () => {
    if (!selectedEvent || selectedParticipants.length === 0) {
      toast.error("Please select an event and participants")
      return
    }

    try {
      const response = await fetch("/api/tickets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          eventId: selectedEvent,
          participantIds: selectedParticipants
        })
      })

      if (response.ok) {
        const result = await response.json()
        toast.success(`Generated ${result.tickets.length} tickets`)
        setIsGenerateDialogOpen(false)
        setSelectedParticipants([])
        fetchTickets()
      } else {
        const error = await response.json()
        toast.error(error.error || "Failed to generate tickets")
      }
    } catch (error) {
      toast.error("Something went wrong")
    }
  }

  const handleParticipantToggle = (participantId: string, checked: boolean) => {
    if (checked) {
      setSelectedParticipants([...selectedParticipants, participantId])
    } else {
      setSelectedParticipants(selectedParticipants.filter(id => id !== participantId))
    }
  }

  const getQrCode = async (ticket: Ticket) => {
    try {
      const response = await fetch(`/api/qrcode?code=${ticket.code}&dynamic=false`)
      if (response.ok) {
        const data = await response.json()
        setQrDialogTicket({
          ...ticket,
          qrCode: data.qrCode
        })
      } else {
        toast.error("Failed to generate QR code")
      }
    } catch (error) {
      toast.error("Something went wrong")
    }
  }

  const downloadQRCode = (qrCode: string, participantName: string) => {
    const link = document.createElement('a')
    link.download = `ticket-${participantName.replace(/\s+/g, '-')}.png`
    link.href = qrCode
    link.click()
  }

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

  const selectedEventData = events.find(e => e.id === selectedEvent)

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
              <h1 className="text-3xl font-bold text-gray-900">Tickets</h1>
              <p className="text-gray-600">Generate and manage event tickets</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Event Selection */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700">Select Event</label>
              <Select value={selectedEvent} onValueChange={setSelectedEvent}>
                <SelectTrigger className="w-64">
                  <SelectValue placeholder="Choose an event" />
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
            
            <Dialog open={isGenerateDialogOpen} onOpenChange={setIsGenerateDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Generate Tickets
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Generate Tickets</DialogTitle>
                  <DialogDescription>
                    Select participants to generate tickets for {selectedEventData?.name}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium">Participants</label>
                      <span className="text-sm text-gray-500">
                        {selectedParticipants.length} selected
                      </span>
                    </div>
                    <div className="border rounded-lg max-h-60 overflow-y-auto">
                      {participants.map((participant) => (
                        <div key={participant.id} className="flex items-center space-x-3 p-3 hover:bg-gray-50">
                          <Checkbox
                            id={participant.id}
                            checked={selectedParticipants.includes(participant.id)}
                            onCheckedChange={(checked) => 
                              handleParticipantToggle(participant.id, checked as boolean)
                            }
                          />
                          <label htmlFor={participant.id} className="flex-1 cursor-pointer">
                            <div className="font-medium">{participant.fullName}</div>
                            <div className="text-sm text-gray-500">
                              {participant.division} • {participant.team}
                            </div>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setIsGenerateDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleGenerateTickets}>
                      Generate Tickets
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Tickets Table */}
        <Card>
          <CardHeader>
            <CardTitle>
              {selectedEventData?.name} - Tickets
            </CardTitle>
            <CardDescription>
              {tickets.length} ticket{tickets.length !== 1 ? 's' : ''} generated
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : tickets.length === 0 ? (
              <div className="text-center py-8">
                <QrCode className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No tickets</h3>
                <p className="mt-1 text-sm text-gray-500">Generate tickets for participants.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Participant</TableHead>
                    <TableHead>Ticket Code</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Issued At</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tickets.map((ticket) => (
                    <TableRow key={ticket.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{ticket.participant.fullName}</div>
                          <div className="text-sm text-gray-500">
                            {ticket.participant.division} • {ticket.participant.team}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono">{ticket.code}</TableCell>
                      <TableCell>
                        <Badge variant={
                          ticket.status === 'ISSUED' ? 'default' : 
                          ticket.status === 'USED' ? 'secondary' : 'destructive'
                        }>
                          {ticket.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {new Date(ticket.issuedAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => getQrCode(ticket)}
                        >
                          <QrCode className="h-4 w-4 mr-2" />
                          View QR
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>

      {/* QR Code Dialog */}
      <Dialog open={!!qrDialogTicket} onOpenChange={() => setQrDialogTicket(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Ticket QR Code</DialogTitle>
            <DialogDescription>
              {qrDialogTicket?.participant.fullName}
            </DialogDescription>
          </DialogHeader>
          <div className="text-center space-y-4">
            {qrDialogTicket && 'qrCode' in qrDialogTicket && (
              <>
                <img 
                  src={qrDialogTicket.qrCode} 
                  alt="QR Code" 
                  className="mx-auto border rounded-lg"
                />
                <div className="space-y-2">
                  <div className="font-mono text-sm bg-gray-100 p-2 rounded">
                    {qrDialogTicket.code}
                  </div>
                  <Button
                    onClick={() => downloadQRCode(qrDialogTicket.qrCode, qrDialogTicket.participant.fullName)}
                    className="w-full"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download QR Code
                  </Button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}