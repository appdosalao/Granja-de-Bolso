"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { GeoService } from "@/services/geo-service"
import { useConfig } from "@/contexts/config-context"

export interface HourlyItem {
  time: string
  icon?: string
  temp: number
}

export interface WeatherData {
  cityName: string
  country: string
  temp: number
  description: string
  tempMax: number
  tempMin: number
  humidity: number
  feelsLike: number
  windKmh: number
  visibilityKm: string
  pressure: number
  sunText: string
  icon?: string
  hourly: HourlyItem[]
  timestamp: number
}

const CACHE_TTL_MS = 10 * 60 * 1000 // 10 minutes
const STORAGE_KEY = "weather-cache"
const LOCATION_KEY = "climaLocal"

const WMO_TO_OW: Record<number, { main: string; description: string; icon: string }> = {
  0: { main: "Clear", description: "Céu limpo", icon: "01" },
  1: { main: "Clouds", description: "Predominantemente limpo", icon: "02" },
  2: { main: "Clouds", description: "Parcialmente nublado", icon: "03" },
  3: { main: "Clouds", description: "Encoberto", icon: "04" },
  45: { main: "Mist", description: "Nevoeiro", icon: "50" },
  48: { main: "Mist", description: "Nevoeiro com geada", icon: "50" },
  51: { main: "Drizzle", description: "Garoa leve", icon: "09" },
  53: { main: "Drizzle", description: "Garoa moderada", icon: "09" },
  55: { main: "Drizzle", description: "Garoa densa", icon: "09" },
  61: { main: "Rain", description: "Chuva fraca", icon: "10" },
  63: { main: "Rain", description: "Chuva moderada", icon: "10" },
  65: { main: "Rain", description: "Chuva forte", icon: "10" },
  71: { main: "Snow", description: "Neve fraca", icon: "13" },
  73: { main: "Snow", description: "Neve moderada", icon: "13" },
  75: { main: "Snow", description: "Neve forte", icon: "13" },
  95: { main: "Thunderstorm", description: "Tempestade", icon: "11" },
  96: { main: "Thunderstorm", description: "Tempestade com granizo leve", icon: "11" },
  99: { main: "Thunderstorm", description: "Tempestade com granizo forte", icon: "11" },
}

function getCachedWeather(): WeatherData | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return null
    const data = JSON.parse(stored)
    if (Date.now() - data.timestamp < CACHE_TTL_MS) {
      return data
    }
    return null
  } catch {
    return null
  }
}

function saveToCache(data: WeatherData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...data, timestamp: Date.now() }))
  } catch {}
}

function formatTime(unix: number, timezone: number): string {
  try {
    return new Date((unix + timezone) * 1000).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
  } catch {
    return ""
  }
}

export function useWeather() {
  const { config } = useConfig()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [notificationsEnabled, setNotificationsEnabled] = useState(false)
  const lastNotificationTime = useRef<number>(0)
  const bcRef = useRef<BroadcastChannel | null>(null)

  // Load cached weather on mount
  useEffect(() => {
    const cached = getCachedWeather()
    if (cached) {
      setWeather(cached)
    }

    // Check notification permission
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      setNotificationsEnabled(true)
    }

    // Initialize BroadcastChannel
    try {
      bcRef.current = new BroadcastChannel("clima-sync")
    } catch {}

    return () => {
      try {
        bcRef.current?.close()
      } catch {}
    }
  }, [])

  const checkAndNotify = useCallback((temp: number, wind: number) => {
    if (!notificationsEnabled) return

    const now = Date.now()
    if (now - lastNotificationTime.current < 30 * 60 * 1000) return // 30 min

    let title = ""
    let body = ""

    if (temp >= 30) {
      title = "⚠️ Alerta de Calor Extremo"
      body = `Temperatura atingiu ${temp}°C. Risco de mortalidade. Ative a ventilação!`
    } else if (temp <= 15) {
      title = "⚠️ Alerta de Frio"
      body = `Temperatura caiu para ${temp}°C. Verifique o aquecimento.`
    } else if (wind >= 20) {
      title = "⚠️ Vento Forte"
      body = `Ventos de ${wind} km/h detectados. Proteja as cortinas.`
    }

    if (title) {
      new Notification(title, { body, icon: "/icons/icon-192x192.png" })
      lastNotificationTime.current = now
    }
  }, [notificationsEnabled])

  const persistAndBroadcast = useCallback((data: WeatherData, lat?: string, lon?: string) => {
    try {
      const cityDisplay = [data.cityName, data.country].filter(Boolean).join(", ")
      if (lat && lon) {
        localStorage.setItem(LOCATION_KEY, JSON.stringify({ lat, lon, city: cityDisplay }))
      }
      bcRef.current?.postMessage({
        city: cityDisplay,
        temp: data.temp,
        description: data.description,
        icon: data.icon,
        lat,
        lon,
      })
    } catch {}
  }, [])

  const fetchOpenWeather = useCallback(async (lat: number, lon: number) => {
    const currentUrl = `https://api.openweathermap.org/data/2.5/weather?units=metric&lang=pt_br&lat=${lat}&lon=${lon}&appid=${config.clima.apiKey}`
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?units=metric&lang=pt_br&lat=${lat}&lon=${lon}&appid=${config.clima.apiKey}`

    const [currentRes, forecastRes] = await Promise.all([
      fetch(currentUrl),
      fetch(forecastUrl)
    ])

    if (!currentRes.ok) throw new Error(`Falha na API do clima: ${currentRes.status}`)
    if (!forecastRes.ok) throw new Error(`Falha na API de previsão: ${forecastRes.status}`)

    const current = await currentRes.json()
    const forecast = await forecastRes.json()

    const hourly: HourlyItem[] = (forecast.list || []).slice(0, 6).map((h: any) => ({
      time: new Date((h.dt || 0) * 1000).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      icon: h.weather?.[0]?.icon,
      temp: Math.round(h.main?.temp || 0),
    }))

    const data: WeatherData = {
      cityName: current.name || "",
      country: current.sys?.country || "",
      temp: current.main?.temp || 0,
      description: current.weather?.[0]?.description || "",
      tempMax: current.main?.temp_max || 0,
      tempMin: current.main?.temp_min || 0,
      humidity: current.main?.humidity || 0,
      feelsLike: current.main?.feels_like || 0,
      windKmh: Math.round((current.wind?.speed || 0) * 3.6),
      visibilityKm: current.visibility ? `${(current.visibility / 1000).toFixed(1)} km` : "N/D",
      pressure: current.main?.pressure || 0,
      sunText: `${formatTime(current.sys?.sunrise || 0, current.timezone || 0)} / ${formatTime(current.sys?.sunset || 0, current.timezone || 0)}`,
      icon: current.weather?.[0]?.icon,
      hourly,
      timestamp: Date.now(),
    }

    return data
  }, [config.clima.apiKey])

  const fetchOpenMeteo = useCallback(async (lat: number, lon: number) => {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m&hourly=temperature_2m,weather_code,visibility&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min&timezone=auto`
    
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Falha na API Open-Meteo: ${res.status}`)
    
    const data = await res.json()
    const current = data.current
    const hourlyData = data.hourly
    const daily = data.daily

    const wmo = WMO_TO_OW[current.weather_code] || WMO_TO_OW[0]
    const isDay = current.is_day === 1
    const iconSuffix = isDay ? "d" : "n"

    // Hourly forecast
    const currentHourIndex = new Date().getHours()
    const hourly: HourlyItem[] = []
    for (let i = currentHourIndex + 1; i < currentHourIndex + 7 && hourlyData.time?.[i]; i++) {
      const hWmo = WMO_TO_OW[hourlyData.weather_code?.[i]] || WMO_TO_OW[0]
      const hTime = new Date(hourlyData.time[i])
      const hHour = hTime.getHours()
      const hIsDay = hHour >= 6 && hHour < 18
      
      hourly.push({
        time: hTime.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
        icon: `${hWmo.icon}${hIsDay ? "d" : "n"}`,
        temp: Math.round(hourlyData.temperature_2m[i]),
      })
    }

    // Resolve city name
    let cityName = "Localização Detectada"
    let country = ""
    try {
      const resolved = await GeoService.resolveCityName(String(lat), String(lon), config)
      if (resolved) {
        const parts = resolved.split(",").map((p) => p.trim()).filter(Boolean)
        cityName = parts[0] || cityName
        country = parts.length > 1 ? parts[parts.length - 1] : ""
      }
    } catch {}

    const weatherData: WeatherData = {
      cityName,
      country,
      temp: current.temperature_2m,
      description: wmo.description,
      tempMax: daily?.temperature_2m_max?.[0] || current.temperature_2m,
      tempMin: daily?.temperature_2m_min?.[0] || current.temperature_2m,
      humidity: current.relative_humidity_2m,
      feelsLike: current.apparent_temperature,
      windKmh: current.wind_speed_10m,
      visibilityKm: hourlyData.visibility ? `${(hourlyData.visibility[currentHourIndex] / 1000).toFixed(1)} km` : "N/D",
      pressure: current.pressure_msl || current.surface_pressure,
      sunText: daily?.sunrise?.[0] && daily?.sunset?.[0] 
        ? `${new Date(daily.sunrise[0]).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} / ${new Date(daily.sunset[0]).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`
        : "—",
      icon: `${wmo.icon}${iconSuffix}`,
      hourly,
      timestamp: Date.now(),
    }

    return weatherData
  }, [config])

  const fetchWeatherByCoords = useCallback(async (lat: number, lon: number, { useCache = true } = {}) => {
    setLoading(true)
    setError(null)

    try {
      // Try cache first
      if (useCache) {
        const cached = getCachedWeather()
        if (cached) {
          setWeather(cached)
          // Still fetch fresh data in background
        }
      }

      let data: WeatherData

      if (config.clima.apiKey) {
        data = await fetchOpenWeather(lat, lon)
      } else {
        data = await fetchOpenMeteo(lat, lon)
      }

      setWeather(data)
      saveToCache(data)
      persistAndBroadcast(data, String(lat), String(lon))
      checkAndNotify(data.temp, data.windKmh)
    } catch (err) {
      console.error("Erro ao buscar clima:", err)
      setError(err instanceof Error ? err.message : "Erro ao carregar clima. Verifique sua conexão.")
      
      // Fallback to cache
      const cached = getCachedWeather()
      if (cached) {
        setWeather(cached)
      }
    } finally {
      setLoading(false)
    }
  }, [config.clima.apiKey, fetchOpenWeather, fetchOpenMeteo, persistAndBroadcast, checkAndNotify])

  const fetchWeatherByCity = useCallback(async (city: string) => {
    setLoading(true)
    setError(null)

    try {
      const geoResult = await GeoService.searchCity(city, config)
      if (!geoResult.best) {
        throw new Error("Cidade não encontrada")
      }

      const lat = Number(geoResult.best.lat)
      const lon = Number(geoResult.best.lon)

      await fetchWeatherByCoords(lat, lon, { useCache: false })
    } catch (err) {
      console.error("Erro ao buscar cidade:", err)
      setError(err instanceof Error ? err.message : "Cidade não encontrada ou erro na conexão.")
    } finally {
      setLoading(false)
    }
  }, [config, fetchWeatherByCoords])

  const detectLocation = useCallback(() => {
    setError(null)
    if (!navigator.geolocation) {
      setError("Seu navegador não suporta geolocalização.")
      return
    }
    setLoading(true)

    const options = {
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 300000,
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude)
      },
      (err) => {
        setLoading(false)
        console.error("Erro de geolocalização:", err)
        let msg = "Permissão de localização negada."
        if (err.code === 2) msg = "Localização indisponível."
        if (err.code === 3) msg = "Tempo esgotado ao buscar localização."
        setError(msg + " Use a busca manual.")
      },
      options
    )
  }, [fetchWeatherByCoords])

  const requestNotificationPermission = useCallback(async () => {
    if (!("Notification" in window)) {
      alert("Este navegador não suporta notificações.")
      return
    }

    if (notificationsEnabled) {
      setNotificationsEnabled(false)
      return
    }

    const permission = await Notification.requestPermission()
    if (permission === "granted") {
      setNotificationsEnabled(true)
      new Notification("Alertas de Clima Ativados", {
        body: "O Sistema Granja Bolso irá alertá-lo sobre condições críticas.",
        icon: "/icons/icon-192x192.png",
      })
    }
  }, [notificationsEnabled])

  return {
    weather,
    loading,
    error,
    notificationsEnabled,
    fetchWeatherByCoords,
    fetchWeatherByCity,
    detectLocation,
    requestNotificationPermission,
  }
}
