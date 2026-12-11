import { ThemeToggle } from '~/components/client/theme-toggle'

export default function ShowcaseLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <main className="flex w-full max-w-3xl flex-col gap-6 px-4 pt-16 pb-12 md:px-6 md:pt-10">
      <div className="absolute top-3 right-3 h-fit w-fit md:fixed md:top-10 md:right-10">
        <ThemeToggle />
      </div>
      {children}
    </main>
  )
}
