import { getItem, setItem } from "../local-storage"
import { syncService } from "../../sync-service"
import type { ManejoDia, Manejo } from "../types"
import { EstoqueRepository } from "./estoque"

const KEY = "manejoDia"

export const ManejoDiaRepository = {
  getAll: (): ManejoDia => getItem<ManejoDia>(KEY, {}),
  save: (data: string, periodo: "manha" | "tarde", manejo: Manejo): ManejoDia => {
    const manejoDia = ManejoDiaRepository.getAll()

    if (!manejoDia[data]) {
      manejoDia[data] = {}
    }

    manejoDia[data][periodo] = manejo

    const estoque = EstoqueRepository.get()
    estoque.ovos = (estoque.ovos || 0) + manejo.ovos - (manejo.ovosDanificados || 0)
    EstoqueRepository.save(estoque)

    setItem(KEY, manejoDia)

    const flatManejo = { data, periodo, ...manejo }
    syncService.enqueue("upsert", "manejo_diario", flatManejo, `${data}_${periodo}_${manejo.loteId}`)

    return manejoDia
  }
}
