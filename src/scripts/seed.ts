import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12)
  
  const admin = await prisma.user.upsert({
    where: { email: 'admin@futuretech.com' },
    update: {},
    create: {
      email: 'admin@futuretech.com',
      name: 'Admin User',
      password: adminPassword,
      role: 'admin',
      skills: 'Management, Strategy, Leadership',
      region: 'Global',
      timezone: 'UTC+0',
      bio: 'Platform administrator and community manager',
    },
  })

  console.log('✅ Created admin user:', admin)

  // Create sample team finder users
  const sampleUsers = [
    {
      email: 'alice.johnson@email.com',
      name: 'Alice Johnson',
      skills: 'React, TypeScript, Node.js, GraphQL',
      region: 'North America',
      timezone: 'EST',
      bio: 'Full-stack developer passionate about modern web technologies and user experience.'
    },
    {
      email: 'bob.smith@email.com',
      name: 'Bob Smith',
      skills: 'Python, Django, PostgreSQL, Machine Learning',
      region: 'Europe',
      timezone: 'CET',
      bio: 'Backend developer and ML enthusiast. Love building scalable systems.'
    },
    {
      email: 'carol.davis@email.com',
      name: 'Carol Davis',
      skills: 'UI/UX Design, Figma, Adobe Creative Suite, Prototyping',
      region: 'Asia',
      timezone: 'JST',
      bio: 'Creative designer focused on user-centered design and digital experiences.'
    },
    {
      email: 'david.wilson@email.com',
      name: 'David Wilson',
      skills: 'Go, Kubernetes, Docker, AWS, DevOps',
      region: 'North America',
      timezone: 'PST',
      bio: 'DevOps engineer specializing in cloud infrastructure and automation.'
    },
    {
      email: 'eve.brown@email.com',
      name: 'Eve Brown',
      skills: 'Flutter, Dart, iOS, Android, Mobile Development',
      region: 'Europe',
      timezone: 'GMT',
      bio: 'Mobile app developer creating beautiful cross-platform applications.'
    },
    {
      email: 'frank.miller@email.com',
      name: 'Frank Miller',
      skills: 'Blockchain, Solidity, Web3, Smart Contracts',
      region: 'Asia',
      timezone: 'KST',
      bio: 'Blockchain developer building the decentralized future.'
    }
  ]

  for (const userData of sampleUsers) {
    const userPassword = await bcrypt.hash('password123', 12)
    
    const user = await prisma.user.upsert({
      where: { email: userData.email },
      update: {},
      create: {
        ...userData,
        password: userPassword,
        role: 'user',
      },
    })

    console.log('✅ Created sample user:', user.name)
  }

  console.log('🎉 Seeding completed!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })