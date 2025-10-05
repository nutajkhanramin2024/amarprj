import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

const voteSchema = z.object({
  type: z.enum(['UPVOTE', 'DOWNVOTE'])
})

// POST - Vote on a post (upvote/downvote)
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { type } = voteSchema.parse(body)
    const { id: postId } = await params
    const userId = session.user.id

    // Check if post exists
    const post = await db.post.findUnique({
      where: { id: postId }
    })

    if (!post) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 }
      )
    }

    // Check if user already voted on this post
    const existingVote = await db.vote.findUnique({
      where: {
        userId_postId: {
          userId,
          postId,
        }
      }
    })

    if (existingVote) {
      if (existingVote.type === type) {
        // Remove vote if clicking the same type
        await db.vote.delete({
          where: {
            id: existingVote.id
          }
        })
        
        return NextResponse.json({ 
          voted: false, 
          type: null,
          message: 'Vote removed' 
        })
      } else {
        // Update vote type if clicking different type
        await db.vote.update({
          where: {
            id: existingVote.id
          },
          data: {
            type
          }
        })
        
        return NextResponse.json({ 
          voted: true, 
          type,
          message: `Changed to ${type.toLowerCase()}` 
        })
      }
    } else {
      // Create new vote
      await db.vote.create({
        data: {
          userId,
          postId,
          type,
        }
      })
      
      return NextResponse.json({ 
        voted: true, 
        type,
        message: `Post ${type.toLowerCase()}d` 
      })
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid vote type' },
        { status: 400 }
      )
    }

    console.error('Error voting on post:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}