'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ZoomIn, ZoomOut, RotateCw, Download, Maximize2 } from 'lucide-react'

interface ImageViewerProps {
  isOpen: boolean
  imageUrl: string
  imageAlt?: string
  onClose: () => void
}

export default function ImageViewer({ isOpen, imageUrl, imageAlt, onClose }: ImageViewerProps) {
  const [scale, setScale] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setScale(1)
      setRotation(0)
      setPosition({ x: 0, y: 0 })
    }
  }, [isOpen])

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return

      switch (e.key) {
        case 'Escape':
          onClose()
          break
        case '=':
        case '+':
          e.preventDefault()
          handleZoomIn()
          break
        case '-':
          e.preventDefault()
          handleZoomOut()
          break
        case 'r':
        case 'R':
          e.preventDefault()
          handleRotate()
          break
        case '0':
          e.preventDefault()
          handleReset()
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }

    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  const handleZoomIn = () => {
    setScale(prev => Math.min(prev * 1.5, 5))
  }

  const handleZoomOut = () => {
    setScale(prev => Math.max(prev / 1.5, 0.2))
  }

  const handleRotate = () => {
    setRotation(prev => prev + 90)
  }

  const handleReset = () => {
    setScale(1)
    setRotation(0)
    setPosition({ x: 0, y: 0 })
  }

  const handleDownload = async () => {
    try {
      const response = await fetch(imageUrl)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `image-${Date.now()}.jpg`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Download failed:', error)
    }
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale > 1) {
      setIsDragging(true)
      setDragStart({
        x: e.clientX - position.x,
        y: e.clientY - position.y
      })
    }
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging && scale > 1) {
      setPosition({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      })
    }
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? -0.2 : 0.2
    setScale(prev => Math.max(0.2, Math.min(5, prev + delta)))
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/95 backdrop-blur-sm z-[100000] flex items-center justify-center"
        onClick={onClose}
      >
        {/* Controls Bar */}
        <motion.div
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -50, opacity: 0 }}
          className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-gray-900/90 backdrop-blur-md border border-gray-600 rounded-2xl px-6 py-3 flex items-center space-x-4 z-[100001]"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={handleZoomOut}
            className="text-gray-300 hover:text-white transition-colors p-2 rounded-lg hover:bg-gray-700/50"
            title="Zoom Out (-)"
          >
            <ZoomOut className="w-5 h-5" />
          </button>
          
          <span className="text-gray-300 text-sm font-mono min-w-[60px] text-center">
            {Math.round(scale * 100)}%
          </span>
          
          <button
            onClick={handleZoomIn}
            className="text-gray-300 hover:text-white transition-colors p-2 rounded-lg hover:bg-gray-700/50"
            title="Zoom In (+)"
          >
            <ZoomIn className="w-5 h-5" />
          </button>
          
          <div className="w-px h-6 bg-gray-600"></div>
          
          <button
            onClick={handleRotate}
            className="text-gray-300 hover:text-white transition-colors p-2 rounded-lg hover:bg-gray-700/50"
            title="Rotate (R)"
          >
            <RotateCw className="w-5 h-5" />
          </button>
          
          <button
            onClick={handleReset}
            className="text-gray-300 hover:text-white transition-colors p-2 rounded-lg hover:bg-gray-700/50"
            title="Reset (0)"
          >
            <Maximize2 className="w-5 h-5" />
          </button>
          
          <button
            onClick={handleDownload}
            className="text-gray-300 hover:text-white transition-colors p-2 rounded-lg hover:bg-gray-700/50"
            title="Download"
          >
            <Download className="w-5 h-5" />
          </button>
          
          <div className="w-px h-6 bg-gray-600"></div>
          
          <button
            onClick={onClose}
            className="text-gray-300 hover:text-red-400 transition-colors p-2 rounded-lg hover:bg-gray-700/50"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </motion.div>

        {/* Image Container */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
          className="relative w-full h-full flex items-center justify-center overflow-hidden"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onWheel={handleWheel}
          style={{ cursor: isDragging ? 'grabbing' : scale > 1 ? 'grab' : 'default' }}
        >
          <motion.img
            src={imageUrl}
            alt={imageAlt || 'Full screen image'}
            className="max-w-none select-none"
            style={{
              transform: `scale(${scale}) rotate(${rotation}deg) translate(${position.x}px, ${position.y}px)`,
              transformOrigin: 'center center',
              transition: isDragging ? 'none' : 'transform 0.3s ease-out',
            }}
            draggable={false}
            onLoad={(e) => {
              const img = e.target as HTMLImageElement
              const maxWidth = window.innerWidth * 0.9
              const maxHeight = window.innerHeight * 0.8
              const imgAspect = img.naturalWidth / img.naturalHeight
              const containerAspect = maxWidth / maxHeight

              if (imgAspect > containerAspect) {
                // Image is wider
                img.style.width = `${maxWidth}px`
                img.style.height = 'auto'
              } else {
                // Image is taller
                img.style.height = `${maxHeight}px`
                img.style.width = 'auto'
              }
            }}
          />
        </motion.div>

        {/* Help Text */}
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 50, opacity: 0 }}
          className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-gray-900/80 backdrop-blur-md border border-gray-600 rounded-xl px-4 py-2 text-gray-400 text-sm"
        >
          <div className="flex items-center space-x-4 text-xs">
            <span>Scroll: Zoom</span>
            <span>•</span>
            <span>Drag: Pan</span>
            <span>•</span>
            <span>R: Rotate</span>
            <span>•</span>
            <span>0: Reset</span>
            <span>•</span>
            <span>Esc: Close</span>
          </div>
        </motion.div>

        {/* Loading State */}
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ delay: 0.5 }}
          className="absolute inset-0 flex items-center justify-center"
        >
          <div className="bg-gray-900/90 backdrop-blur-md border border-gray-600 rounded-2xl p-8 flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-cyan-400 border-t-transparent"></div>
            <p className="text-gray-300 text-lg">Loading image...</p>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}