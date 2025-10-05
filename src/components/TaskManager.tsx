'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  PlusIcon,
  EllipsisVerticalIcon,
  CalendarIcon,
  UserIcon,
  FlagIcon,
  ClockIcon,
  CheckCircleIcon,
  XMarkIcon,
  PencilIcon,
  TrashIcon
} from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

interface Task {
  id: string
  title: string
  description?: string
  status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE'
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  dueDate?: string
  completedAt?: string
  createdAt: string
  updatedAt: string
  assignedTo?: {
    id: string
    name: string
    email: string
    avatar?: string
  }
  createdBy: {
    id: string
    name: string
    email: string
    avatar?: string
  }
  milestone?: {
    id: string
    name: string
  }
  tags?: string[]
}

interface Member {
  id: string
  role: string
  user: {
    id: string
    name: string
    email: string
    avatar?: string
  }
}

interface TaskManagerProps {
  projectId: string
  userRole: string
  members: Member[]
  owner: {
    id: string
    name: string
    email: string
    avatar?: string
  }
}

interface TaskFormData {
  title: string
  description: string
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  assignedToId: string
  dueDate: string
  tags: string[]
}

const TaskManager: React.FC<TaskManagerProps> = ({
  projectId,
  userRole,
  members,
  owner
}) => {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateTask, setShowCreateTask] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL')
  const [taskMenuOpen, setTaskMenuOpen] = useState<string | null>(null)
  const [taskFormData, setTaskFormData] = useState<TaskFormData>({
    title: '',
    description: '',
    priority: 'MEDIUM',
    assignedToId: '',
    dueDate: '',
    tags: []
  })

  const statusOptions = [
    { value: 'ALL', label: 'All Tasks', color: 'text-blue-400' },
    { value: 'TODO', label: 'To Do', color: 'text-gray-400' },
    { value: 'IN_PROGRESS', label: 'In Progress', color: 'text-blue-400' },
    { value: 'IN_REVIEW', label: 'In Review', color: 'text-orange-400' },
    { value: 'DONE', label: 'Done', color: 'text-green-400' }
  ]

  const priorityColors = {
    LOW: 'text-gray-400 bg-gray-500/10',
    MEDIUM: 'text-blue-400 bg-blue-500/10',
    HIGH: 'text-orange-400 bg-orange-500/10',
    URGENT: 'text-red-400 bg-red-500/10'
  }

  const statusColors = {
    TODO: 'text-gray-400 bg-gray-500/10',
    IN_PROGRESS: 'text-blue-400 bg-blue-500/10',
    IN_REVIEW: 'text-orange-400 bg-orange-500/10',
    DONE: 'text-green-400 bg-green-500/10'
  }

  // All team members including owner
  const allMembers = [
    { id: owner.id, user: owner },
    ...members.map(m => ({ id: m.user.id, user: m.user }))
  ]

  useEffect(() => {
    fetchTasks()
  }, [projectId])

  const fetchTasks = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/projects/${projectId}/tasks`)
      const data = await response.json()

      if (data.success) {
        setTasks(data.tasks)
      } else {
        toast.error(data.error || 'Failed to fetch tasks')
      }
    } catch (error) {
      console.error('Fetch tasks error:', error)
      toast.error('Failed to fetch tasks')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!taskFormData.title.trim()) {
      toast.error('Task title is required')
      return
    }

    try {
      const response = await fetch(`/api/projects/${projectId}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: taskFormData.title.trim(),
          description: taskFormData.description.trim() || undefined,
          priority: taskFormData.priority,
          assignedToId: taskFormData.assignedToId || undefined,
          dueDate: taskFormData.dueDate || undefined,
          tags: taskFormData.tags.length > 0 ? taskFormData.tags : undefined
        })
      })

      const data = await response.json()

      if (data.success) {
        toast.success('Task created successfully!')
        setTasks(prev => [data.task, ...prev])
        setShowCreateTask(false)
        resetForm()
      } else {
        toast.error(data.error || 'Failed to create task')
      }
    } catch (error) {
      console.error('Create task error:', error)
      toast.error('Failed to create task')
    }
  }

  const handleUpdateTask = async (taskId: string, updates: Partial<Task>) => {
    try {
      const response = await fetch(`/api/projects/${projectId}/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      })

      const data = await response.json()

      if (data.success) {
        toast.success('Task updated successfully!')
        setTasks(prev => prev.map(task => 
          task.id === taskId ? { ...task, ...data.task } : task
        ))
        setTaskMenuOpen(null)
        setEditingTask(null)
      } else {
        toast.error(data.error || 'Failed to update task')
      }
    } catch (error) {
      console.error('Update task error:', error)
      toast.error('Failed to update task')
    }
  }

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return

    try {
      const response = await fetch(`/api/projects/${projectId}/tasks/${taskId}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        toast.success('Task deleted successfully!')
        setTasks(prev => prev.filter(task => task.id !== taskId))
        setTaskMenuOpen(null)
      } else {
        toast.error(data.error || 'Failed to delete task')
      }
    } catch (error) {
      console.error('Delete task error:', error)
      toast.error('Failed to delete task')
    }
  }

  const resetForm = () => {
    setTaskFormData({
      title: '',
      description: '',
      priority: 'MEDIUM',
      assignedToId: '',
      dueDate: '',
      tags: []
    })
  }

  const filteredTasks = selectedStatus === 'ALL' 
    ? tasks 
    : tasks.filter(task => task.status === selectedStatus)

  const tasksByStatus = {
    TODO: tasks.filter(t => t.status === 'TODO').length,
    IN_PROGRESS: tasks.filter(t => t.status === 'IN_PROGRESS').length,
    IN_REVIEW: tasks.filter(t => t.status === 'IN_REVIEW').length,
    DONE: tasks.filter(t => t.status === 'DONE').length
  }

  const canCreateTask = userRole === 'OWNER' || userRole === 'ADMIN' || userRole === 'MEMBER'

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-400"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Project Tasks</h2>
          <p className="text-blue-300 text-sm">Manage and track project tasks</p>
        </div>
        {canCreateTask && (
          <button
            onClick={() => setShowCreateTask(true)}
            className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-colors flex items-center gap-2"
          >
            <PlusIcon className="w-4 h-4" />
            New Task
          </button>
        )}
      </div>

      {/* Task Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white/5 rounded-lg p-4">
          <div className="text-gray-400 text-sm">To Do</div>
          <div className="text-2xl font-bold text-white">{tasksByStatus.TODO}</div>
        </div>
        <div className="bg-white/5 rounded-lg p-4">
          <div className="text-blue-400 text-sm">In Progress</div>
          <div className="text-2xl font-bold text-white">{tasksByStatus.IN_PROGRESS}</div>
        </div>
        <div className="bg-white/5 rounded-lg p-4">
          <div className="text-orange-400 text-sm">In Review</div>
          <div className="text-2xl font-bold text-white">{tasksByStatus.IN_REVIEW}</div>
        </div>
        <div className="bg-white/5 rounded-lg p-4">
          <div className="text-green-400 text-sm">Done</div>
          <div className="text-2xl font-bold text-white">{tasksByStatus.DONE}</div>
        </div>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        {statusOptions.map(status => (
          <button
            key={status.value}
            onClick={() => setSelectedStatus(status.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              selectedStatus === status.value
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                : 'bg-white/5 text-blue-200 hover:bg-white/10'
            }`}
          >
            {status.label}
            {status.value !== 'ALL' && (
              <span className="ml-2 text-xs">
                ({tasksByStatus[status.value as keyof typeof tasksByStatus]})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tasks List */}
      <div className="space-y-4">
        {filteredTasks.length === 0 ? (
          <div className="bg-white/5 rounded-lg p-8 text-center">
            <CheckCircleIcon className="w-12 h-12 text-blue-400 mx-auto mb-4" />
            <p className="text-blue-300 mb-2">No tasks found</p>
            <p className="text-blue-400 text-sm">
              {selectedStatus === 'ALL' ? 'Create your first task to get started' : `No ${selectedStatus.toLowerCase().replace('_', ' ')} tasks`}
            </p>
          </div>
        ) : (
          filteredTasks.map((task) => (
            <motion.div
              key={task.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-white/5 rounded-lg border border-white/10 p-4 hover:bg-white/10 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 space-y-3">
                  <div className="flex items-start gap-3">
                    <h3 className="text-white font-medium text-lg">{task.title}</h3>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColors[task.status]}`}>
                        {task.status.replace('_', ' ')}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${priorityColors[task.priority]}`}>
                        {task.priority}
                      </span>
                    </div>
                  </div>

                  {task.description && (
                    <p className="text-blue-200 text-sm">{task.description}</p>
                  )}

                  <div className="flex items-center gap-4 text-sm">
                    {task.assignedTo && (
                      <div className="flex items-center gap-2 text-blue-300">
                        <UserIcon className="w-4 h-4" />
                        <span>{task.assignedTo.name}</span>
                      </div>
                    )}
                    {task.dueDate && (
                      <div className="flex items-center gap-2 text-blue-300">
                        <CalendarIcon className="w-4 h-4" />
                        <span>{new Date(task.dueDate).toLocaleDateString()}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-blue-400">
                      <ClockIcon className="w-4 h-4" />
                      <span>{new Date(task.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {task.tags && task.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {task.tags.map((tag, index) => (
                        <span key={index} className="text-xs bg-purple-500/20 text-purple-300 px-2 py-1 rounded-full">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {(userRole === 'OWNER' || userRole === 'ADMIN' || task.createdBy.id === 'current-user') && (
                  <div className="relative">
                    <button
                      onClick={() => setTaskMenuOpen(taskMenuOpen === task.id ? null : task.id)}
                      className="p-1 hover:bg-white/10 rounded transition-colors"
                    >
                      <EllipsisVerticalIcon className="w-4 h-4 text-gray-400" />
                    </button>
                    {taskMenuOpen === task.id && (
                      <div className="absolute right-0 top-8 bg-black/90 backdrop-blur-lg border border-white/20 rounded-lg py-1 w-48 z-10">
                        <button
                          onClick={() => {
                            setEditingTask(task)
                            setTaskMenuOpen(null)
                          }}
                          className="w-full px-3 py-2 text-left text-white hover:bg-white/10 transition-colors text-sm flex items-center gap-2"
                        >
                          <PencilIcon className="w-4 h-4" />
                          Edit Task
                        </button>
                        {task.status !== 'DONE' && (
                          <button
                            onClick={() => handleUpdateTask(task.id, { status: 'DONE' })}
                            className="w-full px-3 py-2 text-left text-green-300 hover:bg-green-500/10 transition-colors text-sm flex items-center gap-2"
                          >
                            <CheckCircleIcon className="w-4 h-4" />
                            Mark Complete
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteTask(task.id)}
                          className="w-full px-3 py-2 text-left text-red-300 hover:bg-red-500/10 transition-colors text-sm flex items-center gap-2"
                        >
                          <TrashIcon className="w-4 h-4" />
                          Delete Task
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Create Task Modal */}
      <AnimatePresence>
        {showCreateTask && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-black/90 backdrop-blur-lg border border-white/20 rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-white">Create New Task</h3>
                <button
                  onClick={() => setShowCreateTask(false)}
                  className="p-1 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <XMarkIcon className="w-5 h-5 text-gray-400" />
                </button>
              </div>

              <form onSubmit={handleCreateTask} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-blue-200 mb-2">
                    Title *
                  </label>
                  <input
                    type="text"
                    value={taskFormData.title}
                    onChange={(e) => setTaskFormData(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter task title..."
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-blue-200 mb-2">
                    Description
                  </label>
                  <textarea
                    value={taskFormData.description}
                    onChange={(e) => setTaskFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter task description..."
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-blue-200 mb-2">
                      Priority
                    </label>
                    <select
                      value={taskFormData.priority}
                      onChange={(e) => setTaskFormData(prev => ({ ...prev, priority: e.target.value as any }))}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="LOW" className="bg-gray-800">Low</option>
                      <option value="MEDIUM" className="bg-gray-800">Medium</option>
                      <option value="HIGH" className="bg-gray-800">High</option>
                      <option value="URGENT" className="bg-gray-800">Urgent</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-blue-200 mb-2">
                      Assign To
                    </label>
                    <select
                      value={taskFormData.assignedToId}
                      onChange={(e) => setTaskFormData(prev => ({ ...prev, assignedToId: e.target.value }))}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="" className="bg-gray-800">Unassigned</option>
                      {allMembers.map(member => (
                        <option key={member.id} value={member.id} className="bg-gray-800">
                          {member.user.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-blue-200 mb-2">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={taskFormData.dueDate}
                    onChange={(e) => setTaskFormData(prev => ({ ...prev, dueDate: e.target.value }))}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-colors"
                  >
                    Create Task
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateTask(false)}
                    className="px-4 py-2 text-blue-200 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default TaskManager