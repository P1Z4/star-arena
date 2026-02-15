import { useState } from 'react'

interface ClosetImageProps {
  src?: string
  alt: string
  fallbackEmoji: string
  className?: string
  loading?: 'lazy' | 'eager'
}

/** 带加载失败回退的图片组件 */
export function ClosetImage({ src, alt, fallbackEmoji, className = '', loading = 'lazy' }: ClosetImageProps) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div className={`flex items-center justify-center bg-closet-sand/30 w-full h-full min-h-[60px] ${className}`}>
        <span className="text-4xl">{fallbackEmoji}</span>
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={loading}
      onError={() => setFailed(true)}
    />
  )
}
