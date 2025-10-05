'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { 
  ArrowLeftIcon,
  PencilIcon,
  UserGroupIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  CalendarIcon,
  DocumentTextIcon,
  Cog6ToothIcon,
  PlusIcon,
  TrashIcon,
  EllipsisVerticalIcon,
  ChatBubbleLeftRightIcon
} from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'
import InviteMember from '@/components/InviteMember'
import ShareProject from '@/components/ShareProject'
import TaskManager from '@/components/TaskManager'

interface Project {
  id: string
  name: string
  description?: string
  color: string
  shareToken: string
  isPublic?: boolean
  allowComments?: boolean
  createdAt: string
  updatedAt: string
  ownerId: string
  owner: {
    id: string
    name: string
    email: string
    avatar?: string
  }
  members: {
    id: string
    role: string
    user: {
      id: string
      name: string
      email: string
      avatar?: string
    }
  }[]
  tasks: {
    id: string
    title: string
    status: string
    priority: string
    dueDate?: string
    assignedTo?: {
      id: string
      name: string
    }
  }[]
  milestones: {
    id: string
    title: string
    status: string
    dueDate?: string
  }[]
}

interface TodoItem {
  id: string
  title: string
  completed: boolean
  createdAt: string
}

interface AgendaItem {
  id: string
  title: string
  description?: string
  scheduledFor?: string
  topics: string[]
  notes?: string
}

interface AgendaFormData {
  title: string
  description?: string
  scheduledFor?: string
  topics: string[]
  notes?: string
}

interface AgendaFormProps {
  onSave: (data: AgendaFormData) => void
  onCancel: () => void
}

function AgendaForm({ onSave, onCancel }: AgendaFormProps) {
  const [formData, setFormData] = useState<AgendaFormData>({
    title: '',
    description: '',
    scheduledFor: '',
    topics: [],
    notes: ''
  })
  const [currentTopic, setCurrentTopic] = useState('')

  const addTopic = () => {
    if (currentTopic.trim()) {
      setFormData(prev => ({
        ...prev,
        topics: [...prev.topics, currentTopic.trim()]
      }))
      setCurrentTopic('')
    }
  }

  const removeTopic = (index: number) => {
    setFormData(prev => ({
      ...prev,
      topics: prev.topics.filter((_, i) => i !== index)
    }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim()) {
      toast.error('Title is required')
      return
    }
    onSave(formData)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-blue-200 mb-2">
          Title *
        </label>
        <input
          type="text"
          value={formData.title}
          onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
          className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Meeting title..."
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-blue-200 mb-2">
          Description
        </label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
          className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Agenda description..."
          rows={3}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-blue-200 mb-2">
          Scheduled Date & Time
        </label>
        <input
          type="datetime-local"
          value={formData.scheduledFor}
          onChange={(e) => setFormData(prev => ({ ...prev, scheduledFor: e.target.value }))}
          className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-blue-200 mb-2">
          Topics
        </label>
        <div className="flex gap-2 mb-2">
          <input
            type="text"
            value={currentTopic}
            onChange={(e) => setCurrentTopic(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTopic())}
            className="flex-1 px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Add a topic..."
          />
          <button
            type="button"
            onClick={addTopic}
            className="px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            <PlusIcon className="w-4 h-4" />
          </button>
        </div>
        {formData.topics.length > 0 && (
          <div className="space-y-1">
            {formData.topics.map((topic, index) => (
              <div key={index} className="flex items-center justify-between bg-white/5 rounded-lg p-2">
                <span className="text-white text-sm">{topic}</span>
                <button
                  type="button"
                  onClick={() => removeTopic(index)}
                  className="p-1 hover:bg-red-500/20 rounded text-red-400 transition-colors"
                >
                  <TrashIcon className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-blue-200 mb-2">
          Notes
        </label>
        <textarea
          value={formData.notes}
          onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
          className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Additional notes..."
          rows={3}
        />
      </div>

      <div className="flex gap-3 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-4 py-2 text-blue-200 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-colors"
        >
          Create Agenda
        </button>
      </div>
    </form>
  )
}

export default function ProjectPage() {
  const { data: session, status } = useSession()
  const params = useParams()
  const router = useRouter()
  const projectId = params.id as string

  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [mounted, setMounted] = useState(false)
  const [activeTab, setActiveTab] = useState('overview')
  const [isEditing, setIsEditing] = useState(false)
  const [editedDescription, setEditedDescription] = useState('')

  // Todo state
  const [todos, setTodos] = useState<TodoItem[]>([])
  const [newTodo, setNewTodo] = useState('')

  // Agenda state
  const [agendas, setAgendas] = useState<AgendaItem[]>([])
  const [showAddAgenda, setShowAddAgenda] = useState(false)

  // Member management state
  const [showInviteMember, setShowInviteMember] = useState(false)
  const [memberMenuOpen, setMemberMenuOpen] = useState<string | null>(null)

  // Settings state
  const [settingsLoading, setSettingsLoading] = useState(false)
  const [settingsFormData, setSettingsFormData] = useState({
    name: '',
    color: '#3B82F6',
    isPublic: false,
    allowComments: true
  })

  const tabs = [
    { id: 'overview', name: 'Overview', icon: DocumentTextIcon },
    { id: 'todos', name: 'Todo Lists', icon: CheckCircleIcon },
    { id: 'tasks', name: 'Tasks', icon: ExclamationTriangleIcon },
    { id: 'agendas', name: 'Agendas', icon: CalendarIcon },
    { id: 'members', name: 'Members', icon: UserGroupIcon },
    { id: 'messages', name: 'Messages', icon: ChatBubbleLeftRightIcon },
    { id: 'settings', name: 'Settings', icon: Cog6ToothIcon },
  ]

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (status === 'authenticated' && projectId && mounted) {
      fetchProject()
      fetchTodos()
      fetchAgendas()
    }
  }, [status, projectId, mounted])

  const fetchProject = async () => {
    try {
      setLoading(true)
      const res = await fetch(`/api/projects/${projectId}`)
      const data = await res.json()

      if (data.success) {
        setProject(data.project)
        setEditedDescription(data.project.description || '')
        // Initialize settings form data
        setSettingsFormData({
          name: data.project.name,
          color: data.project.color,
          isPublic: data.project.isPublic || false,
          allowComments: data.project.allowComments !== false
        })
      } else {
        toast.error(data.error || 'Failed to fetch project')
        if (res.status === 404) {
          router.push('/projects')
        }
      }
    } catch (error) {
      console.error('Fetch project error:', error)
      toast.error('Failed to fetch project')
    } finally {
      setLoading(false)
    }
  }

  const fetchTodos = async () => {
    // For now, we'll store todos locally. In a real app, you'd have an API endpoint
    const savedTodos = localStorage.getItem(`project-${projectId}-todos`)
    if (savedTodos) {
      setTodos(JSON.parse(savedTodos))
    }
  }

  const fetchAgendas = async () => {
    // For now, we'll store agendas locally. In a real app, you'd have an API endpoint
    const savedAgendas = localStorage.getItem(`project-${projectId}-agendas`)
    if (savedAgendas) {
      setAgendas(JSON.parse(savedAgendas))
    }
  }

  const saveTodosToStorage = (newTodos: TodoItem[]) => {
    localStorage.setItem(`project-${projectId}-todos`, JSON.stringify(newTodos))
  }

  const saveAgendasToStorage = (newAgendas: AgendaItem[]) => {
    localStorage.setItem(`project-${projectId}-agendas`, JSON.stringify(newAgendas))
  }

  const handleSaveDescription = async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: editedDescription })
      })

      const data = await res.json()

      if (data.success) {
        toast.success('Description updated successfully!')
        setProject(prev => prev ? { ...prev, description: editedDescription } : null)
        setIsEditing(false)
      } else {
        toast.error(data.error || 'Failed to update description')
      }
    } catch (error) {
      console.error('Update description error:', error)
      toast.error('Failed to update description')
    }
  }

  const addTodo = () => {
    if (!newTodo.trim()) return

    const newTodoItem: TodoItem = {
      id: Date.now().toString(),
      title: newTodo,
      completed: false,
      createdAt: new Date().toISOString()
    }

    const updatedTodos = [...todos, newTodoItem]
    setTodos(updatedTodos)
    saveTodosToStorage(updatedTodos)
    setNewTodo('')
    toast.success('Todo added!')
  }

  const toggleTodo = (id: string) => {
    const updatedTodos = todos.map(todo => 
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    )
    setTodos(updatedTodos)
    saveTodosToStorage(updatedTodos)
  }

  const deleteTodo = (id: string) => {
    const updatedTodos = todos.filter(todo => todo.id !== id)
    setTodos(updatedTodos)
    saveTodosToStorage(updatedTodos)
    toast.success('Todo deleted!')
  }

  const getUserRole = (): string => {
    if (!session?.user?.id || !project) return 'GUEST'
    if (project.ownerId === session.user.id) return 'OWNER'
    
    const member = project.members.find(m => m.user.id === session.user.id)
    return member?.role || 'GUEST'
  }

  // Member management functions
  const handleMemberInvited = (member: any) => {
    // Refresh the project data to show the new member
    fetchProject()
  }

  const handleRemoveMember = async (memberId: string) => {
    if (!confirm('Are you sure you want to remove this member?')) return

    try {
      const res = await fetch(`/api/projects/${projectId}/members/${memberId}`, {
        method: 'DELETE'
      })
      const data = await res.json()

      if (data.success) {
        toast.success(data.message)
        fetchProject() // Refresh project data
      } else {
        toast.error(data.error || 'Failed to remove member')
      }
    } catch (error) {
      console.error('Remove member error:', error)
      toast.error('Failed to remove member')
    }
  }

  const handleUpdateMemberRole = async (memberId: string, newRole: 'ADMIN' | 'MEMBER') => {
    try {
      const res = await fetch(`/api/projects/${projectId}/members/${memberId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole })
      })
      const data = await res.json()

      if (data.success) {
        toast.success(data.message)
        fetchProject() // Refresh project data
      } else {
        toast.error(data.error || 'Failed to update member role')
      }
    } catch (error) {
      console.error('Update member role error:', error)
      toast.error('Failed to update member role')
    }
  }

  // Settings management functions
  const handleUpdateProjectSettings = async (settings: Partial<Project>) => {
    setSettingsLoading(true)
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      })
      const data = await res.json()

      if (data.success) {
        toast.success('Settings updated successfully!')
        setProject(prev => prev ? { ...prev, ...settings } : null)
        // Update form data to reflect saved changes
        setSettingsFormData(prev => ({ ...prev, ...settings }))
      } else {
        toast.error(data.error || 'Failed to update settings')
      }
    } catch (error) {
      console.error('Update settings error:', error)
      toast.error('Failed to update settings')
    } finally {
      setSettingsLoading(false)
    }
  }

  const handleSaveGeneralSettings = async () => {
    if (!settingsFormData.name.trim()) {
      toast.error('Project name is required')
      return
    }

    await handleUpdateProjectSettings({
      name: settingsFormData.name.trim(),
      color: settingsFormData.color
    })
  }

  if (!mounted || status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-center text-white">
          <h1 className="text-2xl font-bold mb-4">Project not found</h1>
          <Link href="/projects" className="text-blue-400 hover:underline">
            Back to Projects
          </Link>
        </div>
      </div>
    )
  }

  const userRole = getUserRole()

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
      <div className="pt-16">
        {/* Project Header */}
        <div className="bg-black/20 backdrop-blur-lg border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex items-center gap-4 mb-4">
              <Link 
                href="/projects"
                className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              >
                <ArrowLeftIcon className="w-5 h-5 text-white" />
              </Link>
              <div 
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: project.color }}
              />
              <h1 className="text-2xl font-bold text-white">{project.name}</h1>
              <span className="text-xs text-blue-400 bg-blue-500/20 px-2 py-1 rounded-full font-medium">
                {userRole}
              </span>
            </div>

            {/* Project Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-white/5 rounded-lg p-3">
                <div className="flex items-center gap-2 text-blue-300 mb-1">
                  <UserGroupIcon className="w-4 h-4" />
                  <span className="text-sm">Members</span>
                </div>
                <div className="text-xl font-bold text-white">{project.members.length + 1}</div>
              </div>
              <div className="bg-white/5 rounded-lg p-3">
                <div className="flex items-center gap-2 text-green-300 mb-1">
                  <CheckCircleIcon className="w-4 h-4" />
                  <span className="text-sm">Tasks</span>
                </div>
                <div className="text-xl font-bold text-white">{project.tasks.length}</div>
              </div>
              <div className="bg-white/5 rounded-lg p-3">
                <div className="flex items-center gap-2 text-purple-300 mb-1">
                  <ExclamationTriangleIcon className="w-4 h-4" />
                  <span className="text-sm">Milestones</span>
                </div>
                <div className="text-xl font-bold text-white">{project.milestones.length}</div>
              </div>
              <div className="bg-white/5 rounded-lg p-3">
                <div className="flex items-center gap-2 text-orange-300 mb-1">
                  <CalendarIcon className="w-4 h-4" />
                  <span className="text-sm">Todos</span>
                </div>
                <div className="text-xl font-bold text-white">{todos.length}</div>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex overflow-x-auto">
              <nav className="flex space-x-8">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'border-blue-500 text-blue-400'
                        : 'border-transparent text-blue-200 hover:text-white hover:border-gray-300'
                    }`}
                  >
                    <tab.icon className="w-4 h-4" />
                    {tab.name}
                  </button>
                ))}
              </nav>
            </div>
          </div>
        </div>

        {/* Tab Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="bg-black/20 backdrop-blur-lg rounded-xl border border-white/10 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">Project Description</h3>
                  {(userRole === 'OWNER' || userRole === 'ADMIN') && (
                    <button
                      onClick={() => setIsEditing(!isEditing)}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                    >
                      <PencilIcon className="w-4 h-4 text-blue-400" />
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-4">
                    <textarea
                      value={editedDescription}
                      onChange={(e) => setEditedDescription(e.target.value)}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={4}
                      placeholder="Enter project description..."
                    />
                    <div className="flex gap-3">
                      <button
                        onClick={handleSaveDescription}
                        className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-colors"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => {
                          setIsEditing(false)
                          setEditedDescription(project.description || '')
                        }}
                        className="px-4 py-2 text-blue-200 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-blue-200">
                    {project.description ? (
                      <p className="whitespace-pre-wrap">{project.description}</p>
                    ) : (
                      <p className="italic text-blue-300">No description yet. Click edit to add one.</p>
                    )}
                  </div>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-black/20 backdrop-blur-lg rounded-xl border border-white/10 p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Recent Tasks</h3>
                  {project.tasks.length === 0 ? (
                    <p className="text-blue-300 italic">No tasks yet</p>
                  ) : (
                    <div className="space-y-2">
                      {project.tasks.slice(0, 5).map((task) => (
                        <div key={task.id} className="flex items-center justify-between p-2 bg-white/5 rounded-lg">
                          <span className="text-white">{task.title}</span>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            task.status === 'DONE' ? 'bg-green-500/20 text-green-300' :
                            task.status === 'IN_PROGRESS' ? 'bg-blue-500/20 text-blue-300' :
                            'bg-gray-500/20 text-gray-300'
                          }`}>
                            {task.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-black/20 backdrop-blur-lg rounded-xl border border-white/10 p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Project Team</h3>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 p-2 bg-white/5 rounded-lg">
                      <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
                        {project.owner.name?.[0] || 'U'}
                      </div>
                      <div className="flex-1">
                        <div className="text-white font-medium">{project.owner.name}</div>
                        <div className="text-xs text-blue-300">Owner</div>
                      </div>
                    </div>
                    {project.members.map((member) => (
                      <div key={member.id} className="flex items-center gap-3 p-2 bg-white/5 rounded-lg">
                        <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-teal-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
                          {member.user.name?.[0] || 'U'}
                        </div>
                        <div className="flex-1">
                          <div className="text-white font-medium">{member.user.name}</div>
                          <div className="text-xs text-blue-300">{member.role}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'todos' && (
            <motion.div
              key="todos"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="bg-black/20 backdrop-blur-lg rounded-xl border border-white/10 p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Todo Lists</h3>
                
                {/* Add Todo */}
                <div className="flex gap-3 mb-6">
                  <input
                    type="text"
                    value={newTodo}
                    onChange={(e) => setNewTodo(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addTodo()}
                    className="flex-1 px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Add a new todo..."
                  />
                  <button
                    onClick={addTodo}
                    className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-colors flex items-center gap-2"
                  >
                    <PlusIcon className="w-4 h-4" />
                    Add
                  </button>
                </div>

                {/* Todo List */}
                <div className="space-y-2">
                  {todos.length === 0 ? (
                    <p className="text-blue-300 italic text-center py-8">No todos yet. Add your first todo above!</p>
                  ) : (
                    todos.map((todo) => (
                      <div key={todo.id} className="flex items-center gap-3 p-3 bg-white/5 rounded-lg group">
                        <input
                          type="checkbox"
                          checked={todo.completed}
                          onChange={() => toggleTodo(todo.id)}
                          className="w-4 h-4 text-blue-600 bg-white/20 border-white/30 rounded focus:ring-blue-500 focus:ring-2"
                        />
                        <span className={`flex-1 ${todo.completed ? 'line-through text-blue-400' : 'text-white'}`}>
                          {todo.title}
                        </span>
                        <button
                          onClick={() => deleteTodo(todo.id)}
                          className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/20 rounded text-red-400 transition-all"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'tasks' && (
            <motion.div
              key="tasks"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <TaskManager
                projectId={projectId}
                userRole={userRole}
                members={project.members}
                owner={project.owner}
              />
            </motion.div>
          )}

          {activeTab === 'agendas' && (
            <motion.div
              key="agendas"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="bg-black/20 backdrop-blur-lg rounded-xl border border-white/10 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-white">Meeting Agendas</h3>
                  <button
                    onClick={() => setShowAddAgenda(true)}
                    className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-colors flex items-center gap-2"
                  >
                    <PlusIcon className="w-4 h-4" />
                    New Agenda
                  </button>
                </div>

                {agendas.length === 0 ? (
                  <div className="text-center py-12">
                    <CalendarIcon className="w-12 h-12 text-blue-400 mx-auto mb-4" />
                    <p className="text-blue-300 italic mb-4">No agendas yet</p>
                    <button
                      onClick={() => setShowAddAgenda(true)}
                      className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-colors"
                    >
                      Create your first agenda
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {agendas.map((agenda) => (
                      <div key={agenda.id} className="bg-white/5 rounded-lg p-4 border border-white/10">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h4 className="text-white font-semibold">{agenda.title}</h4>
                            {agenda.scheduledFor && (
                              <p className="text-blue-300 text-sm mt-1" suppressHydrationWarning>
                                {new Date(agenda.scheduledFor).toLocaleDateString()} at {' '}
                                {new Date(agenda.scheduledFor).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                              </p>
                            )}
                          </div>
                          <button
                            onClick={() => {
                              const updatedAgendas = agendas.filter(a => a.id !== agenda.id)
                              setAgendas(updatedAgendas)
                              saveAgendasToStorage(updatedAgendas)
                              toast.success('Agenda deleted!')
                            }}
                            className="p-1 hover:bg-red-500/20 rounded text-red-400 transition-colors"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                        
                        {agenda.description && (
                          <p className="text-blue-200 text-sm mb-3">{agenda.description}</p>
                        )}
                        
                        {agenda.topics.length > 0 && (
                          <div className="mb-3">
                            <p className="text-blue-300 text-sm font-medium mb-2">Topics:</p>
                            <ul className="space-y-1">
                              {agenda.topics.map((topic, index) => (
                                <li key={index} className="text-blue-200 text-sm flex items-center gap-2">
                                  <div className="w-1 h-1 bg-blue-400 rounded-full" />
                                  {topic}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        
                        {agenda.notes && (
                          <div>
                            <p className="text-blue-300 text-sm font-medium mb-2">Notes:</p>
                            <p className="text-blue-200 text-sm whitespace-pre-wrap">{agenda.notes}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add Agenda Modal */}
              {showAddAgenda && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-black/80 backdrop-blur-lg border border-white/20 rounded-xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto"
                  >
                    <h3 className="text-xl font-semibold text-white mb-4">Create New Agenda</h3>
                    <AgendaForm 
                      onSave={(agendaData) => {
                        const newAgenda: AgendaItem = {
                          id: Date.now().toString(),
                          ...agendaData
                        }
                        const updatedAgendas = [...agendas, newAgenda]
                        setAgendas(updatedAgendas)
                        saveAgendasToStorage(updatedAgendas)
                        setShowAddAgenda(false)
                        toast.success('Agenda created!')
                      }}
                      onCancel={() => setShowAddAgenda(false)}
                    />
                  </motion.div>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'members' && (
            <motion.div
              key="members"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="bg-black/20 backdrop-blur-lg rounded-xl border border-white/10 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-white">Team Members</h3>
                  {(userRole === 'OWNER' || userRole === 'ADMIN') && (
                    <button 
                      onClick={() => setShowInviteMember(true)}
                      className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 transition-colors flex items-center gap-2"
                    >
                      <PlusIcon className="w-4 h-4" />
                      Invite Member
                    </button>
                  )}
                </div>

                <div className="space-y-4">
                  {/* Owner */}
                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-lg font-medium">
                        {project.owner.name?.[0]?.toUpperCase() || 'U'}
                      </div>
                      <div>
                        <div className="text-white font-medium">{project.owner.name}</div>
                        <div className="text-blue-300 text-sm">{project.owner.email}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs bg-blue-500/20 text-blue-300 px-2 py-1 rounded-full font-medium">
                        OWNER
                      </span>
                    </div>
                  </div>

                  {/* Members */}
                  {project.members.map((member) => (
                    <div key={member.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-teal-600 rounded-full flex items-center justify-center text-white text-lg font-medium">
                          {member.user.name?.[0]?.toUpperCase() || 'U'}
                        </div>
                        <div>
                          <div className="text-white font-medium">{member.user.name}</div>
                          <div className="text-blue-300 text-sm">{member.user.email}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                          member.role === 'ADMIN' ? 'bg-purple-500/20 text-purple-300' :
                          'bg-green-500/20 text-green-300'
                        }`}>
                          {member.role}
                        </span>
                        {userRole === 'OWNER' && (
                          <div className="relative">
                            <button 
                              onClick={() => setMemberMenuOpen(memberMenuOpen === member.id ? null : member.id)}
                              className="p-1 hover:bg-white/10 rounded text-gray-400 transition-colors"
                            >
                              <EllipsisVerticalIcon className="w-4 h-4" />
                            </button>
                            {memberMenuOpen === member.id && (
                              <div className="absolute right-0 top-8 bg-black/90 backdrop-blur-lg border border-white/20 rounded-lg py-1 w-48 z-10">
                                <button
                                  onClick={() => {
                                    handleUpdateMemberRole(member.id, member.role === 'ADMIN' ? 'MEMBER' : 'ADMIN')
                                    setMemberMenuOpen(null)
                                  }}
                                  className="w-full px-3 py-2 text-left text-white hover:bg-white/10 transition-colors text-sm"
                                >
                                  Make {member.role === 'ADMIN' ? 'Member' : 'Admin'}
                                </button>
                                <button
                                  onClick={() => {
                                    handleRemoveMember(member.id)
                                    setMemberMenuOpen(null)
                                  }}
                                  className="w-full px-3 py-2 text-left text-red-300 hover:bg-red-500/10 transition-colors text-sm"
                                >
                                  Remove Member
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

                  {project.members.length === 0 && (
                    <div className="text-center py-8">
                      <UserGroupIcon className="w-12 h-12 text-blue-400 mx-auto mb-4" />
                      <p className="text-blue-300 italic">No team members yet</p>
                      {(userRole === 'OWNER' || userRole === 'ADMIN') && (
                        <p className="text-blue-400 text-sm mt-2">Invite your first team member to get started</p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Share Project */}
              <ShareProject 
                projectId={projectId}
                initialShareToken={project.shareToken}
              />

              {/* Invite Member Modal */}
              {showInviteMember && (
                <InviteMember
                  projectId={projectId}
                  onClose={() => setShowInviteMember(false)}
                  onSuccess={handleMemberInvited}
                />
              )}
            </motion.div>
          )}

          {activeTab === 'messages' && (
            <motion.div
              key="messages"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="bg-black/20 backdrop-blur-lg rounded-xl border border-white/10 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                    <ChatBubbleLeftRightIcon className="w-6 h-6 text-blue-400" />
                    Team Messages
                  </h3>
                  <Link
                    href="/messages"
                    className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white rounded-lg transition-all duration-300 flex items-center gap-2"
                  >
                    <ChatBubbleLeftRightIcon className="w-4 h-4" />
                    Open Messages
                  </Link>
                </div>
                
                <div className="space-y-4">
                  <div className="text-center py-12 bg-white/5 rounded-lg border-2 border-dashed border-white/20">
                    <ChatBubbleLeftRightIcon className="w-16 h-16 text-blue-400 mx-auto mb-4 opacity-50" />
                    <h4 className="text-xl font-semibold text-white mb-2">Connect with Your Team</h4>
                    <p className="text-blue-300 mb-6 max-w-md mx-auto">
                      Send messages directly to project members to discuss tasks, share ideas, and collaborate effectively.
                    </p>
                    
                    {/* Team Members List for Quick Messaging */}
                    <div className="max-w-2xl mx-auto">
                      <h5 className="text-white font-medium mb-4">Send a message to:</h5>
                      <div className="grid gap-3">
                        {/* Project Owner */}
                        {project.owner.id !== session?.user?.id && (
                          <Link
                            href={`/messages?email=${encodeURIComponent(project.owner.email)}`}
                            className="flex items-center gap-3 p-3 bg-white/10 hover:bg-white/20 rounded-lg transition-all duration-200 group"
                          >
                            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                              {project.owner.name?.[0] || 'U'}
                            </div>
                            <div className="flex-1 text-left">
                              <div className="text-white font-medium group-hover:text-blue-300 transition-colors">
                                {project.owner.name}
                              </div>
                              <div className="text-xs text-blue-400">Project Owner</div>
                            </div>
                            <ChatBubbleLeftRightIcon className="w-5 h-5 text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </Link>
                        )}
                        
                        {/* Project Members */}
                        {project.members
                          .filter(member => member.user.id !== session?.user?.id)
                          .map((member) => (
                            <Link
                              key={member.id}
                              href={`/messages?email=${encodeURIComponent(member.user.email)}`}
                              className="flex items-center gap-3 p-3 bg-white/10 hover:bg-white/20 rounded-lg transition-all duration-200 group"
                            >
                              <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-teal-600 rounded-full flex items-center justify-center text-white font-semibold">
                                {member.user.name?.[0] || 'U'}
                              </div>
                              <div className="flex-1 text-left">
                                <div className="text-white font-medium group-hover:text-blue-300 transition-colors">
                                  {member.user.name}
                                </div>
                                <div className="text-xs text-blue-400">{member.role}</div>
                              </div>
                              <ChatBubbleLeftRightIcon className="w-5 h-5 text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </Link>
                          ))
                        }
                      </div>
                      
                      {project.members.filter(member => member.user.id !== session?.user?.id).length === 0 && project.owner.id === session?.user?.id && (
                        <div className="text-blue-300 italic">
                          <p>No other team members to message yet.</p>
                          <p className="text-sm mt-1">Invite members in the Members tab to start collaborating!</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* General Settings */}
              <div className="bg-black/20 backdrop-blur-lg rounded-xl border border-white/10 p-6">
                <h3 className="text-lg font-semibold text-white mb-6">General Settings</h3>
                
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-blue-200 mb-2">
                      Project Name
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={settingsFormData.name}
                        onChange={(e) => setSettingsFormData(prev => ({ ...prev, name: e.target.value }))}
                        readOnly={userRole !== 'OWNER'}
                        className={`flex-1 px-3 py-2 border rounded-lg text-white placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                          userRole === 'OWNER' 
                            ? 'bg-white/10 border-white/20' 
                            : 'bg-white/5 border-white/10 cursor-not-allowed'
                        }`}
                      />
                      {userRole === 'OWNER' && (
                        <button
                          onClick={handleSaveGeneralSettings}
                          disabled={settingsLoading || settingsFormData.name === project.name}
                          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                            settingsLoading || settingsFormData.name === project.name
                              ? 'bg-gray-500/20 text-gray-400 cursor-not-allowed'
                              : 'bg-blue-600 hover:bg-blue-700 text-white'
                          }`}
                        >
                          {settingsLoading ? 'Saving...' : 'Save'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-blue-200 mb-2">
                      Project Color
                    </label>
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-8 h-8 rounded-full border-2 border-white"
                        style={{ backgroundColor: settingsFormData.color }}
                      />
                      <input
                        type="color"
                        value={settingsFormData.color}
                        onChange={(e) => {
                          setSettingsFormData(prev => ({ ...prev, color: e.target.value }))
                          if (userRole === 'OWNER') {
                            // Auto-save color changes
                            handleUpdateProjectSettings({ color: e.target.value })
                          }
                        }}
                        disabled={userRole !== 'OWNER'}
                        className={`w-16 h-8 rounded border-0 cursor-pointer ${
                          userRole !== 'OWNER' ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                      />
                      <span className="text-blue-300 text-sm">{settingsFormData.color}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-blue-200 mb-2">
                      Created
                    </label>
                    <p className="text-blue-300 text-sm" suppressHydrationWarning>
                      {new Date(project.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-blue-200 mb-2">
                      Last Updated
                    </label>
                    <p className="text-blue-300 text-sm" suppressHydrationWarning>
                      {new Date(project.updatedAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
              </div>

              {/* Privacy Settings */}
              <div className="bg-black/20 backdrop-blur-lg rounded-xl border border-white/10 p-6">
                <h3 className="text-lg font-semibold text-white mb-6">Privacy & Access</h3>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                    <div>
                      <div className="text-white font-medium">Public Project</div>
                      <div className="text-blue-300 text-sm">Allow anyone with the link to view this project</div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={settingsFormData.isPublic}
                        onChange={(e) => {
                          if (userRole === 'OWNER') {
                            const newValue = e.target.checked
                            setSettingsFormData(prev => ({ ...prev, isPublic: newValue }))
                            handleUpdateProjectSettings({ isPublic: newValue })
                          }
                        }}
                        disabled={userRole !== 'OWNER' || settingsLoading}
                      />
                      <div className={`w-11 h-6 bg-white/20 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600 ${
                        settingsLoading ? 'opacity-50' : ''
                      }`}></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                    <div>
                      <div className="text-white font-medium">Allow Comments</div>
                      <div className="text-blue-300 text-sm">Let team members comment on tasks and milestones</div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={settingsFormData.allowComments}
                        onChange={(e) => {
                          if (userRole === 'OWNER') {
                            const newValue = e.target.checked
                            setSettingsFormData(prev => ({ ...prev, allowComments: newValue }))
                            handleUpdateProjectSettings({ allowComments: newValue })
                          }
                        }}
                        disabled={userRole !== 'OWNER' || settingsLoading}
                      />
                      <div className={`w-11 h-6 bg-white/20 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600 ${
                        settingsLoading ? 'opacity-50' : ''
                      }`}></div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Danger Zone */}
              {userRole === 'OWNER' && (
                <div className="bg-red-900/20 backdrop-blur-lg rounded-xl border border-red-500/20 p-6">
                  <h3 className="text-lg font-semibold text-red-300 mb-6">Danger Zone</h3>
                  
                  <div className="space-y-4">
                    <div className="border border-red-500/20 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-red-300 font-medium">Archive Project</div>
                          <div className="text-red-200/70 text-sm">Hide this project from your dashboard</div>
                        </div>
                        <button className="px-4 py-2 border border-red-500/30 text-red-300 rounded-lg hover:bg-red-500/10 transition-colors">
                          Archive
                        </button>
                      </div>
                    </div>

                    <div className="border border-red-500/20 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-red-300 font-medium">Delete Project</div>
                          <div className="text-red-200/70 text-sm">Permanently delete this project and all its data</div>
                        </div>
                        <button className="px-4 py-2 bg-red-600/20 border border-red-500/30 text-red-300 rounded-lg hover:bg-red-600/30 transition-colors">
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}