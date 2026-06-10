import { NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase-admin"
import { getUserFromRequest } from "@/lib/auth-helper"
import { verifyResourceAccess, handleAccessError } from "@/lib/security"

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data, error } = await supabaseAdmin
      .from("aplicacoes_saude")
      .select("*")
      .eq("user_id", user.id)

    if (error) {
      console.error("[API/AplicacoesSaude] Erro:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const {
      id,
      data,
      loteId,
      fase,
      tipo,
      nome,
      veterinario,
      quantidade,
      observacoes,
      proximaDose,
      dataProxima,
      formulacaoId
    } = body

    if (id) {
      const access = await verifyResourceAccess(req, "aplicacoes_saude", id)
      if (access.status === "forbidden") {
        return handleAccessError(access)
      }
    }

    const { error } = await supabaseAdmin
      .from("aplicacoes_saude")
      .upsert({
        id,
        user_id: user.id,
        data,
        lote_id: loteId,
        fase,
        tipo,
        nome,
        veterinario,
        quantidade,
        observacoes,
        proxima_dose: proximaDose,
        data_proxima: dataProxima,
        formulacao_id: formulacaoId,
        updated_at: new Date().toISOString()
      }, { onConflict: "id" })

    if (error) {
      console.error("[API/AplicacoesSaude] Erro:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
