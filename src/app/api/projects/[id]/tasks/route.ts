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

const taskSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title is too long'),
  description: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']).optional(),
  assignedToId: z.string().optional(),
  dueDate: z.string().optional(),
  tags: z.array(z.string()).optional(),
})

// GET - List project tasks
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

    const projectId = id

    // Check if user has access to project
    const projectAccess = await db.project.findFirst({
      where: {
        id: projectId,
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
      }
    })

    if (!projectAccess) {
      return NextResponse.json(
        { error: 'Project not found or access denied' },
        { status: 404 }
      )
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const priority = searchParams.get('priority')
    const assignedTo = searchParams.get('assignedTo')

    const tasks = await db.task.findMany({
      where: {
        projectId,
        ...(status && { status: status as any }),
        ...(priority && { priority: priority as any }),
        ...(assignedTo && { assignedToId: assignedTo }),
      },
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
        }
      },
      orderBy: [
        { priority: 'desc' },
        { createdAt: 'desc' }
      ]
    })

    // Parse tags from JSON for each task
    const tasksWithParsedTags = tasks.map(task => ({
      ...task,
      tags: task.tags ? JSON.parse(task.tags) : []
    }))

    return NextResponse.json({ success: true, tasks: tasksWithParsedTags })

  } catch (error) {
    console.error('Get tasks error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch tasks' },
      { status: 500 }
    )
  }
}

// POST - Create new task
export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in' },
        { status: 401 }
      )
    }

    const projectId = id

    // Check if user has access to project and can create tasks
    const projectAccess = await db.project.findFirst({
      where: {
        id: projectId,
        OR: [
          { ownerId: session.user.id },
          {
            members: {
              some: {
                userId: session.user.id,
                role: { in: ['ADMIN', 'MEMBER'] }
              }
            }
          }
        ]
      },
      include: {
        members: {
          select: {
            userId: true,
            role: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              }
            }
          }
        }
      }
    })

    if (!projectAccess) {
      return NextResponse.json(
        { error: 'Project not found or access denied' },
        { status: 404 }
      )
    }

    const body = await request.json()
    const validatedData = taskSchema.parse(body)

    // Validate assignedTo if provided
    if (validatedData.assignedToId) {
      const canAssignTo = projectAccess.ownerId === validatedData.assignedToId || 
        projectAccess.members.some(m => m.userId === validatedData.assignedToId)
      
      if (!canAssignTo) {
        return NextResponse.json(
          { error: 'Cannot assign task to user who is not a project member' },
          { status: 400 }
        )
      }
    }

    // Parse dueDate properly
    let dueDate = null
    if (validatedData.dueDate) {
      const parsedDate = new Date(validatedData.dueDate)
      if (!isNaN(parsedDate.getTime())) {
        dueDate = parsedDate
      }
    }

    const task = await db.task.create({
      data: {
        title: validatedData.title,
        description: validatedData.description,
        priority: validatedData.priority || 'MEDIUM',
        status: validatedData.status || 'TODO',
        assignedToId: validatedData.assignedToId,
        dueDate,
        tags: JSON.stringify(validatedData.tags || []),
        projectId,
        createdById: session.user.id,
      },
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
        }
      }
    })

    // Parse tags from JSON for response
    const taskWithParsedTags = {
      ...task,
      tags: task.tags ? JSON.parse(task.tags) : []
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Task created successfully',
      task: taskWithParsedTags 
    }, { status: 201 })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Create task error:', error)
    return NextResponse.json(
      { error: 'Failed to create task' },
      { status: 500 }
    )
  }
}