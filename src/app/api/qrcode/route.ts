import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"
import QRCode from "qrcode"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const ticketCode = searchParams.get("code")
    const dynamic = searchParams.get("dynamic") === "true"

    if (!ticketCode) {
      return NextResponse.json({ error: "Ticket code is required" }, { status: 400 })
    }

    const ticket = await db.ticket.findUnique({
      where: {
        code: ticketCode
      },
      include: {
        participant: true,
        event: true
      }
    })

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 })
    }

    if (ticket.status !== "ISSUED") {
      return NextResponse.json({ error: "Ticket is not valid" }, { status: 400 })
    }

    let qrData: string

    if (dynamic && ticket.dynamicKey) {
      // Create dynamic QR with timestamp for rotation
      const timestamp = Date.now()
      const expiry = timestamp + (60 * 1000) // 1 minute expiry
      qrData = JSON.stringify({
        ticketId: ticket.id,
        timestamp,
        expiry,
        key: ticket.dynamicKey
      })
    } else {
      // Static QR
      qrData = ticket.code
    }

    // Generate QR code as data URL
    const qrCodeDataURL = await QRCode.toDataURL(qrData, {
      width: 300,
      margin: 2,
      color: {
        dark: "#000000",
        light: "#FFFFFF"
      }
    })

    return NextResponse.json({
      qrCode: qrCodeDataURL,
      ticket: {
        id: ticket.id,
        code: ticket.code,
        participant: ticket.participant,
        event: ticket.event,
        status: ticket.status
      }
    })
  } catch (error) {
    console.error("Error generating QR code:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}