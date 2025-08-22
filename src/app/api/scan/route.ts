import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || (session.user.role !== "ADMIN" && session.user.role !== "STAFF")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { ticketCode, sessionId, type = "CHECKIN", source = "QR", deviceId, location } = body

    console.log("[SCAN API] Request received:", {
      ticketCode,
      sessionId,
      sessionIdType: typeof sessionId,
      type,
      source,
      deviceId,
      location,
      userRole: session.user.role,
      userId: session.user.id
    })

    if (!ticketCode) {
      return NextResponse.json({ error: "Ticket code is required" }, { status: 400 })
    }

    // Find the ticket
    console.log("[SCAN API] Looking for ticket with code:", ticketCode)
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
      console.log("[SCAN API] Ticket not found:", ticketCode)
      return NextResponse.json({ 
        success: false, 
        message: "Ticket not found",
        reason: "TICKET_NOT_FOUND"
      }, { status: 404 })
    }

    console.log("[SCAN API] Ticket found:", {
      id: ticket.id,
      code: ticket.code,
      status: ticket.status,
      participantName: ticket.participant?.fullName,
      eventTitle: ticket.event?.code
    })

    if (ticket.status !== "ISSUED") {
      return NextResponse.json({ 
        success: false, 
        message: `Ticket is ${ticket.status.toLowerCase()}`,
        reason: "TICKET_NOT_VALID"
      }, { status: 400 })
    }

    // Check if session exists if provided
    if (sessionId) {
      console.log("[SCAN API] Checking session with ID:", sessionId, "(type:", typeof sessionId, ")")
      
      const sessionRecord = await db.session.findUnique({
        where: { id: sessionId }
      })

      console.log("[SCAN API] Session lookup result:", sessionRecord ? "Found" : "Not found")
      if (sessionRecord) {
        console.log("[SCAN API] Session details:", {
          id: sessionRecord.id,
          title: sessionRecord.name,
          startsAt: sessionRecord.startsAt,
          endsAt: sessionRecord.endsAt
        })
      }

      if (!sessionRecord) {
        console.log("[SCAN API] Session not found in database. Available sessions:")
        const allSessions = await db.session.findMany({
          select: { id: true, name: true, startsAt: true, endsAt: true }
        })
        console.log("[SCAN API] All sessions:", allSessions)
        
        return NextResponse.json({ 
          success: false, 
          message: "Session not found",
          reason: "SESSION_NOT_FOUND",
          debug: {
            requestedSessionId: sessionId,
            sessionIdType: typeof sessionId,
            availableSessions: allSessions.map(s => ({ id: s.id, title: s.name }))
          }
        }, { status: 404 })
      }

      // Check if session is within valid time window
      const now = new Date()
      if (now < sessionRecord.startsAt || now > sessionRecord.endsAt) {
        console.log("[SCAN API] Session time validation failed:", {
          now: now.toISOString(),
          sessionStart: sessionRecord.startsAt.toISOString(),
          sessionEnd: sessionRecord.endsAt.toISOString()
        })
        return NextResponse.json({ 
          success: false, 
          message: "Session is not active",
          reason: "SESSION_NOT_ACTIVE",
          debug: {
            currentTime: now.toISOString(),
            sessionStart: sessionRecord.startsAt.toISOString(),
            sessionEnd: sessionRecord.endsAt.toISOString()
          }
        }, { status: 400 })
      }
      
      console.log("[SCAN API] Session time validation passed")
    }

    // Check for duplicate scan (same ticket, same session, same type)
    const existingScan = await db.scan.findFirst({
      where: {
        ticketId: ticket.id,
        sessionId: sessionId || null,
        type: type
      }
    })

    if (existingScan) {
      return NextResponse.json({ 
        success: false, 
        message: "Ticket already scanned for this session",
        reason: "DUPLICATE_SCAN"
      }, { status: 400 })
    }

    // Find staff record for the current user
    console.log("[SCAN API] Looking for staff record for user:", session.user.id)
    const staff = await db.staff.findUnique({
      where: {
        userId: session.user.id
      }
    })

    console.log("[SCAN API] Staff lookup result:", staff ? `Found (ID: ${staff.id})` : "Not found")

    // Create the scan record
    console.log("[SCAN API] Creating scan record with data:", {
      ticketId: ticket.id,
      sessionId: sessionId || null,
      type,
      source,
      deviceId,
      staffUserId: staff?.id || null,
      location
    })
    
    const scan = await db.scan.create({
      data: {
        ticketId: ticket.id,
        sessionId: sessionId || null,
        type,
        source,
        deviceId,
        staffUserId: staff?.id || null,
        location,
        valid: true
      },
      include: {
        ticket: {
          include: {
            participant: true,
            event: true
          }
        },
        session: true
      }
    })

    console.log("[SCAN API] Scan record created successfully:", {
      scanId: scan.id,
      timestamp: scan.timestamp,
      ticketCode: scan.ticket.code,
      sessionTitle: scan.session?.name || 'No session'
    })

    // Update ticket status to USED if it's a check-in
    if (type === "CHECKIN") {
      console.log("[SCAN API] Updating ticket status to USED")
      await db.ticket.update({
        where: { id: ticket.id },
        data: { status: "USED" }
      })
    }

    console.log("[SCAN API] Scan process completed successfully")
    return NextResponse.json({
      success: true,
      message: "Check-in successful",
      scan: {
        id: scan.id,
        timestamp: scan.timestamp,
        type: scan.type,
        ticket: scan.ticket,
        session: scan.session
      }
    })

  } catch (error) {
    console.error("Error processing scan:", error)
    return NextResponse.json({ 
      success: false, 
      message: "Internal Server Error",
      reason: "INTERNAL_ERROR"
    }, { status: 500 })
  }
}