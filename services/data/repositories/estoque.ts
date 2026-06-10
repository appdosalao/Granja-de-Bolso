import { getItem, setItem } from "../local-storage"
import { syncService } from "../../sync-service"
import type { Estoque } from "../types"

const KEY = "estoque"

const DEFAULT: Estoque = {
  ovos: 0,
  galinhas_vivas: 0,
  galinhas_limpas: 0,
  cama_aves: 0,
}

export const EstoqueRepository = {
  get: (): Estoque => getItem<Estoque>(KEY, DEFAULT),
  save: (estoque: Estoque): Estoque => {
    setItem(KEY, estoque)
    syncService.enqueue("upsert", "estoque", estoque, "singleton")
    return estoque
  }
}
