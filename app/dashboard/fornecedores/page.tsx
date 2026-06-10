"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import DashboardLayout from "@/components/dashboard-layout"
import {
  Truck,
  Building2,
  FileText,
  Star,
  Search,
  Plus,
  RefreshCw,
  Filter,
  History,
  AlertTriangle,
  CheckCircle,
  Clock,
  DollarSign,
  Calendar,
  Mail,
  Globe,
  Phone,
  MapPin,
  User,
  ShieldCheck
} from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import type { Fornecedor } from "@/services/data-service"
import { DataService } from "@/services/data-service"
import { useTips } from "@/contexts/tips-context"

// Funções de validação
const validateCNPJ = (cnpj: string) => {
  cnpj = cnpj.replace(/[^\d]/g, '')
  if (cnpj.length !== 14) return false
  if (/^(\d)\1{13}$/.test(cnpj)) return false
  let size = cnpj.length - 2
  let numbers = cnpj.substring(0, size)
  let digits = cnpj.substring(size)
  let sum = 0
  let pos = size - 7
  for (let i = size; i >= 1; i--) {
    sum += Number(numbers.charAt(size - i)) * pos--
    if (pos < 2) pos = 9
  }
  let result = sum % 11 < 2 ? 0 : 11 - (sum % 11)
  if (result !== Number(digits.charAt(0))) return false
  size += 1
  numbers = cnpj.substring(0, size)
  sum = 0
  pos = size - 7
  for (let i = size; i >= 1; i--) {
    sum += Number(numbers.charAt(size - i)) * pos--
    if (pos < 2) pos = 9
  }
  result = sum % 11 < 2 ? 0 : 11 - (sum % 11)
  if (result !== Number(digits.charAt(1))) return false
  return true
}

const validateCPF = (cpf: string) => {
  cpf = cpf.replace(/[^\d]/g, '')
  if (cpf.length !== 11) return false
  if (/^(\d)\1{10}$/.test(cpf)) return false
  let sum = 0, remainder
  for (let i = 1; i <= 9; i++) sum += Number(cpf.substring(i-1, i)) * (11 - i)
  remainder = sum % 11
  if (remainder < 2) remainder = 0
  else remainder = 11 - remainder
  if (remainder !== Number(cpf.substring(9,10))) return false
  sum = 0
  for (let i = 1; i <= 10; i++) sum += Number(cpf.substring(i-1, i)) * (12 - i)
  remainder = sum % 11
  if (remainder < 2) remainder = 0
  else remainder = 11 - remainder
  if (remainder !== Number(cpf.substring(10,11))) return false
  return true
}

const formatCNPJ = (input: string) => {
  let value = input.replace(/\D/g, '')
  if (value.length > 2) value = value.slice(0, 2) + '.' + value.slice(2)
  if (value.length > 6) value = value.slice(0, 6) + '.' + value.slice(6)
  if (value.length > 10) value = value.slice(0, 10) + '/' + value.slice(10)
  if (value.length > 15) value = value.slice(0, 15) + '-' + value.slice(15)
  return value.slice(0, 18)
}

const formatCPF = (input: string) => {
  let value = input.replace(/\D/g, '')
  if (value.length > 3) value = value.slice(0, 3) + '.' + value.slice(3)
  if (value.length > 7) value = value.slice(0, 7) + '.' + value.slice(7)
  if (value.length > 11) value = value.slice(0, 11) + '-' + value.slice(11)
  return value.slice(0, 14)
}

const formatPhone = (input: string) => {
  let value = input.replace(/\D/g, '')
  if (value.length > 2) value = '(' + value.slice(0, 2) + ') ' + value.slice(2)
  if (value.length > 10) value = value.slice(0, 10) + '-' + value.slice(10)
  return value.slice(0, 15)
}

const formatIE = (input: string) => {
  return input.replace(/\D/g, '').slice(0, 12)
}

export default function FornecedoresPage() {
  const { toast } = useToast()
  const { recordAction } = useTips()
  const [activeTab, setActiveTab] = useState("lista")
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedFornecedor, setSelectedFornecedor] = useState<Fornecedor | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterSegmento, setFilterSegmento] = useState("todos")
  const [filterClassificacao, setFilterClassificacao] = useState("todos")
  const [filterSituacao, setFilterSituacao] = useState("todos")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isNewFornecedor, setIsNewFornecedor] = useState(true)

  // Formulário principal
  const [formData, setFormData] = useState({
    nome: "",
    cpfCnpj: "",
    razaoSocial: "",
    inscricaoEstadual: "",
    inscricaoMunicipal: "",
    email: "",
    site: "",
    telefone: "",
    endereco: "",
    segmento: "",
    classificacao: "A" as "A" | "B" | "C" | "D",
    situacaoCadastral: "ativo" as "ativo" | "inativo" | "suspenso",
    responsavel: "",
    cargoResponsavel: "",
    telefoneResponsavel: "",
    emailResponsavel: "",
    condicoesPagamento: "",
    prazoEntrega: "",
    limiteCredito: "",
    observacoesInternas: "",
    produtos: ""
  })

  const [errors, setErrors] = useState<Record<string, string>>({})

  // Carregar dados
  useEffect(() => {
    setFornecedores(DataService.getFornecedores())
    loadFromSupabase()
  }, [])

  const loadFromSupabase = async () => {
    setLoading(true)
    try {
      const data = await DataService.loadFornecedoresFromSupabase()
      if (data.length > 0) {
        setFornecedores(data)
      }
    } catch (err) {
      console.error("Error loading from Supabase:", err)
    } finally {
      setLoading(false)
    }
  }

  // Filtrar fornecedores
  const filteredFornecedores = fornecedores.filter(fornecedor => {
    const matchesSearch = fornecedor.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        (fornecedor.cpfCnpj && fornecedor.cpfCnpj.includes(searchTerm)) ||
                        (fornecedor.razaoSocial && fornecedor.razaoSocial.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesSegmento = filterSegmento === "todos" || fornecedor.segmento === filterSegmento
    const matchesClassificacao = filterClassificacao === "todos" || fornecedor.classificacao === filterClassificacao
    const matchesSituacao = filterSituacao === "todos" || fornecedor.situacaoCadastral === filterSituacao
    return matchesSearch && matchesSegmento && matchesClassificacao && matchesSituacao
  })

  // Obter segmentos únicos
  const segmentos = Array.from(new Set(fornecedores.map(f => f.segmento).filter(Boolean)))

  // Validação
  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.nome.trim()) newErrors.nome = "Nome é obrigatório"
    if (!formData.cpfCnpj.trim()) {
      newErrors.cpfCnpj = "CPF/CNPJ é obrigatório"
    } else {
      const clean = formData.cpfCnpj.replace(/\D/g, '')
      if (clean.length === 11 && !validateCPF(clean)) newErrors.cpfCnpj = "CPF inválido"
      if (clean.length === 14 && !validateCNPJ(clean)) newErrors.cpfCnpj = "CNPJ inválido"
      if (clean.length !== 11 && clean.length !== 14) newErrors.cpfCnpj = "CPF/CNPJ inválido"
    }
    if (!formData.telefone.trim()) newErrors.telefone = "Telefone é obrigatório"
    if (!formData.endereco.trim()) newErrors.endereco = "Endereço é obrigatório"
    if (!formData.produtos.trim()) newErrors.produtos = "Produtos/serviços são obrigatórios"
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = "Email inválido"
    if (formData.emailResponsavel && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.emailResponsavel)) newErrors.emailResponsavel = "Email inválido"

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    let processedValue = value

    // Aplicar máscaras
    if (name === "cpfCnpj") {
      const clean = value.replace(/\D/g, '')
      processedValue = clean.length <= 11 ? formatCPF(value) : formatCNPJ(value)
    }
    if (name === "telefone" || name === "telefoneResponsavel") processedValue = formatPhone(value)
    if (name === "inscricaoEstadual") processedValue = formatIE(value)

    setFormData(prev => ({ ...prev, [name]: processedValue }))
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: "" }))
  }

  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const openNewFornecedor = () => {
    setIsNewFornecedor(true)
    setSelectedFornecedor(null)
    setFormData({
      nome: "",
      cpfCnpj: "",
      razaoSocial: "",
      inscricaoEstadual: "",
      inscricaoMunicipal: "",
      email: "",
      site: "",
      telefone: "",
      endereco: "",
      segmento: "",
      classificacao: "A",
      situacaoCadastral: "ativo",
      responsavel: "",
      cargoResponsavel: "",
      telefoneResponsavel: "",
      emailResponsavel: "",
      condicoesPagamento: "",
      prazoEntrega: "",
      limiteCredito: "",
      observacoesInternas: "",
      produtos: ""
    })
    setErrors({})
    setIsDialogOpen(true)
  }

  const openEditFornecedor = (fornecedor: Fornecedor) => {
    setIsNewFornecedor(false)
    setSelectedFornecedor(fornecedor)
    setFormData({
      nome: fornecedor.nome,
      cpfCnpj: fornecedor.cpfCnpj || "",
      razaoSocial: fornecedor.razaoSocial || "",
      inscricaoEstadual: fornecedor.inscricaoEstadual || "",
      inscricaoMunicipal: fornecedor.inscricaoMunicipal || "",
      email: fornecedor.email || "",
      site: fornecedor.site || "",
      telefone: fornecedor.telefone,
      endereco: fornecedor.endereco,
      segmento: fornecedor.segmento || "",
      classificacao: fornecedor.classificacao || "A",
      situacaoCadastral: fornecedor.situacaoCadastral || "ativo",
      responsavel: fornecedor.responsavel || "",
      cargoResponsavel: fornecedor.cargoResponsavel || "",
      telefoneResponsavel: fornecedor.telefoneResponsavel || "",
      emailResponsavel: fornecedor.emailResponsavel || "",
      condicoesPagamento: fornecedor.condicoesPagamento || "",
      prazoEntrega: fornecedor.prazoEntrega || "",
      limiteCredito: fornecedor.limiteCredito?.toString() || "",
      observacoesInternas: fornecedor.observacoesInternas || "",
      produtos: fornecedor.produtos
    })
    setErrors({})
    setIsDialogOpen(true)
  }

  const saveFornecedor = () => {
    if (!validateForm()) {
      toast({
        title: "Erro de validação",
        description: "Por favor, verifique os campos destacados",
        variant: "destructive"
      })
      return
    }

    const fornecedorData: Fornecedor = {
      id: isNewFornecedor ? crypto.randomUUID() : selectedFornecedor!.id,
      ...formData,
      limiteCredito: formData.limiteCredito ? Number(formData.limiteCredito) : undefined,
      dataCadastro: isNewFornecedor ? new Date().toISOString() : selectedFornecedor?.dataCadastro,
      dataAtualizacao: new Date().toISOString()
    }

    DataService.saveFornecedor(fornecedorData)
    
    const updatedFornecedores = isNewFornecedor 
      ? [...fornecedores, fornecedorData]
      : fornecedores.map(f => f.id === fornecedorData.id ? fornecedorData : f)
    
    setFornecedores(updatedFornecedores)
    setIsDialogOpen(false)
    
    toast({
      title: isNewFornecedor ? "Fornecedor cadastrado" : "Fornecedor atualizado",
      description: "Dados salvos com sucesso!"
    })

    recordAction(isNewFornecedor ? "cadastrar_fornecedor" : "editar_fornecedor")
  }

  // Obter média de avaliação
  const getMediaAvaliacao = (fornecedor: Fornecedor) => {
    if (!fornecedor.avaliacoes || fornecedor.avaliacoes.length === 0) return 0
    const total = fornecedor.avaliacoes.reduce((sum, a) => {
      const criterios = Object.values(a.criterios)
      const mediaCriterios = criterios.reduce((s, v) => s + v, 0) / criterios.length
      return sum + mediaCriterios
    }, 0)
    return total / fornecedor.avaliacoes.length
  }

  // Obter cor da classificação
  const getClassificacaoColor = (classificacao?: string) => {
    switch (classificacao) {
      case "A": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
      case "B": return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
      case "C": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
      case "D": return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
      default: return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
    }
  }

  const getSituacaoColor = (situacao?: string) => {
    switch (situacao) {
      case "ativo": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
      case "inativo": return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
      case "suspenso": return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
      default: return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Fornecedores</h1>
            <p className="text-muted-foreground mt-1">Gestão profissional de fornecedores</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button 
              variant="outline" 
              onClick={loadFromSupabase} 
              disabled={loading}
              className="gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              {loading ? "Atualizando..." : "Atualizar"}
            </Button>
            <Button onClick={openNewFornecedor} className="gap-2">
              <Plus className="h-4 w-4" />
              Novo Fornecedor
            </Button>
          </div>
        </div>

        {/* Tabs principais */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid grid-cols-2 md:grid-cols-5 lg:w-auto">
            <TabsTrigger value="lista" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              <span className="hidden sm:inline">Lista</span>
            </TabsTrigger>
            <TabsTrigger value="avaliacoes" className="flex items-center gap-2">
              <Star className="h-4 w-4" />
              <span className="hidden sm:inline">Avaliações</span>
            </TabsTrigger>
            <TabsTrigger value="documentos" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Documentos</span>
            </TabsTrigger>
            <TabsTrigger value="historico" className="flex items-center gap-2">
              <History className="h-4 w-4" />
              <span className="hidden sm:inline">Histórico</span>
            </TabsTrigger>
            <TabsTrigger value="alertas" className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              <span className="hidden sm:inline">Alertas</span>
            </TabsTrigger>
          </TabsList>

          {/* Lista de Fornecedores */}
          <TabsContent value="lista" className="space-y-4">
            {/* Filtros e Busca */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col lg:flex-row gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Buscar por nome, CNPJ, razão social..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={filterSegmento} onValueChange={setFilterSegmento}>
                    <SelectTrigger className="w-full lg:w-[180px]">
                      <div className="flex items-center gap-2">
                        <Filter className="h-4 w-4" />
                        <SelectValue placeholder="Segmento" />
                      </div>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos segmentos</SelectItem>
                      {segmentos.map(seg => (
                        <SelectItem key={seg} value={seg!}>{seg}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={filterClassificacao} onValueChange={setFilterClassificacao}>
                    <SelectTrigger className="w-full lg:w-[180px]">
                      <SelectValue placeholder="Classificação" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todas classificações</SelectItem>
                      <SelectItem value="A">Classificação A</SelectItem>
                      <SelectItem value="B">Classificação B</SelectItem>
                      <SelectItem value="C">Classificação C</SelectItem>
                      <SelectItem value="D">Classificação D</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={filterSituacao} onValueChange={setFilterSituacao}>
                    <SelectTrigger className="w-full lg:w-[180px]">
                      <SelectValue placeholder="Situação" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todas situações</SelectItem>
                      <SelectItem value="ativo">Ativo</SelectItem>
                      <SelectItem value="inativo">Inativo</SelectItem>
                      <SelectItem value="suspenso">Suspenso</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Cards dos Fornecedores */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFornecedores.length > 0 ? (
                filteredFornecedores.map(fornecedor => (
                  <Card key={fornecedor.id} className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => openEditFornecedor(fornecedor)}>
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <CardTitle className="text-lg">{fornecedor.nome}</CardTitle>
                        <Badge className={getClassificacaoColor(fornecedor.classificacao)}>
                          {fornecedor.classificacao || "-"}
                        </Badge>
                      </div>
                      <CardDescription className="flex items-center gap-1">
                        <Badge className={getSituacaoColor(fornecedor.situacaoCadastral)} variant="secondary">
                          {fornecedor.situacaoCadastral === "ativo" ? "Ativo" : fornecedor.situacaoCadastral === "inativo" ? "Inativo" : "Suspenso"}
                        </Badge>
                        {fornecedor.segmento && (
                          <span className="text-xs text-muted-foreground">{fornecedor.segmento}</span>
                        )}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        <span>{fornecedor.cpfCnpj || "-"}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span>{fornecedor.telefone}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span className="truncate">{fornecedor.endereco}</span>
                      </div>
                      <Separator className="my-3" />
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          <Star className="h-4 w-4 text-yellow-500" />
                          <span className="text-sm font-medium">
                            {getMediaAvaliacao(fornecedor).toFixed(1) || "-"}
                          </span>
                        </div>
                        {fornecedor.razaoSocial && (
                          <span className="text-xs text-muted-foreground truncate max-w-[200px]">
                            {fornecedor.razaoSocial}
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card className="col-span-full">
                  <CardContent className="py-12 text-center">
                    <Building2 className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <p className="text-lg font-medium">Nenhum fornecedor encontrado</p>
                    <p className="text-muted-foreground mt-1">
                      {searchTerm || filterSegmento !== "todos" || filterClassificacao !== "todos" || filterSituacao !== "todos"
                        ? "Tente limpar os filtros"
                        : "Cadastre seu primeiro fornecedor"}
                    </p>
                    {(!searchTerm && filterSegmento === "todos" && filterClassificacao === "todos" && filterSituacao === "todos") && (
                      <Button onClick={openNewFornecedor} className="mt-4 gap-2">
                        <Plus className="h-4 w-4" />
                        Novo Fornecedor
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Outras tabs (placeholders para futura implementação) */}
          <TabsContent value="avaliacoes">
            <Card>
              <CardHeader>
                <CardTitle>Avaliações de Fornecedores</CardTitle>
                <CardDescription>Sistema de classificação por critérios empresariais</CardDescription>
              </CardHeader>
              <CardContent className="py-8 text-center">
                <Star className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-lg font-medium">Funcionalidade em desenvolvimento</p>
                <p className="text-muted-foreground mt-1">Sistema de avaliação por prazo, qualidade e conformidade</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="documentos">
            <Card>
              <CardHeader>
                <CardTitle>Gestão de Documentos</CardTitle>
                <CardDescription>Centralização de certidões, contratos e validades</CardDescription>
              </CardHeader>
              <CardContent className="py-8 text-center">
                <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-lg font-medium">Funcionalidade em desenvolvimento</p>
                <p className="text-muted-foreground mt-1">Controle de validade e alertas automáticos</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="historico">
            <Card>
              <CardHeader>
                <CardTitle>Histórico de Alterações</CardTitle>
                <CardDescription>Auditoria completa das modificações</CardDescription>
              </CardHeader>
              <CardContent className="py-8 text-center">
                <History className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-lg font-medium">Funcionalidade em desenvolvimento</p>
                <p className="text-muted-foreground mt-1">Rastreamento de todas as alterações</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="alertas">
            <Card>
              <CardHeader>
                <CardTitle>Alertas e Notificações</CardTitle>
                <CardDescription>Proatividade na gestão de riscos</CardDescription>
              </CardHeader>
              <CardContent className="py-8 text-center">
                <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-lg font-medium">Funcionalidade em desenvolvimento</p>
                <p className="text-muted-foreground mt-1">Alertas de vencimento e conformidade</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialog de Cadastro/Edição */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isNewFornecedor ? "Novo Fornecedor" : "Editar Fornecedor"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Dados Principais */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                Dados Cadastrais
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="nome">Nome Fantasia *</Label>
                  <Input
                    id="nome"
                    name="nome"
                    value={formData.nome}
                    onChange={handleInputChange}
                    placeholder="Nome do fornecedor"
                    className={errors.nome ? "border-red-500" : ""}
                  />
                  {errors.nome && <p className="text-xs text-red-500">{errors.nome}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cpfCnpj">CPF/CNPJ *</Label>
                  <Input
                    id="cpfCnpj"
                    name="cpfCnpj"
                    value={formData.cpfCnpj}
                    onChange={handleInputChange}
                    placeholder="CPF ou CNPJ"
                    className={errors.cpfCnpj ? "border-red-500" : ""}
                  />
                  {errors.cpfCnpj && <p className="text-xs text-red-500">{errors.cpfCnpj}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="razaoSocial">Razão Social</Label>
                  <Input
                    id="razaoSocial"
                    name="razaoSocial"
                    value={formData.razaoSocial}
                    onChange={handleInputChange}
                    placeholder="Razão social (se aplicável)"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="inscricaoEstadual">Inscrição Estadual</Label>
                  <Input
                    id="inscricaoEstadual"
                    name="inscricaoEstadual"
                    value={formData.inscricaoEstadual}
                    onChange={handleInputChange}
                    placeholder="Inscrição Estadual"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="inscricaoMunicipal">Inscrição Municipal</Label>
                  <Input
                    id="inscricaoMunicipal"
                    name="inscricaoMunicipal"
                    value={formData.inscricaoMunicipal}
                    onChange={handleInputChange}
                    placeholder="Inscrição Municipal"
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* Contato */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium flex items-center gap-2">
                <Phone className="h-4 w-4" />
                Contato
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="telefone">Telefone *</Label>
                  <Input
                    id="telefone"
                    name="telefone"
                    value={formData.telefone}
                    onChange={handleInputChange}
                    placeholder="(XX) XXXXX-XXXX"
                    className={errors.telefone ? "border-red-500" : ""}
                  />
                  {errors.telefone && <p className="text-xs text-red-500">{errors.telefone}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="email@fornecedor.com.br"
                    className={errors.email ? "border-red-500" : ""}
                  />
                  {errors.email && <p className="text-xs text-red-500">{errors.email}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="site">Site</Label>
                  <Input
                    id="site"
                    name="site"
                    value={formData.site}
                    onChange={handleInputChange}
                    placeholder="https://www.fornecedor.com.br"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endereco">Endereço *</Label>
                  <Input
                    id="endereco"
                    name="endereco"
                    value={formData.endereco}
                    onChange={handleInputChange}
                    placeholder="Rua, número, bairro, cidade, estado"
                    className={errors.endereco ? "border-red-500" : ""}
                  />
                  {errors.endereco && <p className="text-xs text-red-500">{errors.endereco}</p>}
                </div>
              </div>
            </div>

            <Separator />

            {/* Responsável */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium flex items-center gap-2">
                <User className="h-4 w-4" />
                Responsável
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="responsavel">Nome do Responsável</Label>
                  <Input
                    id="responsavel"
                    name="responsavel"
                    value={formData.responsavel}
                    onChange={handleInputChange}
                    placeholder="Nome completo"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cargoResponsavel">Cargo</Label>
                  <Input
                    id="cargoResponsavel"
                    name="cargoResponsavel"
                    value={formData.cargoResponsavel}
                    onChange={handleInputChange}
                    placeholder="Cargo"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="telefoneResponsavel">Telefone</Label>
                  <Input
                    id="telefoneResponsavel"
                    name="telefoneResponsavel"
                    value={formData.telefoneResponsavel}
                    onChange={handleInputChange}
                    placeholder="(XX) XXXXX-XXXX"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emailResponsavel">Email</Label>
                  <Input
                    id="emailResponsavel"
                    name="emailResponsavel"
                    type="email"
                    value={formData.emailResponsavel}
                    onChange={handleInputChange}
                    placeholder="email@fornecedor.com.br"
                    className={errors.emailResponsavel ? "border-red-500" : ""}
                  />
                  {errors.emailResponsavel && <p className="text-xs text-red-500">{errors.emailResponsavel}</p>}
                </div>
              </div>
            </div>

            <Separator />

            {/* Classificação e Segmento */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium flex items-center gap-2">
                <Star className="h-4 w-4" />
                Classificação e Segmento
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="segmento">Segmento</Label>
                  <Input
                    id="segmento"
                    name="segmento"
                    value={formData.segmento}
                    onChange={handleInputChange}
                    placeholder="Ex: Alimentos, Insumos, Serviços"
                    list="segmentos-list"
                  />
                  <datalist id="segmentos-list">
                    {segmentos.map(seg => <option key={seg} value={seg} />)}
                  </datalist>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="classificacao">Classificação</Label>
                  <Select value={formData.classificacao} onValueChange={(v) => handleSelectChange("classificacao", v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="A">A - Excelente</SelectItem>
                      <SelectItem value="B">B - Bom</SelectItem>
                      <SelectItem value="C">C - Regular</SelectItem>
                      <SelectItem value="D">D - Precisa Melhorar</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="situacaoCadastral">Situação</Label>
                  <Select value={formData.situacaoCadastral} onValueChange={(v) => handleSelectChange("situacaoCadastral", v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ativo">Ativo</SelectItem>
                      <SelectItem value="inativo">Inativo</SelectItem>
                      <SelectItem value="suspenso">Suspenso</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <Separator />

            {/* Condições Comerciais */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                Condições Comerciais
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="condicoesPagamento">Condições de Pagamento</Label>
                  <Input
                    id="condicoesPagamento"
                    name="condicoesPagamento"
                    value={formData.condicoesPagamento}
                    onChange={handleInputChange}
                    placeholder="Ex: 30 dias, 45 dias"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="prazoEntrega">Prazo de Entrega</Label>
                  <Input
                    id="prazoEntrega"
                    name="prazoEntrega"
                    value={formData.prazoEntrega}
                    onChange={handleInputChange}
                    placeholder="Ex: 5 dias úteis"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="limiteCredito">Limite de Crédito (R$)</Label>
                  <Input
                    id="limiteCredito"
                    name="limiteCredito"
                    type="number"
                    value={formData.limiteCredito}
                    onChange={handleInputChange}
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* Produtos e Observações */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="produtos">Produtos/Serviços Fornecidos *</Label>
                <Textarea
                  id="produtos"
                  name="produtos"
                  value={formData.produtos}
                  onChange={handleInputChange}
                  placeholder="Descreva os produtos ou serviços fornecidos"
                  rows={3}
                  className={errors.produtos ? "border-red-500" : ""}
                />
                {errors.produtos && <p className="text-xs text-red-500">{errors.produtos}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="observacoesInternas">Observações Internas</Label>
                <Textarea
                  id="observacoesInternas"
                  name="observacoesInternas"
                  value={formData.observacoesInternas}
                  onChange={handleInputChange}
                  placeholder="Informações adicionais (apenas para uso interno)"
                  rows={3}
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={saveFornecedor}>
              {isNewFornecedor ? "Cadastrar" : "Salvar Alterações"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  )
}
