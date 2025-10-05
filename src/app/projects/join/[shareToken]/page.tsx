'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { 
  UserGroupIcon,
  CalendarIcon,
  ClipboardDocumentListIcon,
  ExclamationTriangleIcon,
  CheckIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'

interface ProjectInfo {
  id: string
  name: string
  description?: string
  color: string
  owner: {
    id: string
    name: string
    email: string
    avatar?: string
  }
  _count: {
    members: number
    tasks: number
    milestones: number
  }
  isAlreadyMember: boolean
  isOwner: boolean
  userRole?: string
}

export default function JoinProjectPage() {
  const { data: session, status } = useSession()
  const params = useParams()
  const router = useRouter()
  const shareToken = params.shareToken as string

  const [project, setProject] = useState<ProjectInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (status === 'authenticated' && shareToken) {
      fetchProjectInfo()
    } else if (status === 'unauthenticated') {
      // Redirect to sign in with return URL
      router.push(`/auth/signin?callbackUrl=${encodeURIComponent(window.location.href)}`)
    }
  }, [status, shareToken])

  const fetchProjectInfo = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/projects/join/${shareToken}`)
      const data = await response.json()

      if (response.ok) {
        setProject(data.project)
      } else {
        setError(data.error || 'Project not found or link expired')
      }
    } catch (error) {
      console.error('Fetch project info error:', error)
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleJoinProject = async () => {
    if (!project) return

    setJoining(true)
    try {
      const response = await fetch(`/api/projects/join/${shareToken}`, {
        method: 'POST'
      })
      const data = await response.json()

      if (response.ok) {
        toast.success(data.message || 'Successfully joined the project!')
        router.push(`/projects/${data.projectId}`)
      } else {
        toast.error(data.error || 'Failed to join project')
        setError(data.error || 'Failed to join project')
      }
    } catch (error) {
      console.error('Join project error:', error)
      toast.error('Network error. Please try again.')
    } finally {
      setJoining(false)
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-blue-200">Loading project information...</p>
        </div>
      </div>
    )
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full mx-4"
        >
          <div className="bg-black/40 backdrop-blur-lg border border-red-500/20 rounded-xl p-8 text-center">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <XMarkIcon className="w-8 h-8 text-red-400" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-4">Unable to Access Project</h1>
            <p className="text-red-200 mb-6">
              {error || 'This project link is invalid or has expired.'}
            </p>
            <div className="space-y-3">
              <Link
                href="/projects"
                className="block w-full px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-colors"
              >
                Go to My Projects
              </Link>
              <Link
                href="/"
                className="block w-full px-4 py-2 text-blue-200 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg transition-colors"
              >
                Back to Home
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl w-full"
      >
        <div className="bg-black/40 backdrop-blur-lg border border-white/10 rounded-xl p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <UserGroupIcon className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">You're Invited!</h1>
            <p className="text-blue-200">
              Join <span className="text-white font-medium">{project.name}</span> and start collaborating
            </p>
          </div>

          {/* Project Info */}
          <div className="bg-white/5 rounded-lg p-6 mb-8">
            <div className="flex items-start gap-4">
              <div 
                className="w-12 h-12 rounded-full flex-shrink-0"
                style={{ backgroundColor: project.color }}
              />
              <div className="flex-1">
                <h2 className="text-xl font-semibold text-white mb-2">{project.name}</h2>
                {project.description && (
                  <p className="text-blue-200 mb-4">{project.description}</p>
                )}
                
                {/* Owner Info */}
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
                    {project.owner.name?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <div>
                    <p className="text-white text-sm font-medium">{project.owner.name}</p>
                    <p className="text-blue-300 text-xs">Project Owner</p>
                  </div>
                </div>

                {/* Project Stats */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-2 text-blue-300 mb-1">
                      <UserGroupIcon className="w-4 h-4" />
                      <span className="text-sm">Members</span>
                    </div>
                    <div className="text-lg font-bold text-white">{project._count.members + 1}</div>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-2 text-green-300 mb-1">
                      <ClipboardDocumentListIcon className="w-4 h-4" />
                      <span className="text-sm">Tasks</span>
                    </div>
                    <div className="text-lg font-bold text-white">{project._count.tasks}</div>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-2 text-purple-300 mb-1">
                      <CalendarIcon className="w-4 h-4" />
                      <span className="text-sm">Milestones</span>
                    </div>
                    <div className="text-lg font-bold text-white">{project._count.milestones}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-4">
            {project.isOwner ? (
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 text-center">
                <CheckIcon className="w-8 h-8 text-blue-400 mx-auto mb-2" />
                <p className="text-blue-200 mb-4">You own this project</p>
                <Link
                  href={`/projects/${project.id}`}
                  className="inline-block px-6 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-colors"
                >
                  Go to Project
                </Link>
              </div>
            ) : project.isAlreadyMember ? (
              <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4 text-center">
                <CheckIcon className="w-8 h-8 text-green-400 mx-auto mb-2" />
                <p className="text-green-200 mb-4">
                  You're already a member of this project ({project.userRole})
                </p>
                <Link
                  href={`/projects/${project.id}`}
                  className="inline-block px-6 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 transition-colors"
                >
                  Go to Project
                </Link>
              </div>
            ) : (
              <div>
                <button
                  onClick={handleJoinProject}
                  disabled={joining}
                  className="w-full px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-medium"
                >
                  {joining ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Joining Project...
                    </>
                  ) : (
                    <>
                      <UserGroupIcon className="w-5 h-5" />
                      Join Project
                    </>
                  )}
                </button>
                <p className="text-blue-300 text-sm text-center mt-2">
                  You'll be added as a member of this project
                </p>
              </div>
            )}
          </div>

          {/* Footer Links */}
          <div className="flex justify-center gap-4 mt-8 pt-6 border-t border-white/10">
            <Link
              href="/projects"
              className="text-blue-400 hover:text-blue-300 transition-colors text-sm"
            >
              My Projects
            </Link>
            <span className="text-white/20">•</span>
            <Link
              href="/"
              className="text-blue-400 hover:text-blue-300 transition-colors text-sm"
            >
              Home
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  )
}