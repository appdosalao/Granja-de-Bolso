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
      .from("lotes")
      .select("*")
      .eq("user_id", user.id)

    if (error) {
      console.error("[API/Lotes] Erro ao buscar lotes:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (e: any) {
    console.error("[API/Lotes] Erro:", e)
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
      quantidade,
      fornecedor,
      dataCompra,
      valorLote,
      valorAve,
      tipo,
      raca,
      femeas,
      machos,
      nome,
      localizacao,
      finalidade,
      observacoes,
      documentos
    } = body

    // Validação básica
    if (!id || !quantidade) {
      return NextResponse.json({ error: "Dados incompletos" }, { status: 400 })
    }

    if (id) {
      const access = await verifyResourceAccess(req, "lotes", id)
      if (access.status === "forbidden") {
        return handleAccessError(access)
      }
    }

    const { error } = await supabaseAdmin
      .from("lotes")
      .upsert({
        id,
        user_id: user.id,
        quantidade,
        fornecedor,
        data_compra: dataCompra,
        valor_lote: valorLote,
        valor_ave: valorAve,
        tipo,
        raca,
        femeas,
        machos,
        nome,
        localizacao,
        finalidade,
        observacoes,
        documentos,
        updated_at: new Date().toISOString()
      }, { onConflict: "id" })

    if (error) {
      console.error("[API/Lotes] Erro ao salvar lote:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (e: any) {
    console.error("[API/Lotes] Erro:", e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
