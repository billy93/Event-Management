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
    const format = searchParams.get("format") || "csv"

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

    // Get all tickets with participant and scan data
    const tickets = await db.ticket.findMany({
      where: { eventId },
      include: {
        participant: true,
        scans: {
          include: {
            session: true,
            staff: {
              include: {
                user: true
              }
            }
          },
          orderBy: {
            timestamp: "asc"
          }
        }
      },
      orderBy: {
        issuedAt: "asc"
      }
    })

    if (format === "csv") {
      // Generate CSV
      const headers = [
        "Ticket ID",
        "Ticket Code",
        "Participant Name",
        "Email",
        "Phone",
        "Division",
        "Team",
        "Category",
        "Ticket Status",
        "Check-in Time",
        "Check-in Session",
        "Check-in Location",
        "Checked by"
      ]

      const rows = tickets.map(ticket => {
        const firstScan = ticket.scans.find(scan => scan.type === "CHECKIN")
        return [
          ticket.id,
          ticket.code,
          ticket.participant.fullName,
          ticket.participant.email || "",
          ticket.participant.phone || "",
          ticket.participant.division || "",
          ticket.participant.team || "",
          ticket.participant.category || "",
          ticket.status,
          firstScan ? new Date(firstScan.timestamp).toLocaleString() : "",
          firstScan?.session?.name || "",
          firstScan?.location || "",
          firstScan?.staff?.user?.name || ""
        ]
      })

      const csvContent = [
        headers.join(","),
        ...rows.map(row => row.map(field => `"${field}"`).join(","))
      ].join("\n")

      return new NextResponse(csvContent, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="attendance-${event.code}-${new Date().toISOString().split('T')[0]}.csv"`
        }
      })
    } else {
      // Return JSON
      return NextResponse.json({
        event,
        tickets: tickets.map(ticket => ({
          id: ticket.id,
          code: ticket.code,
          status: ticket.status,
          participant: ticket.participant,
          scans: ticket.scans
        }))
      })
    }
  } catch (error) {
    console.error("Error exporting report:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}