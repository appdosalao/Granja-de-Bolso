"use client"

import { createContext, useContext, useState, useEffect, ReactNode } from "react"
import ptBR from "./pt-BR"
import en from "./en"

type Locale = "pt-BR" | "en"

const translations = {
  "pt-BR": ptBR,
  "en": en
}

interface I18nContextType {
  locale: Locale
  t: (key: string) => string
  setLocale: (locale: Locale) => void
}

const I18nContext = createContext<I18nContextType | undefined>(undefined)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("pt-BR")

  useEffect(() => {
    const browserLang = navigator.language
    const detectedLocale: Locale = browserLang.startsWith("en") ? "en" : "pt-BR"
    const savedLocale = localStorage.getItem("locale") as Locale | null
    setLocaleState(savedLocale || detectedLocale)
  }, [])

  const setLocale = (newLocale: Locale) => {
    setLocaleState(newLocale)
    localStorage.setItem("locale", newLocale)
  }

  const t = (key: string): string => {
    const keys = key.split(".")
    let value: any = translations[locale]
    
    for (const k of keys) {
      if (value && typeof value === "object" && k in value) {
        value = value[k]
      } else {
        return key // Fallback to key if not found
      }
    }
    
    return typeof value === "string" ? value : key
  }

  return (
    <I18nContext.Provider value={{ locale, t, setLocale }}>
      {children}
    </I18nContext.Provider>
  )
}

export function useTranslation() {
  const context = useContext(I18nContext)
  if (context === undefined) {
    throw new Error("useTranslation must be used within an I18nProvider")
  }
  return context
}