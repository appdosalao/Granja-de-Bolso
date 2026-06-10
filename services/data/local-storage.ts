// Funções auxiliares para localStorage
export function getItem<T>(key: string, defaultValue: T): T {
  try {
    if (typeof window === "undefined") {
      return defaultValue
    }
    const item = window.localStorage.getItem(key)
    return item ? JSON.parse(item) : defaultValue
  } catch (error) {
    console.error(`Error reading localStorage key "${key}":`, error)
    return defaultValue
  }
}

export function setItem<T>(key: string, value: T): void {
  try {
    if (typeof window === "undefined") {
      return
    }
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch (error) {
    console.error(`Error setting localStorage key "${key}":`, error)
  }
}
