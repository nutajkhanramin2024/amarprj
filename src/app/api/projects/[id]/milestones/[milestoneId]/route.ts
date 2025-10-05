import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

type Params = {
  params: Promise<{
    id: string
    milestoneId: string
  }>
}

const updateMilestoneSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title is too long').optional(),
  description: z.string().optional(),
  dueDate: z.string().optional(),
  color: z.string().optional(),
  status: z.enum(['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
})

async function checkMilestoneAccess(projectId: string, milestoneId: string, userId: string) {
  const milestone = await db.milestone.findFirst({
    where: {
      id: milestoneId,
      projectId,
      project: {
        OR: [
          { ownerId: userId },
          {
            members: {
              some: {
                userId
              }
            }
          }
        ]
      }
    },
    include: {
      project: {
        select: {
          ownerId: true,
          members: {
            where: { userId },
            select: { role: true }
          }
        }
      }
    }
  })

  return milestone
}

// GET - Get specific milestone
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { id, milestoneId } = await params
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in' },
        { status: 401 }
      )
    }

    const milestone = await checkMilestoneAccess(id, milestoneId, session.user.id)

    if (!milestone) {
      return NextResponse.json(
        { error: 'Milestone not found or access denied' },
        { status: 404 }
      )
    }

    const fullMilestone = await db.milestone.findUnique({
      where: { id: milestoneId },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          }
        },
        tasks: {
          select: {
            id: true,
            title: true,
            status: true,
            priority: true,
            assignedTo: {
              select: {
                id: true,
                name: true,
                avatar: true,
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        },
        _count: {
          select: {
            tasks: true
          }
        }
      }
    })

    return NextResponse.json({ success: true, milestone: fullMilestone })

  } catch (error) {
    console.error('Get milestone error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch milestone' },
      { status: 500 }
    )
  }
}

// PUT - Update milestone
export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const { id, milestoneId } = await params
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in' },
        { status: 401 }
      )
    }

    const milestone = await checkMilestoneAccess(id, milestoneId, session.user.id)

    if (!milestone) {
      return NextResponse.json(
        { error: 'Milestone not found or access denied' },
        { status: 404 }
      )
    }

    const body = await request.json()
    const validatedData = updateMilestoneSchema.parse(body)

    // Check if user can modify this milestone (owner, admin, or milestone creator)
    const isOwner = milestone.project.ownerId === session.user.id
    const isAdmin = milestone.project.members.some(m => m.role === 'ADMIN')
    const isCreator = milestone.createdById === session.user.id

    if (!isOwner && !isAdmin && !isCreator) {
      return NextResponse.json(
        { error: 'You do not have permission to modify this milestone' },
        { status: 403 }
      )
    }

    const updatedMilestone = await db.milestone.update({
      where: { id: milestoneId },
      data: {
        ...(validatedData.title && { title: validatedData.title }),
        ...(validatedData.description !== undefined && { description: validatedData.description }),
        ...(validatedData.dueDate !== undefined && { 
          dueDate: validatedData.dueDate ? new Date(validatedData.dueDate) : null 
        }),
        ...(validatedData.color && { color: validatedData.color }),
        ...(validatedData.status && { status: validatedData.status }),
        updatedAt: new Date(),
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          }
        },
        _count: {
          select: {
            tasks: true
          }
        }
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Milestone updated successfully',
      milestone: updatedMilestone
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Update milestone error:', error)
    return NextResponse.json(
      { error: 'Failed to update milestone' },
      { status: 500 }
    )
  }
}

// DELETE - Delete milestone
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { id, milestoneId } = await params
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in' },
        { status: 401 }
      )
    }

    const milestone = await checkMilestoneAccess(id, milestoneId, session.user.id)

    if (!milestone) {
      return NextResponse.json(
        { error: 'Milestone not found or access denied' },
        { status: 404 }
      )
    }

    // Check if user can delete this milestone (owner, admin, or milestone creator)
    const isOwner = milestone.project.ownerId === session.user.id
    const isAdmin = milestone.project.members.some(m => m.role === 'ADMIN')
    const isCreator = milestone.createdById === session.user.id

    if (!isOwner && !isAdmin && !isCreator) {
      return NextResponse.json(
        { error: 'You do not have permission to delete this milestone' },
        { status: 403 }
      )
    }

    // Check if milestone has associated tasks
    const taskCount = await db.task.count({
      where: { milestoneId: milestoneId }
    })

    if (taskCount > 0) {
      return NextResponse.json(
        { error: 'Cannot delete milestone with associated tasks. Please reassign or delete the tasks first.' },
        { status: 400 }
      )
    }

    await db.milestone.delete({
      where: { id: milestoneId }
    })

    return NextResponse.json({
      success: true,
      message: 'Milestone deleted successfully'
    })

  } catch (error) {
    console.error('Delete milestone error:', error)
    return NextResponse.json(
      { error: 'Failed to delete milestone' },
      { status: 500 }
    )
  }
}