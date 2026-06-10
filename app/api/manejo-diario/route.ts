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
      .from("manejo_diario")
      .select("*")
      .eq("user_id", user.id)

    if (error) {
      console.error("[API/ManejoDiario] Erro:", error)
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
      periodo,
      loteId,
      status,
      ovos,
      ovosDanificados,
      racao,
      agua,
      porta,
      outros,
      pesoOvos,
      classificacao
    } = body

    // We'll use data + periodo + loteId as unique key for upsert
    const { error } = await supabaseAdmin
      .from("manejo_diario")
      .upsert({
        id: id || crypto.randomUUID(),
        user_id: user.id,
        data,
        periodo,
        lote_id: loteId,
        status,
        ovos,
        ovos_danificados: ovosDanificados,
        racao,
        agua,
        porta,
        outros,
        peso_ovos: pesoOvos,
        classificacao,
        updated_at: new Date().toISOString()
      }, { onConflict: "user_id, data, periodo, lote_id" })

    if (error) {
      console.error("[API/ManejoDiario] Erro:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
