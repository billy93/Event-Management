import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"
import QRCode from "qrcode"
import crypto from "crypto"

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

    const tickets = await db.ticket.findMany({
      where: {
        eventId
      },
      include: {
        participant: true,
        event: true
      },
      orderBy: {
        issuedAt: "desc"
      }
    })

    return NextResponse.json(tickets)
  } catch (error) {
    console.error("Error fetching tickets:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || (session.user.role !== "ADMIN" && session.user.role !== "STAFF")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { eventId, participantIds } = body

    if (!eventId || !participantIds || !Array.isArray(participantIds)) {
      return NextResponse.json({ error: "Event ID and participant IDs are required" }, { status: 400 })
    }

    const createdTickets = []
    
    for (const participantId of participantIds) {
      // Check if ticket already exists for this participant and event
      const existingTicket = await db.ticket.findFirst({
        where: {
          eventId,
          participantId
        }
      })

      if (existingTicket) {
        continue
      }

      // Generate unique ticket code
      const ticketCode = `TICKET-${crypto.randomBytes(3).toString("hex").toUpperCase()}`
      
      // Generate dynamic key for rotating QR
      const dynamicKey = crypto.randomBytes(16).toString("hex")

      const ticket = await db.ticket.create({
        data: {
          eventId,
          participantId,
          code: ticketCode,
          dynamicKey,
          status: "ISSUED"
        },
        include: {
          participant: true,
          event: true
        }
      })

      createdTickets.push(ticket)
    }

    return NextResponse.json({ 
      message: `Created ${createdTickets.length} tickets`,
      tickets: createdTickets 
    }, { status: 201 })
  } catch (error) {
    console.error("Error creating tickets:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}