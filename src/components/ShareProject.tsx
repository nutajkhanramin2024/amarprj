'use client'

import { useState, useEffect } from 'react'
import { ClipboardIcon, CheckIcon, ArrowPathIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

interface ShareProjectProps {
  projectId: string
  initialShareToken?: string
}

const ShareProject: React.FC<ShareProjectProps> = ({
  projectId,
  initialShareToken
}) => {
  const [shareToken, setShareToken] = useState(initialShareToken || '')
  const [copied, setCopied] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [shareUrl, setShareUrl] = useState('')

  useEffect(() => {
    if (typeof window !== 'undefined' && shareToken) {
      setShareUrl(`${window.location.origin}/projects/join/${shareToken}`)
    }
  }, [shareToken])

  const fetchShareLink = async () => {
    try {
      const response = await fetch(`/api/projects/${projectId}/share`)
      const data = await response.json()

      if (response.ok) {
        setShareToken(data.shareToken)
        setShareUrl(data.shareUrl)
      } else {
        toast.error(data.error || 'Failed to fetch share link')
      }
    } catch (error) {
      console.error('Fetch share link error:', error)
      toast.error('Network error. Please try again.')
    }
  }

  const regenerateShareLink = async () => {
    setIsGenerating(true)
    try {
      const response = await fetch(`/api/projects/${projectId}/share`, {
        method: 'POST'
      })
      const data = await response.json()

      if (response.ok) {
        setShareToken(data.shareToken)
        setShareUrl(data.shareUrl)
        toast.success('Share link regenerated successfully!')
      } else {
        toast.error(data.error || 'Failed to regenerate share link')
      }
    } catch (error) {
      console.error('Regenerate share link error:', error)
      toast.error('Network error. Please try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  const copyToClipboard = async () => {
    if (!shareUrl) {
      await fetchShareLink()
      return
    }

    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      toast.success('Share link copied to clipboard!')
      
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error('Copy to clipboard error:', error)
      toast.error('Failed to copy to clipboard')
    }
  }

  // Load share link on component mount if not provided
  useEffect(() => {
    if (!shareToken) {
      fetchShareLink()
    }
  }, [projectId, shareToken])

  return (
    <div className="bg-black/20 backdrop-blur-lg rounded-xl border border-white/10 p-6">
      <h3 className="text-lg font-semibold text-white mb-4">Share Project</h3>
      <p className="text-blue-200 text-sm mb-4">Share this project with others using a secure invite link.</p>
      
      <div className="space-y-3">
        <div className="flex gap-3">
          <input
            type="text"
            value={shareUrl}
            readOnly
            className="flex-1 px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-blue-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Loading share link..."
          />
          <button 
            onClick={copyToClipboard}
            disabled={!shareUrl}
            className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {copied ? (
              <CheckIcon className="w-4 h-4" />
            ) : (
              <ClipboardIcon className="w-4 h-4" />
            )}
            {copied ? 'Copied!' : 'Copy Link'}
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={regenerateShareLink}
            disabled={isGenerating}
            className="text-sm text-blue-400 hover:text-blue-300 transition-colors disabled:opacity-50 flex items-center gap-1"
          >
            {isGenerating ? (
              <div className="w-3 h-3 border-2 border-blue-400/30 border-t-blue-400 rounded-full animate-spin" />
            ) : (
              <ArrowPathIcon className="w-3 h-3" />
            )}
            {isGenerating ? 'Regenerating...' : 'Regenerate Link'}
          </button>
          <span className="text-xs text-blue-300">
            Regenerating will invalidate the current link
          </span>
        </div>
      </div>
    </div>
  )
}

export default ShareProject
