'use client'

import { useState, useEffect } from 'react'

// Breakpoint values matching Tailwind CSS defaults + our custom 'xs' breakpoint
const breakpoints = {
  xs: 475,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
}

type Breakpoint = keyof typeof breakpoints

export function useBreakpoint(breakpoint: Breakpoint): boolean {
  const [matches, setMatches] = useState(false)

  useEffect(() => {
    const query = `(min-width: ${breakpoints[breakpoint]}px)`
    const media = window.matchMedia(query)
    
    // Set initial value
    setMatches(media.matches)
    
    // Listen for changes
    const listener = (event: MediaQueryListEvent) => {
      setMatches(event.matches)
    }
    
    media.addEventListener('change', listener)
    
    return () => media.removeEventListener('change', listener)
  }, [breakpoint])

  return matches
}

export function useWindowSize() {
  const [windowSize, setWindowSize] = useState({
    width: 0,
    height: 0,
  })

  useEffect(() => {
    function handleResize() {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight,
      })
    }

    // Set initial size
    handleResize()

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return windowSize
}

export function useIsMobile(): boolean {
  return !useBreakpoint('md')
}

export function useIsTablet(): boolean {
  const isMd = useBreakpoint('md')
  const isLg = useBreakpoint('lg')
  return isMd && !isLg
}

export function useIsDesktop(): boolean {
  return useBreakpoint('lg')
}

// Responsive value hook - returns different values based on screen size
export function useResponsiveValue<T>(values: {
  xs?: T
  sm?: T
  md?: T
  lg?: T
  xl?: T
  '2xl'?: T
  default: T
}): T {
  const is2xl = useBreakpoint('2xl')
  const isXl = useBreakpoint('xl')
  const isLg = useBreakpoint('lg')
  const isMd = useBreakpoint('md')
  const isSm = useBreakpoint('sm')
  const isXs = useBreakpoint('xs')

  if (is2xl && values['2xl'] !== undefined) return values['2xl']
  if (isXl && values.xl !== undefined) return values.xl
  if (isLg && values.lg !== undefined) return values.lg
  if (isMd && values.md !== undefined) return values.md
  if (isSm && values.sm !== undefined) return values.sm
  if (isXs && values.xs !== undefined) return values.xs

  return values.default
}

// Get current breakpoint
export function useCurrentBreakpoint(): Breakpoint {
  const is2xl = useBreakpoint('2xl')
  const isXl = useBreakpoint('xl')
  const isLg = useBreakpoint('lg')
  const isMd = useBreakpoint('md')
  const isSm = useBreakpoint('sm')
  const isXs = useBreakpoint('xs')

  if (is2xl) return '2xl'
  if (isXl) return 'xl'
  if (isLg) return 'lg'
  if (isMd) return 'md'
  if (isSm) return 'sm'
  if (isXs) return 'xs'

  return 'xs' // fallback for very small screens
}