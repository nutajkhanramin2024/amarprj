'use client'

import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { useSession } from 'next-auth/react'
import { PlusCircle, Image, X, Send, Upload, Camera } from 'lucide-react'
import ImageViewer from './ImageViewer'

interface CreatePostProps {
  onPostCreated?: () => void
}

export default function CreatePost({ onPostCreated }: CreatePostProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { data: session } = useSession()

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    console.log('Selected file:', {
      name: file.name,
      type: file.type,
      size: file.size,
      lastModified: file.lastModified
    })

    // Validate file type by MIME type and extension
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png']
    const fileName = file.name.toLowerCase()
    const allowedExtensions = ['.jpg', '.jpeg', '.png']
    const hasValidExtension = allowedExtensions.some(ext => fileName.endsWith(ext))
    
    if (!allowedTypes.includes(file.type) && !hasValidExtension) {
      console.error('Invalid file type:', file.type, 'File name:', file.name)
      setError(`Invalid file type: ${file.type}. Only PNG, JPG, and JPEG files are allowed.`)
      return
    }
    
    // Additional validation: if MIME type is missing or generic, check extension
    if ((file.type === '' || file.type === 'application/octet-stream') && !hasValidExtension) {
      console.error('Unknown file type with invalid extension:', file.name)
      setError('Invalid file type. Only PNG, JPG, and JPEG files are allowed.')
      return
    }

    // Validate file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      console.error('File too large:', file.size)
      setError(`File size too large: ${(file.size / 1024 / 1024).toFixed(2)}MB. Maximum 10MB allowed.`)
      return
    }

    setSelectedFile(file)
    setImageUrl('') // Clear URL input when file is selected
    
    // Create preview
    const reader = new FileReader()
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string)
    }
    reader.onerror = (e) => {
      console.error('FileReader error:', e)
      setError('Failed to read the selected file. Please try again.')
    }
    reader.readAsDataURL(file)
    setError('')
  }

  const removeImage = () => {
    setSelectedFile(null)
    setImagePreview('')
    setImageUrl('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const uploadImage = async (file: File): Promise<string> => {
    console.log('Starting upload for file:', file.name, 'Type:', file.type, 'Size:', file.size)
    
    const formData = new FormData()
    formData.append('image', file)
    formData.append('type', 'post')

    console.log('Sending upload request to /api/upload')
    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    })

    console.log('Upload response status:', response.status, response.statusText)

    if (!response.ok) {
      const data = await response.json()
      console.error('Upload failed:', data)
      throw new Error(data.error || 'Failed to upload image')
    }

    const data = await response.json()
    console.log('Upload successful:', data)
    return data.url
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim()) return

    setLoading(true)
    setError('')

    try {
      let finalImageUrl = imageUrl.trim()
      
      // If a file is selected, upload it first
      if (selectedFile) {
        setUploading(true)
        finalImageUrl = await uploadImage(selectedFile)
        setUploading(false)
      }

      const response = await fetch('/api/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: title.trim() || undefined,
          content: content.trim(),
          imageUrl: finalImageUrl || undefined,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to create post')
      }

      // Reset form
      setTitle('')
      setContent('')
      setImageUrl('')
      removeImage()
      setIsOpen(false)
      
      // Notify parent component
      if (onPostCreated) {
        onPostCreated()
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to create post')
    } finally {
      setLoading(false)
      setUploading(false)
    }
  }

  if (!session) {
    return null
  }

  return (
    <div className="mb-8">
      {!isOpen ? (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setIsOpen(true)}
          className="w-full bg-gray-900/80 backdrop-blur-sm border border-gray-700 rounded-2xl p-6 text-left hover:border-cyan-500/50 transition-all duration-300 group"
        >
          <div className="flex items-center space-x-4">
            <div className="bg-gradient-to-r from-cyan-500 to-purple-600 w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold">
              {session.user?.name?.[0]?.toUpperCase() || session.user?.email?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1">
              <p className="text-gray-400 group-hover:text-gray-300 transition-colors">
                What's on your mind, {session.user?.name || 'there'}?
              </p>
            </div>
            <PlusCircle className="w-6 h-6 text-cyan-400 group-hover:text-cyan-300 transition-colors" />
          </div>
        </motion.button>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-900/80 backdrop-blur-sm border border-gray-700 rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold bg-gradient-to-r from-cyan-400 to-purple-600 bg-clip-text text-transparent">
              Create New Post
            </h3>
            <button
              onClick={() => {
                setIsOpen(false)
                setTitle('')
                setContent('')
                removeImage()
                setError('')
              }}
              className="text-gray-400 hover:text-gray-300 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Title Input */}
            <div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Title (optional)"
                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
                maxLength={100}
              />
            </div>

            {/* Content Textarea */}
            <div>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="What's happening?"
                required
                rows={4}
                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300 resize-none"
                maxLength={2000}
              />
              <div className="flex justify-between items-center mt-2">
                <span className="text-xs text-gray-500">
                  {content.length}/2000 characters
                </span>
              </div>
            </div>

            {/* Image Upload Options */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-300">Add Image</span>
                <div className="flex items-center space-x-2">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center space-x-2 bg-cyan-600 hover:bg-cyan-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Upload Photo</span>
                  </motion.button>
                </div>
              </div>
              
              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,image/png,image/jpeg,image/jpg"
                onChange={handleFileSelect}
                className="hidden"
              />
              
              {/* URL Input (alternative to file upload) */}
              {!selectedFile && (
                <div className="flex items-center space-x-2">
                  <Image className="w-5 h-5 text-gray-400" />
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Or paste image URL"
                    className="flex-1 bg-gray-800 border border-gray-600 rounded-lg px-4 py-2 text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
                  />
                </div>
              )}
            </div>

            {/* Image Preview */}
            {(imagePreview || imageUrl) && (
              <div className="relative group">
                <img
                  src={imagePreview || imageUrl}
                  alt="Preview"
                  className="max-w-full h-40 object-cover rounded-lg border border-gray-600 cursor-pointer transition-all duration-300 hover:scale-105"
                  onClick={() => setIsImageViewerOpen(true)}
                  onError={() => {
                    if (imageUrl) setImageUrl('')
                    if (imagePreview) removeImage()
                  }}
                />
                <div
                  className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center cursor-pointer rounded-lg"
                  onClick={() => setIsImageViewerOpen(true)}
                >
                  <div className="bg-black/50 backdrop-blur-sm rounded-full p-2 transform translate-y-1 group-hover:translate-y-0 transition-transform duration-300">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                    </svg>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={removeImage}
                  className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white rounded-full p-1 transition-colors z-10"
                >
                  <X className="w-4 h-4" />
                </button>
                {selectedFile && (
                  <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs z-10">
                    {selectedFile.name}
                  </div>
                )}
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-3 text-red-400 text-sm">
                {error}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false)
                  setTitle('')
                  setContent('')
                  removeImage()
                  setError('')
                }}
                className="px-6 py-2 border border-gray-600 text-gray-300 hover:text-white hover:border-gray-500 rounded-lg font-medium transition-all duration-300"
              >
                Cancel
              </button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading || uploading || !content.trim()}
                className="flex items-center space-x-2 bg-gradient-to-r from-cyan-500 to-purple-600 text-white px-6 py-2 rounded-lg font-medium hover:from-cyan-600 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-cyan-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading || uploading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    <span>{uploading ? 'Uploading...' : 'Posting...'}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    <span>Post</span>
                  </>
                )}
              </motion.button>
            </div>
          </form>
        </motion.div>
      )}
      
      {/* Image Viewer Modal */}
      <ImageViewer
        isOpen={isImageViewerOpen}
        imageUrl={imagePreview || imageUrl}
        imageAlt="Post preview image"
        onClose={() => setIsImageViewerOpen(false)}
      />
    </div>
  )
}
