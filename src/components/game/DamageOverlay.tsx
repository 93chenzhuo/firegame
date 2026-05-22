import { useEffect, useRef } from 'react'

interface DamageOverlayProps {
  active: boolean
}

export default function DamageOverlay({ active }: DamageOverlayProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!ref.current) return
    if (active) {
      ref.current.style.opacity = '0.3'
      const timer = setTimeout(() => {
        if (ref.current) ref.current.style.opacity = '0'
      }, 300)
      return () => clearTimeout(timer)
    } else {
      ref.current.style.opacity = '0'
    }
  }, [active])

  return (
    <div
      ref={ref}
      className="absolute inset-0 pointer-events-none z-20 transition-opacity duration-0"
      style={{
        background: `radial-gradient(ellipse at center, transparent 60%, rgba(255,0,0,0.4) 100%)`,
        opacity: 0,
      }}
    />
  )
}
