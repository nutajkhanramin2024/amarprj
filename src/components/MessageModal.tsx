'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Send, MessageCircle } from 'lucide-react'

interface User {
  id: string
  name: string | null
  email: string
  avatar: string | null
}

interface MessageModalProps {
  isOpen: boolean
  recipient: User | null
  onClose: () => void
  onMessageSent?: () => void
}

export default function MessageModal({ isOpen, recipient, onClose, onMessageSent }: MessageModalProps) {
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!recipient || !message.trim()) return

    setSending(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          receiverId: recipient.id,
          content: message.trim(),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send message')
      }

      if (data.success) {
        setSuccess('Message sent successfully!')
        setMessage('')
        
        // Close modal after a short delay
        setTimeout(() => {
          onClose()
          setSuccess('')
          if (onMessageSent) {
            onMessageSent()
          }
        }, 1500)
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to send message'
      setError(errorMessage)
    } finally {
      setSending(false)
    }
  }

  const handleClose = () => {
    if (!sending) {
      setMessage('')
      setError('')
      setSuccess('')
      onClose()
    }
  }

  if (!isOpen || !recipient) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4"
        onClick={handleClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-sm sm:max-w-md shadow-2xl max-h-[90vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-4 sm:p-6 border-b border-gray-700 flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5 sm:space-x-3 flex-1 min-w-0">
                <div className="bg-gradient-to-r from-cyan-500 to-purple-600 w-8 sm:w-10 h-8 sm:h-10 rounded-full flex items-center justify-center text-white font-semibold text-xs sm:text-sm flex-shrink-0">
                  {recipient.avatar ? (
                    <img 
                      src={recipient.avatar} 
                      alt={recipient.name || 'User'} 
                      className="w-8 sm:w-10 h-8 sm:h-10 rounded-full object-cover" 
                    />
                  ) : (
                    <span>{recipient.name?.[0]?.toUpperCase() || recipient.email[0].toUpperCase()}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-base sm:text-lg font-semibold text-white flex items-center">
                    <MessageCircle className="w-3.5 sm:w-4 h-3.5 sm:h-4 mr-1.5 sm:mr-2 text-cyan-400 flex-shrink-0" />
                    <span className="truncate">Send Message</span>
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-400 truncate">
                    To: {recipient.name || 'Anonymous User'}
                  </p>
                </div>
              </div>
              <button
                onClick={handleClose}
                disabled={sending}
                className="text-gray-400 hover:text-white transition-colors p-1.5 sm:p-2 disabled:opacity-50 rounded-lg hover:bg-gray-800/50 flex-shrink-0"
              >
                <X className="w-4 sm:w-5 h-4 sm:h-5" />
              </button>
            </div>
          </div>

          {/* Form */}
          <div className="p-4 sm:p-6 flex-1 overflow-y-auto">
            <form onSubmit={handleSend} className="space-y-3 sm:space-y-4 h-full flex flex-col">
              <div className="flex-1">
                <label htmlFor="message" className="block text-sm font-medium text-gray-300 mb-2">
                  Your Message
                </label>
                <textarea
                  id="message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Hi! I'd love to collaborate with you..."
                  rows={4}
                  maxLength={1000}
                  required
                  disabled={sending}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm sm:text-base text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 transition-all duration-200 resize-none disabled:opacity-50 min-h-[100px]"
                />
                <div className="flex justify-between items-center mt-2 text-xs text-gray-500">
                  <span className="hidden xs:inline">Be respectful and professional</span>
                  <span className="xs:hidden">Be respectful</span>
                  <span>{message.length}/1000</span>
                </div>
              </div>

              {/* Messages */}
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-red-400 text-sm">
                  {error}
                </div>
              )}

              {success && (
                <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 text-green-400 text-sm flex items-center">
                  <MessageCircle className="w-4 h-4 mr-2" />
                  {success}
                </div>
              )}

              {/* Buttons */}
              <div className="flex flex-col xs:flex-row gap-2 xs:gap-3 pt-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={sending}
                  className="flex-1 px-3 sm:px-4 py-2 sm:py-2.5 text-gray-400 hover:text-white border border-gray-600 hover:border-gray-500 rounded-lg font-medium transition-all duration-200 disabled:opacity-50 text-sm sm:text-base"
                >
                  Cancel
                </button>
                
                <button
                  type="submit"
                  disabled={sending || !message.trim() || success}
                  className="flex-1 flex items-center justify-center space-x-2 bg-gradient-to-r from-cyan-500 to-purple-600 text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg font-medium hover:from-cyan-600 hover:to-purple-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
                >
                  {sending ? (
                    <>
                      <div className="animate-spin rounded-full h-3.5 sm:h-4 w-3.5 sm:w-4 border-2 border-white border-t-transparent"></div>
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
                      <span>Send Message</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
