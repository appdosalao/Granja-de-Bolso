import { getItem, setItem } from "../local-storage"
import { syncService } from "../../sync-service"
import type { Formulacao } from "../types"

const KEY = "formulacoes"

export const FormulacoesRepository = {
  getAll: (): Formulacao[] => getItem<Formulacao[]>(KEY, []),
  save: (formulacao: Formulacao): Formulacao => {
    const formulacoes = FormulacoesRepository.getAll()
    
    if (!formulacao.id) {
      formulacao.id = crypto.randomUUID()
    }

    const index = formulacoes.findIndex((f) => f.id === formulacao.id)

    if (index >= 0) {
      formulacoes[index] = formulacao
    } else {
      formulacoes.push(formulacao)
    }

    setItem(KEY, formulacoes)
    
    const { itens, ...rest } = formulacao
    const syncPayload = {
      ...rest,
      itens: itens,
      duracao_dias: formulacao.duracaoDias,
      quantidade_total: formulacao.quantidadeTotal,
      consumo_diario: formulacao.consumoDiario,
      lote_id: formulacao.loteId,
      ajuste_ambiental: formulacao.ajusteAmbiental,
      data_termino_prevista: formulacao.dataTerminoPrevista
    }
    syncService.enqueue("upsert", "formulacoes", syncPayload, formulacao.id)
    return formulacao
  },
  delete: (id: string): void => {
    const formulacoes = FormulacoesRepository.getAll().filter((f) => f.id !== id)
    setItem(KEY, formulacoes)
    syncService.enqueue("delete", "formulacoes", {}, id)
  }
}
