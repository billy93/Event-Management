"use client"

import { useSession } from "next-auth/react"
import { useRouter, useParams } from "next/navigation"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ArrowLeft, Users, Plus, Upload, Download, Calendar, MapPin, QrCode } from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"

interface Participant {
  id: string
  fullName: string
  email: string
  phone: string
  division: string
  team: string
  category: string
  ticket?: {
    id: string
    code: string
    status: string
  }
}

interface Session {
  id: string
  name: string
  startsAt: string
  endsAt: string
  location: string
  capacity: number
}

interface Event {
  id: string
  code: string
  name: string
  description: string
  startsAt: string
  endsAt: string
  venue: string
  isActive: boolean
  sessions: Session[]
  tickets: Array<{
    id: string
    participant: Participant
  }>
}

export default function EventDetailPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const [event, setEvent] = useState<Event | null>(null)
  const [participants, setParticipants] = useState<Participant[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showImportDialog, setShowImportDialog] = useState(false)
  const [newParticipant, setNewParticipant] = useState({
    fullName: "",
    email: "",
    phone: "",
    division: "",
    team: "",
    category: "Peserta"
  })

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin")
    }
  }, [status, router])

  useEffect(() => {
    if (session && params.id) {
      fetchEvent()
    }
  }, [session, params.id])

  const fetchEvent = async () => {
    try {
      const response = await fetch(`/api/events/${params.id}`)
      if (response.ok) {
        const data = await response.json()
        setEvent(data)
        setParticipants(data.tickets.map((t: any) => t.participant))
      }
    } catch (error) {
      toast.error("Failed to fetch event")
    } finally {
      setLoading(false)
    }
  }

  const handleAddParticipant = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const response = await fetch(`/api/events/${params.id}/participants`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(newParticipant)
      })

      if (response.ok) {
        toast.success("Participant added successfully")
        setShowAddDialog(false)
        setNewParticipant({
          fullName: "",
          email: "",
          phone: "",
          division: "",
          team: "",
          category: "Peserta"
        })
        fetchEvent()
      } else {
        const error = await response.json()
        toast.error(error.error || "Failed to add participant")
      }
    } catch (error) {
      toast.error("Something went wrong")
    }
  }

  const handleImportCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append("file", file)

    try {
      const response = await fetch(`/api/events/${params.id}/participants/import`, {
        method: "POST",
        body: formData
      })

      if (response.ok) {
        toast.success("Participants imported successfully")
        setShowImportDialog(false)
        fetchEvent()
      } else {
        const error = await response.json()
        toast.error(error.error || "Failed to import participants")
      }
    } catch (error) {
      toast.error("Something went wrong")
    }
  }

  const handleGenerateTickets = async () => {
    try {
      const response = await fetch(`/api/events/${params.id}/tickets/generate`, {
        method: "POST"
      })

      if (response.ok) {
        toast.success("Tickets generated successfully")
        fetchEvent()
      } else {
        const error = await response.json()
        toast.error(error.error || "Failed to generate tickets")
      }
    } catch (error) {
      toast.error("Something went wrong")
    }
  }

  if (status === "loading" || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!session || !event) {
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
              <h1 className="text-3xl font-bold text-gray-900">{event.name}</h1>
              <p className="text-gray-600">{event.code}</p>
            </div>
            <div className="flex items-center space-x-2">
              <Badge variant={event.isActive ? "default" : "secondary"}>
                {event.isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Event Info */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="h-5 w-5 mr-2" />
                Event Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-gray-500">Start Date</p>
                  <p className="text-sm">{new Date(event.startsAt).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">End Date</p>
                  <p className="text-sm">{new Date(event.endsAt).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Venue</p>
                  <p className="text-sm">{event.venue}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="h-5 w-5 mr-2" />
                Participants
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <p className="text-2xl font-bold">{participants.length}</p>
                  <p className="text-sm text-gray-500">Total Participants</p>
                </div>
                <div>
                  <p className="text-lg font-semibold">{event.tickets.length}</p>
                  <p className="text-sm text-gray-500">Tickets Issued</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <QrCode className="h-5 w-5 mr-2" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <Button 
                  onClick={handleGenerateTickets} 
                  className="w-full"
                  disabled={event.tickets.length > 0}
                >
                  Generate Tickets
                </Button>
                <Button variant="outline" className="w-full">
                  <Download className="h-4 w-4 mr-2" />
                  Export CSV
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sessions */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Sessions</CardTitle>
            <CardDescription>Event sessions and activities</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {event.sessions.map((session) => (
                <div key={session.id} className="border rounded-lg p-4">
                  <h3 className="font-medium">{session.name}</h3>
                  <p className="text-sm text-gray-500">{session.location}</p>
                  <p className="text-sm text-gray-500">
                    {new Date(session.startsAt).toLocaleTimeString()} - {new Date(session.endsAt).toLocaleTimeString()}
                  </p>
                  <p className="text-sm text-gray-500">Capacity: {session.capacity}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Participants Management */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Participants</CardTitle>
                <CardDescription>Manage event participants and their tickets</CardDescription>
              </div>
              <div className="flex space-x-2">
                <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Participant
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Participant</DialogTitle>
                      <DialogDescription>Enter participant details</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleAddParticipant} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="fullName">Full Name *</Label>
                          <Input
                            id="fullName"
                            value={newParticipant.fullName}
                            onChange={(e) => setNewParticipant({...newParticipant, fullName: e.target.value})}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="email">Email</Label>
                          <Input
                            id="email"
                            type="email"
                            value={newParticipant.email}
                            onChange={(e) => setNewParticipant({...newParticipant, email: e.target.value})}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="phone">Phone</Label>
                          <Input
                            id="phone"
                            value={newParticipant.phone}
                            onChange={(e) => setNewParticipant({...newParticipant, phone: e.target.value})}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="category">Category</Label>
                          <select
                            id="category"
                            value={newParticipant.category}
                            onChange={(e) => setNewParticipant({...newParticipant, category: e.target.value})}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md"
                          >
                            <option value="Peserta">Peserta</option>
                            <option value="Official">Official</option>
                            <option value="Panitia">Panitia</option>
                            <option value="Tamu">Tamu</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="division">Division</Label>
                          <Input
                            id="division"
                            value={newParticipant.division}
                            onChange={(e) => setNewParticipant({...newParticipant, division: e.target.value})}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="team">Team</Label>
                          <Input
                            id="team"
                            value={newParticipant.team}
                            onChange={(e) => setNewParticipant({...newParticipant, team: e.target.value})}
                          />
                        </div>
                      </div>
                      <div className="flex justify-end space-x-2">
                        <Button type="button" variant="outline" onClick={() => setShowAddDialog(false)}>
                          Cancel
                        </Button>
                        <Button type="submit">Add Participant</Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>

                <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
                  <DialogTrigger asChild>
                    <Button variant="outline">
                      <Upload className="h-4 w-4 mr-2" />
                      Import CSV
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Import Participants</DialogTitle>
                      <DialogDescription>Upload a CSV file with participant data</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="csvFile">CSV File</Label>
                        <Input
                          id="csvFile"
                          type="file"
                          accept=".csv"
                          onChange={handleImportCSV}
                        />
                      </div>
                      <div className="text-sm text-gray-600">
                        <p>CSV format: fullName, email, phone, division, team, category</p>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Division</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Ticket</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {participants.map((participant) => (
                  <TableRow key={participant.id}>
                    <TableCell className="font-medium">{participant.fullName}</TableCell>
                    <TableCell>{participant.email}</TableCell>
                    <TableCell>{participant.division}</TableCell>
                    <TableCell>{participant.team}</TableCell>
                    <TableCell>{participant.category}</TableCell>
                    <TableCell>
                      {participant.ticket ? (
                        <Badge variant="outline">{participant.ticket.code}</Badge>
                      ) : (
                        <span className="text-gray-500">No ticket</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {participant.ticket ? (
                        <Badge variant="default">{participant.ticket.status}</Badge>
                      ) : (
                        <Badge variant="secondary">No ticket</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}