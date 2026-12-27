import type { Metadata, Viewport } from 'next'
import { Barlow_Condensed, Caveat, Plus_Jakarta_Sans } from 'next/font/google'
import { ChatWidget } from '@/components/home-v2/chat-widget'
import { Analytics } from '@vercel/analytics/next'
import { siteConfig } from '@/config/site'
import { getLocaleConfig } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionaries'
import { localeStaticParams, resolveLocale } from '@/lib/i18n/server'
import { buildMetadata } from '@/lib/seo'
import { headers } from 'next/headers'
import { SiteHeader } from '@/components/home-v2/site-header'
import { SiteFooter } from '@/components/home-v2/site-footer'
import { MobileStickyBar } from '@/components/home-v2/mobile-sticky-bar'
import '../globals.css'

function isPortalPath(pathname: string): boolean {
  return /\/(?:dashboard|admin)(?:\/|$)/.test(pathname)
}

function isDemoPath(pathname: string): boolean {
  return /\/demo\/[^/]+/.test(pathname)
}

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' })

const caveat = Caveat({ subsets: ['latin'], variable: '--font-hand', display: 'swap' })

const barlowCondensed = Barlow_Condensed({ subsets: ['latin'], weight: ['800'], variable: '--font-logo', display: 'swap' })

export const dynamicParams = false

export function generateStaticParams() {
  return localeStaticParams()
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params)
  return {
    metadataBase: new URL(siteConfig.url),
    applicationName: siteConfig.name,
    ...buildMetadata({ locale, path: '/' }),
    icons: {
      icon: [
        { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
        { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
        { url: '/icon.svg', type: 'image/svg+xml' },
      ],
      apple: '/apple-icon.png',
    },
  }
}

export const viewport: Viewport = {
  themeColor: '#ffffff',
  colorScheme: 'light',
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const locale = await resolveLocale(params)
  const dict = getDictionary(locale)
  const pathname = (await headers()).get('x-pathname') ?? ''
  const portal = isPortalPath(pathname)
  const demo = isDemoPath(pathname)
  // Checkout renders its own sticky call + continue bar.
  const checkout = /\/checkout(?:\/|$)/.test(pathname)

  return (
    <html lang={getLocaleConfig(locale).htmlLang} className={`${jakarta.variable} ${caveat.variable} ${barlowCondensed.variable} bg-background`}>
      <body className="min-h-dvh font-sans antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          {dict.common.skipToContent}
        </a>
        {!portal && !demo && <SiteHeader locale={locale} />}
        <main id="main">{children}</main>
        {!portal && !demo && <SiteFooter locale={locale} />}
        {!portal && !demo && !checkout && <MobileStickyBar locale={locale} />}
        {!portal && !demo && <ChatWidget locale={locale} />}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
