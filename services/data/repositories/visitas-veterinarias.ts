import { getItem, setItem } from "../local-storage"
import { syncService } from "../../sync-service"
import type { VisitaVeterinaria } from "../types"

const KEY = "visitasVeterinarias"

export const VisitasVeterinariasRepository = {
  getAll: (): VisitaVeterinaria[] => getItem<VisitaVeterinaria[]>(KEY, []),
  save: (visita: VisitaVeterinaria): VisitaVeterinaria => {
    const visitas = VisitasVeterinariasRepository.getAll()
    if (!visita.id) visita.id = crypto.randomUUID()
    
    visitas.push(visita)
    setItem(KEY, visitas)
    syncService.enqueue("create", "visitas_veterinarias", visita, visita.id)
    return visita
  }
}
