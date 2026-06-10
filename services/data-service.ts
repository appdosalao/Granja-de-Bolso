// Types (re-export for backward compatibility)
export * from "./data/types"

// Repositories
import { LotesRepository } from "./data/repositories/lotes"
import { ClientesRepository } from "./data/repositories/clientes"
import { FornecedoresRepository } from "./data/repositories/fornecedores"
import { IngredientesRepository } from "./data/repositories/ingredientes"
import { FormulacoesRepository } from "./data/repositories/formulacoes"
import { EstoqueRacoesRepository } from "./data/repositories/estoque-racoes"
import { VisitasVeterinariasRepository } from "./data/repositories/visitas-veterinarias"
import { ManejoDiaRepository } from "./data/repositories/manejo-dia"
import { EstoqueRepository } from "./data/repositories/estoque"
import { AplicacoesSaudeRepository } from "./data/repositories/aplicacoes-saude"
import { MortalidadeRepository } from "./data/repositories/mortalidade"
import { VendasRepository } from "./data/repositories/vendas"
import { ComprasRepository } from "./data/repositories/compras"
import { TipsRepository } from "./data/repositories/tips"
import { AuditLogsRepository } from "./data/repositories/audit-logs"

// Supabase fetchers
import {
  fetchClientesSupabase,
  fetchLotesSupabase,
  fetchIngredientesSupabase,
  fetchFormulacoesSupabase,
  fetchFornecedoresSupabase,
  fetchVendasSupabase,
  fetchComprasSupabase,
  fetchVisitasSupabase,
  fetchAplicacoesSaudeSupabase,
  fetchMortalidadeSupabase,
  fetchManejoDiaSupabase,
  fetchEstoqueSupabase
} from "./data/supabase-fetchers"
import { setItem } from "./data/local-storage"

// Sync service
import { syncService } from "./sync-service"

// Backward compatible DataService object
export const DataService = {
  // Lotes
  getLotes: LotesRepository.getAll,
  saveLote: LotesRepository.save,
  deleteLote: LotesRepository.delete,

  // Visitas Veterinárias
  getVisitas: VisitasVeterinariasRepository.getAll,
  saveVisita: VisitasVeterinariasRepository.save,

  // Manejo
  getManejoDia: ManejoDiaRepository.getAll,
  saveManejo: ManejoDiaRepository.save,

  // Estoque
  getEstoque: EstoqueRepository.get,
  saveEstoque: EstoqueRepository.save,

  // Aplicações de Saúde
  getAplicacoesSaude: AplicacoesSaudeRepository.getAll,
  saveAplicacaoSaude: AplicacoesSaudeRepository.save,

  // Mortalidade
  getMortalidade: MortalidadeRepository.getAll,
  saveMortalidade: MortalidadeRepository.save,

  // Ingredientes
  getIngredientes: IngredientesRepository.getAll,
  saveIngrediente: IngredientesRepository.save,
  deleteIngrediente: IngredientesRepository.delete,

  // Formulacoes
  getFormulacoes: FormulacoesRepository.getAll,
  saveFormulacao: FormulacoesRepository.save,
  deleteFormulacao: FormulacoesRepository.delete,

  // Estoque Racoes
  getEstoqueRacoes: EstoqueRacoesRepository.getAll,
  saveEstoqueRacao: EstoqueRacoesRepository.save,

  // Clientes
  getClientes: ClientesRepository.getAll,
  saveCliente: ClientesRepository.save,

  // Fornecedores
  getFornecedores: FornecedoresRepository.getAll,
  saveFornecedor: FornecedoresRepository.save,

  // Vendas
  getVendas: VendasRepository.getAll,
  saveVenda: VendasRepository.save,

  // Compras
  getCompras: ComprasRepository.getAll,
  saveCompra: ComprasRepository.save,

  // Tips
  getTipFeedbacks: TipsRepository.getFeedbacks,
  saveTipFeedback: TipsRepository.saveFeedback,
  getTipPreferences: TipsRepository.getPreferences,
  saveTipPreferences: TipsRepository.savePreferences,
  dismissTipTemporarily: TipsRepository.dismissTemporarily,
  markTipIrrelevant: TipsRepository.markIrrelevant,
  setTipLastShown: TipsRepository.setLastShown,

  // Audit Logs
  getAuditLogs: AuditLogsRepository.getAll,
  saveAuditLog: AuditLogsRepository.save,

  // Load from Supabase
  loadIngredientesFromSupabase: async () => {
    const data = await fetchIngredientesSupabase()
    setItem("ingredientes", data)
    return data
  },
  loadFormulacoesFromSupabase: async () => {
    const data = await fetchFormulacoesSupabase()
    setItem("formulacoes", data)
    return data
  },
  loadClientesFromSupabase: async () => {
    const data = await fetchClientesSupabase()
    if (data.length) setItem("clientes", data)
    return data
  },
  loadLotesFromSupabase: async () => {
    const data = await fetchLotesSupabase()
    if (data.length) setItem("lotes", data)
    return data
  },
  loadFornecedoresFromSupabase: async () => {
    const data = await fetchFornecedoresSupabase()
    if (data.length) setItem("fornecedores", data)
    return data
  },
  loadVendasFromSupabase: async () => {
    const data = await fetchVendasSupabase()
    if (data.length) setItem("vendas", data)
    return data
  },
  loadComprasFromSupabase: async () => {
    const data = await fetchComprasSupabase()
    if (data.length) setItem("compras", data)
    return data
  },
  loadVisitasFromSupabase: async () => {
    const data = await fetchVisitasSupabase()
    if (data.length) setItem("visitasVeterinarias", data)
    return data
  },
  loadAplicacoesSaudeFromSupabase: async () => {
    const data = await fetchAplicacoesSaudeSupabase()
    if (data.length) setItem("aplicacoesSaude", data)
    return data
  },
  loadMortalidadeFromSupabase: async () => {
    const data = await fetchMortalidadeSupabase()
    if (data.length) setItem("mortalidade", data)
    return data
  },
  loadManejoDiaFromSupabase: async () => {
    const data = await fetchManejoDiaSupabase()
    const hasData = Object.keys(data).length > 0
    if (hasData) setItem("manejoDia", data)
    return data
  },
  loadEstoqueFromSupabase: async () => {
    const data = await fetchEstoqueSupabase()
    setItem("estoque", data)
    return data
  },
  loadAllFromSupabase: async () => {
    await Promise.all([
      DataService.loadLotesFromSupabase(),
      DataService.loadClientesFromSupabase(),
      DataService.loadFornecedoresFromSupabase(),
      DataService.loadVendasFromSupabase(),
      DataService.loadComprasFromSupabase(),
      DataService.loadVisitasFromSupabase(),
      DataService.loadAplicacoesSaudeFromSupabase(),
      DataService.loadMortalidadeFromSupabase(),
      DataService.loadManejoDiaFromSupabase(),
      DataService.loadEstoqueFromSupabase(),
      DataService.loadIngredientesFromSupabase(),
      DataService.loadFormulacoesFromSupabase()
    ])
  },

  testSupabaseConnection: async () => {
    try {
      const res = await fetch("/api/status/supabase")
      const data = await res.json()
      if (data.ok) return { ok: true }
      return { ok: false, error: data.error || "Erro de conexão" }
    } catch (e: any) {
      return { ok: false, error: e.message }
    }
  },

  // Alertas
  getAlertas: () => {
    const alertas: string[] = []

    // Verificar aplicações de saúde
    const aplicacoes = DataService.getAplicacoesSaude()
    aplicacoes.forEach((a) => {
      if (a.dataProxima) {
        const dateParts = a.dataProxima.split("/")
        const dataProxima = new Date(
          Number.parseInt(dateParts[2]),
          Number.parseInt(dateParts[1]) - 1,
          Number.parseInt(dateParts[0])
        )
        const today = new Date()
        const diasRestantes = Math.ceil((dataProxima.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

        if (diasRestantes <= 7 && diasRestantes >= 0) {
          alertas.push(`Próxima dose de ${a.nome} (${a.loteId}) em ${diasRestantes} dias`)
        }
      }
    })

    // Verificar estoque
    const estoque = DataService.getEstoque()
    if (estoque.ovos < 50) {
      alertas.push("Estoque de ovos baixo (< 50 unidades)!")
    }
    if (estoque.galinhas_vivas < 10) {
      alertas.push("Estoque de galinhas vivas baixo (< 10)!")
    }

    // Verificar manejo diário
    const today = new Date().toLocaleDateString("pt-BR")
    const manejoDia = DataService.getManejoDia()

    if (!manejoDia[today]?.manha) {
      alertas.push("Manejo da manhã pendente!")
    }
    if (!manejoDia[today]?.tarde) {
      alertas.push("Manejo da tarde pendente!")
    }

    return alertas
  },

  // Backup Stub (Compatibility)
  createBackup: async () => {
    console.warn("DataService.createBackup is deprecated. Use BackupService instead.")
    return false
  },

  // Sync
  forceSync: async () => {
    await syncService.processQueue()
    await syncService.pullUpdates()
  },
  getSyncStatus: () => ({
    pendingItems: syncService.getQueueLength(),
    lastSync: syncService.getLastSyncTime()
  })
}
