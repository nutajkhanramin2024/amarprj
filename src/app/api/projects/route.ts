import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

// GET - Get all user's projects
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in to view projects' },
        { status: 401 }
      )
    }

    const projects = await db.project.findMany({
      where: {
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
          }
        },
        tasks: {
          select: {
            id: true,
            status: true,
          }
        },
        milestones: {
          select: {
            id: true,
            completedAt: true,
          }
        },
        _count: {
          select: {
            tasks: true,
            milestones: true,
            members: true,
          }
        }
      },
      orderBy: {
        updatedAt: 'desc'
      }
    })

    // Calculate progress for each project
    const projectsWithProgress = projects.map(project => {
      const totalTasks = project.tasks.length
      const completedTasks = project.tasks.filter(task => task.status === 'DONE').length
      const totalMilestones = project.milestones.length
      const completedMilestones = project.milestones.filter(m => m.completedAt).length
      
      const taskProgress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0
      const milestoneProgress = totalMilestones > 0 ? (completedMilestones / totalMilestones) * 100 : 0
      const overallProgress = totalTasks > 0 || totalMilestones > 0 
        ? Math.round(((completedTasks + completedMilestones) / (totalTasks + totalMilestones)) * 100)
        : 0

      return {
        ...project,
        progress: overallProgress,
        stats: {
          totalTasks,
          completedTasks,
          totalMilestones,
          completedMilestones,
          taskProgress: Math.round(taskProgress),
          milestoneProgress: Math.round(milestoneProgress)
        }
      }
    })

    return NextResponse.json({
      success: true,
      projects: projectsWithProgress
    })

  } catch (error) {
    console.error('Get projects error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch projects' },
      { status: 500 }
    )
  }
}

// POST - Create a new project
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in to create projects' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { name, description, color } = body

    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: 'Project name is required' },
        { status: 400 }
      )
    }

    const project = await db.project.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        color: color || '#3B82F6',
        ownerId: session.user.id,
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
      message: 'Project created successfully',
      project: {
        ...project,
        progress: 0,
        stats: {
          totalTasks: 0,
          completedTasks: 0,
          totalMilestones: 0,
          completedMilestones: 0,
          taskProgress: 0,
          milestoneProgress: 0
        }
      }
    }, { status: 201 })

  } catch (error) {
    console.error('Create project error:', error)
    return NextResponse.json(
      { error: 'Failed to create project' },
      { status: 500 }
    )
  }
}