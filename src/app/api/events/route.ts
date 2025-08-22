import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const events = await db.event.findMany({
      orderBy: {
        startsAt: "desc"
      },
      include: {
        _count: {
          select: {
            sessions: true,
            tickets: true
          }
        }
      }
    })

    return NextResponse.json(events)
  } catch (error) {
    console.error("Error fetching events:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { name, code, description, startsAt, endsAt, venue } = body

    if (!name || !code || !startsAt || !endsAt) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const event = await db.event.create({
      data: {
        name,
        code,
        description,
        startsAt: new Date(startsAt),
        endsAt: new Date(endsAt),
        venue
      }
    })

    return NextResponse.json(event, { status: 201 })
  } catch (error) {
    console.error("Error creating event:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}