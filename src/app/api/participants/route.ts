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

    const participants = await db.participant.findMany({
      orderBy: {
        fullName: "asc"
      },
      include: {
        tickets: {
          include: {
            event: {
              select: {
                id: true,
                name: true,
                code: true
              }
            }
          }
        }
      }
    })

    return NextResponse.json(participants)
  } catch (error) {
    console.error("Error fetching participants:", error)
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
    const { fullName, email, phone, division, team, category } = body

    if (!fullName) {
      return NextResponse.json({ error: "Full name is required" }, { status: 400 })
    }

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

    return NextResponse.json(participant, { status: 201 })
  } catch (error) {
    console.error("Error creating participant:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}