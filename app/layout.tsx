import "./globals.css"
import { Inter, JetBrains_Mono } from "next/font/google"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { PreferencesProvider } from "@/lib/preferences"
import { cn } from "@/lib/utils";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("antialiased", "font-sans", inter.variable, jetbrainsMono.variable)}
      style={{ background: "#3a3d47" }}
    >
      <head>
        <meta name="color-scheme" content="dark" />
        <meta name="theme-color" content="#3a3d47" />
      </head>
      <body className="bg-background text-foreground" suppressHydrationWarning>
        <ThemeProvider>
          <PreferencesProvider>
            <TooltipProvider>{children}</TooltipProvider>
          </PreferencesProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
