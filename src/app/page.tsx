"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CalendarDays, Users, QrCode, BarChart3 } from "lucide-react"
import Link from "next/link"

export default function Home() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (session) {
      router.push("/dashboard")
    }
  }, [session, router])

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (session) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">ASC Event Attendance</h1>
              <p className="text-gray-600">ATI Sport Club Event Management System</p>
            </div>
            <Link href="/auth/signin">
              <Button>Sign In</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Event Attendance Made Simple
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Streamline your event management with fast QR code scanning, real-time attendance tracking, 
            and comprehensive reporting for ATI Sport Club events.
          </p>
          <div className="mt-8">
            <Link href="/auth/signin">
              <Button size="lg" className="text-lg px-8 py-3">
                Get Started
              </Button>
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <Card className="text-center">
            <CardHeader>
              <CalendarDays className="h-12 w-12 text-blue-600 mx-auto mb-4" />
              <CardTitle>Event Management</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Create and manage events with multiple sessions and venues. 
                Track everything in one place.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Users className="h-12 w-12 text-green-600 mx-auto mb-4" />
              <CardTitle>Participant Management</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Import participants via CSV, manage tickets, and track attendance 
                across different events and sessions.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <QrCode className="h-12 w-12 text-purple-600 mx-auto mb-4" />
              <CardTitle>QR Code Scanning</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Fast and reliable QR code scanning with offline support. 
                Check-in participants in under 2 seconds.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <BarChart3 className="h-12 w-12 text-orange-600 mx-auto mb-4" />
              <CardTitle>Real-time Reports</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Generate comprehensive attendance reports and export data 
                for documentation and HR purposes.
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        {/* Demo Info */}
        <div className="mt-16 text-center">
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle>Demo Credentials</CardTitle>
              <CardDescription>Try the system with these demo accounts</CardDescription>
            </CardHeader>
            <CardContent className="text-left">
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                  <div>
                    <strong>Admin:</strong> admin@asc.com
                  </div>
                  <div className="text-sm text-gray-600">password123</div>
                </div>
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                  <div>
                    <strong>Staff:</strong> staff@asc.com
                  </div>
                  <div className="text-sm text-gray-600">password123</div>
                </div>
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                  <div>
                    <strong>Viewer:</strong> viewer@asc.com
                  </div>
                  <div className="text-sm text-gray-600">password123</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}