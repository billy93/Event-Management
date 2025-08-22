"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Download, BarChart3, Users, Clock, CheckCircle, XCircle, FileText, ArrowLeft } from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"

interface ReportData {
  event: {
    id: string
    name: string
    code: string
    startsAt: string
    endsAt: string
    venue?: string
  }
  summary: {
    totalTickets: number
    usedTickets: number
    scannedTickets: number
    attendanceRate: number
  }
  divisionStats: Record<string, { total: number; used: number }>
  teamStats: Record<string, { total: number; used: number }>
  sessionStats: Array<{
    id: string
    name: string
    totalScans: number
    uniqueParticipants: number
  }>
  recentScans: Array<{
    id: string
    timestamp: string
    type: string
    ticket: {
      participant: {
        fullName: string
        division?: string
        team?: string
      }
    }
    session?: {
      name: string
    }
    staff?: {
      user: {
        name: string
      }
    }
  }>
  tickets: Array<{
    id: string
    code: string
    status: string
    participant: {
      fullName: string
      email?: string
      division?: string
      team?: string
      category?: string
    }
    scans: Array<{
      id: string
      timestamp: string
      type: string
      session?: {
        name: string
      }
    }>
  }>
}

export default function ReportsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [events, setEvents] = useState<any[]>([])
  const [selectedEvent, setSelectedEvent] = useState("")
  const [reportData, setReportData] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(false)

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
      fetchReport()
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

  const fetchReport = async () => {
    if (!selectedEvent) return
    
    setLoading(true)
    try {
      const response = await fetch(`/api/reports?eventId=${selectedEvent}`)
      if (response.ok) {
        const data = await response.json()
        setReportData(data)
      } else {
        toast.error("Failed to fetch report")
      }
    } catch (error) {
      toast.error("Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  const exportReport = async (format: "csv" | "json") => {
    if (!selectedEvent) return
    
    try {
      const response = await fetch(`/api/reports/export?eventId=${selectedEvent}&format=${format}`)
      if (response.ok) {
        if (format === "csv") {
          const blob = await response.blob()
          const url = window.URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = `attendance-report-${new Date().toISOString().split('T')[0]}.csv`
          document.body.appendChild(a)
          a.click()
          window.URL.revokeObjectURL(url)
          document.body.removeChild(a)
          toast.success("Report exported successfully")
        } else {
          const data = await response.json()
          const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
          const url = window.URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = `attendance-report-${new Date().toISOString().split('T')[0]}.json`
          document.body.appendChild(a)
          a.click()
          window.URL.revokeObjectURL(url)
          document.body.removeChild(a)
          toast.success("Report exported successfully")
        }
      } else {
        toast.error("Failed to export report")
      }
    } catch (error) {
      toast.error("Something went wrong")
    }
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
              <h1 className="text-3xl font-bold text-gray-900">Reports</h1>
              <p className="text-gray-600">View attendance reports and export data</p>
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
            
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                onClick={() => exportReport("csv")}
                disabled={!selectedEvent || loading}
              >
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </Button>
              <Button
                variant="outline"
                onClick={() => exportReport("json")}
                disabled={!selectedEvent || loading}
              >
                <FileText className="h-4 w-4 mr-2" />
                Export JSON
              </Button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : reportData ? (
          <Tabs defaultValue="overview" className="space-y-6">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="attendance">Attendance</TabsTrigger>
              <TabsTrigger value="sessions">Sessions</TabsTrigger>
              <TabsTrigger value="recent">Recent Activity</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Tickets</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{reportData.summary.totalTickets}</div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Used Tickets</CardTitle>
                    <CheckCircle className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{reportData.summary.usedTickets}</div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Scanned</CardTitle>
                    <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{reportData.summary.scannedTickets}</div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Attendance Rate</CardTitle>
                    <Clock className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{reportData.summary.attendanceRate}%</div>
                  </CardContent>
                </Card>
              </div>

              {/* Division Stats */}
              <Card>
                <CardHeader>
                  <CardTitle>Attendance by Division</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {Object.entries(reportData.divisionStats).map(([division, stats]) => (
                      <div key={division} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium">{division}</p>
                          <p className="text-sm text-gray-500">
                            {stats.used} of {stats.total} attended
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">
                            {stats.total > 0 ? Math.round((stats.used / stats.total) * 100) : 0}%
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Team Stats */}
              <Card>
                <CardHeader>
                  <CardTitle>Attendance by Team</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {Object.entries(reportData.teamStats).map(([team, stats]) => (
                      <div key={team} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium">{team}</p>
                          <p className="text-sm text-gray-500">
                            {stats.used} of {stats.total} attended
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">
                            {stats.total > 0 ? Math.round((stats.used / stats.total) * 100) : 0}%
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="attendance" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Detailed Attendance</CardTitle>
                  <CardDescription>Complete list of participants and their attendance status</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Division</TableHead>
                        <TableHead>Team</TableHead>
                        <TableHead>Ticket Code</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Check-in Time</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reportData.tickets.map((ticket) => {
                        const checkinScan = ticket.scans.find(scan => scan.type === "CHECKIN")
                        return (
                          <TableRow key={ticket.id}>
                            <TableCell className="font-medium">
                              {ticket.participant.fullName}
                            </TableCell>
                            <TableCell>{ticket.participant.division}</TableCell>
                            <TableCell>{ticket.participant.team}</TableCell>
                            <TableCell className="font-mono">{ticket.code}</TableCell>
                            <TableCell>
                              <Badge variant={
                                ticket.status === "USED" ? "default" :
                                ticket.status === "ISSUED" ? "secondary" : "destructive"
                              }>
                                {ticket.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {checkinScan ? new Date(checkinScan.timestamp).toLocaleString() : "-"}
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="sessions" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Session Statistics</CardTitle>
                  <CardDescription>Attendance breakdown by session</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {reportData.sessionStats.map((session) => (
                      <div key={session.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <p className="font-medium">{session.name}</p>
                          <p className="text-sm text-gray-500">
                            {session.totalScans} total scans • {session.uniqueParticipants} unique participants
                          </p>
                        </div>
                        <Badge variant="outline">
                          {session.uniqueParticipants} participants
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="recent" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                  <CardDescription>Latest check-ins and scans</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {reportData.recentScans.map((scan) => (
                      <div key={scan.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center space-x-3">
                          {scan.type === "CHECKIN" ? (
                            <CheckCircle className="h-5 w-5 text-green-600" />
                          ) : (
                            <XCircle className="h-5 w-5 text-red-600" />
                          )}
                          <div>
                            <p className="font-medium">{scan.ticket.participant.fullName}</p>
                            <p className="text-sm text-gray-500">
                              {scan.ticket.participant.division} • {scan.ticket.participant.team}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium">
                            {scan.session?.name || "General Entry"}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(scan.timestamp).toLocaleString()}
                          </p>
                          {scan.staff && (
                            <p className="text-xs text-gray-500">
                              by {scan.staff.user.name}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <BarChart3 className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Report Data</h3>
              <p className="text-gray-500">Select an event to view attendance reports</p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}