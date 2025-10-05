import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

// POST - Send a new message
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in to send messages' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { receiverId, receiverEmail, content } = body

    // Basic validation
    if ((!receiverId && !receiverEmail) || !content) {
      return NextResponse.json(
        { error: 'Receiver (ID or email) and message content are required' },
        { status: 400 }
      )
    }

    if (content.length > 1000) {
      return NextResponse.json(
        { error: 'Message is too long (max 1000 characters)' },
        { status: 400 }
      )
    }

    // Find receiver by ID or email
    let receiver
    if (receiverId) {
      receiver = await db.user.findUnique({
        where: { id: receiverId },
        select: { id: true, name: true, email: true }
      })
    } else if (receiverEmail) {
      receiver = await db.user.findUnique({
        where: { email: receiverEmail },
        select: { id: true, name: true, email: true }
      })
    }

    if (!receiver) {
      return NextResponse.json(
        { error: receiverEmail ? 'User with this email not found' : 'User not found' },
        { status: 404 }
      )
    }

    // Prevent sending message to self
    if (receiver.id === session.user.id) {
      return NextResponse.json(
        { error: 'Cannot send message to yourself' },
        { status: 400 }
      )
    }

    // Create the message
    const message = await db.message.create({
      data: {
        content: content.trim(),
        senderId: session.user.id,
        receiverId: receiver.id,
        isRead: false
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          }
        },
        receiver: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          }
        }
      }
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Message sent successfully!',
        data: message
      },
      { status: 201 }
    )

  } catch (error) {
    console.error('Send message error:', error)
    return NextResponse.json(
      { error: 'Failed to send message. Please try again.' },
      { status: 500 }
    )
  }
}

// GET - Get messages/conversations
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'You must be logged in to view messages' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    
    if (userId) {
      // Get conversation with a specific user
      const messages = await db.message.findMany({
        where: {
          OR: [
            {
              senderId: session.user.id,
              receiverId: userId
            },
            {
              senderId: userId,
              receiverId: session.user.id
            }
          ]
        },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            }
          },
          receiver: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            }
          }
        },
        orderBy: {
          createdAt: 'asc' // Oldest first for conversation view
        }
      })

      // Mark messages as read if they were sent to current user
      const unreadMessageIds = messages
        .filter(msg => msg.receiverId === session.user.id && !msg.isRead)
        .map(msg => msg.id)

      if (unreadMessageIds.length > 0) {
        await db.message.updateMany({
          where: {
            id: { in: unreadMessageIds }
          },
          data: {
            isRead: true
          }
        })
      }

      return NextResponse.json({
        success: true,
        messages: messages
      })

    } else {
      // Get list of conversations (latest message with each user)
      const allMessages = await db.message.findMany({
        where: {
          OR: [
            { senderId: session.user.id },
            { receiverId: session.user.id }
          ]
        },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            }
          },
          receiver: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      })

      // Group messages by conversation (other user)
      const conversationsMap = new Map()
      
      for (const message of allMessages) {
        const otherUser = message.senderId === session.user.id ? message.receiver : message.sender
        
        if (!conversationsMap.has(otherUser.id)) {
          // Count unread messages from this user to current user
          const unreadCount = allMessages.filter(m => 
            m.senderId === otherUser.id && 
            m.receiverId === session.user.id && 
            !m.isRead
          ).length
          
          conversationsMap.set(otherUser.id, {
            otherUser: {
              id: otherUser.id,
              name: otherUser.name,
              email: otherUser.email,
              avatar: otherUser.avatar
            },
            lastMessage: {
              id: message.id,
              content: message.content,
              senderId: message.senderId,
              receiverId: message.receiverId,
              isRead: message.isRead,
              createdAt: message.createdAt.toISOString()
            },
            unreadCount
          })
        }
      }
      
      const conversations = Array.from(conversationsMap.values())

      return NextResponse.json({
        success: true,
        conversations
      })
    }

  } catch (error) {
    console.error('Get messages error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch messages. Please try again.' },
      { status: 500 }
    )
  }
}
