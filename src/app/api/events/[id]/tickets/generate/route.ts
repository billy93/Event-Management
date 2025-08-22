import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check if event exists
    const event = await db.event.findUnique({
      where: { id: params.id },
      include: {
        tickets: true
      }
    })

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    // Check if tickets already exist
    if (event.tickets.length > 0) {
      return NextResponse.json({ error: "Tickets already generated for this event" }, { status: 400 })
    }

    // Get all participants for this event
    const participants = await db.participant.findMany()

    // Generate tickets for all participants
    const tickets = await Promise.all(
      participants.map((participant) =>
        db.ticket.create({
          data: {
            eventId: params.id,
            participantId: participant.id,
            code: `TICKET-${participant.id.slice(-6).toUpperCase()}`
          }
        })
      )
    )

    return NextResponse.json({
      message: `Generated ${tickets.length} tickets`,
      tickets: tickets.length
    })
  } catch (error) {
    console.error("Error generating tickets:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}