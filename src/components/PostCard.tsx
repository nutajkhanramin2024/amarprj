'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { useSession } from 'next-auth/react'
import { Heart, MessageCircle, ArrowUp, ArrowDown, Share2, MoreHorizontal } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import ImageViewer from './ImageViewer'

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

interface PostCardProps {
  post: Post
  onUpdate?: () => void
  onOpenComments?: (postId: string) => void
}

export default function PostCard({ post, onUpdate, onOpenComments }: PostCardProps) {
  const [isLiked, setIsLiked] = useState(false)
  const [userVote, setUserVote] = useState<'UPVOTE' | 'DOWNVOTE' | null>(null)
  const [likes, setLikes] = useState(post._count.likes)
  const [upvotes, setUpvotes] = useState(post.upvotes)
  const [downvotes, setDownvotes] = useState(post.downvotes)
  const [loading, setLoading] = useState(false)
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false)
  const { data: session } = useSession()

  // Initialize user interactions
  useState(() => {
    if (session?.user) {
      setIsLiked(post.likes.some(like => like.userId === session.user.id))
      const vote = post.votes.find(vote => vote.userId === session.user.id)
      setUserVote(vote?.type || null)
    }
  })

  const handleLike = async () => {
    if (!session?.user || loading) return

    setLoading(true)
    try {
      const response = await fetch(`/api/posts/${post.id}/likes`, {
        method: 'POST',
      })

      if (!response.ok) throw new Error('Failed to toggle like')

      const data = await response.json()
      setIsLiked(data.liked)
      setLikes(prev => data.liked ? prev + 1 : prev - 1)
    } catch (error) {
      console.error('Error toggling like:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleVote = async (type: 'UPVOTE' | 'DOWNVOTE') => {
    if (!session?.user || loading) return

    setLoading(true)
    try {
      const response = await fetch(`/api/posts/${post.id}/votes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      })

      if (!response.ok) throw new Error('Failed to vote')

      const data = await response.json()
      
      // Update local state
      if (userVote === type) {
        // Removing vote
        setUserVote(null)
        if (type === 'UPVOTE') {
          setUpvotes(prev => prev - 1)
        } else {
          setDownvotes(prev => prev - 1)
        }
      } else {
        // Adding or changing vote
        const oldVote = userVote
        setUserVote(data.type)
        
        if (oldVote === 'UPVOTE') {
          setUpvotes(prev => prev - 1)
        } else if (oldVote === 'DOWNVOTE') {
          setDownvotes(prev => prev - 1)
        }
        
        if (data.type === 'UPVOTE') {
          setUpvotes(prev => prev + 1)
        } else if (data.type === 'DOWNVOTE') {
          setDownvotes(prev => prev + 1)
        }
      }
    } catch (error) {
      console.error('Error voting:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-900/80 backdrop-blur-sm border border-gray-700 rounded-2xl p-4 sm:p-6 hover:border-cyan-500/30 transition-all duration-300"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3 sm:mb-4">
        <div className="flex items-center space-x-3 min-w-0 flex-1">
          <div className="bg-gradient-to-r from-cyan-500 to-purple-600 w-8 sm:w-10 h-8 sm:h-10 rounded-full flex items-center justify-center text-white font-semibold text-xs sm:text-sm flex-shrink-0">
            {post.author.name?.[0]?.toUpperCase() || post.author.email[0].toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-white font-medium text-sm sm:text-base truncate">
              {post.author.name || 'Anonymous User'}
            </h4>
            <p className="text-gray-400 text-xs sm:text-sm truncate">
              {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
            </p>
          </div>
        </div>
        <button className="text-gray-400 hover:text-gray-300 transition-colors p-1 ml-2 flex-shrink-0">
          <MoreHorizontal className="w-4 sm:w-5 h-4 sm:h-5" />
        </button>
      </div>

      {/* Content */}
      <div className="mb-3 sm:mb-4">
        {post.title && (
          <h3 className="text-lg sm:text-xl font-semibold text-white mb-2 leading-tight">{post.title}</h3>
        )}
        <p className="text-gray-300 text-sm sm:text-base leading-relaxed whitespace-pre-wrap break-words">
          {post.content}
        </p>
      </div>

      {/* Image */}
      {post.imageUrl && (
        <div className="mb-3 sm:mb-4 rounded-lg sm:rounded-xl overflow-hidden border border-gray-600 relative group">
          <motion.img
            src={post.imageUrl}
            alt="Post image"
            className="w-full max-h-64 sm:max-h-96 object-cover cursor-pointer transition-all duration-300"
            onClick={() => setIsImageViewerOpen(true)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          />
          <motion.div
            className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center cursor-pointer"
            onClick={() => setIsImageViewerOpen(true)}
            initial={{ opacity: 0 }}
            whileHover={{ opacity: 1 }}
          >
            <div className="bg-black/50 backdrop-blur-sm rounded-full p-3 transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
              </svg>
            </div>
          </motion.div>
        </div>
      )}

      {/* Stats */}
      <div className="flex items-center justify-between text-xs sm:text-sm text-gray-400 mb-3 sm:mb-4 border-t border-gray-700 pt-3 sm:pt-4">
        <div className="flex items-center space-x-3 sm:space-x-4">
          <span>{upvotes - downvotes} points</span>
          <span className="hidden xs:inline">{post._count.comments} comments</span>
          <span className="xs:hidden">{post._count.comments} 💬</span>
          <span className="hidden xs:inline">{likes} likes</span>
          <span className="xs:hidden">{likes} ❤️</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center space-x-1 sm:space-x-2">
          {/* Upvote */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleVote('UPVOTE')}
            disabled={loading || !session}
            className={`flex items-center space-x-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all duration-300 ${
              userVote === 'UPVOTE'
                ? 'bg-green-500/20 text-green-400 border border-green-500/50'
                : 'text-gray-400 hover:text-green-400 hover:bg-green-500/10'
            }`}
          >
            <ArrowUp className="w-3 sm:w-4 h-3 sm:h-4" />
            <span className="hidden xs:inline">{upvotes}</span>
          </motion.button>

          {/* Downvote */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleVote('DOWNVOTE')}
            disabled={loading || !session}
            className={`flex items-center space-x-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all duration-300 ${
              userVote === 'DOWNVOTE'
                ? 'bg-red-500/20 text-red-400 border border-red-500/50'
                : 'text-gray-400 hover:text-red-400 hover:bg-red-500/10'
            }`}
          >
            <ArrowDown className="w-3 sm:w-4 h-3 sm:h-4" />
            <span className="hidden xs:inline">{downvotes}</span>
          </motion.button>
        </div>

        <div className="flex items-center space-x-1 sm:space-x-2">
          {/* Like */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleLike}
            disabled={loading || !session}
            className={`flex items-center space-x-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all duration-300 ${
              isLiked
                ? 'bg-pink-500/20 text-pink-400 border border-pink-500/50'
                : 'text-gray-400 hover:text-pink-400 hover:bg-pink-500/10'
            }`}
          >
            <Heart className={`w-3 sm:w-4 h-3 sm:h-4 ${isLiked ? 'fill-current' : ''}`} />
            <span className="hidden xs:inline">{likes}</span>
          </motion.button>

          {/* Comment */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onOpenComments?.(post.id)}
            className="flex items-center space-x-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium text-gray-400 hover:text-cyan-400 hover:bg-cyan-500/10 transition-all duration-300"
          >
            <MessageCircle className="w-3 sm:w-4 h-3 sm:h-4" />
            <span className="hidden xs:inline">{post._count.comments}</span>
          </motion.button>

          {/* Share */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center space-x-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium text-gray-400 hover:text-purple-400 hover:bg-purple-500/10 transition-all duration-300"
          >
            <Share2 className="w-3 sm:w-4 h-3 sm:h-4" />
          </motion.button>
        </div>
      </div>

      {/* Image Viewer Modal */}
      <ImageViewer
        isOpen={isImageViewerOpen}
        imageUrl={post.imageUrl || ''}
        imageAlt={`Image from ${post.author.name || 'Anonymous'}'s post`}
        onClose={() => setIsImageViewerOpen(false)}
      />
    </motion.div>
  )
}
