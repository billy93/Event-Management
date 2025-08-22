import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"
import Papa from "papaparse"

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get("file") as File

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    // Check if event exists
    const event = await db.event.findUnique({
      where: { id: params.id }
    })

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    // Parse CSV file
    const csvText = await file.text()
    const results = Papa.parse(csvText, {
      header: true,
      skipEmptyLines: true
    })

    const participants = results.data as any[]
    const createdParticipants = []
    const createdTickets = []

    for (const row of participants) {
      try {
        // Create participant
        const participant = await db.participant.create({
          data: {
            fullName: row.fullName || row.name || "",
            email: row.email || "",
            phone: row.phone || "",
            division: row.division || "",
            team: row.team || "",
            category: row.category || "Peserta"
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

        createdParticipants.push(participant)
        createdTickets.push(ticket)
      } catch (error) {
        console.error("Error creating participant:", error)
      }
    }

    return NextResponse.json({
      message: `Imported ${createdParticipants.length} participants`,
      participants: createdParticipants.length,
      tickets: createdTickets.length
    })
  } catch (error) {
    console.error("Error importing participants:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}