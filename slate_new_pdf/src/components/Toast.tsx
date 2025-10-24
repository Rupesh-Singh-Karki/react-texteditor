import { useEffect } from 'react'
import './Toast.css'

interface ToastProps {
  message: string
  type?: 'success' | 'error' | 'info'
  duration?: number
  onClose: () => void
}

const Toast = ({ message, type = 'success', duration = 3000, onClose }: ToastProps) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose()
    }, duration)

    return () => clearTimeout(timer)
  }, [duration, onClose])

  const icons = {
    success: '✓',
    error: '✕',
    info: 'ℹ'
  }

  const getBorderColor = () => {
    if (type === 'success') return 'border-l-emerald-500'
    if (type === 'error') return 'border-l-red-500'
    return 'border-l-blue-500'
  }

  return (
    <div className={`fixed top-6 right-6 min-w-[320px] max-w-[480px] p-4 bg-white rounded-xl shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_10px_10px_-5px_rgba(0,0,0,0.04)] border border-gray-200 flex items-center gap-3 z-[10000] animate-[slideIn_0.3s_ease-out] ${getBorderColor()} border-l-4`}>
      <div className="text-xl mr-1 flex-shrink-0 toast-icon">{icons[type]}</div>
      <div className="flex-1 text-sm font-medium text-gray-700 leading-[1.5] toast-message">{message}</div>
      <button className="bg-none border-none text-base cursor-pointer text-gray-500 ml-1 p-1 rounded transition-all duration-200 flex-shrink-0 hover:text-gray-700 hover:bg-gray-100 toast-close" onClick={onClose}>×</button>
    </div>
  )
}

export default Toast
