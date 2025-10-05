'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { useIsMobile, useIsTablet, useIsDesktop } from '@/hooks/useResponsive'

// Responsive Container
interface ResponsiveContainerProps {
  children: React.ReactNode
  className?: string
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | '7xl'
}

export function ResponsiveContainer({ 
  children, 
  className = '', 
  maxWidth = '6xl' 
}: ResponsiveContainerProps) {
  return (
    <div className={`w-full mx-auto px-4 sm:px-6 lg:px-8 max-w-${maxWidth} ${className}`}>
      {children}
    </div>
  )
}

// Responsive Grid
interface ResponsiveGridProps {
  children: React.ReactNode
  className?: string
  cols?: {
    xs?: number
    sm?: number
    md?: number
    lg?: number
    xl?: number
    '2xl'?: number
  }
  gap?: {
    xs?: number
    sm?: number
    md?: number
    lg?: number
    xl?: number
    '2xl'?: number
  }
}

export function ResponsiveGrid({ 
  children, 
  className = '',
  cols = { xs: 1, sm: 2, md: 2, lg: 3, xl: 4 },
  gap = { xs: 4, sm: 6 }
}: ResponsiveGridProps) {
  const getGridCols = (colCount?: number) => {
    if (!colCount) return ''
    return `grid-cols-${colCount}`
  }
  
  const getGap = (gapSize?: number) => {
    if (!gapSize) return ''
    return `gap-${gapSize}`
  }

  const gridClasses = [
    'grid',
    cols.xs && getGridCols(cols.xs),
    cols.sm && `sm:${getGridCols(cols.sm)}`,
    cols.md && `md:${getGridCols(cols.md)}`,
    cols.lg && `lg:${getGridCols(cols.lg)}`,
    cols.xl && `xl:${getGridCols(cols.xl)}`,
    cols['2xl'] && `2xl:${getGridCols(cols['2xl'])}`,
    gap.xs && getGap(gap.xs),
    gap.sm && `sm:${getGap(gap.sm)}`,
    gap.md && `md:${getGap(gap.md)}`,
    gap.lg && `lg:${getGap(gap.lg)}`,
    gap.xl && `xl:${getGap(gap.xl)}`,
    gap['2xl'] && `2xl:${getGap(gap['2xl'])}`,
    className
  ].filter(Boolean).join(' ')

  return (
    <div className={gridClasses}>
      {children}
    </div>
  )
}

// Responsive Card
interface ResponsiveCardProps {
  children: React.ReactNode
  className?: string
  padding?: 'sm' | 'md' | 'lg'
  hover?: boolean
  animate?: boolean
}

export function ResponsiveCard({ 
  children, 
  className = '', 
  padding = 'md',
  hover = true,
  animate = true
}: ResponsiveCardProps) {
  const paddingClasses = {
    sm: 'p-3 sm:p-4',
    md: 'p-4 sm:p-6',
    lg: 'p-6 sm:p-8'
  }

  const baseClasses = [
    'bg-gray-900/80 backdrop-blur-sm border border-gray-700 rounded-xl sm:rounded-2xl',
    paddingClasses[padding],
    hover && 'hover:border-cyan-500/30 transition-all duration-300',
    className
  ].filter(Boolean).join(' ')

  if (animate) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={baseClasses}
      >
        {children}
      </motion.div>
    )
  }

  return (
    <div className={baseClasses}>
      {children}
    </div>
  )
}

// Responsive Button
interface ResponsiveButtonProps {
  children: React.ReactNode
  onClick?: () => void
  className?: string
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  fullWidth?: boolean
  disabled?: boolean
  loading?: boolean
  type?: 'button' | 'submit' | 'reset'
}

export function ResponsiveButton({
  children,
  onClick,
  className = '',
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  disabled = false,
  loading = false,
  type = 'button'
}: ResponsiveButtonProps) {
  const baseClasses = 'inline-flex items-center justify-center font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed'
  
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-xs sm:text-sm rounded-lg',
    md: 'px-4 py-2 text-sm sm:text-base rounded-lg',
    lg: 'px-6 py-3 text-base sm:text-lg rounded-xl'
  }

  const variantClasses = {
    primary: 'bg-gradient-to-r from-cyan-500 to-purple-600 text-white hover:from-cyan-600 hover:to-purple-700 focus:ring-cyan-500/50 shadow-lg hover:shadow-cyan-500/25',
    secondary: 'bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600 focus:ring-purple-500/50 shadow-lg hover:shadow-purple-500/25',
    outline: 'border border-gray-600 text-gray-300 hover:text-white hover:border-gray-500 focus:ring-gray-500/50',
    ghost: 'text-gray-300 hover:text-white hover:bg-gray-800/50 focus:ring-gray-500/50'
  }

  const classes = [
    baseClasses,
    sizeClasses[size],
    variantClasses[variant],
    fullWidth && 'w-full',
    className
  ].filter(Boolean).join(' ')

  return (
    <motion.button
      whileHover={{ scale: disabled || loading ? 1 : 1.02 }}
      whileTap={{ scale: disabled || loading ? 1 : 0.98 }}
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={classes}
    >
      {loading ? (
        <>
          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2" />
          <span>Loading...</span>
        </>
      ) : (
        children
      )}
    </motion.button>
  )
}

// Responsive Text
interface ResponsiveTextProps {
  children: React.ReactNode
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span'
  size?: 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl'
  weight?: 'normal' | 'medium' | 'semibold' | 'bold'
  color?: 'white' | 'gray' | 'cyan' | 'purple' | 'gradient'
  className?: string
  truncate?: boolean
  center?: boolean
}

export function ResponsiveText({
  children,
  as: Component = 'p',
  size = 'base',
  weight = 'normal',
  color = 'white',
  className = '',
  truncate = false,
  center = false
}: ResponsiveTextProps) {
  const sizeClasses = {
    xs: 'text-xs',
    sm: 'text-xs sm:text-sm',
    base: 'text-sm sm:text-base',
    lg: 'text-base sm:text-lg',
    xl: 'text-lg sm:text-xl',
    '2xl': 'text-xl sm:text-2xl',
    '3xl': 'text-2xl sm:text-3xl lg:text-4xl',
    '4xl': 'text-3xl sm:text-4xl lg:text-5xl',
    '5xl': 'text-4xl sm:text-5xl lg:text-6xl',
    '6xl': 'text-5xl sm:text-6xl lg:text-7xl'
  }

  const weightClasses = {
    normal: 'font-normal',
    medium: 'font-medium',
    semibold: 'font-semibold',
    bold: 'font-bold'
  }

  const colorClasses = {
    white: 'text-white',
    gray: 'text-gray-400',
    cyan: 'text-cyan-400',
    purple: 'text-purple-400',
    gradient: 'bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 bg-clip-text text-transparent'
  }

  const classes = [
    sizeClasses[size],
    weightClasses[weight],
    colorClasses[color],
    truncate && 'truncate',
    center && 'text-center',
    className
  ].filter(Boolean).join(' ')

  return (
    <Component className={classes}>
      {children}
    </Component>
  )
}

// Show/Hide based on breakpoint
interface ShowHideProps {
  children: React.ReactNode
  above?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'
  below?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'
  only?: 'mobile' | 'tablet' | 'desktop'
}

export function ShowHide({ children, above, below, only }: ShowHideProps) {
  const isMobile = useIsMobile()
  const isTablet = useIsTablet()
  const isDesktop = useIsDesktop()

  if (only) {
    const shouldShow = 
      (only === 'mobile' && isMobile) ||
      (only === 'tablet' && isTablet) ||
      (only === 'desktop' && isDesktop)
    
    if (!shouldShow) return null
  }

  // For above/below logic, we'd need to implement useBreakpoint checks
  // This is a simplified version that covers the most common use cases
  
  return <>{children}</>
}