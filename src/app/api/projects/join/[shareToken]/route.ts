import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

type Params = {
  params: Promise<{
    shareToken: string
  }>
}

// GET - Get project info from share token
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { shareToken } = await params
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in to join projects' },
        { status: 401 }
      )
    }

    const project = await db.project.findUnique({
      where: {
        shareToken: shareToken
      },
      select: {
        id: true,
        name: true,
        description: true,
        color: true,
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          }
        },
        _count: {
          select: {
            members: true,
            tasks: true,
            milestones: true,
          }
        },
        members: {
          where: {
            userId: session.user.id
          },
          select: {
            id: true,
            role: true
          }
        }
      }
    })

    if (!project) {
      return NextResponse.json(
        { error: 'Invalid or expired share link' },
        { status: 404 }
      )
    }

    const isAlreadyMember = project.members.length > 0
    const isOwner = project.owner.id === session.user.id

    return NextResponse.json({
      success: true,
      project: {
        ...project,
        isAlreadyMember,
        isOwner,
        userRole: isOwner ? 'OWNER' : (isAlreadyMember ? project.members[0].role : null)
      }
    })

  } catch (error) {
    console.error('Get project from share token error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch project information' },
      { status: 500 }
    )
  }
}

// POST - Join project via share token
export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { shareToken } = await params
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in to join projects' },
        { status: 401 }
      )
    }

    const project = await db.project.findUnique({
      where: {
        shareToken: shareToken
      },
      select: {
        id: true,
        name: true,
        ownerId: true,
        members: {
          where: {
            userId: session.user.id
          }
        }
      }
    })

    if (!project) {
      return NextResponse.json(
        { error: 'Invalid or expired share link' },
        { status: 404 }
      )
    }

    // Check if user is already a member
    if (project.members.length > 0) {
      return NextResponse.json(
        { error: 'You are already a member of this project' },
        { status: 400 }
      )
    }

    // Check if user is the owner
    if (project.ownerId === session.user.id) {
      return NextResponse.json(
        { error: 'You cannot join your own project' },
        { status: 400 }
      )
    }

    // Add user to project
    const projectMember = await db.projectMember.create({
      data: {
        projectId: project.id,
        userId: session.user.id,
        role: 'MEMBER'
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
      message: `Successfully joined ${project.name}!`,
      projectMember,
      projectId: project.id
    }, { status: 201 })

  } catch (error) {
    console.error('Join project error:', error)
    return NextResponse.json(
      { error: 'Failed to join project' },
      { status: 500 }
    )
  }
}