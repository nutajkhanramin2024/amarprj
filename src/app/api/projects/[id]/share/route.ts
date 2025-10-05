import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

type Params = {
  params: Promise<{
    id: string
  }>
}

// GET - Get project share link
export async function GET(request: NextRequest, { params }: Params) {
  const { id } = await params
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in to access project sharing' },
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
                userId: session.user.id,
                role: {
                  in: ['ADMIN', 'OWNER']
                }
              }
            }
          }
        ]
      },
      select: {
        id: true,
        name: true,
        shareToken: true,
      }
    })

    if (!project) {
      return NextResponse.json(
        { error: 'Project not found or insufficient permissions' },
        { status: 404 }
      )
    }

    const shareUrl = `${process.env.NEXTAUTH_URL}/projects/join/${project.shareToken}`

    return NextResponse.json({
      success: true,
      shareUrl,
      shareToken: project.shareToken
    })

  } catch (error) {
    console.error('Get share link error:', error)
    return NextResponse.json(
      { error: 'Failed to get share link' },
      { status: 500 }
    )
  }
}

// POST - Regenerate share token
export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in to regenerate share link' },
        { status: 401 }
      )
    }

    // Only project owner or admin can regenerate share token
    const project = await db.project.findFirst({
      where: {
        id: id,
        OR: [
          { ownerId: session.user.id },
          {
            members: {
              some: {
                userId: session.user.id,
                role: {
                  in: ['ADMIN', 'OWNER']
                }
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

    // Generate new share token
    const { randomBytes } = await import('crypto')
    const newShareToken = randomBytes(16).toString('hex')

    const updatedProject = await db.project.update({
      where: { id: id },
      data: {
        shareToken: newShareToken
      },
      select: {
        id: true,
        name: true,
        shareToken: true,
      }
    })

    const shareUrl = `${process.env.NEXTAUTH_URL}/projects/join/${updatedProject.shareToken}`

    return NextResponse.json({
      success: true,
      message: 'Share link regenerated successfully',
      shareUrl,
      shareToken: updatedProject.shareToken
    })

  } catch (error) {
    console.error('Regenerate share link error:', error)
    return NextResponse.json(
      { error: 'Failed to regenerate share link' },
      { status: 500 }
    )
  }
}