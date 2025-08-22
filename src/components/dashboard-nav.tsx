"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useSession, signOut } from "next-auth/react"

interface DashboardNavProps {
  role?: string
}

export function DashboardNav({ role }: DashboardNavProps) {
  const pathname = usePathname()
  
  const navItems = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/dashboard/events", label: "Events" },
    { href: "/dashboard/participants", label: "Participants" },
    { href: "/dashboard/tickets", label: "Tickets" },
    { href: "/dashboard/scanner", label: "Scanner" },
    { href: "/dashboard/reports", label: "Reports" },
  ]

  return (
    <nav className="bg-white border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center">
          <div className="flex space-x-8">
            {navItems.map((item) => {
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`border-b-2 py-4 px-1 text-sm font-medium ${
                    isActive
                      ? "border-blue-500 text-blue-600"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </div>
          
          {role && (
            <div className="flex items-center space-x-4">
              <Badge variant="secondary">{role}</Badge>
              <Button variant="outline" onClick={() => signOut()}>
                Sign Out
              </Button>
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}