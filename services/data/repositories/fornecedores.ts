import { getItem, setItem } from "../local-storage"
import { syncService } from "../../sync-service"
import type { Fornecedor } from "../types"

const KEY = "fornecedores"

export const FornecedoresRepository = {
  getAll: (): Fornecedor[] => getItem<Fornecedor[]>(KEY, []),
  save: (fornecedor: Fornecedor): Fornecedor => {
    const fornecedores = FornecedoresRepository.getAll()
    
    if (!fornecedor.id) {
      fornecedor.id = crypto.randomUUID()
    }

    const index = fornecedores.findIndex((f) => f.id === fornecedor.id)

    if (index >= 0) {
      fornecedores[index] = fornecedor
    } else {
      fornecedores.push(fornecedor)
    }

    setItem(KEY, fornecedores)
    syncService.enqueue("upsert", "fornecedores", fornecedor, fornecedor.id)
    return fornecedor
  }
}
