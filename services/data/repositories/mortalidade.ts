import { getItem, setItem } from "../local-storage"
import { syncService } from "../../sync-service"
import type { Mortalidade } from "../types"
import { EstoqueRepository } from "./estoque"

const KEY = "mortalidade"

export const MortalidadeRepository = {
  getAll: (): Mortalidade[] => getItem<Mortalidade[]>(KEY, []),
  save: (mortalidade: Mortalidade): Mortalidade => {
    const registros = MortalidadeRepository.getAll()
    if (!mortalidade.id) mortalidade.id = crypto.randomUUID()

    const estoque = EstoqueRepository.get()
    estoque.galinhas_vivas = Math.max(0, estoque.galinhas_vivas - mortalidade.quantidade)
    EstoqueRepository.save(estoque)

    registros.push(mortalidade)
    setItem(KEY, registros)
    syncService.enqueue("create", "mortalidade", mortalidade, mortalidade.id)
    return mortalidade
  }
}
