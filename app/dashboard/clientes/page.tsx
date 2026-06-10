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
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import DashboardLayout from "@/components/dashboard-layout"
import {
  Users,
  User,
  Building2,
  Search,
  Plus,
  RefreshCw,
  Filter,
  Star,
  Phone,
  MapPin,
  Mail,
  Globe
} from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { DataService, type Cliente } from "@/services/data-service"
import { useTips } from "@/contexts/tips-context"

// Funções auxiliares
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
  let value = input.replace(/[^\d]/g, '')
  if (value.length > 2) value = value.slice(0, 2) + '.' + value.slice(2)
  if (value.length > 6) value = value.slice(0, 6) + '.' + value.slice(6)
  if (value.length > 10) value = value.slice(0, 10) + '/' + value.slice(10)
  if (value.length > 15) value = value.slice(0, 15) + '-' + value.slice(15)
  return value.slice(0, 18)
}

const formatCPF = (input: string) => {
  let value = input.replace(/[^\d]/g, '')
  if (value.length > 3) value = value.slice(0, 3) + '.' + value.slice(3)
  if (value.length > 7) value = value.slice(0, 7) + '.' + value.slice(7)
  if (value.length > 11) value = value.slice(0, 11) + '-' + value.slice(11)
  return value.slice(0, 14)
}

const formatPhone = (input: string) => {
  let value = input.replace(/[^\d]/g, '')
  if (value.length > 2) value = '(' + value.slice(0, 2) + ') ' + value.slice(2)
  if (value.length > 10) value = value.slice(0, 10) + '-' + value.slice(10)
  return value.slice(0, 15)
}

const formatIE = (input: string) => {
  return input.replace(/[^\d]/g, '').slice(0, 12)
}

export default function ClientesPage() {
  const { toast } = useToast()
  const { recordAction } = useTips()
  const [activeTab, setActiveTab] = useState("lista")
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedCliente, setSelectedCliente] = useState<Cliente | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterTipo, setFilterTipo] = useState("todos")
  const [filterClassificacao, setFilterClassificacao] = useState("todos")
  const [filterSituacao, setFilterSituacao] = useState("todos")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isNewCliente, setIsNewCliente] = useState(true)
  const [formTipo, setFormTipo] = useState<"fisico" | "juridico">("fisico")

  // Formulário completo
  const [formData, setFormData] = useState({
    nome: "",
    cpfCnpj: "",
    razaoSocial: "",
    inscricaoEstadual: "",
    email: "",
    telefone: "",
    endereco: "",
    segmento: "",
    classificacao: "A" as "A" | "B" | "C" | "D",
    situacaoCadastral: "ativo" as "ativo" | "inativo",
    responsavel: "",
    cargoResponsavel: "",
    telefoneResponsavel: "",
    emailResponsavel: "",
    condicoesPagamento: "",
    limiteCredito: "",
    observacoesInternas: ""
  })

  const [errors, setErrors] = useState<Record<string, string>>({})

  // Carregar dados
  useEffect(() => {
    setClientes(DataService.getClientes())
    loadFromSupabase()
  }, [])

  const loadFromSupabase = async () => {
    setLoading(true)
    try {
      const data = await DataService.loadClientesFromSupabase()
      if (data.length > 0) {
        setClientes(data)
      }
      setLoading(false)
    } catch (err) {
      setLoading(false)
      console.error("Erro ao carregar do banco:", err)
    }
  }

  // Filtrar clientes
  const filteredClientes = clientes.filter(cliente => {
    const matchesSearch = cliente.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        (cliente.cpfCnpj && cliente.cpfCnpj.includes(searchTerm)) ||
                        (cliente.razaoSocial && cliente.razaoSocial.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesTipo = filterTipo === "todos" || cliente.tipo === filterTipo
    const matchesClassificacao = filterClassificacao === "todos" || cliente.classificacao === filterClassificacao
    const matchesSituacao = filterSituacao === "todos" || cliente.situacaoCadastral === filterSituacao
    return matchesSearch && matchesTipo && matchesClassificacao && matchesSituacao
  })

  // Obter segmentos únicos
  const segmentos = Array.from(new Set(clientes.map(c => c.segmento).filter(Boolean)))

  // Validação
  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.nome.trim()) newErrors.nome = "Nome é obrigatório"
    if (!formData.telefone.trim()) newErrors.telefone = "Telefone é obrigatório"
    if (!formData.endereco.trim()) newErrors.endereco = "Endereço é obrigatório"
    if (formData.cpfCnpj) {
      const clean = formData.cpfCnpj.replace(/[^\d]/g, '')
      if (formTipo === "fisico" && !validateCPF(clean)) newErrors.cpfCnpj = "CPF inválido"
      if (formTipo === "juridico" && !validateCNPJ(clean)) newErrors.cpfCnpj = "CNPJ inválido"
    }
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = "Email inválido"
    if (formData.emailResponsavel && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.emailResponsavel)) newErrors.emailResponsavel = "Email inválido"

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    let processedValue = value
    if (name === "cpfCnpj") {
      const clean = value.replace(/[^\d]/g, '')
      processedValue = formTipo === "fisico" ? formatCPF(value) : formatCNPJ(value)
    }
    if (name === "telefone" || name === "telefoneResponsavel") processedValue = formatPhone(value)
    if (name === "inscricaoEstadual") processedValue = formatIE(value)

    setFormData(prev => ({ ...prev, [name]: processedValue }))
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: "" }))
  }

  const handleSelectChange = (name: string, value: any) => {
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const openNewCliente = (tipo: "fisico" | "juridico") => {
    setIsNewCliente(true)
    setFormTipo(tipo)
    setSelectedCliente(null)
    setFormData({
      nome: "",
      cpfCnpj: "",
      razaoSocial: "",
      inscricaoEstadual: "",
      email: "",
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
      limiteCredito: "",
      observacoesInternas: ""
    })
    setErrors({})
    setIsDialogOpen(true)
  }

  const openEditCliente = (cliente: Cliente) => {
    setIsNewCliente(false)
    setFormTipo(cliente.tipo)
    setSelectedCliente(cliente)
    setFormData({
      nome: cliente.nome,
      cpfCnpj: cliente.cpfCnpj || "",
      razaoSocial: cliente.razaoSocial || "",
      inscricaoEstadual: cliente.inscricaoEstadual || "",
      email: cliente.email || "",
      telefone: cliente.telefone,
      endereco: cliente.endereco,
      segmento: cliente.segmento || "",
      classificacao: cliente.classificacao || "A",
      situacaoCadastral: cliente.situacaoCadastral || "ativo",
      responsavel: cliente.responsavel || "",
      cargoResponsavel: cliente.cargoResponsavel || "",
      telefoneResponsavel: cliente.telefoneResponsavel || "",
      emailResponsavel: cliente.emailResponsavel || "",
      condicoesPagamento: cliente.condicoesPagamento || "",
      limiteCredito: cliente.limiteCredito?.toString() || "",
      observacoesInternas: cliente.observacoesInternas || ""
    })
    setErrors({})
    setIsDialogOpen(true)
  }

  const saveCliente = () => {
    if (!validateForm()) {
      toast({
        title: "Erro de validação",
        description: "Por favor, verifique os campos destacados",
        variant: "destructive"
      })
      return
    }

    const clienteData: Cliente = {
      id: isNewCliente ? crypto.randomUUID() : selectedCliente!.id,
      ...formData,
      tipo: formTipo,
      limiteCredito: formData.limiteCredito ? Number(formData.limiteCredito) : undefined,
      dataCadastro: isNewCliente ? new Date().toISOString() : selectedCliente?.dataCadastro,
      dataAtualizacao: new Date().toISOString()
    }

    DataService.saveCliente(clienteData)

    const updatedClientes = isNewCliente
      ? [...clientes, clienteData]
      : clientes.map(c => c.id === clienteData.id ? clienteData : c)

    setClientes(updatedClientes)
    setIsDialogOpen(false)
    toast({
      title: isNewCliente ? "Cliente cadastrado" : "Cliente atualizado",
      description: "Dados salvos com sucesso!"
    })
    recordAction(isNewCliente ? "cadastrar_cliente" : "editar_cliente", { tipo: formTipo })
  }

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
      default: return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Clientes</h1>
            <p className="text-muted-foreground mt-1">Gestão profissional de clientes</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={loadFromSupabase} disabled={loading} className="gap-2">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              {loading ? "Atualizando..." : "Atualizar"}
            </Button>
            <div className="flex gap-2">
              <Button onClick={() => openNewCliente("fisico")} className="gap-2">
                <User className="h-4 w-4" />
                Novo Pessoa Física
              </Button>
              <Button onClick={() => openNewCliente("juridico")} className="gap-2">
                <Building2 className="h-4 w-4" />
                Novo Pessoa Jurídica
              </Button>
            </div>
          </div>
        </div>

        {/* Tabs principais */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid grid-cols-1 md:grid-cols-3">
            <TabsTrigger value="lista" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Lista de Clientes
            </TabsTrigger>
            <TabsTrigger value="historico" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Histórico
            </TabsTrigger>
            <TabsTrigger value="relatorios" className="flex items-center gap-2">
              <Star className="h-4 w-4" />
              Relatórios
            </TabsTrigger>
          </TabsList>

          {/* Lista */}
          <TabsContent value="lista" className="space-y-4">
            {/* Filtros e Busca */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col lg:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por nome, CPF/CNPJ, razão social..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={filterTipo} onValueChange={setFilterTipo}>
                  <SelectTrigger className="w-full lg:w-[180px]">
                    <SelectValue placeholder="Tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    <SelectItem value="fisico">Pessoa Física</SelectItem>
                    <SelectItem value="juridico">Pessoa Jurídica</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterClassificacao} onValueChange={setFilterClassificacao}>
                  <SelectTrigger className="w-full lg:w-[180px]">
                    <SelectValue placeholder="Classificação" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todas</SelectItem>
                    <SelectItem value="A">A - Excelente</SelectItem>
                    <SelectItem value="B">B - Bom</SelectItem>
                    <SelectItem value="C">C - Regular</SelectItem>
                    <SelectItem value="D">D - Precisa Melhorar</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterSituacao} onValueChange={setFilterSituacao}>
                  <SelectTrigger className="w-full lg:w-[180px]">
                    <SelectValue placeholder="Situação" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todas</SelectItem>
                    <SelectItem value="ativo">Ativo</SelectItem>
                    <SelectItem value="inativo">Inativo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              </CardContent>
            </Card>

            {/* Cards dos Clientes */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredClientes.length > 0 ? (
                filteredClientes.map(cliente => (
                  <Card key={cliente.id} className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => openEditCliente(cliente)}>
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <CardTitle className="text-lg truncate max-w-[80%]">{cliente.nome}</CardTitle>
                        <Badge className={getClassificacaoColor(cliente.classificacao)}>
                          {cliente.classificacao || "-"}
                        </Badge>
                      </div>
                      <CardDescription className="flex items-center gap-1">
                        <Badge className={getSituacaoColor(cliente.situacaoCadastral)} variant="secondary">
                          {cliente.situacaoCadastral === "ativo" ? "Ativo" : "Inativo"}
                        </Badge>
                        <Badge variant="outline">
                          {cliente.tipo === "fisico" ? "PF" : "PJ"}
                        </Badge>
                        {cliente.segmento && (
                          <span className="text-xs text-muted-foreground">{cliente.segmento}</span>
                        )}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        <span className="truncate">{cliente.cpfCnpj || (cliente.tipo === "fisico" ? "Sem CPF" : "Sem CNPJ")}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span>{cliente.telefone}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span className="truncate">{cliente.endereco}</span>
                      </div>
                      {cliente.email && (
                        <div className="flex items-center gap-2 text-sm">
                          <Mail className="h-4 w-4 text-muted-foreground" />
                          <span className="truncate">{cliente.email}</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card className="col-span-full">
                  <CardContent className="py-12 text-center">
                    <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <p className="text-lg font-medium">Nenhum cliente encontrado</p>
                    <p className="text-muted-foreground mt-1">
                      {searchTerm || filterTipo !== "todos" || filterClassificacao !== "todos" || filterSituacao !== "todos"
                        ? "Tente limpar os filtros"
                        : "Cadastre seu primeiro cliente"}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Outras tabs (placeholders) */}
          <TabsContent value="historico">
            <Card>
              <CardHeader>
                <CardTitle>Histórico</CardTitle>
                <CardDescription>Histórico de compras e interações</CardDescription>
              </CardHeader>
              <CardContent className="py-8 text-center">
                <Building2 className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-lg font-medium">Funcionalidade em desenvolvimento</p>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="relatorios">
            <Card>
              <CardHeader>
                <CardTitle>Relatórios</CardTitle>
                <CardDescription>Relatórios de clientes</CardDescription>
              </CardHeader>
              <CardContent className="py-8 text-center">
                <Star className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-lg font-medium">Funcionalidade em desenvolvimento</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isNewCliente ? "Novo Cliente" : "Editar Cliente"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            {/* Tipo de Cliente */}
            {isNewCliente && (
              <div className="grid grid-cols-2 gap-4">
                <Button variant={formTipo === "fisico" ? "default" : "outline"} onClick={() => setFormTipo("fisico")}>Pessoa Física</Button>
                <Button variant={formTipo === "juridico" ? "default" : "outline"} onClick={() => setFormTipo("juridico")}>Pessoa Jurídica</Button>
              </div>
            )}
            <Separator />

            {/* Dados Principais */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium flex items-center gap-2">
                {formTipo === "fisico" ? <User className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
                Dados Cadastrais
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="nome">{formTipo === "fisico" ? "Nome Completo *" : "Nome Fantasia *"}</Label>
                  <Input
                    id="nome"
                    name="nome"
                    value={formData.nome}
                    onChange={handleInputChange}
                    placeholder={formTipo === "fisico" ? "Nome completo" : "Nome da empresa"}
                    className={errors.nome ? "border-red-500" : ""}
                  />
                  {errors.nome && <p className="text-xs text-red-500">{errors.nome}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cpfCnpj">{formTipo === "fisico" ? "CPF" : "CNPJ"}</Label>
                  <Input
                    id="cpfCnpj"
                    name="cpfCnpj"
                    value={formData.cpfCnpj}
                    onChange={handleInputChange}
                    placeholder={formTipo === "fisico" ? "XXX.XXX.XXX-XX" : "XX.XXX.XXX/XXXX-XX"}
                    className={errors.cpfCnpj ? "border-red-500" : ""}
                  />
                  {errors.cpfCnpj && <p className="text-xs text-red-500">{errors.cpfCnpj}</p>}
                </div>
                {formTipo === "juridico" && (
                    <>
                    <div className="space-y-2">
                      <Label htmlFor="razaoSocial">Razão Social</Label>
                      <Input
                        id="razaoSocial"
                        name="razaoSocial"
                        value={formData.razaoSocial}
                        onChange={handleInputChange}
                        placeholder="Razão social"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="inscricaoEstadual">Inscrição Estadual</Label>
                      <Input
                        id="inscricaoEstadual"
                        name="inscricaoEstadual"
                        value={formData.inscricaoEstadual}
                        onChange={handleInputChange}
                        placeholder="Inscrição estadual"
                      />
                    </div>
                    </>
                )}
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
                  <Label htmlFor="telefone">Telefone/WhatsApp *</Label>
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
                    placeholder="email@exemplo.com"
                    className={errors.email ? "border-red-500" : ""}
                  />
                  {errors.email && <p className="text-xs text-red-500">{errors.email}</p>}
                </div>
                <div className="space-y-2 md:col-span-2">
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
                  <Label htmlFor="telefoneResponsavel">Telefone do Responsável</Label>
                  <Input
                    id="telefoneResponsavel"
                    name="telefoneResponsavel"
                    value={formData.telefoneResponsavel}
                    onChange={handleInputChange}
                    placeholder="(XX) XXXXX-XXXX"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emailResponsavel">Email do Responsável</Label>
                  <Input
                    id="emailResponsavel"
                    name="emailResponsavel"
                    type="email"
                    value={formData.emailResponsavel}
                    onChange={handleInputChange}
                    placeholder="email@exemplo.com"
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
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="segmento">Segmento</Label>
                  <Input
                    id="segmento"
                    name="segmento"
                    value={formData.segmento}
                    onChange={handleInputChange}
                    placeholder="Ex: Mercado, Restaurante, Atacado"
                  />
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
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <Separator />

            {/* Condições Comerciais */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium flex items-center gap-2">
                <Globe className="h-4 w-4" />
                Condições Comerciais
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

            {/* Observações */}
            <div className="space-y-4">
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
            <Button onClick={saveCliente}>
              {isNewCliente ? "Cadastrar" : "Salvar Alterações"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  )
}
