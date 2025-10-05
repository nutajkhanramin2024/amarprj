import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

// POST - Toggle like on a post
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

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

    // Check if user already liked this post
    const existingLike = await db.like.findUnique({
      where: {
        userId_postId: {
          userId,
          postId,
        }
      }
    })

    if (existingLike) {
      // Unlike the post
      await db.like.delete({
        where: {
          id: existingLike.id
        }
      })
      
      return NextResponse.json({ liked: false, message: 'Post unliked' })
    } else {
      // Like the post
      await db.like.create({
        data: {
          userId,
          postId,
        }
      })
      
      return NextResponse.json({ liked: true, message: 'Post liked' })
    }
  } catch (error) {
    console.error('Error toggling like:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}