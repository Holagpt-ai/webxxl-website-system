'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { FILTER_EVENT } from './header-menus'

export function FooterExampleLink({
  href,
  filter,
  className,
  children,
}: {
  href: string
  filter?: string
  className?: string
  children: ReactNode
}) {
  return (
    <Link
      href={href}
      className={className}
      onClick={() => {
        if (filter) window.dispatchEvent(new CustomEvent(FILTER_EVENT, { detail: filter }))
      }}
    >
      {children}
    </Link>
  )
}
