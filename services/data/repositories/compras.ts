import { getItem, setItem } from "../local-storage"
import { syncService } from "../../sync-service"
import type { Compra } from "../types"

const KEY = "compras"

export const ComprasRepository = {
  getAll: (): Compra[] => getItem<Compra[]>(KEY, []),
  save: (compra: Compra): Compra => {
    const compras = ComprasRepository.getAll()
    if (!compra.id) compra.id = crypto.randomUUID()

    compras.push(compra)
    setItem(KEY, compras)
    syncService.enqueue("create", "compras", compra, compra.id)
    return compra
  }
}
