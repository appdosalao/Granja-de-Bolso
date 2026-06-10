import { getItem, setItem } from "../local-storage"
import { syncService } from "../../sync-service"
import type { Ingrediente } from "../types"

const KEY = "ingredientes"

export const IngredientesRepository = {
  getAll: (): Ingrediente[] => getItem<Ingrediente[]>(KEY, []),
  save: (ingrediente: Ingrediente): Ingrediente => {
    const ingredientes = IngredientesRepository.getAll()
    
    if (!ingrediente.id) {
      ingrediente.id = crypto.randomUUID()
    }

    const index = ingredientes.findIndex((i) => i.id === ingrediente.id)

    if (index >= 0) {
      ingredientes[index] = ingrediente
    } else {
      ingredientes.push(ingrediente)
    }

    setItem(KEY, ingredientes)
    syncService.enqueue("upsert", "ingredientes", ingrediente, ingrediente.id)
    return ingrediente
  },
  delete: (id: string): void => {
    const ingredientes = IngredientesRepository.getAll().filter((i) => i.id !== id)
    setItem(KEY, ingredientes)
    syncService.enqueue("delete", "ingredientes", {}, id)
  }
}
