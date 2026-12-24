import { X } from 'lucide-react'
import { useEffect } from 'react'
import { createPortal } from 'react-dom'

const Modal = ({ isOpen, onClose, title, subtitle, badge, children, size = 'md' }) => {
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

  useEffect(() => {
    if (!isOpen) {
      return undefined
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl'
  }

  // Drawn in <body>: inside an animated page, "fixed" would be measured from the page and cut off.
  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-3 md:p-6">
        <div
          className="fixed inset-0 bg-stone-950/50 transition-opacity"
          onClick={onClose}
        />
        <div
          className={`relative w-full ${sizes[size]} max-h-[calc(100vh-1.5rem)] overflow-hidden rounded-lg border border-stone-200 bg-white shadow-2xl dark:border-stone-700 dark:bg-stone-900 animate-fadeIn`}
        >

          <div className="relative flex items-start justify-between gap-4 border-b border-stone-100/80 px-6 py-5 dark:border-stone-700/80">
            <div className="max-w-2xl">
              {badge && (
                <span className="inline-flex items-center text-sm font-medium text-amber-700 dark:text-amber-400">
                  {badge}
                </span>
              )}
              <h3 className="mt-1 font-serif text-2xl font-medium text-ink dark:text-stone-50">{title}</h3>
              {subtitle && (
                <p className="mt-1.5 text-sm leading-6 text-stone-500 dark:text-stone-400">
                  {subtitle}
                </p>
              )}
            </div>
            <button
              onClick={onClose}
              className="rounded-lg border border-stone-200/80 bg-white/80 p-2 text-stone-500 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900/70 dark:text-stone-400 dark:hover:bg-stone-700"
            >
              <X className="w-5 h-5 text-stone-500 dark:text-stone-400" />
            </button>
          </div>

          <div className="relative max-h-[calc(100vh-10rem)] overflow-y-auto px-6 py-6 md:px-7 md:py-7">
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}

export default Modal
