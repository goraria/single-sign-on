export function isLoopbackUrl(url: URL) {
  return (
    url.hostname === "localhost" ||
    url.hostname === "[::1]" ||
    /^127\.\d+\.\d+\.\d+$/.test(url.hostname)
  )
}

export function isSafeOAuthHttpUrl(url: URL) {
  return (
    !url.username &&
    !url.password &&
    !url.href.includes("#") &&
    !url.href.includes("*") &&
    (url.protocol === "https:" ||
      (url.protocol === "http:" && isLoopbackUrl(url)))
  )
}

/** Transport exception only. Better Auth still owns exact registered-URI matching. */
export function allowLocalAppRedirect(url: URL) {
  return url.protocol === "http:" && isSafeOAuthHttpUrl(url)
}

export function parseHttpUrl(
  value: string | null | undefined,
  base?: string | URL
) {
  if (!value) return null

  try {
    const target = base ? new URL(value, base) : new URL(value)
    return ["http:", "https:"].includes(target.protocol) ? target : null
  } catch {
    return null
  }
}

export function requireUrl(value: string | null | undefined, name: string) {
  const target = parseHttpUrl(value)
  if (!target) throw new Error(`Missing or invalid ${name}`)
  return target
}

export function resolveOrigin(
  value: string | null | undefined,
  fallback: string
) {
  return parseHttpUrl(value)?.origin ?? new URL(fallback).origin
}

export function normalizeOrigin(value: string | undefined | null) {
  if (!value) {
    return null
  }

  try {
    const url = new URL(value)
    return ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password
      ? url.origin
      : null
  } catch {
    return null
  }
}

export function normalizeUrl(value: string) {
  try {
    const url = new URL(value)
    url.hash = ""
    return url.toString()
  } catch {
    return null
  }
}
