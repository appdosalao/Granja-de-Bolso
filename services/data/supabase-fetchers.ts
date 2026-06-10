import { getSessionToken, withRetry, formatDateFromDb } from "./utils"
import type { Cliente, Lote, Ingrediente, Formulacao, Fornecedor, Venda, Compra, VisitaVeterinaria, AplicacaoSaude, Mortalidade, ManejoDia, Estoque } from "./types"

async function fetchClientesSupabase(): Promise<Cliente[]> {
  const token = getSessionToken()
  if (!token) return []
  
  try {
      const arr = await withRetry(async () => {
        const res = await fetch("/api/clientes", {
            headers: { "Authorization": `Bearer ${token}` }
        })
        if (!res.ok) throw new Error("failed")
        return await res.json()
      })
      
      if (Array.isArray(arr)) {
        return arr.map((c: any) => ({
          id: c.id || crypto.randomUUID(), // Ensure ID exists
          nome: c.nome,
          endereco: c.endereco,
          telefone: c.telefone,
          cpfCnpj: c.cpf_cnpj || c.cpfCnpj || undefined,
          tipo: c.tipo
        }))
      }
      return []
  } catch {
      return []
  }
}

async function upsertClienteSupabase(cliente: Cliente): Promise<boolean> {
  const token = getSessionToken()
  if (!token) return false
  
  try {
      const ok = await withRetry(async () => {
        const res = await fetch("/api/clientes", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
              id: cliente.id,
              nome: cliente.nome,
              endereco: cliente.endereco,
              telefone: cliente.telefone,
              cpf_cnpj: cliente.cpfCnpj,
              tipo: cliente.tipo
            })
        })
        if (!res.ok) throw new Error("failed")
        return true
      })
      return ok
  } catch {
      return false
  }
}

async function fetchLotesSupabase(): Promise<Lote[]> {
  const token = getSessionToken()
  if (!token) return []
  
  try {
      const arr = await withRetry(async () => {
        const res = await fetch("/api/lotes", {
            headers: { "Authorization": `Bearer ${token}` }
        })
        if (!res.ok) throw new Error("failed")
        return await res.json()
      })
      
      if (Array.isArray(arr)) {
        return arr.map((l: any) => ({
          id: l.id || crypto.randomUUID(),
          quantidade: l.quantidade,
          fornecedor: l.fornecedor,
          dataCompra: l.data_compra ? formatDateFromDb(l.data_compra) : "",
          valorLote: l.valor_lote,
          valorAve: l.valor_ave,
          tipo: l.tipo,
          raca: l.raca,
          femeas: l.femeas,
          machos: l.machos,
          nome: l.nome,
          localizacao: l.localizacao,
          finalidade: l.finalidade,
          observacoes: l.observacoes,
          documentos: l.documentos
        }))
      }
      return []
  } catch {
      return []
  }
}

async function fetchIngredientesSupabase(): Promise<Ingrediente[]> {
  const token = getSessionToken()
  if (!token) return []
  
  try {
      const arr = await withRetry(async () => {
        const res = await fetch("/api/ingredientes", {
            headers: { "Authorization": `Bearer ${token}` }
        })
        if (!res.ok) throw new Error("failed")
        return await res.json()
      })
      
      if (Array.isArray(arr)) {
        return arr.map((i: any) => ({
          id: i.id || crypto.randomUUID(),
          nome: i.nome,
          proteina: i.proteina,
          energia: i.energia,
          calcio: i.calcio,
          fosforo: i.fosforo,
          metionina: i.metionina,
          lisina: i.lisina,
          fibra: i.fibra,
          preco: i.preco,
          estoque: i.estoque
        }))
      }
      return []
  } catch {
      return []
  }
}

async function fetchFormulacoesSupabase(): Promise<Formulacao[]> {
  const token = getSessionToken()
  if (!token) return []
  
  try {
      const arr = await withRetry(async () => {
        const res = await fetch("/api/formulacoes", {
            headers: { "Authorization": `Bearer ${token}` }
        })
        if (!res.ok) throw new Error("failed")
        return await res.json()
      })
      
      if (Array.isArray(arr)) {
        return arr.map((f: any) => ({
          id: f.id || crypto.randomUUID(),
          nome: f.nome,
          descricao: f.descricao,
          fase: f.fase,
          ativa: f.ativa,
          duracaoDias: f.duracao_dias,
          quantidadeTotal: f.quantidade_total,
          consumoDiario: f.consumo_diario,
          loteId: f.lote_id,
          ajusteAmbiental: f.ajuste_ambiental,
          dataTerminoPrevista: f.data_termino_prevista,
          dataCriacao: new Date(f.created_at).toLocaleDateString("pt-BR"),
          ultimaModificacao: new Date(f.updated_at).toLocaleDateString("pt-BR"),
          itens: (f.formulacao_itens || []).map((item: any) => ({
            id: item.id,
            ingredienteId: item.ingrediente_id,
            percentual: item.percentual
          }))
        }))
      }
      return []
  } catch {
      return []
  }
}

async function fetchFornecedoresSupabase(): Promise<Fornecedor[]> {
  const token = getSessionToken()
  if (!token) return []
  
  try {
      const arr = await withRetry(async () => {
        const res = await fetch("/api/fornecedores", {
            headers: { "Authorization": `Bearer ${token}` }
        })
        if (!res.ok) throw new Error("failed")
        return await res.json()
      })
      
      if (Array.isArray(arr)) {
        return arr.map((f: any) => ({
          id: f.id || crypto.randomUUID(),
          nome: f.nome,
          cpfCnpj: f.cpf_cnpj,
          telefone: f.telefone,
          endereco: f.endereco,
          produtos: f.produtos
        }))
      }
      return []
  } catch {
      return []
  }
}

async function fetchVendasSupabase(): Promise<Venda[]> {
  const token = getSessionToken()
  if (!token) return []
  
  try {
      const arr = await withRetry(async () => {
        const res = await fetch("/api/vendas", {
            headers: { "Authorization": `Bearer ${token}` }
        })
        if (!res.ok) throw new Error("failed")
        return await res.json()
      })
      
      if (Array.isArray(arr)) {
        return arr.map((v: any) => ({
          id: v.id || crypto.randomUUID(),
          data: v.data,
          cliente: v.cliente_nome,
          produto: v.produto,
          quantidade: v.quantidade,
          pagamento: v.pagamento,
          valor: v.valor,
          loteId: v.lote_id
        }))
      }
      return []
  } catch {
      return []
  }
}

async function fetchComprasSupabase(): Promise<Compra[]> {
  const token = getSessionToken()
  if (!token) return []
  
  try {
      const arr = await withRetry(async () => {
        const res = await fetch("/api/compras", {
            headers: { "Authorization": `Bearer ${token}` }
        })
        if (!res.ok) throw new Error("failed")
        return await res.json()
      })
      
      if (Array.isArray(arr)) {
        return arr.map((c: any) => ({
          id: c.id || crypto.randomUUID(),
          data: c.data,
          fornecedor: c.fornecedor_nome,
          tipo: c.tipo,
          quantidade: c.quantidade,
          valor: c.valor,
          descricao: c.descricao,
          categoria: c.categoria
        }))
      }
      return []
  } catch {
      return []
  }
}

async function fetchVisitasSupabase(): Promise<VisitaVeterinaria[]> {
  const token = getSessionToken()
  if (!token) return []
  
  try {
      const arr = await withRetry(async () => {
        const res = await fetch("/api/visitas-veterinarias", {
            headers: { "Authorization": `Bearer ${token}` }
        })
        if (!res.ok) throw new Error("failed")
        return await res.json()
      })
      
      if (Array.isArray(arr)) {
        return arr.map((v: any) => ({
          id: v.id || crypto.randomUUID(),
          loteId: v.lote_id,
          data: v.data,
          tipoProcedimento: v.tipo_procedimento,
          veterinario: v.veterinario,
          observacoes: v.observacoes
        }))
      }
      return []
  } catch {
      return []
  }
}

async function fetchAplicacoesSaudeSupabase(): Promise<AplicacaoSaude[]> {
  const token = getSessionToken()
  if (!token) return []
  
  try {
      const arr = await withRetry(async () => {
        const res = await fetch("/api/aplicacoes-saude", {
            headers: { "Authorization": `Bearer ${token}` }
        })
        if (!res.ok) throw new Error("failed")
        return await res.json()
      })
      
      if (Array.isArray(arr)) {
        return arr.map((a: any) => ({
          id: a.id || crypto.randomUUID(),
          data: a.data,
          loteId: a.lote_id,
          fase: a.fase,
          tipo: a.tipo,
          nome: a.nome,
          veterinario: a.veterinario,
          quantidade: a.quantidade,
          observacoes: a.observacoes,
          proximaDose: a.proxima_dose,
          dataProxima: a.data_proxima,
          formulacaoId: a.formulacao_id
        }))
      }
      return []
  } catch {
      return []
  }
}

async function fetchMortalidadeSupabase(): Promise<Mortalidade[]> {
  const token = getSessionToken()
  if (!token) return []
  
  try {
      const arr = await withRetry(async () => {
        const res = await fetch("/api/mortalidade", {
            headers: { "Authorization": `Bearer ${token}` }
        })
        if (!res.ok) throw new Error("failed")
        return await res.json()
      })
      
      if (Array.isArray(arr)) {
        return arr.map((m: any) => ({
          id: m.id || crypto.randomUUID(),
          data: m.data,
          loteId: m.lote_id,
          quantidade: m.quantidade,
          causa: m.causa,
          observacoes: m.observacoes
        }))
      }
      return []
  } catch {
      return []
  }
}

async function fetchManejoDiaSupabase(): Promise<ManejoDia> {
  const token = getSessionToken()
  if (!token) return {}
  
  try {
      const arr = await withRetry(async () => {
        const res = await fetch("/api/manejo-diario", {
            headers: { "Authorization": `Bearer ${token}` }
        })
        if (!res.ok) throw new Error("failed")
        return await res.json()
      })
      
      const manejoDia: ManejoDia = {}
      if (Array.isArray(arr)) {
        arr.forEach((row: any) => {
          if (!manejoDia[row.data]) {
            manejoDia[row.data] = {}
          }
          manejoDia[row.data][row.periodo as "manha" | "tarde"] = {
            status: row.status,
            loteId: row.lote_id,
            ovos: row.ovos,
            ovosDanificados: row.ovos_danificados,
            racao: row.racao,
            agua: row.agua,
            porta: row.porta,
            outros: row.outros,
            pesoOvos: row.peso_ovos,
            classificacao: row.classificacao
          }
        })
      }
      return manejoDia
  } catch {
      return {}
  }
}

async function fetchEstoqueSupabase(): Promise<Estoque> {
  const token = getSessionToken()
  if (!token) return { ovos: 0, galinhas_vivas: 0, galinhas_limpas: 0, cama_aves: 0 }
  
  try {
      const data = await withRetry(async () => {
        const res = await fetch("/api/estoque", {
            headers: { "Authorization": `Bearer ${token}` }
        })
        if (!res.ok) throw new Error("failed")
        return await res.json()
      })
      
      return {
        ovos: data.ovos || 0,
        galinhas_vivas: data.galinhas_vivas || 0,
        galinhas_limpas: data.galinhas_limpas || 0,
        cama_aves: data.cama_aves || 0
      }
  } catch {
      return { ovos: 0, galinhas_vivas: 0, galinhas_limpas: 0, cama_aves: 0 }
  }
}

export {
  fetchClientesSupabase,
  upsertClienteSupabase,
  fetchLotesSupabase,
  fetchIngredientesSupabase,
  fetchFormulacoesSupabase,
  fetchFornecedoresSupabase,
  fetchVendasSupabase,
  fetchComprasSupabase,
  fetchVisitasSupabase,
  fetchAplicacoesSaudeSupabase,
  fetchMortalidadeSupabase,
  fetchManejoDiaSupabase,
  fetchEstoqueSupabase
}
