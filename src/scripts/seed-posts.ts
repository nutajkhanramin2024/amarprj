import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding posts...')

  // Get existing users
  const users = await prisma.user.findMany()
  
  if (users.length === 0) {
    console.error('❌ No users found. Please run the main seed script first.')
    process.exit(1)
  }

  const samplePosts = [
    {
      title: "Welcome to FutureTech!",
      content: "This is the beginning of something amazing. Let's build the future together! 🚀\n\nWhat are you most excited about in tech right now?",
      imageUrl: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=800&h=400&fit=crop",
      authorId: users[0].id
    },
    {
      title: "AI and the Future of Work",
      content: "AI is reshaping how we work, but it's not just about automation. It's about augmentation - making humans more capable, creative, and productive.\n\nWhat's your take on AI in your field? Are you excited or concerned?",
      imageUrl: "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&h=400&fit=crop",
      authorId: users[1]?.id || users[0].id
    },
    {
      content: "Just finished building my first Next.js app with TypeScript! The developer experience is incredible. The type safety catches so many bugs before they reach production. 💪\n\n#coding #nextjs #typescript",
      authorId: users[0].id
    },
    {
      title: "Sustainable Technology",
      content: "Climate tech is more important than ever. From renewable energy to carbon capture, technology has a crucial role to play in addressing climate change.\n\nWhat green tech innovations are you most optimistic about?",
      imageUrl: "https://images.unsplash.com/photo-1569163139394-de4e4f43e4e5?w=800&h=400&fit=crop",
      authorId: users[1]?.id || users[0].id
    },
    {
      content: "Hot take: The best code is no code. Before adding complexity, ask yourself - is there a simpler way?\n\nSometimes the most elegant solution is removing features, not adding them. ✨",
      authorId: users[0].id
    },
    {
      title: "Web3 and Decentralization",
      content: "The web is evolving. From centralized platforms to decentralized networks, we're seeing a fundamental shift in how we think about data ownership and digital identity.\n\nWhat aspects of Web3 are you most interested in exploring?",
      imageUrl: "https://images.unsplash.com/photo-1639762681485-074b7f938ba0?w=800&h=400&fit=crop",
      authorId: users[1]?.id || users[0].id
    },
    {
      content: "PSA: Always backup your work! Just lost 3 hours of coding because I forgot to commit my changes before switching branches. 🤦‍♂️\n\nGit lesson learned the hard way. What's your backup strategy?",
      authorId: users[0].id
    }
  ]

  for (const postData of samplePosts) {
    try {
      const post = await prisma.post.create({
        data: postData
      })
      console.log(`✅ Created post: ${post.title || 'Untitled'} (${post.id})`)
    } catch (error) {
      console.error(`❌ Failed to create post:`, error)
    }
  }

  // Add some sample interactions
  console.log('🔄 Adding sample interactions...')
  
  const posts = await prisma.post.findMany()
  const allUsers = users

  // Add likes and votes
  for (const post of posts.slice(0, 4)) {
    // Add some likes
    for (let i = 0; i < Math.floor(Math.random() * 3) + 1; i++) {
      const randomUser = allUsers[Math.floor(Math.random() * allUsers.length)]
      try {
        await prisma.like.create({
          data: {
            userId: randomUser.id,
            postId: post.id
          }
        })
      } catch (error) {
        // Ignore duplicate likes
      }
    }

    // Add some votes
    for (let i = 0; i < Math.floor(Math.random() * 5) + 1; i++) {
      const randomUser = allUsers[Math.floor(Math.random() * allUsers.length)]
      const voteType = Math.random() > 0.3 ? 'UPVOTE' : 'DOWNVOTE'
      try {
        await prisma.vote.create({
          data: {
            userId: randomUser.id,
            postId: post.id,
            type: voteType
          }
        })
      } catch (error) {
        // Ignore duplicate votes
      }
    }

    // Add some comments
    const comments = [
      "Great post! Really insightful perspective.",
      "I totally agree with this approach.",
      "Interesting point, but have you considered...?",
      "Thanks for sharing! This is really helpful.",
      "Love this! More content like this please 🔥"
    ]

    for (let i = 0; i < Math.floor(Math.random() * 3) + 1; i++) {
      const randomUser = allUsers[Math.floor(Math.random() * allUsers.length)]
      const randomComment = comments[Math.floor(Math.random() * comments.length)]
      try {
        await prisma.comment.create({
          data: {
            content: randomComment,
            authorId: randomUser.id,
            postId: post.id
          }
        })
      } catch (error) {
        console.error('Failed to create comment:', error)
      }
    }
  }

  console.log('🎉 Posts seeding completed!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })