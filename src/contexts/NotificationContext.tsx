'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useSession } from 'next-auth/react'
import { toast } from 'react-hot-toast'

interface NotificationContextType {
  unreadCount: number
  refreshUnreadCount: () => Promise<void>
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { data: session } = useSession()
  const [unreadCount, setUnreadCount] = useState(0)

  const fetchUnreadCount = async () => {
    if (!session?.user?.id) {
      setUnreadCount(0)
      return
    }
    
    try {
      const res = await fetch('/api/messages/unread-count')
      const data = await res.json()
      if (data.success) {
        const newCount = data.count
        
        // Show toast notification if count increased (new message received)
        if (newCount > unreadCount && unreadCount > 0) {
          toast.success('📬 You have a new message!', {
            duration: 4000,
            position: 'top-right',
          })
        }
        
        setUnreadCount(newCount)
      }
    } catch (error) {
      console.error('Error fetching unread count:', error)
    }
  }

  const refreshUnreadCount = async () => {
    await fetchUnreadCount()
  }

  useEffect(() => {
    if (session?.user?.id) {
      fetchUnreadCount()
      
      // Poll for new messages every 15 seconds for real-time updates
      const interval = setInterval(fetchUnreadCount, 15000)
      return () => clearInterval(interval)
    } else {
      setUnreadCount(0)
    }
  }, [session?.user?.id])

  // Listen for focus events to refresh count when user returns to tab
  useEffect(() => {
    const handleFocus = () => {
      if (session?.user?.id) {
        fetchUnreadCount()
      }
    }

    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [session?.user?.id])

  return (
    <NotificationContext.Provider value={{ unreadCount, refreshUnreadCount }}>
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotifications() {
  const context = useContext(NotificationContext)
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider')
  }
  return context
}