import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

type Params = {
  params: Promise<{
    id: string
    taskId: string
  }>
}

const updateTaskSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title is too long').optional(),
  description: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']).optional(),
  assignedToId: z.string().optional(),
  dueDate: z.string().optional(),
  tags: z.array(z.string()).optional(),
})

async function checkTaskAccess(projectId: string, taskId: string, userId: string) {
  const task = await db.task.findFirst({
    where: {
      id: taskId,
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

  return task
}

// GET - Get specific task
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { id, taskId } = await params
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in' },
        { status: 401 }
      )
    }

    const task = await checkTaskAccess(id, taskId, session.user.id)

    if (!task) {
      return NextResponse.json(
        { error: 'Task not found or access denied' },
        { status: 404 }
      )
    }

    const fullTask = await db.task.findUnique({
      where: { id: taskId },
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
      ...fullTask,
      tags: fullTask?.tags ? JSON.parse(fullTask.tags) : []
    }

    return NextResponse.json({ success: true, task: taskWithParsedTags })

  } catch (error) {
    console.error('Get task error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch task' },
      { status: 500 }
    )
  }
}

// PUT - Update task
export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const { id, taskId } = await params
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in' },
        { status: 401 }
      )
    }

    const task = await checkTaskAccess(id, taskId, session.user.id)

    if (!task) {
      return NextResponse.json(
        { error: 'Task not found or access denied' },
        { status: 404 }
      )
    }

    const body = await request.json()
    const validatedData = updateTaskSchema.parse(body)

    // Check if user can modify this task (owner, admin, or task creator/assignee)
    const isOwner = task.project.ownerId === session.user.id
    const isAdmin = task.project.members.some(m => m.role === 'ADMIN')
    const isCreatorOrAssignee = task.createdById === session.user.id || task.assignedToId === session.user.id

    if (!isOwner && !isAdmin && !isCreatorOrAssignee) {
      return NextResponse.json(
        { error: 'You do not have permission to modify this task' },
        { status: 403 }
      )
    }

    // Validate assignedTo if provided
    if (validatedData.assignedToId) {
      const projectWithMembers = await db.project.findUnique({
        where: { id: id },
        include: {
          members: { select: { userId: true } }
        }
      })

      const canAssignTo = projectWithMembers?.ownerId === validatedData.assignedToId || 
        projectWithMembers?.members.some(m => m.userId === validatedData.assignedToId)
      
      if (!canAssignTo) {
        return NextResponse.json(
          { error: 'Cannot assign task to user who is not a project member' },
          { status: 400 }
        )
      }
    }

    // Parse dueDate properly
    let updateData: any = {
      ...(validatedData.title && { title: validatedData.title }),
      ...(validatedData.description !== undefined && { description: validatedData.description }),
      ...(validatedData.priority && { priority: validatedData.priority }),
      ...(validatedData.status && { status: validatedData.status }),
      ...(validatedData.assignedToId !== undefined && { assignedToId: validatedData.assignedToId }),
      ...(validatedData.tags && { tags: JSON.stringify(validatedData.tags) }),
      updatedAt: new Date(),
    }

    if (validatedData.dueDate !== undefined) {
      if (validatedData.dueDate) {
        const parsedDate = new Date(validatedData.dueDate)
        updateData.dueDate = !isNaN(parsedDate.getTime()) ? parsedDate : null
      } else {
        updateData.dueDate = null
      }
    }

    const updatedTask = await db.task.update({
      where: { id: taskId },
      data: updateData,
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
      ...updatedTask,
      tags: updatedTask.tags ? JSON.parse(updatedTask.tags) : []
    }

    return NextResponse.json({
      success: true,
      message: 'Task updated successfully',
      task: taskWithParsedTags
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Update task error:', error)
    return NextResponse.json(
      { error: 'Failed to update task' },
      { status: 500 }
    )
  }
}

// DELETE - Delete task
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { id, taskId } = await params
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in' },
        { status: 401 }
      )
    }

    const task = await checkTaskAccess(id, taskId, session.user.id)

    if (!task) {
      return NextResponse.json(
        { error: 'Task not found or access denied' },
        { status: 404 }
      )
    }

    // Check if user can delete this task (owner, admin, or task creator)
    const isOwner = task.project.ownerId === session.user.id
    const isAdmin = task.project.members.some(m => m.role === 'ADMIN')
    const isCreator = task.createdById === session.user.id

    if (!isOwner && !isAdmin && !isCreator) {
      return NextResponse.json(
        { error: 'You do not have permission to delete this task' },
        { status: 403 }
      )
    }

    await db.task.delete({
      where: { id: taskId }
    })

    return NextResponse.json({
      success: true,
      message: 'Task deleted successfully'
    })

  } catch (error) {
    console.error('Delete task error:', error)
    return NextResponse.json(
      { error: 'Failed to delete task' },
      { status: 500 }
    )
  }
}