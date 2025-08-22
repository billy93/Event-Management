import { PrismaClient } from '@prisma/client'
import { Role } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Create users
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@asc.com',
      name: 'Admin User',
      role: Role.ADMIN,
    },
  })

  const staffUser = await prisma.user.create({
    data: {
      email: 'staff@asc.com',
      name: 'Staff User',
      role: Role.STAFF,
    },
  })

  const viewerUser = await prisma.user.create({
    data: {
      email: 'viewer@asc.com',
      name: 'Viewer User',
      role: Role.VIEWER,
    },
  })

  console.log('Users created:', { adminUser, staffUser, viewerUser })

  // Create event
  const event = await prisma.event.create({
    data: {
      code: 'ASC2025',
      name: 'ASC Sport Event 2025',
      description: 'Annual ATI Sport Club Event 2025',
      startsAt: new Date('2025-01-15T08:00:00'),
      endsAt: new Date('2025-01-15T18:00:00'),
      venue: 'Main Stadium',
      isActive: true,
    },
  })

  console.log('Event created:', event)

  // Create sessions
  const sessions = await Promise.all([
    prisma.session.create({
      data: {
        eventId: event.id,
        name: 'Futsal',
        startsAt: new Date('2025-01-15T09:00:00'),
        endsAt: new Date('2025-01-15T11:00:00'),
        location: 'Futsal Court A',
        capacity: 50,
      },
    }),
    prisma.session.create({
      data: {
        eventId: event.id,
        name: 'Badminton',
        startsAt: new Date('2025-01-15T09:00:00'),
        endsAt: new Date('2025-01-15T11:00:00'),
        location: 'Badminton Court 1',
        capacity: 30,
      },
    }),
    prisma.session.create({
      data: {
        eventId: event.id,
        name: 'Basketball',
        startsAt: new Date('2025-01-15T13:00:00'),
        endsAt: new Date('2025-01-15T15:00:00'),
        location: 'Basketball Court',
        capacity: 40,
      },
    }),
  ])

  console.log('Sessions created:', sessions)

  // Create participants
  const participants = await Promise.all([
    prisma.participant.create({
      data: {
        fullName: 'John Doe',
        email: 'john.doe@example.com',
        phone: '+6281234567890',
        division: 'IT Department',
        team: 'Futsal Team A',
        category: 'Peserta',
      },
    }),
    prisma.participant.create({
      data: {
        fullName: 'Jane Smith',
        email: 'jane.smith@example.com',
        phone: '+6281234567891',
        division: 'HR Department',
        team: 'Badminton Team A',
        category: 'Peserta',
      },
    }),
    prisma.participant.create({
      data: {
        fullName: 'Mike Johnson',
        email: 'mike.johnson@example.com',
        phone: '+6281234567892',
        division: 'Finance Department',
        team: 'Basketball Team A',
        category: 'Peserta',
      },
    }),
    prisma.participant.create({
      data: {
        fullName: 'Sarah Wilson',
        email: 'sarah.wilson@example.com',
        phone: '+6281234567893',
        division: 'Marketing Department',
        team: 'Futsal Team B',
        category: 'Peserta',
      },
    }),
    prisma.participant.create({
      data: {
        fullName: 'David Brown',
        email: 'david.brown@example.com',
        phone: '+6281234567894',
        division: 'Operations Department',
        team: 'Badminton Team B',
        category: 'Official',
      },
    }),
  ])

  console.log('Participants created:', participants)

  // Create tickets
  const tickets = await Promise.all(
    participants.map((participant) =>
      prisma.ticket.create({
        data: {
          eventId: event.id,
          participantId: participant.id,
          code: `TICKET-${participant.id.slice(-6).toUpperCase()}`,
          status: 'ISSUED',
        },
      })
    )
  )

  console.log('Tickets created:', tickets)

  // Create staff assignments
  const staff = await Promise.all([
    prisma.staff.create({
      data: {
        userId: staffUser.id,
        eventId: event.id,
        position: 'Gate Officer',
      },
    }),
  ])

  console.log('Staff assignments created:', staff)

  // Create device
  const device = await prisma.device.create({
    data: {
      name: 'Scanner Device 1',
      type: 'mobile',
      assignedTo: staffUser.id,
      active: true,
    },
  })

  console.log('Device created:', device)

  console.log('Database seeded successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })