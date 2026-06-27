export function MobileGate({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Mobile: show gate */}
      <div className="flex h-svh flex-col items-center justify-center bg-background px-6 text-center md:hidden">
        <div className="relative w-[172px] overflow-hidden rounded-xl">
          <img src="/assets/raodies.gif" alt="" className="w-full grayscale" />
          <div className="absolute inset-0 bg-background mix-blend-color" />
          <div className="absolute inset-0 bg-background/30" />
        </div>
        <p className="mt-6 text-[18px] text-muted-foreground">Bhai, desktop only 🙏</p>
      </div>
      {/* Desktop: show content */}
      <div className="hidden md:contents">
        {children}
      </div>
    </>
  )
}
