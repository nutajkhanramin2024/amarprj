import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

type Params = {
  params: Promise<{
    id: string
  }>
}

const inviteMemberSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['ADMIN', 'MEMBER'], {
    errorMap: () => ({ message: 'Role must be either ADMIN or MEMBER' })
  })
})

// GET - List project members
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in' },
        { status: 401 }
      )
    }

    // Check if user has access to project
    const project = await db.project.findFirst({
      where: {
        id: id,
        OR: [
          { ownerId: session.user.id },
          {
            members: {
              some: {
                userId: session.user.id
              }
            }
          }
        ]
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatar: true,
              }
            }
          },
          orderBy: {
            joinedAt: 'asc'
          }
        }
      }
    })

    if (!project) {
      return NextResponse.json(
        { error: 'Project not found or access denied' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      members: {
        owner: project.owner,
        members: project.members
      }
    })

  } catch (error) {
    console.error('Get project members error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch project members' },
      { status: 500 }
    )
  }
}

// POST - Invite member to project
export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in to invite members' },
        { status: 401 }
      )
    }

    // Check if user has permission to invite (owner or admin)
    const project = await db.project.findFirst({
      where: {
        id: id,
        OR: [
          { ownerId: session.user.id },
          {
            members: {
              some: {
                userId: session.user.id,
                role: 'ADMIN'
              }
            }
          }
        ]
      }
    })

    if (!project) {
      return NextResponse.json(
        { error: 'Project not found or insufficient permissions' },
        { status: 404 }
      )
    }

    const body = await request.json()
    const validatedData = inviteMemberSchema.parse(body)

    // Check if user exists
    const userToInvite = await db.user.findUnique({
      where: { email: validatedData.email }
    })

    if (!userToInvite) {
      return NextResponse.json(
        { error: 'User with this email does not exist in our system' },
        { status: 404 }
      )
    }

    // Check if user is the project owner
    if (userToInvite.id === project.ownerId) {
      return NextResponse.json(
        { error: 'Cannot invite the project owner' },
        { status: 400 }
      )
    }

    // Check if user is already a member
    const existingMember = await db.projectMember.findFirst({
      where: {
        projectId: id,
        userId: userToInvite.id
      }
    })

    if (existingMember) {
      return NextResponse.json(
        { error: 'User is already a member of this project' },
        { status: 400 }
      )
    }

    // Add user to project
    const newMember = await db.projectMember.create({
      data: {
        projectId: id,
        userId: userToInvite.id,
        role: validatedData.role
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          }
        },
        project: {
          select: {
            id: true,
            name: true,
          }
        }
      }
    })

    return NextResponse.json({
      success: true,
      message: `Successfully invited ${userToInvite.name || userToInvite.email} to the project`,
      member: newMember
    }, { status: 201 })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Invite member error:', error)
    return NextResponse.json(
      { error: 'Failed to invite member' },
      { status: 500 }
    )
  }
}