// Tipos de dados
export interface Lote {
  id: string
  quantidade: number
  fornecedor: string
  dataCompra: string
  valorLote: number
  valorAve: number
  tipo: string
  raca: string
  femeas: number
  machos: number
  nome?: string
  localizacao?: string
  finalidade?: string
  observacoes?: string
  documentos?: string[]
}

export interface VisitaVeterinaria {
  id: string
  loteId: string
  data: string
  tipoProcedimento: string
  veterinario: string
  observacoes: string
}

export interface Manejo {
  status: string
  loteId: string
  ovos: number
  ovosDanificados: number
  racao: number
  agua: number
  porta: string
  outros: string
  pesoOvos: number
  classificacao: string
}

export interface ManejoDia {
  [data: string]: {
    manha?: Manejo
    tarde?: Manejo
  }
}

export interface Estoque {
  ovos: number
  galinhas_vivas: number
  galinhas_limpas: number
  cama_aves: number
}

export interface AplicacaoSaude {
  id?: string
  data: string
  loteId: string
  fase: string
  tipo: string
  nome: string
  veterinario: string
  quantidade: number
  observacoes: string
  proximaDose: string
  dataProxima: string
  formulacaoId: string | null
}

export interface Mortalidade {
  id?: string
  data: string
  loteId: string
  quantidade: number
  causa: string
  observacoes: string
}

export interface Ingrediente {
  id: string
  nome: string
  proteina: number
  energia: number
  calcio: number
  fosforo: number
  metionina: number
  lisina: number
  fibra: number
  preco: number
  estoque: number
}

export interface FormulacaoItem {
  id?: string
  ingredienteId: string
  percentual: number
}

export interface Formulacao {
  id: string
  nome: string
  descricao: string
  fase: "inicial" | "crescimento" | "postura"
  itens: FormulacaoItem[]
  dataCriacao: string
  ultimaModificacao: string
  ativa: boolean
  duracaoDias?: number
  quantidadeTotal?: number
  consumoDiario?: number
  loteId?: string
  ajusteAmbiental?: { temperatura: string; forrageamento: number }
  dataTerminoPrevista?: string
}

export interface EstoqueRacao {
  id: string
  formulacaoId?: string
  nome: string
  fase: "inicial" | "crescimento" | "postura"
  quantidade: number
}

export interface HistoricoPrecoIngrediente {
  id?: string
  ingredienteId: string
  data: string
  preco: number
}

export interface Cliente {
  id: string
  nome: string
  endereco: string
  telefone: string
  cpfCnpj?: string
  tipo: "fisico" | "juridico"
  email?: string
  razaoSocial?: string
  inscricaoEstadual?: string
  responsavel?: string
  cargoResponsavel?: string
  telefoneResponsavel?: string
  emailResponsavel?: string
  segmento?: string
  classificacao?: "A" | "B" | "C" | "D"
  situacaoCadastral?: "ativo" | "inativo"
  limiteCredito?: number
  condicoesPagamento?: string
  observacoesInternas?: string
  dataCadastro?: string
  dataAtualizacao?: string
}

export interface DocumentoFornecedor {
  id: string
  tipo: string
  nome: string
  url?: string
  dataEmissao?: string
  dataValidade?: string
  status: "valido" | "vencido" | "vencendo"
}

export interface HistoricoAlteracaoFornecedor {
  id: string
  data: string
  usuario: string
  campo: string
  valorAnterior: string
  valorNovo: string
}

export interface AvaliacaoFornecedor {
  id: string
  data: string
  criterios: {
    prazoEntrega: number
    qualidadeProduto: number
    conformidadeFiscal: number
    atendimento: number
    preco: number
  }
  comentarios?: string
  usuario: string
}

export interface CondicaoComercial {
  id: string
  tipo: string
  descricao: string
  valor?: number
  dataInicio?: string
  dataFim?: string
}

export interface Fornecedor {
  id: string
  nome: string
  cpfCnpj?: string
  telefone: string
  endereco: string
  produtos: string
  email?: string
  site?: string
  segmento?: string
  classificacao?: "A" | "B" | "C" | "D"
  situacaoCadastral?: "ativo" | "inativo" | "suspenso"
  razaoSocial?: string
  inscricaoEstadual?: string
  inscricaoMunicipal?: string
  responsavel?: string
  cargoResponsavel?: string
  telefoneResponsavel?: string
  emailResponsavel?: string
  condicoesPagamento?: string
  prazoEntrega?: string
  limiteCredito?: number
  observacoesInternas?: string
  documentos?: DocumentoFornecedor[]
  avaliacoes?: AvaliacaoFornecedor[]
  historicoAlteracoes?: HistoricoAlteracaoFornecedor[]
  condicoesComerciais?: CondicaoComercial[]
  dataCadastro?: string
  dataAtualizacao?: string
}

export interface Venda {
  id?: string
  data: string
  cliente: string
  produto: string
  quantidade: number
  pagamento: string
  valor: number
  loteId: string
}

export interface Compra {
  id?: string
  data: string
  fornecedor: string
  tipo: string
  quantidade: number
  valor: number
  descricao: string
  categoria: string
  loteId?: string
}

// Dicas: tipos e armazenamento
export type TipAction = "view" | "ignore" | "irrelevant" | "related"

export interface TipFeedback {
  id: string
  action: TipAction
  ts: number
  path: string
}

export interface TipPreferences {
  dismissed: string[]
  irrelevant: string[]
  lastShown: Record<string, number>
}

export interface AuditLog {
  id: string
  timestamp: string
  action: "create" | "update" | "delete"
  entity: "lote" | "mortalidade" | "manejo" | "saude" | "aplicacao" | "visita"
  entityId: string
  details: string
  user: string
}
