import Image from 'next/image'
import { cn } from '@/lib/utils'

const BRUSH_SHAPES = [
  '24% 18% 22% 16% / 20% 24% 16% 22%',
  '18% 24% 16% 22% / 24% 18% 22% 16%',
  '22% 16% 24% 18% / 16% 22% 18% 24%',
] as const

type BrushImageProps = {
  src: string
  alt: string
  sizes: string
  variant?: 0 | 1 | 2
  objectPosition?: string
  className?: string
}

export function BrushImage({
  src,
  alt,
  sizes,
  variant = 0,
  objectPosition,
  className,
}: BrushImageProps) {
  return (
    <div
      className={cn('group relative overflow-hidden', className)}
      style={{ borderRadius: BRUSH_SHAPES[variant] }}
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        style={{ objectPosition }}
        className="object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transform-none"
      />
    </div>
  )
}
