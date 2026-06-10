CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";

REVOKE CREATE ON SCHEMA public FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO postgres, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

DROP TABLE IF EXISTS public.vendas CASCADE;
DROP TABLE IF EXISTS public.compras CASCADE;
DROP TABLE IF EXISTS public.manejo_diario CASCADE;
DROP TABLE IF EXISTS public.visitas_veterinarias CASCADE;
DROP TABLE IF EXISTS public.aplicacoes_saude CASCADE;
DROP TABLE IF EXISTS public.mortalidade CASCADE;
DROP TABLE IF EXISTS public.estoque CASCADE;
DROP TABLE IF EXISTS public.lotes CASCADE;
DROP TABLE IF EXISTS public.clientes CASCADE;
DROP TABLE IF EXISTS public.fornecedores CASCADE;
DROP TABLE IF EXISTS public.tip_feedbacks CASCADE;
DROP TABLE IF EXISTS public.tip_preferences CASCADE;
DROP TABLE IF EXISTS public.audit_logs CASCADE;
DROP TABLE IF EXISTS public.backups CASCADE;
DROP TABLE IF EXISTS public.pix_transactions CASCADE;
DROP TABLE IF EXISTS public.subscriptions CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

ALTER FUNCTION public.update_updated_at_column() SET search_path = public;

CREATE TABLE public.profiles (
  id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL PRIMARY KEY,
  nome text,
  telefone text,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS profiles_isolation ON public.profiles;
CREATE POLICY profiles_isolation
ON public.profiles
FOR ALL
TO authenticated
USING (id = auth.uid() OR public.is_admin())
WITH CHECK (id = auth.uid() OR public.is_admin());

CREATE TRIGGER update_profiles_modtime
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE PROCEDURE public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, nome, telefone, created_at, updated_at)
  VALUES (
    NEW.id,
    NULLIF(NEW.raw_user_meta_data ->> 'nome', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'telefone', ''),
    now(),
    now()
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE PROCEDURE public.handle_new_user();

CREATE TABLE public.subscriptions (
  id text PRIMARY KEY,
  user_id text,
  status text CHECK (status IN ('active', 'trialing', 'past_due', 'canceled', 'unpaid', 'incomplete', 'incomplete_expired', 'paused')),
  price_id text,
  quantity integer,
  cancel_at_period_end boolean,
  created timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL,
  current_period_start timestamptz,
  current_period_end timestamptz,
  ended_at timestamptz,
  cancel_at timestamptz,
  canceled_at timestamptz,
  trial_start timestamptz,
  trial_end timestamptz,
  metadata jsonb
);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS subscriptions_isolation ON public.subscriptions;
CREATE POLICY subscriptions_isolation
ON public.subscriptions
FOR ALL
TO authenticated
USING (user_id = auth.uid()::text OR public.is_admin())
WITH CHECK (user_id = auth.uid()::text OR public.is_admin());

CREATE TABLE public.pix_transactions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  mercadopago_id text NOT NULL UNIQUE,
  user_id text NOT NULL,
  amount numeric NOT NULL,
  status text NOT NULL CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  qr_code text,
  qr_code_base64 text,
  ticket_url text,
  plan_id text,
  created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.pix_transactions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pix_transactions_isolation ON public.pix_transactions;
CREATE POLICY pix_transactions_isolation
ON public.pix_transactions
FOR ALL
TO authenticated
USING (user_id = auth.uid()::text OR public.is_admin())
WITH CHECK (user_id = auth.uid()::text OR public.is_admin());

CREATE TRIGGER update_pix_transactions_modtime
BEFORE UPDATE ON public.pix_transactions
FOR EACH ROW
EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TABLE public.backups (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) NOT NULL,
  data text NOT NULL,
  salt text NOT NULL,
  iv text NOT NULL,
  size integer,
  version text,
  note text,
  created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS backups_user_id_idx ON public.backups(user_id);

ALTER TABLE public.backups ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backups_isolation ON public.backups;
CREATE POLICY backups_isolation
ON public.backups
FOR ALL
TO authenticated
USING (user_id = auth.uid() OR public.is_admin())
WITH CHECK (user_id = auth.uid() OR public.is_admin());

CREATE TABLE public.clientes (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  nome text NOT NULL,
  endereco text,
  telefone text,
  cpf_cnpj text,
  tipo text CHECK (tipo IN ('fisico', 'juridico')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS clientes_isolation ON public.clientes;
CREATE POLICY clientes_isolation
ON public.clientes
FOR ALL
TO authenticated
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE TRIGGER update_clientes_modtime
BEFORE UPDATE ON public.clientes
FOR EACH ROW
EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TABLE public.fornecedores (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  nome text NOT NULL,
  cpf_cnpj text,
  telefone text,
  endereco text,
  produtos text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.fornecedores ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS fornecedores_isolation ON public.fornecedores;
CREATE POLICY fornecedores_isolation
ON public.fornecedores
FOR ALL
TO authenticated
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE TRIGGER update_fornecedores_modtime
BEFORE UPDATE ON public.fornecedores
FOR EACH ROW
EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TABLE public.lotes (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  quantidade integer NOT NULL DEFAULT 0,
  fornecedor text,
  data_compra date,
  valor_lote numeric(10,2) DEFAULT 0,
  valor_ave numeric(10,2) DEFAULT 0,
  tipo text,
  raca text,
  femeas integer DEFAULT 0,
  machos integer DEFAULT 0,
  nome text,
  localizacao text,
  finalidade text,
  observacoes text,
  documentos text[],
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.lotes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS lotes_isolation ON public.lotes;
CREATE POLICY lotes_isolation
ON public.lotes
FOR ALL
TO authenticated
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE TRIGGER update_lotes_modtime
BEFORE UPDATE ON public.lotes
FOR EACH ROW
EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TABLE public.visitas_veterinarias (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  lote_id uuid REFERENCES public.lotes(id) ON DELETE CASCADE,
  data date NOT NULL,
  tipo_procedimento text,
  veterinario text,
  observacoes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.visitas_veterinarias ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS visitas_veterinarias_isolation ON public.visitas_veterinarias;
CREATE POLICY visitas_veterinarias_isolation
ON public.visitas_veterinarias
FOR ALL
TO authenticated
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE TRIGGER update_visitas_modtime
BEFORE UPDATE ON public.visitas_veterinarias
FOR EACH ROW
EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TABLE public.manejo_diario (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  data date NOT NULL,
  periodo text NOT NULL CHECK (periodo IN ('manha', 'tarde')),
  lote_id uuid REFERENCES public.lotes(id) ON DELETE SET NULL,
  status text,
  ovos integer DEFAULT 0,
  ovos_danificados integer DEFAULT 0,
  racao numeric(10,2) DEFAULT 0,
  agua numeric(10,2) DEFAULT 0,
  porta text,
  outros text,
  peso_ovos numeric(10,2) DEFAULT 0,
  classificacao text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE (user_id, data, periodo, lote_id)
);

ALTER TABLE public.manejo_diario ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS manejo_diario_isolation ON public.manejo_diario;
CREATE POLICY manejo_diario_isolation
ON public.manejo_diario
FOR ALL
TO authenticated
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE TRIGGER update_manejo_modtime
BEFORE UPDATE ON public.manejo_diario
FOR EACH ROW
EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TABLE public.estoque (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  ovos integer DEFAULT 0,
  galinhas_vivas integer DEFAULT 0,
  galinhas_limpas integer DEFAULT 0,
  cama_aves numeric(10,2) DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.estoque ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS estoque_isolation ON public.estoque;
CREATE POLICY estoque_isolation
ON public.estoque
FOR ALL
TO authenticated
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE TABLE public.aplicacoes_saude (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  lote_id uuid REFERENCES public.lotes(id) ON DELETE SET NULL,
  data date NOT NULL,
  fase text,
  tipo text,
  nome text,
  veterinario text,
  quantidade numeric(10,2) DEFAULT 0,
  observacoes text,
  proxima_dose text,
  data_proxima date,
  formulacao_id text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.aplicacoes_saude ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS aplicacoes_saude_isolation ON public.aplicacoes_saude;
CREATE POLICY aplicacoes_saude_isolation
ON public.aplicacoes_saude
FOR ALL
TO authenticated
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE TRIGGER update_saude_modtime
BEFORE UPDATE ON public.aplicacoes_saude
FOR EACH ROW
EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TABLE public.mortalidade (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  lote_id uuid REFERENCES public.lotes(id) ON DELETE SET NULL,
  data date NOT NULL,
  quantidade integer DEFAULT 0,
  causa text,
  observacoes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.mortalidade ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS mortalidade_isolation ON public.mortalidade;
CREATE POLICY mortalidade_isolation
ON public.mortalidade
FOR ALL
TO authenticated
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE TRIGGER update_mortalidade_modtime
BEFORE UPDATE ON public.mortalidade
FOR EACH ROW
EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TABLE public.compras (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  data date NOT NULL,
  fornecedor_id uuid REFERENCES public.fornecedores(id) ON DELETE SET NULL,
  fornecedor_nome text,
  tipo text,
  quantidade numeric(10,2) DEFAULT 0,
  valor numeric(10,2) DEFAULT 0,
  descricao text,
  categoria text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.compras ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS compras_isolation ON public.compras;
CREATE POLICY compras_isolation
ON public.compras
FOR ALL
TO authenticated
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE TRIGGER update_compras_modtime
BEFORE UPDATE ON public.compras
FOR EACH ROW
EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TABLE public.vendas (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  data date NOT NULL,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  cliente_nome text,
  produto text,
  quantidade numeric(10,2) DEFAULT 0,
  pagamento text,
  valor numeric(10,2) DEFAULT 0,
  lote_id uuid REFERENCES public.lotes(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.vendas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS vendas_isolation ON public.vendas;
CREATE POLICY vendas_isolation
ON public.vendas
FOR ALL
TO authenticated
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE TRIGGER update_vendas_modtime
BEFORE UPDATE ON public.vendas
FOR EACH ROW
EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TABLE public.tip_feedbacks (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  action text,
  ts bigint,
  path text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.tip_feedbacks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tip_feedbacks_isolation ON public.tip_feedbacks;
CREATE POLICY tip_feedbacks_isolation
ON public.tip_feedbacks
FOR ALL
TO authenticated
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE TABLE public.tip_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  dismissed text[],
  irrelevant text[],
  last_shown jsonb,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.tip_preferences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tip_preferences_isolation ON public.tip_preferences;
CREATE POLICY tip_preferences_isolation
ON public.tip_preferences
FOR ALL
TO authenticated
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE TRIGGER update_tip_prefs_modtime
BEFORE UPDATE ON public.tip_preferences
FOR EACH ROW
EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  timestamp timestamptz DEFAULT now(),
  action text,
  entity text,
  entity_id text,
  details text,
  user_metadata text
);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS audit_logs_isolation ON public.audit_logs;
CREATE POLICY audit_logs_isolation
ON public.audit_logs
FOR ALL
TO authenticated
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE INDEX IF NOT EXISTS idx_clientes_user_id ON public.clientes(user_id);
CREATE INDEX IF NOT EXISTS idx_fornecedores_user_id ON public.fornecedores(user_id);
CREATE INDEX IF NOT EXISTS idx_lotes_user_id ON public.lotes(user_id);
CREATE INDEX IF NOT EXISTS idx_visitas_user_id ON public.visitas_veterinarias(user_id);
CREATE INDEX IF NOT EXISTS idx_manejo_user_id ON public.manejo_diario(user_id);
CREATE INDEX IF NOT EXISTS idx_estoque_user_id ON public.estoque(user_id);
CREATE INDEX IF NOT EXISTS idx_saude_user_id ON public.aplicacoes_saude(user_id);
CREATE INDEX IF NOT EXISTS idx_mortalidade_user_id ON public.mortalidade(user_id);
CREATE INDEX IF NOT EXISTS idx_compras_user_id ON public.compras(user_id);
CREATE INDEX IF NOT EXISTS idx_vendas_user_id ON public.vendas(user_id);
CREATE INDEX IF NOT EXISTS idx_tip_feedbacks_user_id ON public.tip_feedbacks(user_id);
CREATE INDEX IF NOT EXISTS idx_tip_preferences_user_id ON public.tip_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON public.audit_logs(user_id);

ALTER TABLE public.lotes ADD CONSTRAINT check_lotes_quantidade_positiva CHECK (quantidade >= 0);
ALTER TABLE public.lotes ADD CONSTRAINT check_lotes_valores_positivos CHECK (valor_lote >= 0 AND valor_ave >= 0);
ALTER TABLE public.lotes ADD CONSTRAINT check_lotes_contagem_aves CHECK (femeas + machos <= quantidade);
ALTER TABLE public.estoque ADD CONSTRAINT check_estoque_ovos_positivos CHECK (ovos >= 0);
ALTER TABLE public.estoque ADD CONSTRAINT check_estoque_aves_positivas CHECK (galinhas_vivas >= 0 AND galinhas_limpas >= 0);
ALTER TABLE public.compras ADD CONSTRAINT check_compras_qtd_valor CHECK (quantidade >= 0 AND valor >= 0);
ALTER TABLE public.vendas ADD CONSTRAINT check_vendas_qtd_valor CHECK (quantidade >= 0 AND valor >= 0);
ALTER TABLE public.manejo_diario ADD CONSTRAINT check_manejo_ovos CHECK (ovos >= 0 AND ovos_danificados >= 0);
ALTER TABLE public.manejo_diario ADD CONSTRAINT check_manejo_insumos CHECK (racao >= 0 AND agua >= 0);

CREATE INDEX IF NOT EXISTS idx_vendas_data ON public.vendas(data);
CREATE INDEX IF NOT EXISTS idx_compras_data ON public.compras(data);
CREATE INDEX IF NOT EXISTS idx_manejo_data ON public.manejo_diario(data);
CREATE INDEX IF NOT EXISTS idx_mortalidade_data ON public.mortalidade(data);
CREATE INDEX IF NOT EXISTS idx_visitas_data ON public.visitas_veterinarias(data);
CREATE INDEX IF NOT EXISTS idx_vendas_cliente_id ON public.vendas(cliente_id);
CREATE INDEX IF NOT EXISTS idx_vendas_lote_id ON public.vendas(lote_id);
CREATE INDEX IF NOT EXISTS idx_compras_fornecedor_id ON public.compras(fornecedor_id);
CREATE INDEX IF NOT EXISTS idx_manejo_lote_id ON public.manejo_diario(lote_id);
CREATE INDEX IF NOT EXISTS idx_mortalidade_lote_id ON public.mortalidade(lote_id);

ALTER TABLE public.audit_logs SET (autovacuum_vacuum_scale_factor = 0.05, autovacuum_analyze_scale_factor = 0.02);
ALTER TABLE public.manejo_diario SET (autovacuum_vacuum_scale_factor = 0.1, autovacuum_analyze_scale_factor = 0.05);

ALTER ROLE authenticated SET statement_timeout = '15s';
ALTER ROLE authenticated SET idle_in_transaction_session_timeout = '60s';

CREATE OR REPLACE FUNCTION public.admin_get_slow_queries()
RETURNS TABLE(query text, calls bigint, avg_time_ms double precision, avg_rows double precision)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    pg_stat_statements.query,
    pg_stat_statements.calls,
    (pg_stat_statements.total_exec_time / NULLIF(pg_stat_statements.calls, 0))::double precision AS avg_time_ms,
    (pg_stat_statements.rows / NULLIF(pg_stat_statements.calls, 0))::double precision AS avg_rows
  FROM pg_stat_statements
  ORDER BY pg_stat_statements.total_exec_time DESC
  LIMIT 20;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_get_table_stats()
RETURNS TABLE(schemaname name, relname name, n_live_tup bigint, n_dead_tup bigint, last_autovacuum timestamptz, last_autoanalyze timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    pg_stat_user_tables.schemaname,
    pg_stat_user_tables.relname,
    pg_stat_user_tables.n_live_tup,
    pg_stat_user_tables.n_dead_tup,
    pg_stat_user_tables.last_autovacuum,
    pg_stat_user_tables.last_autoanalyze
  FROM pg_stat_user_tables
  ORDER BY pg_stat_user_tables.n_dead_tup DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_get_slow_queries() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_table_stats() TO authenticated;
