import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

const searchSchema = z.object({
  skills: z.string().optional(),
  region: z.string().optional(),
  timezone: z.string().optional(),
  page: z.string().optional(),
  limit: z.string().optional(),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const { skills, region, timezone, page = '1', limit = '20' } = searchSchema.parse({
      skills: searchParams.get('skills'),
      region: searchParams.get('region'),
      timezone: searchParams.get('timezone'),
      page: searchParams.get('page'),
      limit: searchParams.get('limit'),
    })

    const pageNum = parseInt(page)
    const limitNum = Math.min(parseInt(limit), 50) // Max 50 results per page
    const skip = (pageNum - 1) * limitNum

    // Build where clause
    const whereConditions: any[] = [
      { id: { not: session.user.id } }, // Exclude current user
    ]

    if (skills) {
      const skillsArray = skills.split(',').map(s => s.trim()).filter(Boolean)
      if (skillsArray.length > 0) {
        // Search for any of the skills
        whereConditions.push({
          OR: skillsArray.map(skill => ({
            skills: {
              contains: skill,
            }
          }))
        })
      }
    }

    if (region) {
      whereConditions.push({
        region: {
          contains: region,
        }
      })
    }

    if (timezone) {
      whereConditions.push({
        timezone: {
          contains: timezone,
        }
      })
    }

    // Get users with post count
    const users = await db.user.findMany({
      where: {
        AND: whereConditions,
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        bio: true,
        skills: true,
        region: true,
        timezone: true,
        createdAt: true,
        _count: {
          select: {
            posts: true,
            likes: true,
            comments: true,
          }
        }
      },
      skip,
      take: limitNum,
      orderBy: [
        { createdAt: 'desc' }
      ]
    })

    // Get total count for pagination
    const totalCount = await db.user.count({
      where: {
        AND: whereConditions,
      },
    })

    // Process users data
    const processedUsers = users.map(user => ({
      ...user,
      email: user.email.replace(/(.{2}).*(@.*)/, '$1****$2'), // Partially hide email
      skillsArray: user.skills ? user.skills.split(',').map(s => s.trim()).filter(Boolean) : [],
    }))

    return NextResponse.json({
      users: processedUsers,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalCount,
        pages: Math.ceil(totalCount / limitNum),
        hasNext: pageNum * limitNum < totalCount,
        hasPrev: pageNum > 1,
      },
      filters: {
        skills,
        region,
        timezone,
      }
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid search parameters', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Team finder error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}