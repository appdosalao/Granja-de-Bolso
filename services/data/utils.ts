// Funções auxiliares utilitárias
function getSessionToken(): string | null {
  if (typeof window === "undefined") return null
  const storedSession = localStorage.getItem("granja_session")
  if (storedSession) {
      try {
          const session = JSON.parse(storedSession)
          return session.access_token || null
      } catch {}
  }
  return null
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function formatDateToDb(dateStr: string): string {
  // Convert DD/MM/YYYY to YYYY-MM-DD
  const parts = dateStr.split("/")
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`
  }
  return dateStr
}

function formatDateFromDb(dateStr: string): string {
  // Convert YYYY-MM-DD to DD/MM/YYYY
  const parts = dateStr.split("-")
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`
  }
  return dateStr
}

async function withRetry<T>(fn: () => Promise<T>, attempts = 3, baseDelay = 300): Promise<T> {
  let lastError: any
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn()
    } catch (e) {
      lastError = e
      if (i < attempts - 1) {
        await delay(baseDelay * Math.pow(2, i))
      }
    }
  }
  throw lastError
}

export { getSessionToken, delay, formatDateToDb, formatDateFromDb, withRetry }
