'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useSession } from 'next-auth/react'
import { MessageCircle, Reply, Send, MoreHorizontal } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

interface User {
  id: string
  name: string | null
  email: string
  avatar: string | null
}

interface Comment {
  id: string
  content: string
  createdAt: string
  updatedAt: string
  author: User
  replies: Comment[]
}

interface CommentSectionProps {
  postId: string
  isOpen: boolean
  onClose: () => void
}

export default function CommentSection({ postId, isOpen, onClose }: CommentSectionProps) {
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [newComment, setNewComment] = useState('')
  const [replyingTo, setReplyingTo] = useState<string | null>(null)
  const [replyContent, setReplyContent] = useState('')
  const [error, setError] = useState('')
  const { data: session } = useSession()

  useEffect(() => {
    if (isOpen) {
      fetchComments()
    }
  }, [isOpen, postId])

  const fetchComments = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/posts/${postId}/comments`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch comments')
      }
      
      const data = await response.json()
      setComments(data.comments)
    } catch (error) {
      setError('Failed to load comments')
    } finally {
      setLoading(false)
    }
  }

  const submitComment = async (content: string, parentId?: string) => {
    if (!session || !content.trim()) return

    try {
      setSubmitting(true)
      const response = await fetch(`/api/posts/${postId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: content.trim(),
          parentId: parentId || undefined,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to post comment')
      }

      const data = await response.json()
      
      if (parentId) {
        // Add reply to existing comment
        setComments(prev => 
          prev.map(comment => 
            comment.id === parentId 
              ? { ...comment, replies: [...comment.replies, data.comment] }
              : comment
          )
        )
        setReplyContent('')
        setReplyingTo(null)
      } else {
        // Add new top-level comment
        setComments(prev => [data.comment, ...prev])
        setNewComment('')
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to post comment')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault()
    submitComment(newComment)
  }

  const handleSubmitReply = (e: React.FormEvent, parentId: string) => {
    e.preventDefault()
    submitComment(replyContent, parentId)
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 modal-overlay"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-gray-900/95 backdrop-blur-xl border border-gray-600 rounded-3xl w-full max-w-3xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl shadow-black/50 modal-content"
        >
          {/* Header */}
          <div className="p-6 border-b border-gray-600/50 flex items-center justify-between bg-gradient-to-r from-gray-900/50 to-gray-800/50">
            <h3 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-purple-600 bg-clip-text text-transparent flex items-center">
              <MessageCircle className="w-6 h-6 mr-3 text-cyan-400" />
              Comments
            </h3>
            <motion.button
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-all duration-300 text-2xl font-bold w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-700/50"
            >
              ×
            </motion.button>
          </div>

          {/* Comments List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-cyan-400 border-t-transparent mb-4"></div>
                <p className="text-gray-400 animate-pulse">Loading comments...</p>
              </div>
            ) : comments.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5 }}
                >
                  <MessageCircle className="w-16 h-16 mx-auto mb-6 opacity-30" />
                  <h4 className="text-xl font-semibold mb-2 text-gray-300">No comments yet</h4>
                  <p className="text-gray-500">Be the first to start the conversation!</p>
                </motion.div>
              </div>
            ) : (
              <div className="space-y-4">
                {comments.map((comment) => (
                  <motion.div 
                    key={comment.id} 
                    className="space-y-4"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    {/* Main Comment */}
                    <div className="bg-gradient-to-br from-gray-800/60 to-gray-800/40 rounded-2xl p-5 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-300">
                      <div className="flex items-start space-x-4">
                        <div className="bg-gradient-to-br from-cyan-500 to-purple-600 w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-lg">
                          {comment.author.name?.[0]?.toUpperCase() || comment.author.email[0].toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-3 mb-2">
                            <h4 className="font-semibold text-white text-sm">
                              {comment.author.name || 'Anonymous'}
                            </h4>
                            <span className="text-gray-400 text-xs bg-gray-700/50 px-2 py-1 rounded-full">
                              {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                            </span>
                          </div>
                          <p className="text-gray-200 text-sm leading-relaxed whitespace-pre-wrap">
                            {comment.content}
                          </p>
                          
                          {/* Reply Button */}
                          {session && (
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
                              className="mt-3 text-cyan-400 hover:text-cyan-300 text-xs flex items-center space-x-2 bg-cyan-500/10 hover:bg-cyan-500/20 px-3 py-2 rounded-full transition-all duration-300"
                            >
                              <Reply className="w-3 h-3" />
                              <span>{replyingTo === comment.id ? 'Cancel' : 'Reply'}</span>
                            </motion.button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Reply Form */}
                    {replyingTo === comment.id && (
                      <motion.form
                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        onSubmit={(e) => handleSubmitReply(e, comment.id)}
                        className="ml-14 bg-gradient-to-br from-gray-700/50 to-gray-800/50 rounded-2xl p-4 border border-gray-600/30"
                      >
                        <textarea
                          value={replyContent}
                          onChange={(e) => setReplyContent(e.target.value)}
                          placeholder="Write a reply..."
                          rows={2}
                          className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300 resize-none text-sm"
                          required
                        />
                        <div className="flex justify-end space-x-2 mt-3">
                          <button
                            type="button"
                            onClick={() => {
                              setReplyingTo(null)
                              setReplyContent('')
                            }}
                            className="px-3 py-1 text-gray-400 hover:text-gray-300 text-xs transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={submitting || !replyContent.trim()}
                            className="flex items-center space-x-1 bg-cyan-600 hover:bg-cyan-700 text-white px-3 py-1 rounded text-xs font-medium transition-all duration-300 disabled:opacity-50"
                          >
                            {submitting ? (
                              <div className="animate-spin rounded-full h-3 w-3 border-b border-white"></div>
                            ) : (
                              <>
                                <Send className="w-3 h-3" />
                                <span>Reply</span>
                              </>
                            )}
                          </button>
                        </div>
                      </motion.form>
                    )}

                    {/* Replies */}
                    {comment.replies && comment.replies.length > 0 && (
                      <div className="ml-14 space-y-3 border-l-2 border-gray-600/30 pl-4">
                        {comment.replies.map((reply, replyIndex) => (
                          <motion.div 
                            key={reply.id} 
                            className="bg-gradient-to-br from-gray-700/40 to-gray-800/40 rounded-xl p-4 border border-gray-600/20"
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: replyIndex * 0.1 }}
                          >
                            <div className="flex items-start space-x-3">
                              <div className="bg-gradient-to-br from-purple-500 to-pink-600 w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold text-xs flex-shrink-0 shadow-md">
                                {reply.author.name?.[0]?.toUpperCase() || reply.author.email[0].toUpperCase()}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center space-x-2 mb-1">
                                  <h4 className="font-semibold text-white text-xs">
                                    {reply.author.name || 'Anonymous'}
                                  </h4>
                                  <span className="text-gray-400 text-xs bg-gray-700/50 px-2 py-1 rounded-full">
                                    {formatDistanceToNow(new Date(reply.createdAt), { addSuffix: true })}
                                  </span>
                                </div>
                                <p className="text-gray-200 text-xs leading-relaxed whitespace-pre-wrap">
                                  {reply.content}
                                </p>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}

            {error && (
              <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-3 text-red-400 text-sm">
                {error}
                <button
                  onClick={() => setError('')}
                  className="ml-2 text-red-300 hover:text-red-200"
                >
                  ×
                </button>
              </div>
            )}
          </div>

          {/* New Comment Form */}
          {session && (
            <div className="p-6 border-t border-gray-600/50 bg-gradient-to-r from-gray-900/30 to-gray-800/30">
              <form onSubmit={handleSubmitComment} className="space-y-5">
                <div className="flex items-start space-x-4">
                  <div className="bg-gradient-to-br from-cyan-500 to-purple-600 w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-lg">
                    {session.user?.name?.[0]?.toUpperCase() || session.user?.email?.[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <textarea
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Share your thoughts..."
                      rows={3}
                      className="w-full bg-gray-700/50 border border-gray-600 rounded-xl px-4 py-3 text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300 resize-none backdrop-blur-sm"
                      required
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={submitting || !newComment.trim()}
                    className="flex items-center space-x-2 bg-gradient-to-r from-cyan-500 to-purple-600 text-white px-8 py-3 rounded-xl font-semibold hover:from-cyan-600 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-cyan-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? (
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        <span>Post Comment</span>
                      </>
                    )}
                  </motion.button>
                </div>
              </form>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
