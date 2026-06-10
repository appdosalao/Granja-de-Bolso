import { getItem, setItem } from "../local-storage"
import { syncService } from "../../sync-service"
import type { AplicacaoSaude } from "../types"

const KEY = "aplicacoesSaude"

export const AplicacoesSaudeRepository = {
  getAll: (): AplicacaoSaude[] => getItem<AplicacaoSaude[]>(KEY, []),
  save: (aplicacao: AplicacaoSaude): AplicacaoSaude => {
    const aplicacoes = AplicacoesSaudeRepository.getAll()
    if (!aplicacao.id) aplicacao.id = crypto.randomUUID()
    
    aplicacoes.push(aplicacao)
    setItem(KEY, aplicacoes)
    syncService.enqueue("create", "aplicacoes_saude", aplicacao, aplicacao.id)
    return aplicacao
  }
}
