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

    const body = await request.json()
    const { fullName, email, phone, division, team, category } = body

    if (!fullName) {
      return NextResponse.json({ error: "Full name is required" }, { status: 400 })
    }

    // Check if event exists
    const event = await db.event.findUnique({
      where: { id: params.id }
    })

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    // Create participant
    const participant = await db.participant.create({
      data: {
        fullName,
        email,
        phone,
        division,
        team,
        category
      }
    })

    // Create ticket for participant
    const ticket = await db.ticket.create({
      data: {
        eventId: params.id,
        participantId: participant.id,
        code: `TICKET-${participant.id.slice(-6).toUpperCase()}`
      }
    })

    return NextResponse.json({ participant, ticket }, { status: 201 })
  } catch (error) {
    console.error("Error adding participant:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}