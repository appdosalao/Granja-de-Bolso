import { supabaseAdmin } from "./supabase-admin"

function isMockAuthEnabled() {
  if (process.env.NODE_ENV === "production") return false
  return process.env.ALLOW_MOCK_AUTH === "true" || process.env.NODE_ENV === "test" || process.env.VITEST === "true"
}

export async function getUserFromRequest(req: Request) {
  const authHeader = req.headers.get("Authorization")
  if (!authHeader) return null
  
  const token = authHeader.replace("Bearer ", "")

  if (token === "mock-access-token" && isMockAuthEnabled()) {
    return {
      id: "mock-user-id",
      email: "teste@exemplo.com",
      user_metadata: { nome: "Usuário Teste" }
    }
  }

  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token)
  
  if (error) {
    console.error("[AuthHelper] Falha ao verificar token:", error.message)
    return null
  }
  if (!user) {
    console.warn("[AuthHelper] Token válido mas usuário não encontrado")
    return null
  }
  return user
}
