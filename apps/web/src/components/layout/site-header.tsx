import { CrownIcon, ExternalLinkIcon, MoonIcon, SparklesIcon, SunIcon } from 'lucide-react'
import { useTheme } from 'next-themes'
import { Link } from 'react-router'

import { IntegrationsMenu } from '@/components/layout/integrations-menu'
import { Button } from '@/components/ui/button'
import { REPO_URL } from '@/lib/config'

export function SiteHeader() {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" translate="no" className="font-heading text-2xl leading-none">
          HackProof
        </Link>
        <div className="flex items-center gap-3">
          <Link
            to="/?award=first&award=runner-up"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <CrownIcon className="size-3.5" />{' '}
            <span className="sr-only sm:not-sr-only">Winners</span>
          </Link>
          <Link
            to="/wrapped"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <SparklesIcon className="size-3.5" />{' '}
            <span className="sr-only sm:not-sr-only">Wrapped</span>
          </Link>
          <IntegrationsMenu />
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <span className="sr-only sm:not-sr-only">Open Source</span>{' '}
            <ExternalLinkIcon className="size-3.5" />
          </a>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle theme"
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          >
            <SunIcon className="hidden dark:block" />
            <MoonIcon className="dark:hidden" />
          </Button>
        </div>
      </div>
    </header>
  )
}
