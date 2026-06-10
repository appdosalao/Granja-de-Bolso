import { getItem, setItem } from "../local-storage"
import { syncService } from "../../sync-service"
import type { Cliente } from "../types"

const KEY = "clientes"

export const ClientesRepository = {
  getAll: (): Cliente[] => getItem<Cliente[]>(KEY, []),
  save: (cliente: Cliente): Cliente => {
    const clientes = ClientesRepository.getAll()
    
    if (!cliente.id) {
      cliente.id = crypto.randomUUID()
    }

    const index = clientes.findIndex((c) => c.id === cliente.id)

    if (index >= 0) {
      clientes[index] = cliente
    } else {
      clientes.push(cliente)
    }

    setItem(KEY, clientes)
    syncService.enqueue("upsert", "clientes", cliente, cliente.id)
    return cliente
  }
}
