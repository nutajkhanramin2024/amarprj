import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    const userId = session?.user?.id

    const posts = await db.post.findMany({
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
        likes: userId ? {
          where: {
            userId: userId,
          },
          select: {
            id: true,
          },
        } : false,
        votes: userId ? {
          where: {
            userId: userId,
          },
          select: {
            type: true,
          },
        } : false,
      },
      orderBy: [
        {
          votes: {
            _count: 'desc',
          },
        },
        {
          likes: {
            _count: 'desc',
          },
        },
        {
          createdAt: 'desc',
        },
      ],
      take: 20, // Limit to top 20 posts
    })

    const formattedPosts = posts.map((post) => ({
      ...post,
      userLiked: userId ? post.likes.length > 0 : false,
      userVote: userId && post.votes.length > 0 ? post.votes[0].type : null,
      likes: undefined, // Remove the full likes array from response
      votes: undefined, // Remove the full votes array from response
    }))

    return NextResponse.json(formattedPosts)
  } catch (error) {
    console.error('Error fetching top-ranked posts:', error)
    return NextResponse.json(
      { error: 'Failed to fetch top-ranked posts' },
      { status: 500 }
    )
  }
}