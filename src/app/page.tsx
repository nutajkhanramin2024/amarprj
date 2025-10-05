'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { TrendingUp, Clock, Filter } from 'lucide-react'
import CreatePost from '@/components/CreatePost'
import PostCard from '@/components/PostCard'
import CommentSection from '@/components/CommentSection'

const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.6, ease: 'easeOut' }
  }
}

interface User {
  id: string
  name: string | null
  email: string
  avatar: string | null
}

interface Post {
  id: string
  title?: string | null
  content: string
  imageUrl?: string | null
  createdAt: string
  updatedAt: string
  author: User
  likes: { userId: string }[]
  votes: { userId: string; type: 'UPVOTE' | 'DOWNVOTE' }[]
  comments: { id: string }[]
  _count: {
    likes: number
    comments: number
    votes: number
  }
  upvotes: number
  downvotes: number
  score: number
}

export default function Home() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [sortBy, setSortBy] = useState<'recent' | 'popular'>('recent')
  const [error, setError] = useState('')
  const [commentModalPost, setCommentModalPost] = useState<string | null>(null)

  const fetchPosts = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/posts?sort=${sortBy}&limit=20`)
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch posts')
      }
      
      setPosts(data.posts)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to load posts')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPosts()
  }, [sortBy])

  const handlePostCreated = () => {
    fetchPosts() // Refresh posts when a new one is created
  }

  const handleOpenComments = (postId: string) => {
    setCommentModalPost(postId)
  }

  const handleCloseComments = () => {
    setCommentModalPost(null)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black">
      <div className="pt-20 pb-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeInUp}
            className="text-center mb-8 sm:mb-12 pt-6 sm:pt-8"
          >
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-3 sm:mb-4 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 bg-clip-text text-transparent leading-tight">
              FutureTech Community
            </h1>
            <p className="text-lg sm:text-xl text-gray-400 mb-6 sm:mb-8 max-w-2xl mx-auto px-4">
              Share ideas, connect with innovators, and build the future together
            </p>
          </motion.div>

          {/* Create Post */}
          <CreatePost onPostCreated={handlePostCreated} />

          {/* Sort Controls */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 sm:mb-8 bg-gray-900/80 backdrop-blur-sm border border-gray-700 rounded-2xl p-4"
          >
            <div className="flex items-center space-x-3">
              <Filter className="w-5 h-5 text-gray-400" />
              <span className="text-gray-300 font-medium text-sm sm:text-base">Sort by:</span>
            </div>
            <div className="flex items-center space-x-2 w-full sm:w-auto">
              <button
                onClick={() => setSortBy('recent')}
                className={`flex items-center justify-center space-x-2 px-3 sm:px-4 py-2 rounded-lg font-medium transition-all duration-300 text-sm sm:text-base flex-1 sm:flex-none ${
                  sortBy === 'recent'
                    ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/50'
                    : 'text-gray-400 hover:text-cyan-400 hover:bg-cyan-500/10'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>Recent</span>
              </button>
              <button
                onClick={() => setSortBy('popular')}
                className={`flex items-center justify-center space-x-2 px-3 sm:px-4 py-2 rounded-lg font-medium transition-all duration-300 text-sm sm:text-base flex-1 sm:flex-none ${
                  sortBy === 'popular'
                    ? 'bg-purple-500/20 text-purple-400 border border-purple-500/50'
                    : 'text-gray-400 hover:text-purple-400 hover:bg-purple-500/10'
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                <span>Popular</span>
              </button>
            </div>
          </motion.div>

          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-500/10 border border-red-500/50 rounded-lg p-4 text-red-400 mb-8"
            >
              {error}
              <button
                onClick={() => setError('')}
                className="ml-4 text-red-300 hover:text-red-200"
              >
                ×
              </button>
            </motion.div>
          )}

          {/* Posts Feed */}
          <div className="space-y-6">
            {loading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400"></div>
              </div>
            ) : posts.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-12"
              >
                <h3 className="text-2xl font-semibold text-gray-400 mb-2">
                  No posts yet
                </h3>
                <p className="text-gray-500">
                  Be the first to share something with the community!
                </p>
              </motion.div>
            ) : (
              posts.map((post, index) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <PostCard 
                    post={post} 
                    onUpdate={fetchPosts} 
                    onOpenComments={handleOpenComments}
                  />
                </motion.div>
              ))
            )}
          </div>

          {/* Load More */}
          {posts.length > 0 && !loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center mt-12"
            >
              <button className="bg-gradient-to-r from-cyan-500 to-purple-600 text-white px-8 py-3 rounded-full font-semibold hover:from-cyan-600 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-cyan-500/25">
                Load More Posts
              </button>
            </motion.div>
          )}
        </div>
      </div>
      
      {/* Comment Modal - Rendered at app level for proper z-index */}
      {commentModalPost && (
        <CommentSection
          postId={commentModalPost}
          isOpen={true}
          onClose={handleCloseComments}
        />
      )}
    </div>
  )
}
