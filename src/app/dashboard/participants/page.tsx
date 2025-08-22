"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Upload, Plus, Search, Download } from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { DashboardNav } from "@/components/dashboard-nav"

interface Participant {
  id: string
  fullName: string
  email?: string
  phone?: string
  division?: string
  team?: string
  category?: string
  tickets: Array<{
    id: string
    code: string
    status: string
    event: {
      id: string
      name: string
      code: string
    }
  }>
}

export default function ParticipantsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [participants, setParticipants] = useState<Participant[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [newParticipant, setNewParticipant] = useState({
    fullName: "",
    email: "",
    phone: "",
    division: "",
    team: "",
    category: ""
  })

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin")
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      fetchParticipants()
    }
  }, [session])

  const fetchParticipants = async () => {
    try {
      const response = await fetch("/api/participants")
      if (response.ok) {
        const data = await response.json()
        setParticipants(data)
      }
    } catch (error) {
      toast.error("Failed to fetch participants")
    } finally {
      setLoading(false)
    }
  }

  const handleAddParticipant = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const response = await fetch("/api/participants", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(newParticipant)
      })

      if (response.ok) {
        toast.success("Participant added successfully")
        setIsAddDialogOpen(false)
        setNewParticipant({
          fullName: "",
          email: "",
          phone: "",
          division: "",
          team: "",
          category: ""
        })
        fetchParticipants()
      } else {
        const error = await response.json()
        toast.error(error.error || "Failed to add participant")
      }
    } catch (error) {
      toast.error("Something went wrong")
    }
  }

  const handleImportCSV = async () => {
    if (!selectedFile) {
      toast.error("Please select a file")
      return
    }

    const formData = new FormData()
    formData.append("file", selectedFile)

    try {
      const response = await fetch("/api/participants/import", {
        method: "POST",
        body: formData
      })

      if (response.ok) {
        const result = await response.json()
        toast.success(`Imported ${result.imported} participants successfully`)
        setIsImportDialogOpen(false)
        setSelectedFile(null)
        fetchParticipants()
      } else {
        const error = await response.json()
        toast.error(error.error || "Failed to import participants")
      }
    } catch (error) {
      toast.error("Something went wrong")
    }
  }

  const filteredParticipants = participants.filter(participant =>
    participant.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    participant.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    participant.division?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    participant.team?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (status === "loading" || loading) {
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
              <h1 className="text-3xl font-bold text-gray-900">Participants</h1>
              <p className="text-gray-600">Manage event participants and their tickets</p>
            </div>
          </div>
        </div>
      </header>

      <DashboardNav role={session.user.role} />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Actions */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search participants..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-64"
              />
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Upload className="h-4 w-4 mr-2" />
                  Import CSV
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Import Participants from CSV</DialogTitle>
                  <DialogDescription>
                    Upload a CSV file with participant information. The file should include columns: 
                    fullName, email, phone, division, team, category
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="csvFile">CSV File</Label>
                    <Input
                      id="csvFile"
                      type="file"
                      accept=".csv"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    />
                  </div>
                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setIsImportDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleImportCSV}>
                      Import
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Participant
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Add New Participant</DialogTitle>
                  <DialogDescription>
                    Enter participant information
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddParticipant} className="space-y-4">
                  <div>
                    <Label htmlFor="fullName">Full Name *</Label>
                    <Input
                      id="fullName"
                      value={newParticipant.fullName}
                      onChange={(e) => setNewParticipant({...newParticipant, fullName: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={newParticipant.email}
                      onChange={(e) => setNewParticipant({...newParticipant, email: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      value={newParticipant.phone}
                      onChange={(e) => setNewParticipant({...newParticipant, phone: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="division">Division</Label>
                    <Input
                      id="division"
                      value={newParticipant.division}
                      onChange={(e) => setNewParticipant({...newParticipant, division: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="team">Team</Label>
                    <Input
                      id="team"
                      value={newParticipant.team}
                      onChange={(e) => setNewParticipant({...newParticipant, team: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="category">Category</Label>
                    <Select value={newParticipant.category} onValueChange={(value) => setNewParticipant({...newParticipant, category: value})}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Peserta">Peserta</SelectItem>
                        <SelectItem value="Official">Official</SelectItem>
                        <SelectItem value="Panitia">Panitia</SelectItem>
                        <SelectItem value="Tamu">Tamu</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex justify-end space-x-2">
                    <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit">Add Participant</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Participants Table */}
        <Card>
          <CardHeader>
            <CardTitle>All Participants</CardTitle>
            <CardDescription>
              {filteredParticipants.length} participant{filteredParticipants.length !== 1 ? 's' : ''} found
            </CardDescription>
          </CardHeader>
          <CardContent>
            {filteredParticipants.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-gray-400 mb-4">
                  <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                </div>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No participants</h3>
                <p className="mt-1 text-sm text-gray-500">Get started by adding participants.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Division</TableHead>
                    <TableHead>Team</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Tickets</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredParticipants.map((participant) => (
                    <TableRow key={participant.id}>
                      <TableCell className="font-medium">{participant.fullName}</TableCell>
                      <TableCell>{participant.email}</TableCell>
                      <TableCell>{participant.division}</TableCell>
                      <TableCell>{participant.team}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{participant.category}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {participant.tickets.map((ticket) => (
                            <div key={ticket.id} className="flex items-center space-x-2">
                              <Badge variant={ticket.status === 'ISSUED' ? 'default' : 'secondary'}>
                                {ticket.code}
                              </Badge>
                              <span className="text-sm text-gray-500">
                                {ticket.event.name}
                              </span>
                            </div>
                          ))}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}