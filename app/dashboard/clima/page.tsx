"use client"

import { useState, useEffect, useRef } from "react"
import Image from "next/image"
import DashboardLayout from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { Search, MapPin, RefreshCw, Bell, BellOff, CloudSun, Droplets, Wind, Thermometer, Eye, Gauge, Sunrise } from "lucide-react"
import { useWeather } from "@/hooks/use-weather"
import { WeatherImpact } from "@/components/weather-impact"
import { WeatherCharts } from "@/components/weather-charts"

export default function ClimaPage() {
  const {
    weather,
    loading,
    error,
    notificationsEnabled,
    fetchWeatherByCity,
    detectLocation,
    requestNotificationPermission,
  } = useWeather()

  const [cityInput, setCityInput] = useState("")
  const [activeTab, setActiveTab] = useState("atual")

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault()
    if (cityInput.trim()) {
      fetchWeatherByCity(cityInput.trim())
    }
  }

  const getBackgroundClass = (icon?: string) => {
    if (!icon) return "from-blue-50 to-blue-100 dark:from-slate-900 dark:to-slate-800"
    
    if (icon.includes("01") || icon.includes("02")) {
      return icon.includes("d") 
        ? "from-blue-50 via-blue-100 to-blue-50 dark:from-blue-950 dark:via-blue-900 dark:to-blue-950" 
        : "from-indigo-900 via-slate-900 to-slate-950"
    }
    
    if (icon.includes("03") || icon.includes("04")) {
      return "from-slate-100 via-slate-200 to-slate-100 dark:from-slate-800 via-slate-900 to-slate-800"
    }
    
    if (icon.includes("09") || icon.includes("10")) {
      return "from-slate-100 via-blue-100 to-slate-100 dark:from-slate-900 via-blue-900 to-slate-900"
    }
    
    if (icon.includes("11")) {
      return "from-slate-200 via-yellow-100 to-slate-200 dark:from-slate-900 via-yellow-900/30 to-slate-900"
    }
    
    if (icon.includes("13")) {
      return "from-blue-50 via-slate-100 to-blue-50 dark:from-blue-950 via-slate-900 to-blue-950"
    }
    
    return "from-blue-50 to-blue-100 dark:from-slate-900 dark:to-slate-800"
  }

  return (
    <DashboardLayout>
      <div className={`min-h-screen py-6 px-4 md:px-8 transition-colors duration-500 ${getBackgroundClass(weather?.icon)}`}>
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                <CloudSun className="h-8 w-8 text-primary" />
                Clima
              </h1>
              <p className="text-muted-foreground mt-1">
                Previsão do tempo para sua granja
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={detectLocation}
                className="gap-2"
              >
                <MapPin className="h-4 w-4" />
                <span className="hidden sm:inline">Usar minha localização</span>
                <span className="sm:hidden">Localização</span>
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={requestNotificationPermission}
                className={notificationsEnabled ? "border-green-500 bg-green-50 dark:bg-green-950/30" : ""}
              >
                {notificationsEnabled ? <Bell className="h-4 w-4 text-green-600" /> : <BellOff className="h-4 w-4" />}
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => { 
                  if (weather) {
                    detectLocation()
                  }
                }}
                disabled={loading}
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>

          {/* Search Section */}
          <Card className="mb-8">
            <CardContent className="pt-6">
              <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Buscar cidade..."
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Button type="submit" disabled={loading} className="min-w-[100px]">
                  {loading ? "Carregando..." : "Buscar"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Error Alert */}
          {error && (
            <Alert variant="destructive" className="mb-8">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Content */}
          {loading && !weather ? (
            <div className="space-y-6">
              <Skeleton className="h-64 w-full rounded-xl" />
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[...Array(6)].map((_, i) => (
                  <Skeleton key={i} className="h-32 rounded-xl" />
                ))}
              </div>
            </div>
          ) : weather ? (
            <>
              {/* Main Weather Card */}
              <Card className="mb-6 overflow-hidden">
                <div className="p-6 md:p-8">
                  <div className="flex flex-col md:flex-row items-center justify-between gap-8">
                    {/* Left */}
                    <div className="flex items-center gap-6">
                      {weather.icon && (
                        <Image
                          src={`https://openweathermap.org/img/wn/${weather.icon}@4x.png`}
                          alt={weather.description}
                          width={120}
                          height={120}
                          className="drop-shadow-lg"
                        />
                      )}
                      <div>
                        <h2 className="text-2xl font-bold">
                          {weather.cityName}
                          {weather.country && `, ${weather.country}`}
                        </h2>
                        <p className="text-muted-foreground capitalize">{weather.description}</p>
                        <div className="flex items-baseline gap-2 mt-2">
                          <span className="text-6xl font-bold">
                            {Math.round(weather.temp)}°
                          </span>
                          <span className="text-muted-foreground">
                            Máx {Math.round(weather.tempMax)}° / Mín {Math.round(weather.tempMin)}°
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right - Quick Stats */}
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 w-full md:w-auto">
                      <div className="text-center p-4 bg-muted/50 rounded-xl">
                        <Droplets className="h-5 w-5 mx-auto mb-1 text-blue-500" />
                        <div className="text-sm text-muted-foreground">Umidade</div>
                        <div className="text-xl font-semibold">{weather.humidity}%</div>
                      </div>
                      <div className="text-center p-4 bg-muted/50 rounded-xl">
                        <Wind className="h-5 w-5 mx-auto mb-1 text-cyan-500" />
                        <div className="text-sm text-muted-foreground">Vento</div>
                        <div className="text-xl font-semibold">{weather.windKmh} km/h</div>
                      </div>
                      <div className="text-center p-4 bg-muted/50 rounded-xl col-span-2 md:col-span-1">
                        <Thermometer className="h-5 w-5 mx-auto mb-1 text-orange-500" />
                        <div className="text-sm text-muted-foreground">Sensação</div>
                        <div className="text-xl font-semibold">{Math.round(weather.feelsLike)}°</div>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Detailed Info & Tabs */}
              <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="atual">Detalhes</TabsTrigger>
                  <TabsTrigger value="previsao">Próximas Horas</TabsTrigger>
                  <TabsTrigger value="impacto">Impacto na Granja</TabsTrigger>
                </TabsList>

                <TabsContent value="atual" className="mt-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Detalhes do Clima</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        <div className="space-y-4">
                          <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                            <div className="flex items-center gap-3">
                              <Eye className="h-5 w-5 text-muted-foreground" />
                              <span>Visibilidade</span>
                            </div>
                            <span className="font-semibold">{weather.visibilityKm}</span>
                          </div>
                          <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                            <div className="flex items-center gap-3">
                              <Gauge className="h-5 w-5 text-muted-foreground" />
                              <span>Pressão</span>
                            </div>
                            <span className="font-semibold">{weather.pressure} hPa</span>
                          </div>
                        </div>
                        <div className="sm:col-span-2 lg:col-span-1">
                          <div className="p-4 bg-muted/50 rounded-lg h-full flex flex-col justify-center">
                            <div className="flex items-center gap-3 mb-2">
                              <Sunrise className="h-5 w-5 text-muted-foreground" />
                              <span>Nascer / Pôr do Sol</span>
                            </div>
                            <div className="text-2xl font-semibold">{weather.sunText}</div>
                          </div>
                        </div>
                        <div className="col-span-1 sm:col-span-2">
                          <WeatherImpact 
                            temp={weather.temp} 
                            humidity={weather.humidity} 
                            windKmh={weather.windKmh} 
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="previsao" className="mt-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Próximas 6 Horas</CardTitle>
                      <CardDescription>Previsão horária detalhada</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {weather.hourly.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
                          {weather.hourly.map((hour, i) => (
                            <div key={i} className="text-center p-4 bg-muted/50 rounded-xl hover:bg-muted transition-colors">
                              <div className="text-sm font-medium">{hour.time}</div>
                              {hour.icon && (
                                <Image
                                  src={`https://openweathermap.org/img/wn/${hour.icon}.png`}
                                  alt=""
                                  width={48}
                                  height={48}
                                  className="mx-auto my-2"
                                />
                              )}
                              <div className="text-xl font-bold">{hour.temp}°</div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-muted-foreground">
                          Sem dados de previsão disponíveis
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {weather.hourly.length > 0 && (
                    <Card className="mt-6">
                      <CardHeader>
                        <CardTitle>Tendência de Temperatura</CardTitle>
                      </CardHeader>
                      <CardContent className="h-[300px]">
                        <WeatherCharts data={weather.hourly} />
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>

                <TabsContent value="impacto" className="mt-6">
                  <WeatherImpact 
                    temp={weather.temp} 
                    humidity={weather.humidity} 
                    windKmh={weather.windKmh} 
                  />
                </TabsContent>
              </Tabs>
            </>
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <CloudSun className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                <h3 className="text-xl font-semibold mb-2">Nenhuma localização selecionada</h3>
                <p className="text-muted-foreground mb-6">
                  Busque uma cidade ou use sua localização atual para ver o clima
                </p>
                <Button onClick={detectLocation}>
                  <MapPin className="h-4 w-4 mr-2" />
                  Usar minha localização
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
