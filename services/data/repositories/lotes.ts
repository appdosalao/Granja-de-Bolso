import { getItem, setItem } from "../local-storage"
import { formatDateToDb } from "../utils"
import { syncService } from "../../sync-service"
import type { Lote } from "../types"

const KEY = "lotes"

export const LotesRepository = {
  getAll: (): Lote[] => getItem<Lote[]>(KEY, []),
  save: (lote: Lote): Lote => {
    const lotes = LotesRepository.getAll()
    
    if (!lote.id) {
      lote.id = crypto.randomUUID()
    }

    const index = lotes.findIndex((l) => l.id === lote.id)

    if (index >= 0) {
      lotes[index] = lote
    } else {
      lotes.push(lote)
    }

    setItem(KEY, lotes)
    const syncPayload = { ...lote, dataCompra: formatDateToDb(lote.dataCompra) }
    syncService.enqueue("upsert", "lotes", syncPayload, lote.id)
    return lote
  },
  delete: (id: string): void => {
    const lotes = LotesRepository.getAll().filter((l) => l.id !== id)
    setItem(KEY, lotes)
    syncService.enqueue("delete", "lotes", {}, id)
  }
}
