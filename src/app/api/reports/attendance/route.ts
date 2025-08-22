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
      where: { id: eventId },
      include: {
        tickets: {
          include: {
            participant: true,
            scans: true
          }
        },
        sessions: {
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
        }
      }
    })

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    // Calculate overall statistics
    const totalParticipants = event.tickets.length
    const allScans = event.tickets.flatMap(ticket => ticket.scans)
    const totalScans = allScans.length
    const checkIns = allScans.filter(scan => scan.type === "CHECKIN").length
    const checkOuts = allScans.filter(scan => scan.type === "CHECKOUT").length
    const participantsWithCheckIn = new Set(
      allScans.filter(scan => scan.type === "CHECKIN").map(scan => scan.ticketId)
    ).size
    const noShows = totalParticipants - participantsWithCheckIn
    const attendanceRate = totalParticipants > 0 ? (participantsWithCheckIn / totalParticipants) * 100 : 0

    // Calculate by division
    const divisionStats = new Map()
    event.tickets.forEach(ticket => {
      const division = ticket.participant.division || "Unknown"
      if (!divisionStats.has(division)) {
        divisionStats.set(division, { total: 0, present: 0 })
      }
      const stats = divisionStats.get(division)
      stats.total++
      const hasCheckIn = ticket.scans.some(scan => scan.type === "CHECKIN")
      if (hasCheckIn) stats.present++
    })

    const byDivision = Array.from(divisionStats.entries()).map(([division, stats]) => ({
      division,
      total: stats.total,
      present: stats.present,
      attendanceRate: stats.total > 0 ? (stats.present / stats.total) * 100 : 0
    }))

    // Calculate by session
    const bySession = event.sessions.map(session => {
      const sessionScans = session.scans.filter(scan => scan.type === "CHECKIN")
      const uniqueParticipants = new Set(sessionScans.map(scan => scan.ticket.participantId)).size
      const sessionCapacity = session.capacity || totalParticipants
      
      return {
        sessionName: session.name,
        total: sessionCapacity,
        present: uniqueParticipants,
        attendanceRate: sessionCapacity > 0 ? (uniqueParticipants / sessionCapacity) * 100 : 0
      }
    })

    // Get recent scans
    const recentScans = await db.scan.findMany({
      where: {
        ticket: {
          eventId: eventId
        }
      },
      include: {
        ticket: {
          include: {
            participant: true,
            event: true
          }
        },
        session: true
      },
      orderBy: {
        timestamp: "desc"
      },
      take: 50
    })

    const formattedRecentScans = recentScans.map(scan => ({
      id: scan.id,
      participantName: scan.ticket.participant.fullName,
      eventName: scan.ticket.event.name,
      sessionName: scan.session?.name,
      type: scan.type,
      timestamp: scan.timestamp.toISOString(),
      valid: scan.valid
    }))

    return NextResponse.json({
      totalParticipants,
      totalScans,
      checkIns,
      checkOuts,
      noShows,
      attendanceRate,
      byDivision,
      bySession,
      recentScans: formattedRecentScans
    })

  } catch (error) {
    console.error("Error generating attendance report:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}