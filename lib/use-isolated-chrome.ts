"use client"

import { useEffect } from "react"

/**
 * Mock third-party pages (AWS console, Stripe checkout) bypass the user's
 * Mason customization so they read as the real product. Clears the html-level
 * font-size, --radius, --spacing, and data attributes while mounted; restores
 * them on unmount.
 */
export function useIsolatedChrome() {
  useEffect(() => {
    const html = document.documentElement
    const prev = {
      fontSize: html.style.fontSize,
      radius: html.style.getPropertyValue("--radius"),
      spacing: html.style.getPropertyValue("--spacing"),
      densityScale: html.style.getPropertyValue("--density-scale"),
      densityAttr: html.getAttribute("data-density"),
      fontAttr: html.getAttribute("data-font-size"),
      radiusAttr: html.getAttribute("data-radius"),
    }

    html.style.fontSize = ""
    html.style.removeProperty("--radius")
    html.style.removeProperty("--spacing")
    html.style.removeProperty("--density-scale")
    html.removeAttribute("data-density")
    html.removeAttribute("data-font-size")
    html.removeAttribute("data-radius")

    return () => {
      html.style.fontSize = prev.fontSize
      if (prev.radius) html.style.setProperty("--radius", prev.radius)
      if (prev.spacing) html.style.setProperty("--spacing", prev.spacing)
      if (prev.densityScale) html.style.setProperty("--density-scale", prev.densityScale)
      if (prev.densityAttr) html.setAttribute("data-density", prev.densityAttr)
      if (prev.fontAttr) html.setAttribute("data-font-size", prev.fontAttr)
      if (prev.radiusAttr) html.setAttribute("data-radius", prev.radiusAttr)
    }
  }, [])
}
