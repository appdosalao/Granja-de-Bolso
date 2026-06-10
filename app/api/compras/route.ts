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
      .from("compras")
      .select("*")
      .eq("user_id", user.id)

    if (error) {
      console.error("[API/Compras] Erro:", error)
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
    const { id, data, fornecedorId, fornecedorNome, tipo, quantidade, valor, descricao, categoria } = body

    if (id) {
      const access = await verifyResourceAccess(req, "compras", id)
      if (access.status === "forbidden") {
        return handleAccessError(access)
      }
    }

    const { error } = await supabaseAdmin
      .from("compras")
      .upsert({
        id,
        user_id: user.id,
        data,
        fornecedor_id: fornecedorId,
        fornecedor_nome: fornecedorNome,
        tipo,
        quantidade,
        valor,
        descricao,
        categoria,
        updated_at: new Date().toISOString()
      }, { onConflict: "id" })

    if (error) {
      console.error("[API/Compras] Erro:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
