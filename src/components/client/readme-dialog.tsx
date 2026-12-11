'use client'

import { useRef, useState } from 'react'

import { FileText } from 'lucide-react'

import { Button } from '~/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '~/components/ui/dialog'

type ReadmeDialogProps = {
  repoName: string
  slowMode?: boolean
}

type ReadmeResponse = {
  content: string
  error?: string
}

export function ReadmeDialog({
  repoName,
  slowMode = false,
}: ReadmeDialogProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false)
  const [content, setContent] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Set while a request is in flight and once it has succeeded, so hover, focus
  // and open share one request and reopening stays instant
  const requested = useRef(false)

  const fetchReadme = async () => {
    if (requested.current) return
    requested.current = true

    setIsLoading(true)
    setError(null)

    try {
      const query = slowMode ? '?slowmode=true' : ''
      const response = await fetch(`/api/git/readme/${repoName}${query}`)
      const data = (await response.json()) as ReadmeResponse

      if (!response.ok) {
        // Handle 404 (no README) differently from other errors
        if (response.status === 404) {
          // GitHub errors also come back as 404, so try again next time
          requested.current = false
          setError(
            "It doesn't seem like this project has a README. I must really be slacking.",
          )
        } else {
          throw new Error(data.error ?? 'Failed to fetch README')
        }
        return
      }

      setContent(data.content)
    } catch (err) {
      // Try again next time
      requested.current = false
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  // Start loading as soon as the user shows interest. Slow mode waits for the
  // click so that its loading state can be seen.
  const prefetchReadme = () => {
    // After a failure, only opening the dialog retries
    if (!slowMode && !error) void fetchReadme()
  }

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open)
    if (open) {
      void fetchReadme()
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 hover:cursor-pointer"
          aria-label={`View README for ${repoName}`}
          onPointerEnter={prefetchReadme}
          onFocus={prefetchReadme}
        >
          <FileText className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[80vh] max-w-3xl overflow-hidden">
        <DialogHeader>
          <DialogTitle className="font-mono">
            {repoName} / README.md
          </DialogTitle>
          <DialogDescription>
            Repository documentation and information
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-y-auto px-1">
          {isLoading && (
            <div className="flex items-center justify-center py-8">
              <div className="text-muted-foreground animate-pulse font-mono">
                Loading README...
              </div>
            </div>
          )}
          {error && (
            <div className="flex flex-col items-center justify-center py-8">
              {!error.includes("doesn't seem like") && (
                <div className="text-destructive mb-2">
                  Failed to load README
                </div>
              )}
              <div className="text-muted-foreground text-sm">{error}</div>
            </div>
          )}
          {content && !isLoading && !error && (
            <pre className="bg-muted rounded-md p-4 text-sm text-wrap wrap-break-word whitespace-pre-wrap">
              {content}
            </pre>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
