"use client"

import { useState } from "react"
import Image from "next/image"
import DashboardLayout from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { Search, MapPin, RefreshCw, CloudSun, Droplets, Wind, Thermometer } from "lucide-react"
import { useWeather } from "@/hooks/use-weather"

export default function ClimaLitePage() {
  const { weather, loading, error, fetchWeatherByCity, detectLocation } = useWeather()
  const [cityInput, setCityInput] = useState("")

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault()
    if (cityInput.trim()) {
      fetchWeatherByCity(cityInput.trim())
    }
  }

  return (
    <DashboardLayout>
      <div className="min-h-screen py-6 px-4 md:px-8">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <CloudSun className="h-8 w-8 text-primary" />
              Clima Lite
            </h1>
            <p className="text-muted-foreground mt-1">
              Informações rápidas e essenciais do tempo
            </p>
          </div>

          {/* Search Section */}
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Buscar cidade..."
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSearch()
                    }}
                    className="pl-10"
                  />
                </div>
                <Button onClick={handleSearch} disabled={loading} className="min-w-[100px]">
                  {loading ? "Carregando..." : "Buscar"}
                </Button>
              </div>
              <div className="mt-4 flex justify-center">
                <Button variant="outline" size="sm" onClick={detectLocation} className="gap-2">
                  <MapPin className="h-4 w-4" />
                  Usar minha localização
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Error Alert */}
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Loading State */}
          {loading && !weather && (
            <div className="space-y-4">
              <Skeleton className="h-48 w-full rounded-xl" />
              <div className="grid grid-cols-3 gap-4">
                <Skeleton className="h-24 rounded-xl" />
                <Skeleton className="h-24 rounded-xl" />
                <Skeleton className="h-24 rounded-xl" />
              </div>
            </div>
          )}

          {/* Weather Content */}
          {weather && (
            <div className="space-y-6">
              {/* Main Card */}
              <Card>
                <CardContent className="p-6 md:p-8">
                  <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                    {/* Left Side */}
                    <div className="flex items-center gap-4 md:gap-6">
                      {weather.icon && (
                        <Image
                          src={`https://openweathermap.org/img/wn/${weather.icon}@4x.png`}
                          alt={weather.description}
                          width={100}
                          height={100}
                          className="drop-shadow-lg"
                        />
                      )}
                      <div className="text-center md:text-left">
                        <h2 className="text-xl font-bold">
                          {weather.cityName}
                          {weather.country && `, ${weather.country}`}
                        </h2>
                        <p className="text-muted-foreground capitalize">{weather.description}</p>
                        <div className="mt-2">
                          <span className="text-5xl font-bold">
                            {Math.round(weather.temp)}°
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Máx {Math.round(weather.tempMax)}° / Mín {Math.round(weather.tempMin)}°
                        </p>
                      </div>
                    </div>

                    {/* Right Side - Stats */}
                    <div className="grid grid-cols-3 gap-3 w-full md:w-auto">
                      <div className="text-center p-3 bg-muted/50 rounded-xl">
                        <Droplets className="h-5 w-5 mx-auto mb-1 text-blue-500" />
                        <div className="text-xs text-muted-foreground">Umidade</div>
                        <div className="text-lg font-semibold">{weather.humidity}%</div>
                      </div>
                      <div className="text-center p-3 bg-muted/50 rounded-xl">
                        <Wind className="h-5 w-5 mx-auto mb-1 text-cyan-500" />
                        <div className="text-xs text-muted-foreground">Vento</div>
                        <div className="text-lg font-semibold">{weather.windKmh} km/h</div>
                      </div>
                      <div className="text-center p-3 bg-muted/50 rounded-xl">
                        <Thermometer className="h-5 w-5 mx-auto mb-1 text-orange-500" />
                        <div className="text-xs text-muted-foreground">Sensação</div>
                        <div className="text-lg font-semibold">{Math.round(weather.feelsLike)}°</div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Hourly Forecast */}
              {weather.hourly.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Próximas 6 Horas</CardTitle>
                    <CardDescription>Previsão rápida</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                      {weather.hourly.map((hour, i) => (
                        <div key={i} className="text-center p-3 bg-muted/50 rounded-xl hover:bg-muted transition-colors">
                          <div className="text-xs font-medium">{hour.time}</div>
                          {hour.icon && (
                            <Image
                              src={`https://openweathermap.org/img/wn/${hour.icon}.png`}
                              alt=""
                              width={40}
                              height={40}
                              className="mx-auto my-1"
                            />
                          )}
                          <div className="text-lg font-bold">{hour.temp}°</div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Refresh Button */}
              <div className="flex justify-center">
                <Button variant="outline" onClick={detectLocation} disabled={loading} className="gap-2">
                  <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                  Atualizar dados
                </Button>
              </div>
            </div>
          )}

          {/* Empty State */}
          {!loading && !weather && !error && (
            <Card>
              <CardContent className="py-12 text-center">
                <CloudSun className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                <h3 className="text-xl font-semibold mb-2">Vamos começar!</h3>
                <p className="text-muted-foreground mb-6">
                  Busque uma cidade ou use sua localização para ver o clima
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Button onClick={detectLocation}>
                    <MapPin className="h-4 w-4 mr-2" />
                    Usar minha localização
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
