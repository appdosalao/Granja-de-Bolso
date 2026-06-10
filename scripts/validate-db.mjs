import fs from "fs"
import path from "path"
import { createClient } from "@supabase/supabase-js"

function loadEnv() {
  const envPath = path.join(process.cwd(), ".env.local")
  if (!fs.existsSync(envPath)) return
  const content = fs.readFileSync(envPath, "utf8")
  content.split(/\r?\n/).forEach((line) => {
    const match = line.match(/^([^=]+)=(.*)$/)
    if (!match) return
    const key = match[1].trim()
    if (!key || key.startsWith("#")) return
    const value = match[2].trim().replace(/^["']|["']$/g, "")
    if (!process.env[key]) process.env[key] = value
  })
}

loadEnv()

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!url || !serviceKey || !anonKey) {
  console.error("Missing env vars: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SUPABASE_ANON_KEY")
  process.exit(1)
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
const anon = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } })

function randEmail(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}@example.com`
}

async function createUser({ emailPrefix, role }) {
  const email = randEmail(emailPrefix)
  const password = `T3st_${Math.random().toString(16).slice(2)}!aA1`

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: role ? { role } : undefined,
  })

  if (error) throw new Error(`createUser failed: ${error.message}`)
  return { id: data.user.id, email, password }
}

async function signIn({ email, password }) {
  const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data, error } = await client.auth.signInWithPassword({ email, password })
  if (error) throw new Error(`signIn failed: ${error.message}`)
  return { client, session: data.session, user: data.user }
}

async function expectEmpty(promise, label) {
  const { data, error } = await promise
  if (error) throw new Error(`${label} failed: ${error.message}`)
  if (Array.isArray(data) && data.length !== 0) throw new Error(`${label} expected empty, got ${data.length}`)
}

async function expectOne(promise, label) {
  const { data, error } = await promise
  if (error) throw new Error(`${label} failed: ${error.message}`)
  if (!Array.isArray(data) || data.length !== 1) throw new Error(`${label} expected 1 row, got ${Array.isArray(data) ? data.length : "non-array"}`)
  return data[0]
}

async function main() {
  const createdUserIds = []
  const inserted = []

  try {
    console.log("Creating test users...")
    const owner1 = await createUser({ emailPrefix: "owner1" })
    const owner2 = await createUser({ emailPrefix: "owner2" })
    const adminUser = await createUser({ emailPrefix: "admin", role: "admin" })

    createdUserIds.push(owner1.id, owner2.id, adminUser.id)

    console.log("Signing in...")
    const owner1Auth = await signIn(owner1)
    const owner2Auth = await signIn(owner2)
    const adminAuth = await signIn(adminUser)

    const owner1Id = owner1Auth.user.id
    const owner2Id = owner2Auth.user.id

    console.log("Checking RLS: anon should not read protected tables...")
    await expectEmpty(anon.from("clientes").select("*").limit(1), "anon select clientes")
    await expectEmpty(anon.from("lotes").select("*").limit(1), "anon select lotes")

    console.log("Inserting rows as owner1 (should succeed)...")
    const { data: cliente1, error: cliente1Err } = await owner1Auth.client
      .from("clientes")
      .insert({ user_id: owner1Id, nome: "Cliente Teste" })
      .select()
      .single()
    if (cliente1Err) throw new Error(`insert clientes failed: ${cliente1Err.message}`)
    inserted.push({ table: "clientes", key: "id", value: cliente1.id })

    const { data: fornecedor1, error: fornecedor1Err } = await owner1Auth.client
      .from("fornecedores")
      .insert({ user_id: owner1Id, nome: "Fornecedor Teste" })
      .select()
      .single()
    if (fornecedor1Err) throw new Error(`insert fornecedores failed: ${fornecedor1Err.message}`)
    inserted.push({ table: "fornecedores", key: "id", value: fornecedor1.id })

    const { data: lote1, error: lote1Err } = await owner1Auth.client
      .from("lotes")
      .insert({ user_id: owner1Id, quantidade: 10, nome: "Lote Teste" })
      .select()
      .single()
    if (lote1Err) throw new Error(`insert lotes failed: ${lote1Err.message}`)
    inserted.push({ table: "lotes", key: "id", value: lote1.id })

    const { data: visita1, error: visita1Err } = await owner1Auth.client
      .from("visitas_veterinarias")
      .insert({ user_id: owner1Id, data: "2026-01-01", lote_id: lote1.id, tipo_procedimento: "check" })
      .select()
      .single()
    if (visita1Err) throw new Error(`insert visitas_veterinarias failed: ${visita1Err.message}`)
    inserted.push({ table: "visitas_veterinarias", key: "id", value: visita1.id })

    const { data: manejo1, error: manejo1Err } = await owner1Auth.client
      .from("manejo_diario")
      .insert({ user_id: owner1Id, data: "2026-01-01", periodo: "manha", lote_id: lote1.id, ovos: 1 })
      .select()
      .single()
    if (manejo1Err) throw new Error(`insert manejo_diario failed: ${manejo1Err.message}`)
    inserted.push({ table: "manejo_diario", key: "id", value: manejo1.id })

    const { error: estoqueErr } = await owner1Auth.client.from("estoque").insert({ user_id: owner1Id, ovos: 1 })
    if (estoqueErr) throw new Error(`insert estoque failed: ${estoqueErr.message}`)
    inserted.push({ table: "estoque", key: "user_id", value: owner1Id })

    const { data: saude1, error: saude1Err } = await owner1Auth.client
      .from("aplicacoes_saude")
      .insert({ user_id: owner1Id, data: "2026-01-01", nome: "Vacina", tipo: "vacina" })
      .select()
      .single()
    if (saude1Err) throw new Error(`insert aplicacoes_saude failed: ${saude1Err.message}`)
    inserted.push({ table: "aplicacoes_saude", key: "id", value: saude1.id })

    const { data: mort1, error: mort1Err } = await owner1Auth.client
      .from("mortalidade")
      .insert({ user_id: owner1Id, data: "2026-01-01", quantidade: 0 })
      .select()
      .single()
    if (mort1Err) throw new Error(`insert mortalidade failed: ${mort1Err.message}`)
    inserted.push({ table: "mortalidade", key: "id", value: mort1.id })

    const { data: compra1, error: compra1Err } = await owner1Auth.client
      .from("compras")
      .insert({ user_id: owner1Id, data: "2026-01-01", valor: 10, quantidade: 1, fornecedor_id: fornecedor1.id })
      .select()
      .single()
    if (compra1Err) throw new Error(`insert compras failed: ${compra1Err.message}`)
    inserted.push({ table: "compras", key: "id", value: compra1.id })

    const { data: venda1, error: venda1Err } = await owner1Auth.client
      .from("vendas")
      .insert({ user_id: owner1Id, data: "2026-01-01", valor: 10, quantidade: 1, cliente_id: cliente1.id, lote_id: lote1.id })
      .select()
      .single()
    if (venda1Err) throw new Error(`insert vendas failed: ${venda1Err.message}`)
    inserted.push({ table: "vendas", key: "id", value: venda1.id })

    const { data: tipFb1, error: tipFb1Err } = await owner1Auth.client
      .from("tip_feedbacks")
      .insert({ user_id: owner1Id, action: "dismiss", ts: Date.now(), path: "/dashboard" })
      .select()
      .single()
    if (tipFb1Err) throw new Error(`insert tip_feedbacks failed: ${tipFb1Err.message}`)
    inserted.push({ table: "tip_feedbacks", key: "id", value: tipFb1.id })

    const { error: tipPrefsErr } = await owner1Auth.client.from("tip_preferences").insert({ user_id: owner1Id, dismissed: ["x"] })
    if (tipPrefsErr) throw new Error(`insert tip_preferences failed: ${tipPrefsErr.message}`)
    inserted.push({ table: "tip_preferences", key: "user_id", value: owner1Id })

    const { data: audit1, error: audit1Err } = await owner1Auth.client
      .from("audit_logs")
      .insert({ user_id: owner1Id, action: "test", entity: "clientes", entity_id: cliente1.id, details: "ok" })
      .select()
      .single()
    if (audit1Err) throw new Error(`insert audit_logs failed: ${audit1Err.message}`)
    inserted.push({ table: "audit_logs", key: "id", value: audit1.id })

    const subId = `trial_${owner1Id}`
    const { data: sub1, error: sub1Err } = await owner1Auth.client
      .from("subscriptions")
      .insert({ id: subId, user_id: owner1Id, status: "trialing", metadata: { source: "validate-db" } })
      .select()
      .single()
    if (sub1Err) throw new Error(`insert subscriptions failed: ${sub1Err.message}`)
    inserted.push({ table: "subscriptions", key: "id", value: sub1.id })

    const pixMpId = `mp_${Date.now()}_${Math.random().toString(16).slice(2)}`
    const { data: pix1, error: pix1Err } = await owner1Auth.client
      .from("pix_transactions")
      .insert({ mercadopago_id: pixMpId, user_id: owner1Id, amount: 1, status: "pending", plan_id: "test" })
      .select()
      .single()
    if (pix1Err) throw new Error(`insert pix_transactions failed: ${pix1Err.message}`)
    inserted.push({ table: "pix_transactions", key: "id", value: pix1.id })

    const { data: backup1, error: backup1Err } = await owner1Auth.client
      .from("backups")
      .insert({ user_id: owner1Id, data: "x", salt: "s", iv: "i", version: "test" })
      .select()
      .single()
    if (backup1Err) throw new Error(`insert backups failed: ${backup1Err.message}`)
    inserted.push({ table: "backups", key: "id", value: backup1.id })

    console.log("Checking isolation: owner2 must not see owner1 rows...")
    await expectEmpty(owner2Auth.client.from("clientes").select("*").eq("id", cliente1.id), "owner2 select clientes")
    await expectEmpty(owner2Auth.client.from("lotes").select("*").eq("id", lote1.id), "owner2 select lotes")
    await expectEmpty(owner2Auth.client.from("subscriptions").select("*").eq("id", sub1.id), "owner2 select subscriptions")
    await expectEmpty(owner2Auth.client.from("pix_transactions").select("*").eq("id", pix1.id), "owner2 select pix_transactions")

    console.log("Checking admin override: admin must see owner1 rows...")
    await expectOne(adminAuth.client.from("clientes").select("*").eq("id", cliente1.id), "admin select clientes")
    await expectOne(adminAuth.client.from("lotes").select("*").eq("id", lote1.id), "admin select lotes")
    await expectOne(adminAuth.client.from("subscriptions").select("*").eq("id", sub1.id), "admin select subscriptions")
    await expectOne(adminAuth.client.from("pix_transactions").select("*").eq("id", pix1.id), "admin select pix_transactions")

    console.log("OK: schema + RLS basic checks passed.")
  } finally {
    for (const row of inserted.reverse()) {
      await admin.from(row.table).delete().eq(row.key, row.value)
    }

    const listResp = await admin.auth.admin.listUsers({ perPage: 1000 })
    if (!listResp.error) {
      const users = listResp.data.users || []
      const toDelete = users.filter((u) => u.email && /@(example\.com)$/.test(u.email) && /_(owner1|owner2|admin)_/.test(u.email))
      for (const u of toDelete) await admin.auth.admin.deleteUser(u.id)
    }
  }
}

main().catch((e) => {
  console.error(e?.message || e)
  process.exit(1)
})

