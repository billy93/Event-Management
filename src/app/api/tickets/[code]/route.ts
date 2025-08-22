import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"
import QRCode from "qrcode"

export async function GET(
  request: NextRequest,
  { params }: { params: { code: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const ticket = await db.ticket.findUnique({
      where: { code: params.code },
      include: {
        event: true,
        participant: true
      }
    })

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 })
    }

    // Generate QR code
    const qrCodeData = JSON.stringify({
      ticketId: ticket.id,
      code: ticket.code,
      eventId: ticket.eventId,
      participantName: ticket.participant.fullName,
      eventName: ticket.event.name
    })

    const qrCode = await QRCode.toDataURL(qrCodeData, {
      width: 300,
      margin: 2,
      color: {
        dark: "#000000",
        light: "#FFFFFF"
      }
    })

    return NextResponse.json({
      qrCode,
      ticket: {
        id: ticket.id,
        code: ticket.code,
        status: ticket.status,
        event: ticket.event,
        participant: ticket.participant
      }
    })
  } catch (error) {
    console.error("Error generating QR code:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}