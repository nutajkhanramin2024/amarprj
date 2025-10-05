import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

// GET - Get unread message count for current user
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in to view message count' },
        { status: 401 }
      )
    }

    // Count unread messages where current user is the receiver
    const unreadCount = await db.message.count({
      where: {
        receiverId: session.user.id,
        isRead: false
      }
    })

    return NextResponse.json({
      success: true,
      count: unreadCount
    })

  } catch (error) {
    console.error('Get unread count error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch unread count' },
      { status: 500 }
    )
  }
}