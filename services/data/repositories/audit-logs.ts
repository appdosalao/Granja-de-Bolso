import { getItem, setItem } from "../local-storage"
import type { AuditLog } from "../types"

const KEY = "auditLogs"

export const AuditLogsRepository = {
  getAll: (): AuditLog[] => getItem<AuditLog[]>(KEY, []),
  save: (log: AuditLog): AuditLog => {
    const logs = AuditLogsRepository.getAll()
    logs.push(log)
    setItem(KEY, logs)
    return log
  }
}
