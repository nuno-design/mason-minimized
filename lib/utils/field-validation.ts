/**
 * Lightweight client-side validators for free-text config inputs.
 * Each returns either undefined (valid) or an error message string.
 *
 * Intent: keep type=text inputs from accepting nonsense like "3000aasjdkj"
 * for a port, or letters in a CIDR. Errors are shown inline; submission
 * gating is handled by callers.
 */

export type FieldValidator =
  | "port"
  | "number"
  | "cidr"
  | "ipv4"
  | "hostname"
  | "url"
  | "path"
  | "email"
  | "command"

export type FieldValidationOptions = {
  validator?: FieldValidator
  min?: number
  max?: number
  required?: boolean
  pattern?: string // raw RegExp source
  patternMessage?: string
}

const PORT_RE = /^\d+$/
const NUMBER_RE = /^-?\d+(\.\d+)?$/
const IPV4_RE =
  /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/
const CIDR_RE = new RegExp(`^${IPV4_RE.source.slice(1, -1)}\\/(3[0-2]|[12]?\\d)$`)
const HOSTNAME_RE =
  /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/i
const URL_RE = /^https?:\/\/[^\s/$.?#].[^\s]*$/i
const PATH_RE = /^\/[A-Za-z0-9._~\-/]*$/
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/

export function validateField(
  raw: string,
  opts: FieldValidationOptions = {},
): string | undefined {
  const value = raw.trim()
  if (!value) return opts.required ? "Required" : undefined

  if (opts.pattern) {
    const re = new RegExp(opts.pattern)
    if (!re.test(value)) return opts.patternMessage ?? "Invalid format"
  }

  switch (opts.validator) {
    case "port": {
      if (!PORT_RE.test(value)) return "Port must be a number"
      const n = Number(value)
      if (n < 1 || n > 65535) return "Port must be 1–65535"
      return undefined
    }
    case "number": {
      if (!NUMBER_RE.test(value)) return "Must be a number"
      const n = Number(value)
      if (opts.min !== undefined && n < opts.min) return `Must be ≥ ${opts.min}`
      if (opts.max !== undefined && n > opts.max) return `Must be ≤ ${opts.max}`
      return undefined
    }
    case "ipv4":
      return IPV4_RE.test(value) ? undefined : "Must be a valid IPv4 address"
    case "cidr":
      return CIDR_RE.test(value)
        ? undefined
        : "Must be a valid CIDR (e.g. 10.0.0.0/16)"
    case "hostname":
      return HOSTNAME_RE.test(value)
        ? undefined
        : "Must be a valid hostname"
    case "url":
      return URL_RE.test(value) ? undefined : "Must start with http:// or https://"
    case "path":
      return PATH_RE.test(value) ? undefined : "Must start with / and use URL-safe characters"
    case "email":
      return EMAIL_RE.test(value) ? undefined : "Must be a valid email"
    case "command":
      // Reject shell metacharacters that suggest accidental injection.
      return /[;&|`$<>]/.test(value)
        ? "Avoid shell metacharacters (; & | ` $ < >)"
        : undefined
    default:
      return undefined
  }
}
