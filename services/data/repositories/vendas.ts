import { getItem, setItem } from "../local-storage"
import { syncService } from "../../sync-service"
import type { Venda, Estoque } from "../types"
import { EstoqueRepository } from "./estoque"

const KEY = "vendas"

export const VendasRepository = {
  getAll: (): Venda[] => getItem<Venda[]>(KEY, []),
  save: (venda: Venda): Venda => {
    const vendas = VendasRepository.getAll()
    if (!venda.id) venda.id = crypto.randomUUID()

    const estoque = EstoqueRepository.get()
    if (estoque[venda.produto as keyof Estoque] !== undefined) {
      estoque[venda.produto as keyof Estoque] = Math.max(0, (estoque[venda.produto as keyof Estoque] as number) - venda.quantidade)
      EstoqueRepository.save(estoque)
    }

    vendas.push(venda)
    setItem(KEY, vendas)
    syncService.enqueue("create", "vendas", venda, venda.id)
    return venda
  }
}
