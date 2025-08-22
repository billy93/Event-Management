import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const eventId = searchParams.get("eventId")

    if (!eventId) {
      return NextResponse.json({ error: "Event ID is required" }, { status: 400 })
    }

    // Get event details
    const event = await db.event.findUnique({
      where: { id: eventId }
    })

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    // Get all tickets for the event
    const tickets = await db.ticket.findMany({
      where: { eventId },
      include: {
        participant: true,
        scans: {
          include: {
            session: true
          }
        }
      }
    })

    // Get sessions for the event
    const sessions = await db.session.findMany({
      where: { eventId },
      include: {
        scans: {
          include: {
            ticket: {
              include: {
                participant: true
              }
            }
          }
        }
      }
    })

    // Calculate statistics
    const totalTickets = tickets.length
    const usedTickets = tickets.filter(t => t.status === "USED").length
    const scannedTickets = tickets.filter(t => t.scans.length > 0).length

    // Group by division
    const divisionStats = tickets.reduce((acc, ticket) => {
      const division = ticket.participant.division || "Unknown"
      if (!acc[division]) {
        acc[division] = { total: 0, used: 0 }
      }
      acc[division].total++
      if (ticket.status === "USED") {
        acc[division].used++
      }
      return acc
    }, {} as Record<string, { total: number; used: number }>)

    // Group by team
    const teamStats = tickets.reduce((acc, ticket) => {
      const team = ticket.participant.team || "Unknown"
      if (!acc[team]) {
        acc[team] = { total: 0, used: 0 }
      }
      acc[team].total++
      if (ticket.status === "USED") {
        acc[team].used++
      }
      return acc
    }, {} as Record<string, { total: number; used: number }>)

    // Session statistics
    const sessionStats = sessions.map(session => ({
      id: session.id,
      name: session.name,
      totalScans: session.scans.length,
      uniqueParticipants: new Set(session.scans.map(scan => scan.ticket.participantId)).size
    }))

    // Recent scans
    const recentScans = await db.scan.findMany({
      where: {
        ticket: {
          eventId
        }
      },
      include: {
        ticket: {
          include: {
            participant: true
          }
        },
        session: true,
        staff: {
          include: {
            user: true
          }
        }
      },
      orderBy: {
        timestamp: "desc"
      },
      take: 50
    })

    const report = {
      event,
      summary: {
        totalTickets,
        usedTickets,
        scannedTickets,
        attendanceRate: totalTickets > 0 ? Math.round((usedTickets / totalTickets) * 100) : 0
      },
      divisionStats,
      teamStats,
      sessionStats,
      recentScans,
      tickets: tickets.map(ticket => ({
        id: ticket.id,
        code: ticket.code,
        status: ticket.status,
        participant: ticket.participant,
        scans: ticket.scans.map(scan => ({
          id: scan.id,
          timestamp: scan.timestamp,
          type: scan.type,
          session: scan.session
        }))
      }))
    }

    return NextResponse.json(report)
  } catch (error) {
    console.error("Error generating report:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}