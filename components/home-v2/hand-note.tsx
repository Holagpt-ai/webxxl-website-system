import { cn } from '@/lib/utils'

type Arrow = 'down-left' | 'down-right' | 'left' | 'right'

const arrowClass: Record<Arrow, string> = {
  'down-left': '',
  'down-right': '-scale-x-100',
  left: '-rotate-45',
  right: 'rotate-[-135deg] -scale-x-100',
}

export function HandNote({
  children,
  arrow = 'down-left',
  arrowFirst = false,
  className,
}: {
  children: React.ReactNode
  arrow?: Arrow
  arrowFirst?: boolean
  className?: string
}) {
  const svg = (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 40"
      className={cn('h-8 w-10 shrink-0 text-primary', arrowClass[arrow])}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M44 4C30 6 14 12 8 30" />
      <path d="M4 22l4 10 10-5" />
    </svg>
  )
  return (
    <p className={cn('pointer-events-none flex -rotate-3 items-center gap-1 font-hand text-2xl font-bold leading-none text-primary', className)}>
      {arrowFirst && svg}
      <span>{children}</span>
      {!arrowFirst && svg}
    </p>
  )
}
