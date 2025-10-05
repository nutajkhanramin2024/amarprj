'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useSession } from 'next-auth/react'
import { Search, Users, MapPin, Clock, Briefcase, Filter, X, ChevronLeft, ChevronRight, Send } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import MessageModal from '@/components/MessageModal'

interface User {
  id: string
  name: string | null
  email: string
  avatar: string | null
  bio: string | null
  skills: string | null
  region: string | null
  timezone: string | null
  createdAt: string
  skillsArray: string[]
  _count: {
    posts: number
    likes: number
    comments: number
  }
}

interface SearchResponse {
  users: User[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
    hasNext: boolean
    hasPrev: boolean
  }
  filters: {
    skills?: string
    region?: string
    timezone?: string
  }
}

export default function TeamFinder() {
  const { data: session } = useSession()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  
  // Search filters
  const [skillsFilter, setSkillsFilter] = useState('')
  const [regionFilter, setRegionFilter] = useState('')
  const [timezoneFilter, setTimezoneFilter] = useState('')
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const [pagination, setPagination] = useState<SearchResponse['pagination'] | null>(null)
  
  // Message modal
  const [messageModalOpen, setMessageModalOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)

  const fetchUsers = async (page = 1, resetUsers = false) => {
    if (!session) return

    try {
      setLoading(true)
      setError('')

      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
      })

      if (skillsFilter.trim()) params.append('skills', skillsFilter.trim())
      if (regionFilter.trim()) params.append('region', regionFilter.trim())
      if (timezoneFilter.trim()) params.append('timezone', timezoneFilter.trim())

      const response = await fetch(`/api/team-finder?${params}`)
      const data: SearchResponse = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch users')
      }

      if (resetUsers || page === 1) {
        setUsers(data.users)
      } else {
        setUsers(prev => [...prev, ...data.users])
      }
      
      setPagination(data.pagination)
      setCurrentPage(page)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to fetch users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers(1, true)
  }, [session])

  const handleSearch = () => {
    setCurrentPage(1)
    fetchUsers(1, true)
  }

  const handleClearFilters = () => {
    setSkillsFilter('')
    setRegionFilter('')
    setTimezoneFilter('')
    setCurrentPage(1)
    fetchUsers(1, true)
  }

  const loadMore = () => {
    if (pagination?.hasNext) {
      fetchUsers(currentPage + 1, false)
    }
  }

  const handleSendMessage = (user: User) => {
    setSelectedUser(user)
    setMessageModalOpen(true)
  }

  const handleCloseMessageModal = () => {
    setMessageModalOpen(false)
    setSelectedUser(null)
  }

  const fadeInUp = {
    hidden: { opacity: 0, y: 30 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.6, ease: 'easeOut' }
    }
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black pt-20 px-4">
        <div className="max-w-4xl mx-auto text-center py-20">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-400 to-purple-600 bg-clip-text text-transparent mb-4">
            Team Finder
          </h1>
          <p className="text-gray-400 text-lg">
            Please sign in to find and connect with team members
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black pt-20 pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial="hidden"
          animate="visible"
          variants={fadeInUp}
          className="text-center mb-8 sm:mb-12"
        >
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-3 sm:mb-4 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 bg-clip-text text-transparent leading-tight">
            Team Finder
          </h1>
          <p className="text-lg sm:text-xl text-gray-400 mb-6 sm:mb-8 max-w-2xl mx-auto px-4">
            Find talented developers and collaborators to build the future together
          </p>
        </motion.div>

        {/* Search and Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 sm:mb-8"
        >
          <div className="bg-gray-900/80 backdrop-blur-sm border border-gray-700 rounded-2xl p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0 mb-4">
              <h2 className="text-lg sm:text-xl font-semibold text-white flex items-center">
                <Search className="w-5 sm:w-6 h-5 sm:h-6 mr-2 text-cyan-400" />
                Search Team Members
              </h2>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center space-x-2 text-gray-400 hover:text-cyan-400 transition-colors px-3 py-2 rounded-lg hover:bg-gray-800/50 w-full sm:w-auto justify-center sm:justify-start"
              >
                <Filter className="w-4 sm:w-5 h-4 sm:h-5" />
                <span className="text-sm sm:text-base">Filters</span>
              </button>
            </div>

            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-4 mb-6"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Skills
                      </label>
                      <div className="relative">
                        <Briefcase className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 sm:w-5 h-4 sm:h-5 text-gray-500" />
                        <input
                          type="text"
                          value={skillsFilter}
                          onChange={(e) => setSkillsFilter(e.target.value)}
                          className="w-full pl-9 sm:pl-10 pr-3 sm:pr-4 py-2.5 sm:py-3 bg-gray-800 border border-gray-600 rounded-lg focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300 text-white placeholder-gray-400 text-sm sm:text-base"
                          placeholder="JavaScript, React, Python..."
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Region
                      </label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 sm:w-5 h-4 sm:h-5 text-gray-500" />
                        <input
                          type="text"
                          value={regionFilter}
                          onChange={(e) => setRegionFilter(e.target.value)}
                          className="w-full pl-9 sm:pl-10 pr-3 sm:pr-4 py-2.5 sm:py-3 bg-gray-800 border border-gray-600 rounded-lg focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300 text-white placeholder-gray-400 text-sm sm:text-base"
                          placeholder="North America, Europe..."
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Timezone
                      </label>
                      <div className="relative">
                        <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 sm:w-5 h-4 sm:h-5 text-gray-500" />
                        <input
                          type="text"
                          value={timezoneFilter}
                          onChange={(e) => setTimezoneFilter(e.target.value)}
                          className="w-full pl-9 sm:pl-10 pr-3 sm:pr-4 py-2.5 sm:py-3 bg-gray-800 border border-gray-600 rounded-lg focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300 text-white placeholder-gray-400 text-sm sm:text-base"
                          placeholder="UTC, EST, PST..."
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleSearch}
                      disabled={loading}
                      className="flex items-center justify-center space-x-2 bg-gradient-to-r from-cyan-500 to-purple-600 text-white px-4 sm:px-6 py-2.5 sm:py-2 rounded-lg font-medium hover:from-cyan-600 hover:to-purple-700 transition-all duration-300 disabled:opacity-50 text-sm sm:text-base"
                    >
                      <Search className="w-4 h-4" />
                      <span>Search</span>
                    </motion.button>

                    {(skillsFilter || regionFilter || timezoneFilter) && (
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleClearFilters}
                        className="flex items-center justify-center space-x-2 text-gray-400 hover:text-white border border-gray-600 hover:border-gray-500 px-4 py-2.5 sm:py-2 rounded-lg transition-all duration-300 text-sm sm:text-base"
                      >
                        <X className="w-4 h-4" />
                        <span>Clear Filters</span>
                      </motion.button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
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
          </motion.div>
        )}

        {/* Results */}
        <div className="space-y-6">
          {loading && users.length === 0 ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400"></div>
            </div>
          ) : users.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <Users className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-2xl font-semibold text-gray-400 mb-2">
                No team members found
              </h3>
              <p className="text-gray-500">
                Try adjusting your search criteria or clear filters to see more results
              </p>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              {users.map((user, index) => (
                <motion.div
                  key={user.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-gray-900/80 backdrop-blur-sm border border-gray-700 rounded-2xl p-4 sm:p-6 hover:border-cyan-500/30 transition-all duration-300"
                >
                  <div className="flex items-start space-x-3 sm:space-x-4 mb-3 sm:mb-4">
                    <div className="bg-gradient-to-r from-cyan-500 to-purple-600 w-10 sm:w-12 h-10 sm:h-12 rounded-full flex items-center justify-center text-white font-semibold text-sm sm:text-base flex-shrink-0">
                      {user.name?.[0]?.toUpperCase() || user.email[0].toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base sm:text-lg font-semibold text-white truncate">
                        {user.name || 'Anonymous User'}
                      </h3>
                      <p className="text-gray-400 text-xs sm:text-sm truncate">{user.email}</p>
                      <p className="text-gray-500 text-xs">
                        Joined {formatDistanceToNow(new Date(user.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                  </div>

                  {user.bio && (
                    <p className="text-gray-300 text-xs sm:text-sm mb-3 sm:mb-4 line-clamp-2 leading-relaxed">
                      {user.bio}
                    </p>
                  )}

                  {/* Skills */}
                  {user.skillsArray.length > 0 && (
                    <div className="mb-3 sm:mb-4">
                      <div className="flex flex-wrap gap-1.5 sm:gap-2">
                        {user.skillsArray.slice(0, 4).map((skill, i) => (
                          <span
                            key={i}
                            className="bg-cyan-500/10 text-cyan-400 px-2 py-1 rounded-full text-xs border border-cyan-500/30 truncate max-w-[100px] sm:max-w-none"
                            title={skill}
                          >
                            {skill}
                          </span>
                        ))}
                        {user.skillsArray.length > 4 && (
                          <span className="text-gray-400 text-xs px-2 py-1">
                            +{user.skillsArray.length - 4} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Location & Timezone */}
                  <div className="flex flex-col xs:flex-row xs:items-center gap-2 xs:gap-4 text-xs sm:text-sm text-gray-400 mb-3 sm:mb-4">
                    {user.region && (
                      <div className="flex items-center space-x-1">
                        <MapPin className="w-3 sm:w-4 h-3 sm:h-4 flex-shrink-0" />
                        <span className="truncate">{user.region}</span>
                      </div>
                    )}
                    {user.timezone && (
                      <div className="flex items-center space-x-1">
                        <Clock className="w-3 sm:w-4 h-3 sm:h-4 flex-shrink-0" />
                        <span className="truncate">{user.timezone}</span>
                      </div>
                    )}
                  </div>

                  {/* Stats & Actions */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0 text-xs sm:text-sm border-t border-gray-700 pt-3 sm:pt-4">
                    <div className="flex items-center space-x-3 sm:space-x-4 text-gray-500 w-full sm:w-auto">
                      <span className="whitespace-nowrap">{user._count.posts} posts</span>
                      <span className="whitespace-nowrap">{user._count.likes} likes</span>
                      <span className="whitespace-nowrap hidden xs:inline">{user._count.comments} comments</span>
                      <span className="whitespace-nowrap xs:hidden">{user._count.comments} 💬</span>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleSendMessage(user)}
                      className="flex items-center justify-center space-x-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium hover:from-purple-600 hover:to-pink-600 transition-all duration-300 shadow-md hover:shadow-purple-500/25 w-full sm:w-auto"
                    >
                      <Send className="w-3 sm:w-4 h-3 sm:h-4" />
                      <span>Send Message</span>
                    </motion.button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* Load More */}
          {pagination && pagination.hasNext && (
            <div className="text-center mt-8">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={loadMore}
                disabled={loading}
                className="bg-gradient-to-r from-cyan-500 to-purple-600 text-white px-8 py-3 rounded-full font-semibold hover:from-cyan-600 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-cyan-500/25 disabled:opacity-50"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mx-auto"></div>
                ) : (
                  'Load More'
                )}
              </motion.button>
            </div>
          )}

          {/* Pagination Info */}
          {pagination && (
            <div className="text-center text-gray-400 text-sm">
              Showing {users.length} of {pagination.total} team members
              {pagination.pages > 1 && (
                <span> • Page {pagination.page} of {pagination.pages}</span>
              )}
            </div>
          )}
        </div>
      </div>
      
      {/* Message Modal */}
      <MessageModal
        isOpen={messageModalOpen}
        recipient={selectedUser}
        onClose={handleCloseMessageModal}
        onMessageSent={() => {
          // Optional: Add any callback logic here
          console.log('Message sent successfully!')
        }}
      />
    </div>
  )
}
