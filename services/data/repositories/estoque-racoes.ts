import { getItem, setItem } from "../local-storage"
import { syncService } from "../../sync-service"
import type { EstoqueRacao } from "../types"

const KEY = "estoqueRacoes"

export const EstoqueRacoesRepository = {
  getAll: (): EstoqueRacao[] => getItem<EstoqueRacao[]>(KEY, []),
  save: (estoqueRacao: EstoqueRacao): EstoqueRacao => {
    const estoqueRacoes = EstoqueRacoesRepository.getAll()
    
    if (!estoqueRacao.id) {
      estoqueRacao.id = crypto.randomUUID()
    }

    const index = estoqueRacoes.findIndex((er) => er.id === estoqueRacao.id)

    if (index >= 0) {
      estoqueRacoes[index] = estoqueRacao
    } else {
      estoqueRacoes.push(estoqueRacao)
    }

    setItem(KEY, estoqueRacoes)
    syncService.enqueue("upsert", "estoque_racoes", estoqueRacao, estoqueRacao.id)
    return estoqueRacao
  }
}
