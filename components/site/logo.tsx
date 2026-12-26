import { cn } from '@/lib/utils'

export function StarMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={cn('inline-block', className)} fill="currentColor">
      <path d="M12 1.5l2.9 6.6 7.1.7-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 8.8l7.1-.7L12 1.5z" />
    </svg>
  )
}

export function Logo({ className, tone = 'default' }: { className?: string; tone?: 'default' | 'inverse' }) {
  const accent = tone === 'inverse' ? 'text-chart-2' : 'text-primary'
  return (
    <span className={cn('inline-flex items-start text-2xl font-extrabold tracking-tight', tone === 'inverse' ? 'text-inverse-foreground' : 'text-foreground', className)}>
      Web<span className={accent}>star</span>
      <StarMark className={cn('ml-0.5 mt-[0.1em] h-[0.5em] w-[0.5em]', accent)} />
    </span>
  )
}
