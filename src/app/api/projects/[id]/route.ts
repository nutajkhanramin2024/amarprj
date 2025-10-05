import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

type Params = {
  params: Promise<{
    id: string
  }>
}

// GET - Get single project with full details
export async function GET(request: NextRequest, { params }: Params) {
  const { id } = await params
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in to view projects' },
        { status: 401 }
      )
    }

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
        },
        tasks: {
          include: {
            assignedTo: {
              select: {
                id: true,
                name: true,
                email: true,
                avatar: true,
              }
            },
            createdBy: {
              select: {
                id: true,
                name: true,
                email: true,
                avatar: true,
              }
            },
            milestone: {
              select: {
                id: true,
                name: true,
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          }
        },
        milestones: {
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
          },
          orderBy: {
            dueDate: 'asc'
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

    // Calculate project statistics
    const totalTasks = project.tasks.length
    const completedTasks = project.tasks.filter(task => task.status === 'DONE').length
    const inProgressTasks = project.tasks.filter(task => task.status === 'IN_PROGRESS').length
    const todoTasks = project.tasks.filter(task => task.status === 'TODO').length
    const reviewTasks = project.tasks.filter(task => task.status === 'IN_REVIEW').length
    
    const totalMilestones = project.milestones.length
    const completedMilestones = project.milestones.filter(m => m.completedAt).length
    
    const overallProgress = totalTasks > 0 || totalMilestones > 0 
      ? Math.round(((completedTasks + completedMilestones) / (totalTasks + totalMilestones)) * 100)
      : 0

    // Check user's role in project
    const userRole = project.ownerId === session.user.id 
      ? 'OWNER' 
      : project.members.find(m => m.userId === session.user.id)?.role || 'VIEWER'

    const projectWithStats = {
      ...project,
      progress: overallProgress,
      userRole,
      stats: {
        totalTasks,
        completedTasks,
        inProgressTasks,
        todoTasks,
        reviewTasks,
        totalMilestones,
        completedMilestones,
        taskProgress: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
        milestoneProgress: totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0
      }
    }

    return NextResponse.json({
      success: true,
      project: projectWithStats
    })

  } catch (error) {
    console.error('Get project error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch project' },
      { status: 500 }
    )
  }
}

// PUT - Update project
export async function PUT(request: NextRequest, { params }: Params) {
  const { id } = await params
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in to update projects' },
        { status: 401 }
      )
    }

    // Check if user has permission to update project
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

    const body = await request.json()
    const { name, description, color, isPublic, allowComments } = body

    // Only validate name if it's being updated
    if (name !== undefined && (!name || !name.trim())) {
      return NextResponse.json(
        { error: 'Project name is required' },
        { status: 400 }
      )
    }

    // Build update object with only provided fields
    const updateData: any = {}
    
    if (name !== undefined) {
      updateData.name = name.trim()
    }
    
    if (description !== undefined) {
      updateData.description = description?.trim() || null
    }
    
    if (color !== undefined) {
      updateData.color = color
    }
    
    if (typeof isPublic === 'boolean') {
      updateData.isPublic = isPublic
    }
    
    if (typeof allowComments === 'boolean') {
      updateData.allowComments = allowComments
    }

    const updatedProject = await db.project.update({
      where: { id: id },
      data: updateData,
      include: {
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
            tasks: true,
            milestones: true,
            members: true,
          }
        }
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Project updated successfully',
      project: updatedProject
    })

  } catch (error) {
    console.error('Update project error:', error)
    return NextResponse.json(
      { error: 'Failed to update project' },
      { status: 500 }
    )
  }
}

// DELETE - Delete project
export async function DELETE(request: NextRequest, { params }: Params) {
  const { id } = await params
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in to delete projects' },
        { status: 401 }
      )
    }

    // Only project owner can delete project
    const project = await db.project.findFirst({
      where: {
        id: id,
        ownerId: session.user.id
      }
    })

    if (!project) {
      return NextResponse.json(
        { error: 'Project not found or you are not the owner' },
        { status: 404 }
      )
    }

    await db.project.delete({
      where: { id: id }
    })

    return NextResponse.json({
      success: true,
      message: 'Project deleted successfully'
    })

  } catch (error) {
    console.error('Delete project error:', error)
    return NextResponse.json(
      { error: 'Failed to delete project' },
      { status: 500 }
    )
  }
}