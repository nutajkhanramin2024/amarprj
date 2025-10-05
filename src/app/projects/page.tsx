'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { 
  FolderPlusIcon, 
  Squares2X2Icon,
  ListBulletIcon,
  UserGroupIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'

interface Project {
  id: string
  name: string
  description?: string
  color: string
  createdAt: string
  updatedAt: string
  ownerId: string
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
  progress?: number
  stats?: {
    totalTasks: number
    completedTasks: number
    totalMilestones: number
    completedMilestones: number
    taskProgress: number
    milestoneProgress: number
  }
  members?: any[]
}

export default function ProjectsPage() {
  const { data: session, status } = useSession()
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newProject, setNewProject] = useState({
    name: '',
    description: '',
    color: '#3B82F6'
  })
  const [creating, setCreating] = useState(false)

  const predefinedColors = [
    '#3B82F6', '#EF4444', '#10B981', '#F59E0B',
    '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'
  ]

  useEffect(() => {
    if (status === 'authenticated') {
      fetchProjects()
    } else if (status === 'unauthenticated') {
      setLoading(false)
    }
  }, [status])

  const fetchProjects = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/projects')
      const data = await res.json()

      if (data.success) {
        setProjects(data.projects || [])
      } else {
        toast.error(data.error || 'Failed to fetch projects')
      }
    } catch (error) {
      console.error('Fetch projects error:', error)
      toast.error('Failed to fetch projects')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!newProject.name.trim()) {
      toast.error('Project name is required')
      return
    }

    setCreating(true)
    
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProject)
      })

      const data = await res.json()

      if (data.success) {
        toast.success('Project created successfully!')
        setProjects(prev => [data.project, ...prev])
        setShowCreateModal(false)
        setNewProject({ name: '', description: '', color: '#3B82F6' })
      } else {
        toast.error(data.error || 'Failed to create project')
      }
    } catch (error) {
      console.error('Create project error:', error)
      toast.error('Failed to create project')
    } finally {
      setCreating(false)
    }
  }

  const getUserRole = (project: Project): string => {
    if (!session?.user?.id) return 'GUEST'
    if (project.ownerId === session.user.id) return 'OWNER'
    // For now, assume MEMBER if they have access but are not owner
    return 'MEMBER'
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    )
  }

  if (status === 'unauthenticated') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-center text-white">
          <h1 className="text-2xl font-bold mb-4">Please sign in to view your projects</h1>
          <Link href="/auth/signin" className="text-blue-400 hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
      {/* Layout Container */}
      <div className="flex h-screen pt-16">
        
        {/* Left Sidebar - Hidden on mobile */}
        <div className="hidden lg:flex w-80 bg-black/30 backdrop-blur-lg border-r border-white/10 flex-col">
          {/* Sidebar Header */}
          <div className="p-6 border-b border-white/10">
            <h1 className="text-2xl font-bold text-white mb-2">Projects</h1>
            <p className="text-blue-200 text-sm">
              Manage and collaborate on projects
            </p>
          </div>

          {/* Sidebar Controls */}
          <div className="p-4 space-y-4">
            {/* Create Project Button */}
            <button
              onClick={() => setShowCreateModal(true)}
              className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-3 rounded-lg hover:from-blue-600 hover:to-purple-700 transition-colors flex items-center justify-center gap-2 font-medium"
            >
              <FolderPlusIcon className="w-5 h-5" />
              New Project
            </button>

            {/* View Mode Toggle */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-blue-200">View Mode</label>
              <div className="bg-white/5 rounded-lg p-1 flex">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`flex-1 p-2 rounded-md transition-colors text-sm font-medium ${
                    viewMode === 'grid' 
                      ? 'bg-blue-500 text-white' 
                      : 'text-blue-200 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <Squares2X2Icon className="w-4 h-4" />
                    Grid
                  </div>
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`flex-1 p-2 rounded-md transition-colors text-sm font-medium ${
                    viewMode === 'list' 
                      ? 'bg-blue-500 text-white' 
                      : 'text-blue-200 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <ListBulletIcon className="w-4 h-4" />
                    List
                  </div>
                </button>
              </div>
            </div>

            {/* Project Statistics */}
            {projects.length > 0 && (
              <div className="bg-white/5 rounded-lg p-4 space-y-2">
                <h3 className="text-sm font-medium text-blue-200">Statistics</h3>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between text-white">
                    <span>Total Projects</span>
                    <span className="font-medium">{projects.length}</span>
                  </div>
                  <div className="flex justify-between text-white">
                    <span>Owned</span>
                    <span className="font-medium">
                      {projects.filter(p => p.ownerId === session?.user?.id).length}
                    </span>
                  </div>
                  <div className="flex justify-between text-white">
                    <span>Member</span>
                    <span className="font-medium">
                      {projects.filter(p => p.ownerId !== session?.user?.id).length}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-auto">
          {/* Mobile Header - visible only on small screens */}
          <div className="lg:hidden bg-black/20 backdrop-blur-lg border-b border-white/10 sticky top-0 z-10">
            <div className="px-4 py-4">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h1 className="text-xl font-bold text-white">Projects</h1>
                  <p className="text-blue-200 text-sm">
                    {projects.length === 0 ? 'No projects yet' : `${projects.length} projects`}
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-2 rounded-lg hover:from-blue-600 hover:to-purple-700 transition-colors flex items-center justify-center gap-2 text-sm font-medium"
                >
                  <FolderPlusIcon className="w-4 h-4" />
                  New Project
                </button>
                <div className="bg-white/10 rounded-lg p-1 flex">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 rounded-md transition-colors ${
                      viewMode === 'grid' 
                        ? 'bg-blue-500 text-white' 
                        : 'text-blue-200 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Squares2X2Icon className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 rounded-md transition-colors ${
                      viewMode === 'list' 
                        ? 'bg-blue-500 text-white' 
                        : 'text-blue-200 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <ListBulletIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Desktop Content Header */}
          <div className="hidden lg:block bg-black/10 backdrop-blur-sm border-b border-white/5 sticky top-0 z-10">
            <div className="px-6 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    {projects.length === 0 ? 'Welcome to Projects' : `${projects.length} Projects`}
                  </h2>
                  <p className="text-blue-200 text-sm mt-1">
                    {viewMode === 'grid' ? 'Grid View' : 'List View'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Projects Content */}
          <div className="p-6">
            {projects.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-20"
              >
                <FolderPlusIcon className="w-20 h-20 text-blue-400 mx-auto mb-6" />
                <h3 className="text-2xl font-semibold text-white mb-3">No projects yet</h3>
                <p className="text-blue-200 mb-8 max-w-md mx-auto">
                  Get started by creating your first project. Collaborate with your team and track progress efficiently.
                </p>
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-8 py-4 rounded-lg hover:from-blue-600 hover:to-purple-700 transition-colors font-medium"
                >
                  Create Your First Project
                </button>
              </motion.div>
            ) : (
              <div className={
                viewMode === 'grid' 
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-6'
                  : 'space-y-3'
              }>
                {projects.map((project) => {
                  const userRole = getUserRole(project)
                  
                  return (
                    <motion.div
                      key={project.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={{ scale: viewMode === 'grid' ? 1.02 : 1 }}
                      className="bg-black/20 backdrop-blur-lg rounded-xl border border-white/10 hover:border-white/20 transition-all duration-300"
                    >
                      <Link href={`/projects/${project.id}`} className="block h-full">
                        {viewMode === 'grid' ? (
                          <div className="p-5 h-full flex flex-col">
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-3">
                                  <div 
                                    className="w-3 h-3 rounded-full"
                                    style={{ backgroundColor: project.color }}
                                  />
                                  <span className="text-xs text-blue-400 bg-blue-500/20 px-2 py-1 rounded-full font-medium">
                                    {userRole}
                                  </span>
                                </div>
                                <h3 className="text-lg font-semibold text-white mb-2 line-clamp-1">
                                  {project.name}
                                </h3>
                                {project.description && (
                                  <p className="text-blue-200 text-sm line-clamp-2 mb-4">
                                    {project.description}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="mt-auto">
                              <div className="grid grid-cols-3 gap-3 text-xs">
                                <div className="text-center p-2 bg-white/5 rounded-lg">
                                  <UserGroupIcon className="w-4 h-4 text-blue-300 mx-auto mb-1" />
                                  <div className="text-white font-medium">{project._count.members + 1}</div>
                                  <div className="text-blue-300">Members</div>
                                </div>
                                <div className="text-center p-2 bg-white/5 rounded-lg">
                                  <CheckCircleIcon className="w-4 h-4 text-green-300 mx-auto mb-1" />
                                  <div className="text-white font-medium">{project._count.tasks}</div>
                                  <div className="text-green-300">Tasks</div>
                                </div>
                                <div className="text-center p-2 bg-white/5 rounded-lg">
                                  <ExclamationTriangleIcon className="w-4 h-4 text-purple-300 mx-auto mb-1" />
                                  <div className="text-white font-medium">{project._count.milestones}</div>
                                  <div className="text-purple-300">Milestones</div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="p-4 flex items-center gap-4 hover:bg-white/5 transition-colors rounded-lg">
                            <div 
                              className="w-3 h-3 rounded-full flex-shrink-0"
                              style={{ backgroundColor: project.color }}
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-3 mb-1">
                                <h3 className="text-lg font-semibold text-white truncate">
                                  {project.name}
                                </h3>
                                <span className="text-xs text-blue-400 bg-blue-500/20 px-2 py-1 rounded-full font-medium">
                                  {userRole}
                                </span>
                              </div>
                              {project.description && (
                                <p className="text-blue-200 text-sm truncate">
                                  {project.description}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-6 text-sm">
                              <div className="flex items-center gap-2 text-blue-300">
                                <UserGroupIcon className="w-4 h-4" />
                                <span className="font-medium">{project._count.members + 1}</span>
                              </div>
                              <div className="flex items-center gap-2 text-green-300">
                                <CheckCircleIcon className="w-4 h-4" />
                                <span className="font-medium">{project._count.tasks}</span>
                              </div>
                              <div className="flex items-center gap-2 text-purple-300">
                                <ExclamationTriangleIcon className="w-4 h-4" />
                                <span className="font-medium">{project._count.milestones}</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </Link>
                    </motion.div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-black/80 backdrop-blur-lg border border-white/20 rounded-xl p-6 max-w-md w-full"
          >
            <h2 className="text-xl font-semibold text-white mb-4">Create New Project</h2>
            
            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-blue-200 mb-2">
                  Project Name *
                </label>
                <input
                  type="text"
                  id="name"
                  value={newProject.name}
                  onChange={(e) => setNewProject(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter project name"
                  required
                />
              </div>

              <div>
                <label htmlFor="description" className="block text-sm font-medium text-blue-200 mb-2">
                  Description
                </label>
                <textarea
                  id="description"
                  value={newProject.description}
                  onChange={(e) => setNewProject(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Describe your project"
                  rows={3}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-blue-200 mb-2">
                  Color
                </label>
                <div className="flex gap-2">
                  {predefinedColors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setNewProject(prev => ({ ...prev, color }))}
                      className={`w-8 h-8 rounded-full border-2 ${
                        newProject.color === color 
                          ? 'border-white' 
                          : 'border-transparent hover:border-white/50'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false)
                    setNewProject({ name: '', description: '', color: '#3B82F6' })
                  }}
                  className="flex-1 px-4 py-2 text-blue-200 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !newProject.name.trim()}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {creating ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  )
}