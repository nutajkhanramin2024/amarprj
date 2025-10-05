'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'framer-motion'
import { MessageCircle, Send, ArrowLeft, Users, RefreshCw, Plus, Mail, User, X } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { toast } from 'react-hot-toast'
import { useNotifications } from '@/contexts/NotificationContext'

interface User {
  id: string
  name: string | null
  email: string
  avatar: string | null
}

interface Message {
  id: string
  content: string
  senderId: string
  receiverId: string
  isRead: boolean
  createdAt: string
  sender: User
  receiver: User
}

interface Conversation {
  otherUser: {
    id: string
    name: string | null
    email: string
    avatar: string | null
  }
  lastMessage: {
    id: string
    content: string
    senderId: string
    receiverId: string
    isRead: boolean
    createdAt: string
  }
  unreadCount: number
}

export default function MessagesPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { refreshUnreadCount } = useNotifications()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [showNewMessage, setShowNewMessage] = useState(false)
  const [recipientEmail, setRecipientEmail] = useState('')

  const fetchConversations = async () => {
    if (!session?.user?.id) return
    
    try {
      setLoading(true)
      setError('')

      const response = await fetch('/api/messages')
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch conversations')
      }

      if (data.success) {
        setConversations(data.conversations || [])
      }
    } catch (error) {
      console.error('Fetch conversations error:', error)
      setError(error instanceof Error ? error.message : 'Failed to fetch conversations')
    } finally {
      setLoading(false)
    }
  }

  const fetchMessages = async (userId: string) => {
    if (!session?.user?.id) return
    
    try {
      setLoadingMessages(true)
      setError('')

      const response = await fetch(`/api/messages?userId=${userId}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch messages')
      }

      if (data.success) {
        setMessages(data.messages || [])
        // Refresh notification count since messages were marked as read
        await refreshUnreadCount()
      }
    } catch (error) {
      console.error('Fetch messages error:', error)
      setError(error instanceof Error ? error.message : 'Failed to fetch messages')
    } finally {
      setLoadingMessages(false)
    }
  }

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() || (!selectedUserId && !showNewMessage) || !session?.user?.id) return

    // Validate email if sending new message
    if (showNewMessage && !isValidEmail(recipientEmail)) {
      toast.error('Please enter a valid email address')
      return
    }

    try {
      setSending(true)
      setError('')

      const requestBody = {
        content: newMessage.trim(),
        ...(selectedUserId ? { receiverId: selectedUserId } : { receiverEmail: recipientEmail })
      }

      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send message')
      }

      if (data.success) {
        setNewMessage('')
        toast.success('Message sent successfully!')
        
        if (showNewMessage) {
          // Find the user ID from the created message and switch to that conversation
          const receiverId = data.data.receiverId
          setShowNewMessage(false)
          setRecipientEmail('')
          setSelectedUserId(receiverId)
          await fetchMessages(receiverId)
        } else {
          // Refresh existing conversation
          await fetchMessages(selectedUserId!)
        }
        await fetchConversations()
      }
    } catch (error) {
      console.error('Send message error:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to send message'
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setSending(false)
    }
  }

  const isValidEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  }

  const startNewMessage = () => {
    setShowNewMessage(true)
    setSelectedUserId(null)
    setRecipientEmail('')
    setError('')
  }

  const handleSelectConversation = (userId: string) => {
    setSelectedUserId(userId)
    setShowNewMessage(false)
    setRecipientEmail('')
    setError('')
  }

  const handleRefresh = () => {
    fetchConversations()
    if (selectedUserId) {
      fetchMessages(selectedUserId)
    }
  }

  useEffect(() => {
    if (session?.user?.id) {
      fetchConversations()
    }
  }, [session])

  // Handle email parameter for direct messaging
  useEffect(() => {
    const email = searchParams?.get('email')
    if (email && session?.user?.id) {
      setShowNewMessage(true)
      setRecipientEmail(decodeURIComponent(email))
      setSelectedUserId(null)
      // Remove the email parameter from URL
      router.replace('/messages', { scroll: false })
    }
  }, [searchParams, session, router])

  useEffect(() => {
    if (selectedUserId && session?.user?.id) {
      fetchMessages(selectedUserId)
    }
  }, [selectedUserId, session])

  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black pt-20 px-4">
        <div className="max-w-4xl mx-auto text-center py-20">
          <MessageCircle className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-400 to-purple-600 bg-clip-text text-transparent mb-4">
            Messages
          </h1>
          <p className="text-gray-400 text-lg">
            Please sign in to view your messages
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black pt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 sm:pb-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-6 sm:mb-8"
        >
          <div className="flex items-center justify-center space-x-3 sm:space-x-4">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 bg-clip-text text-transparent leading-tight">
              Messages
            </h1>
            <button
              onClick={handleRefresh}
              disabled={loading}
              className="p-1.5 sm:p-2 text-gray-400 hover:text-cyan-400 transition-colors disabled:opacity-50 rounded-lg hover:bg-gray-800/30"
              title="Refresh messages"
            >
              <RefreshCw className={`w-5 sm:w-6 h-5 sm:h-6 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <p className="text-lg sm:text-xl text-gray-400 mt-2 px-4">
            Connect and collaborate with your team members
          </p>
        </motion.div>

        {/* Error Message */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-400 mb-6"
          >
            {error}
          </motion.div>
        )}

        {/* Messages Interface */}
        <div className="bg-gray-900/80 backdrop-blur-sm border border-gray-700 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="flex h-[500px] sm:h-[600px]">
            {/* Conversations Sidebar */}
            <div className={`${selectedUserId ? 'hidden md:flex' : 'flex'} w-full md:w-1/3 border-r border-gray-700 flex-col`}>
              <div className="p-3 sm:p-4 border-b border-gray-700">
                <div className="flex items-center justify-between">
                  <h2 className="text-base sm:text-lg font-semibold text-white flex items-center">
                    <Users className="w-4 sm:w-5 h-4 sm:h-5 mr-2 text-cyan-400" />
                    <span className="hidden xs:inline">Conversations ({conversations.length})</span>
                    <span className="xs:hidden">Chats ({conversations.length})</span>
                  </h2>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={startNewMessage}
                    className="p-2 bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-600 hover:to-purple-700 rounded-lg text-white transition-all duration-300 flex items-center gap-1"
                    title="New Message"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="hidden sm:inline text-sm">New</span>
                  </motion.button>
                </div>
              </div>
              
              <div className="flex-1 overflow-y-auto">
                {loading ? (
                  <div className="flex justify-center items-center h-32">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400"></div>
                  </div>
                ) : conversations.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No conversations yet</p>
                    <p className="text-sm mt-1">Start by sending a message from Team Finder</p>
                  </div>
                ) : (
                  <div className="space-y-1 p-2">
                    {conversations.map((conversation) => (
                      <motion.div
                        key={conversation.otherUser.id}
                        whileHover={{ x: 2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleSelectConversation(conversation.otherUser.id)}
                        className={`p-2.5 sm:p-3 rounded-lg cursor-pointer transition-all duration-200 active:bg-gray-700/50 ${
                          selectedUserId === conversation.otherUser.id
                            ? 'bg-cyan-500/20 border border-cyan-500/30'
                            : 'hover:bg-gray-800 border border-transparent'
                        }`}
                      >
                        <div className="flex items-start space-x-2.5 sm:space-x-3">
                          <div className="bg-gradient-to-r from-cyan-500 to-purple-600 w-8 sm:w-10 h-8 sm:h-10 rounded-full flex items-center justify-center text-white font-semibold text-xs sm:text-sm flex-shrink-0">
                            {conversation.otherUser.avatar ? (
                              <img 
                                src={conversation.otherUser.avatar} 
                                alt={conversation.otherUser.name || 'User'} 
                                className="w-8 sm:w-10 h-8 sm:h-10 rounded-full object-cover" 
                              />
                            ) : (
                              <span>
                                {conversation.otherUser.name?.[0]?.toUpperCase() || 
                                 conversation.otherUser.email[0].toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-0.5">
                              <h3 className="text-sm sm:text-base font-semibold text-white truncate">
                                {conversation.otherUser.name || 'Anonymous User'}
                              </h3>
                              {conversation.unreadCount > 0 && (
                                <span className="bg-cyan-500 text-white text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full ml-2 flex-shrink-0">
                                  {conversation.unreadCount}
                                </span>
                              )}
                            </div>
                            <p className="text-gray-400 text-xs sm:text-sm truncate leading-tight">
                              {conversation.lastMessage.senderId === session.user?.id ? 'You: ' : ''}
                              {conversation.lastMessage.content}
                            </p>
                            <p className="text-gray-500 text-xs mt-0.5">
                              {formatDistanceToNow(new Date(conversation.lastMessage.createdAt), { addSuffix: true })}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Messages Area */}
            <div className={`${selectedUserId || showNewMessage ? 'flex' : 'hidden md:flex'} flex-1 flex-col`}>
              {selectedUserId || showNewMessage ? (
                <>
                  {/* Messages Header */}
                  <div className="p-3 sm:p-4 border-b border-gray-700">
                    <div className="flex items-center">
                      <button
                        onClick={() => {
                          setSelectedUserId(null)
                          setShowNewMessage(false)
                          setRecipientEmail('')
                        }}
                        className="md:hidden mr-2 sm:mr-3 text-gray-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-gray-800/50"
                      >
                        <ArrowLeft className="w-4 sm:w-5 h-4 sm:h-5" />
                      </button>
                      <div className="flex items-center space-x-2 sm:space-x-3 flex-1 min-w-0">
                        {showNewMessage ? (
                          <>
                            <div className="bg-gradient-to-r from-cyan-500 to-purple-600 w-7 sm:w-8 h-7 sm:h-8 rounded-full flex items-center justify-center text-white flex-shrink-0">
                              <Mail className="w-4 h-4" />
                            </div>
                            <h2 className="text-base sm:text-lg font-semibold text-white">New Message</h2>
                            <button
                              onClick={() => {
                                setShowNewMessage(false)
                                setRecipientEmail('')
                                setError('')
                              }}
                              className="p-1 text-gray-400 hover:text-white transition-colors rounded-lg hover:bg-gray-800/50 ml-auto"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        ) : (() => {
                          const conversation = conversations.find(c => c.otherUser.id === selectedUserId)
                          return conversation ? (
                            <>
                              <div className="bg-gradient-to-r from-cyan-500 to-purple-600 w-7 sm:w-8 h-7 sm:h-8 rounded-full flex items-center justify-center text-white font-semibold text-xs sm:text-sm flex-shrink-0">
                                {conversation.otherUser.avatar ? (
                                  <img 
                                    src={conversation.otherUser.avatar} 
                                    alt={conversation.otherUser.name || 'User'} 
                                    className="w-7 sm:w-8 h-7 sm:h-8 rounded-full object-cover" 
                                  />
                                ) : (
                                  <span>
                                    {conversation.otherUser.name?.[0]?.toUpperCase() || 
                                     conversation.otherUser.email[0].toUpperCase()}
                                  </span>
                                )}
                              </div>
                              <h2 className="text-base sm:text-lg font-semibold text-white truncate">
                                {conversation.otherUser.name || 'Anonymous User'}
                              </h2>
                            </>
                          ) : (
                            <h2 className="text-base sm:text-lg font-semibold text-white">Loading...</h2>
                          )
                        })()} 
                      </div>
                    </div>
                  </div>

                  {/* Messages List */}
                  <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 sm:space-y-4">
                    {showNewMessage ? (
                      <div className="text-center text-gray-500 py-8">
                        <Mail className="w-10 sm:w-12 h-10 sm:h-12 mx-auto mb-4 opacity-50" />
                        <p className="text-sm sm:text-base">Enter recipient email below</p>
                        <p className="text-xs sm:text-sm mt-1">Type the email of the person you want to message</p>
                      </div>
                    ) : loadingMessages ? (
                      <div className="flex justify-center items-center h-full">
                        <div className="animate-spin rounded-full h-6 sm:h-8 w-6 sm:w-8 border-b-2 border-cyan-400"></div>
                      </div>
                    ) : messages.length === 0 ? (
                      <div className="text-center text-gray-500 py-8">
                        <MessageCircle className="w-10 sm:w-12 h-10 sm:h-12 mx-auto mb-4 opacity-50" />
                        <p className="text-sm sm:text-base">No messages yet</p>
                        <p className="text-xs sm:text-sm mt-1">Start the conversation!</p>
                      </div>
                    ) : (
                      <div className="space-y-3 sm:space-y-4">
                        {messages.map((message, index) => (
                          <motion.div
                            key={message.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.02 }}
                            className={`flex ${
                              message.senderId === session.user?.id ? 'justify-end' : 'justify-start'
                            }`}
                          >
                            <div
                              className={`max-w-[85%] sm:max-w-xs lg:max-w-md px-3 sm:px-4 py-2 rounded-2xl break-words ${
                                message.senderId === session.user?.id
                                  ? 'bg-gradient-to-r from-cyan-500 to-purple-600 text-white'
                                  : 'bg-gray-800 text-gray-100 border border-gray-700'
                              }`}
                            >
                              <p className="text-sm sm:text-base leading-relaxed">{message.content}</p>
                              <p className={`text-xs mt-1.5 sm:mt-2 ${
                                message.senderId === session.user?.id
                                  ? 'text-cyan-100 opacity-75'
                                  : 'text-gray-400'
                              }`}>
                                {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
                              </p>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Message Input */}
                  <div className="p-3 sm:p-4 border-t border-gray-700">
                    <form onSubmit={sendMessage} className="space-y-3">
                      {showNewMessage && (
                        <div className="flex items-center space-x-2">
                          <Mail className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <input
                            type="email"
                            value={recipientEmail}
                            onChange={(e) => setRecipientEmail(e.target.value)}
                            placeholder="Enter recipient email address..."
                            disabled={sending}
                            className="flex-1 bg-gray-800 border border-gray-600 rounded-lg px-3 sm:px-4 py-2 text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300 disabled:opacity-50 text-sm sm:text-base"
                          />
                        </div>
                      )}
                      <div className="flex space-x-2 sm:space-x-3">
                        <input
                          type="text"
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          placeholder="Type your message..."
                          disabled={sending}
                          className="flex-1 bg-gray-800 border border-gray-600 rounded-lg px-3 sm:px-4 py-2 sm:py-2.5 text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300 disabled:opacity-50 text-sm sm:text-base"
                          maxLength={1000}
                        />
                        <button
                          type="submit"
                          disabled={!newMessage.trim() || sending || (showNewMessage && !recipientEmail.trim())}
                          className="bg-gradient-to-r from-cyan-500 to-purple-600 text-white p-2 sm:p-2.5 rounded-lg hover:from-cyan-600 hover:to-purple-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                        >
                          {sending ? (
                            <div className="animate-spin rounded-full h-4 sm:h-5 w-4 sm:w-5 border-2 border-white border-t-transparent"></div>
                          ) : (
                            <Send className="w-4 sm:w-5 h-4 sm:h-5" />
                          )}
                        </button>
                      </div>
                    </form>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-center p-8">
                  <div>
                    <MessageCircle className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-400 mb-2">
                      Select a conversation
                    </h3>
                    <p className="text-gray-500 mb-4">
                      Choose a conversation from the sidebar or start a new message
                    </p>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={startNewMessage}
                      className="bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-600 hover:to-purple-700 text-white px-4 py-2 rounded-lg transition-all duration-300 flex items-center gap-2 mx-auto"
                    >
                      <Plus className="w-4 h-4" />
                      <span>New Message</span>
                    </motion.button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}