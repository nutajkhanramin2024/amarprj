import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

const createPostSchema = z.object({
  title: z.string().optional(),
  content: z.string().min(1, 'Content is required').max(2000, 'Content must be less than 2000 characters'),
  imageUrl: z.string().refine(
    (val) => {
      if (!val) return true // Optional field
      // Allow relative paths (starting with /) or valid URLs
      return val.startsWith('/') || z.string().url().safeParse(val).success
    },
    { message: 'Must be a valid URL or relative path starting with /' }
  ).optional(),
})

// GET - Fetch all posts
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50)
    const cursor = searchParams.get('cursor')
    const sort = searchParams.get('sort') || 'recent' // recent, popular, trending

    let orderBy: any = { createdAt: 'desc' }
    
    if (sort === 'popular') {
      // Sort by number of upvotes minus downvotes
      orderBy = [
        { votes: { _count: 'desc' } },
        { likes: { _count: 'desc' } },
        { createdAt: 'desc' }
      ]
    }

    const posts = await db.post.findMany({
      take: limit,
      ...(cursor && {
        skip: 1,
        cursor: {
          id: cursor,
        },
      }),
      orderBy,
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        likes: {
          select: {
            userId: true,
          },
        },
        votes: {
          select: {
            userId: true,
            type: true,
          },
        },
        comments: {
          select: {
            id: true,
          },
        },
        _count: {
          select: {
            likes: true,
            comments: true,
            votes: true,
          },
        },
      },
    })

    // Calculate vote scores for sorting if needed
    const postsWithScores = posts.map(post => {
      const upvotes = post.votes.filter(vote => vote.type === 'UPVOTE').length
      const downvotes = post.votes.filter(vote => vote.type === 'DOWNVOTE').length
      const score = upvotes - downvotes

      return {
        ...post,
        upvotes,
        downvotes,
        score,
      }
    })

    // Sort by score if popular
    if (sort === 'popular') {
      postsWithScores.sort((a, b) => b.score - a.score)
    }

    return NextResponse.json({
      posts: postsWithScores,
      hasMore: posts.length === limit,
      nextCursor: posts.length === limit ? posts[posts.length - 1].id : null,
    })
  } catch (error) {
    console.error('Error fetching posts:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST - Create a new post
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    console.log('Creating post with data:', body)
    
    const validationResult = createPostSchema.safeParse(body)
    if (!validationResult.success) {
      console.error('Validation failed:', validationResult.error.errors)
      return NextResponse.json(
        { error: 'Invalid input', details: validationResult.error.errors },
        { status: 400 }
      )
    }
    
    const { title, content, imageUrl } = validationResult.data

    const post = await db.post.create({
      data: {
        title,
        content,
        imageUrl,
        authorId: session.user.id,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        _count: {
          select: {
            likes: true,
            comments: true,
            votes: true,
          },
        },
      },
    })

    return NextResponse.json(
      { post: { ...post, upvotes: 0, downvotes: 0, score: 0 } },
      { status: 201 }
    )
  } catch (error) {
    console.error('Error creating post:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}