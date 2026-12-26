import { cn } from '@/lib/utils'

const STAR_PATH =
  'M12.00 2.00L14.88 8.64L22.08 9.32L16.66 14.11L18.23 21.18L12.00 17.50L5.77 21.18L7.34 14.11L1.92 9.32L9.12 8.64Z'

export function StarMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={cn('inline-block', className)} fill="currentColor">
      <path d={STAR_PATH} stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * Variant A wordmark: WEB + star + STAR as one word. Navy on light surfaces,
 * white with a lighter blue star on dark surfaces. Size scales with font-size.
 */
export function Logo({ className, tone = 'default' }: { className?: string; tone?: 'default' | 'inverse' }) {
  const inverse = tone === 'inverse'
  return (
    <span
      role="img"
      aria-label="Webstar"
      className={cn(
        'inline-flex items-center whitespace-nowrap font-logo text-[1.75rem] font-extrabold uppercase leading-none tracking-tight',
        inverse ? 'text-inverse-foreground' : 'text-foreground',
        className,
      )}
    >
      <span aria-hidden="true">Web</span>
      <StarMark
        className={cn('relative z-10 -mx-[0.16em] h-[1.3em] w-[1.3em] shrink-0', inverse ? 'text-chart-2' : 'text-primary')}
      />
      <span aria-hidden="true">Star</span>
    </span>
  )
}
