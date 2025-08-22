import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"
import Papa from "papaparse"

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || (session.user.role !== "ADMIN" && session.user.role !== "STAFF")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get("file") as File

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    const csvText = await file.text()
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
        complete: async (results) => {
          try {
            const participants = results.data as any[]
            let imported = 0
            let errors = 0

            for (const row of participants) {
              try {
                if (!row.fullName || row.fullName.trim() === "") {
                  errors++
                  continue
                }

                await db.participant.create({
                  data: {
                    fullName: row.fullName?.trim(),
                    email: row.email?.trim() || null,
                    phone: row.phone?.trim() || null,
                    division: row.division?.trim() || null,
                    team: row.team?.trim() || null,
                    category: row.category?.trim() || null
                  }
                })
                imported++
              } catch (error) {
                console.error("Error importing participant:", error)
                errors++
              }
            }

            resolve(NextResponse.json({ 
              imported, 
              errors, 
              total: participants.length 
            }))
          } catch (error) {
            console.error("Error processing CSV:", error)
            resolve(NextResponse.json({ error: "Failed to process CSV" }, { status: 500 }))
          }
        },
        error: (error) => {
          console.error("Error parsing CSV:", error)
          resolve(NextResponse.json({ error: "Failed to parse CSV" }, { status: 400 }))
        }
      })
    })
  } catch (error) {
    console.error("Error importing participants:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}