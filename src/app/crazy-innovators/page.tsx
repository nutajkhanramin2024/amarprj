'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Trophy, Crown, Award, ThumbsUp, MessageCircle, Calendar, User, Zap, Flame, Star, Cpu, Rocket, Bot, Sparkles, Code, Database } from 'lucide-react'
import Image from 'next/image'

interface Post {
  id: string
  title: string
  content: string
  imageUrl?: string
  author: {
    id: string
    name: string
    email: string
    avatar?: string
  }
  createdAt: string
  _count: {
    likes: number
    comments: number
    votes: number
  }
  userLiked?: boolean
  userVote?: 'UP' | 'DOWN' | null
}

export default function CrazyInnovatorsPage() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchTopPosts()
  }, [])

  const fetchTopPosts = async () => {
    try {
      console.log('Fetching top posts...')
      const response = await fetch('/api/posts/top-ranked')
      if (response.ok) {
        const data = await response.json()
        console.log('Fetched data:', data)
        setPosts(data)
      } else {
        console.error('Failed to fetch:', response.status)
        // Fallback to regular posts if top-ranked fails
        const fallbackResponse = await fetch('/api/posts?sort=popular&limit=10')
        if (fallbackResponse.ok) {
          const fallbackData = await fallbackResponse.json()
          setPosts(fallbackData.posts || fallbackData)
        }
      }
    } catch (error) {
      console.error('Error fetching top posts:', error)
    } finally {
      setLoading(false)
    }
  }

  const getRankIcon = (index: number) => {
    switch (index) {
      case 0: return Crown
      case 1: return Trophy
      case 2: return Award
      default: return Star
    }
  }

  const getRankGradient = (index: number) => {
    switch (index) {
      case 0: return 'from-yellow-400 via-yellow-500 to-amber-600' // Gold
      case 1: return 'from-gray-300 via-gray-400 to-gray-500' // Silver
      case 2: return 'from-orange-400 via-orange-500 to-red-500' // Bronze
      default: return 'from-purple-400 via-purple-500 to-pink-500' // Purple
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-purple-900 flex items-center justify-center pt-20">
        <motion.div 
          className="flex flex-col items-center space-y-6"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8 }}
        >
          <div className="relative">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="w-16 h-16 border-4 border-cyan-400 border-t-transparent rounded-full"
            />
            <Cpu className="absolute inset-0 m-auto w-6 h-6 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
            Loading Crazy Innovations...
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-purple-900 pt-20 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse delay-1000" />
        <div className="absolute top-3/4 left-3/4 w-64 h-64 bg-yellow-500/10 rounded-full blur-2xl animate-pulse delay-2000" />
      </div>

      {/* Hero Section */}
      <motion.div 
        className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center"
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1 }}
      >
        <div className="flex items-center justify-center mb-8 space-x-4">
          <motion.div
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
          >
            <Zap className="w-12 h-12 text-yellow-400" />
          </motion.div>
          <h1 className="text-6xl md:text-8xl font-bold bg-gradient-to-r from-yellow-400 via-cyan-400 to-purple-600 bg-clip-text text-transparent">
            CRAZY INNOVATORS
          </h1>
          <motion.div
            animate={{ y: [-10, 10, -10] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          >
            <Rocket className="w-12 h-12 text-purple-400" />
          </motion.div>
        </div>
        
        <motion.div 
          className="flex items-center justify-center space-x-2 mb-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.8 }}
        >
          <Code className="w-6 h-6 text-cyan-400" />
          <span className="text-xl text-cyan-300 font-mono">{'<'}</span>
          <span className="text-2xl text-gray-300">Top {posts.length} Most Voted Innovations</span>
          <span className="text-xl text-cyan-300 font-mono">{'/>'}</span>
          <Database className="w-6 h-6 text-purple-400" />
        </motion.div>
        
        <div className="h-1 w-24 bg-gradient-to-r from-cyan-400 to-purple-500 mx-auto rounded-full" />
      </motion.div>

      {/* Innovations Grid */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {posts.length === 0 ? (
          <motion.div 
            className="text-center py-20"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="relative inline-block">
              <div className="w-32 h-32 bg-gradient-to-br from-gray-600 to-gray-800 rounded-full flex items-center justify-center mx-auto mb-8 border-4 border-gray-500/30">
                <Bot className="w-16 h-16 text-gray-400" />
              </div>
              <div className="absolute -top-2 -right-2 w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-bold">!</span>
              </div>
            </div>
            <h3 className="text-3xl font-bold text-gray-400 mb-4">No Innovations Detected</h3>
            <p className="text-gray-500 text-lg max-w-md mx-auto">
              Initialize the first breakthrough innovation in our database.
            </p>
          </motion.div>
        ) : (
          <div className="space-y-8">
            {posts.map((post, index) => {
              const totalVotes = post._count.likes + post._count.votes
              const RankIcon = getRankIcon(index)
              const gradientClass = getRankGradient(index)
              
              return (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.8, delay: index * 0.2 }}
                  whileHover={{ scale: 1.02, z: 50 }}
                  className="group relative"
                >
                  {/* Rank Badge */}
                  <div className="absolute -top-4 -left-4 z-20">
                    <motion.div 
                      className={`flex items-center space-x-2 px-4 py-2 rounded-full bg-gradient-to-r ${gradientClass} text-black font-bold text-lg shadow-lg`}
                      whileHover={{ scale: 1.1, rotate: 5 }}
                    >
                      <RankIcon className="w-6 h-6" />
                      <span>#{index + 1}</span>
                    </motion.div>
                  </div>

                  {/* Main Card */}
                  <div className={`relative bg-gradient-to-br from-gray-900/90 to-gray-800/90 backdrop-blur-lg rounded-2xl border-2 border-gray-700 hover:border-cyan-400/50 transition-all duration-500 overflow-hidden group-hover:shadow-2xl group-hover:shadow-cyan-500/20`}>
                    
                    {/* Tech Grid Pattern Overlay */}
                    <div className="absolute inset-0 opacity-10">
                      <div className="absolute inset-0" style={{
                        backgroundImage: `
                          linear-gradient(rgba(34, 197, 94, 0.1) 1px, transparent 1px),
                          linear-gradient(90deg, rgba(34, 197, 94, 0.1) 1px, transparent 1px)
                        `,
                        backgroundSize: '20px 20px'
                      }} />
                    </div>

                    {/* Content */}
                    <div className="relative z-10 p-8">
                      {/* Header */}
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center space-x-3">
                          <div className={`w-3 h-3 rounded-full bg-gradient-to-r ${gradientClass} animate-pulse`} />
                          <span className="text-sm font-mono text-cyan-400">INNOVATION_#{String(index + 1).padStart(3, '0')}</span>
                        </div>
                        <div className="flex space-x-1">
                          <div className="w-3 h-3 bg-red-500 rounded-full" />
                          <div className="w-3 h-3 bg-yellow-500 rounded-full" />
                          <div className="w-3 h-3 bg-green-500 rounded-full" />
                        </div>
                      </div>

                      {/* Title */}
                      <h3 className="text-3xl font-bold text-white mb-4 group-hover:text-cyan-400 transition-colors">
                        {post.title}
                      </h3>

                      {/* Content */}
                      <p className="text-gray-300 text-lg leading-relaxed mb-6 font-light">
                        {post.content.length > 200 ? `${post.content.substring(0, 200)}...` : post.content}
                      </p>

                      {/* Stats Bar */}
                      <div className="flex items-center justify-between p-4 bg-black/30 rounded-xl border border-gray-700/50">
                        <div className="flex items-center space-x-6">
                          <div className="flex items-center space-x-2 text-cyan-400">
                            <ThumbsUp className="w-5 h-5" />
                            <span className="font-bold text-xl">{totalVotes}</span>
                            <span className="text-sm text-gray-400">votes</span>
                          </div>
                          <div className="flex items-center space-x-2 text-purple-400">
                            <MessageCircle className="w-5 h-5" />
                            <span className="font-semibold">{post._count.comments}</span>
                            <span className="text-sm text-gray-400">comments</span>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-4 text-sm text-gray-400">
                          <div className="flex items-center space-x-2">
                            <User className="w-4 h-4" />
                            <span>{post.author.name}</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Calendar className="w-4 h-4" />
                            <span className="font-mono">{formatDate(post.createdAt)}</span>
                          </div>
                        </div>
                      </div>

                      {/* Image */}
                      {post.imageUrl && (
                        <div className="mt-6 rounded-xl overflow-hidden border border-gray-700">
                          <img 
                            src={post.imageUrl} 
                            alt={post.title}
                            className="w-full h-64 object-cover hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                      )}
                    </div>

                    {/* Glow Effect */}
                    <div className={`absolute inset-0 bg-gradient-to-r ${gradientClass} opacity-0 group-hover:opacity-10 transition-opacity duration-500 rounded-2xl blur-xl`} />
                  </div>
                </motion.div>
              )
            })}
          </div>
        )}
      </div>

      {/* Floating Tech Elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <motion.div
          animate={{ rotate: 360, x: [0, 100, 0], y: [0, -50, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute top-1/4 right-1/4 text-cyan-400/20"
        >
          <Cpu className="w-8 h-8" />
        </motion.div>
        <motion.div
          animate={{ rotate: -360, x: [0, -80, 0], y: [0, 60, 0] }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          className="absolute bottom-1/3 left-1/3 text-purple-400/20"
        >
          <Bot className="w-10 h-10" />
        </motion.div>
        <motion.div
          animate={{ rotate: 180, x: [0, -120, 0], y: [0, -80, 0] }}
          transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
          className="absolute top-1/2 left-1/4 text-yellow-400/20"
        >
          <Sparkles className="w-6 h-6" />
        </motion.div>
      </div>
    </div>
  )
}
