import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

type Params = {
  params: Promise<{
    id: string
    memberId: string
  }>
}

const updateMemberSchema = z.object({
  role: z.enum(['ADMIN', 'MEMBER'], {
    errorMap: () => ({ message: 'Role must be either ADMIN or MEMBER' })
  })
})

async function checkMemberAccess(projectId: string, memberId: string, userId: string) {
  const project = await db.project.findFirst({
    where: {
      id: projectId,
      OR: [
        { ownerId: userId },
        {
          members: {
            some: {
              userId,
              role: 'ADMIN'
            }
          }
        }
      ]
    }
  })

  if (!project) {
    return null
  }

  const member = await db.projectMember.findFirst({
    where: {
      id: memberId,
      projectId,
    },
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
  })

  return { project, member }
}

// PUT - Update member role
export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const { id, memberId } = await params
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in' },
        { status: 401 }
      )
    }

    const result = await checkMemberAccess(id, memberId, session.user.id)
    
    if (!result || !result.member) {
      return NextResponse.json(
        { error: 'Member not found or insufficient permissions' },
        { status: 404 }
      )
    }

    const body = await request.json()
    const validatedData = updateMemberSchema.parse(body)

    // Update member role
    const updatedMember = await db.projectMember.update({
      where: { id: memberId },
      data: {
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
        }
      }
    })

    return NextResponse.json({
      success: true,
      message: `Successfully updated ${result.member.user.name}'s role to ${validatedData.role}`,
      member: updatedMember
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Update member error:', error)
    return NextResponse.json(
      { error: 'Failed to update member' },
      { status: 500 }
    )
  }
}

// DELETE - Remove member from project
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { id, memberId } = await params
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in' },
        { status: 401 }
      )
    }

    const result = await checkMemberAccess(id, memberId, session.user.id)
    
    if (!result || !result.member) {
      return NextResponse.json(
        { error: 'Member not found or insufficient permissions' },
        { status: 404 }
      )
    }

    // Remove member from project
    await db.projectMember.delete({
      where: { id: memberId }
    })

    return NextResponse.json({
      success: true,
      message: `Successfully removed ${result.member.user.name} from the project`
    })

  } catch (error) {
    console.error('Remove member error:', error)
    return NextResponse.json(
      { error: 'Failed to remove member' },
      { status: 500 }
    )
  }
}