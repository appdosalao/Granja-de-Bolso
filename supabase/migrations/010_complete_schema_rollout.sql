-- SCRIPT DE MIGRAÇÃO COMPLETO
-- Cria tabelas se não existirem e garante consistência com o padrão do sistema
-- Executar no Editor SQL do Supabase

-- 1. Extensões necessárias
create extension if not exists "uuid-ossp";

-- 2. Função Auxiliar para atualizar updated_at automaticamente
create or replace function update_updated_at_column()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language 'plpgsql';

-- 3. Criação das tabelas (com IF NOT EXISTS)
-- ==========================================

-- TABLE: clientes
create table if not exists clientes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  nome text not null,
  endereco text,
  telefone text,
  cpf_cnpj text,
  tipo text check (tipo in ('fisico', 'juridico')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table clientes enable row level security;
do $$ begin
  create policy "Users can manage their own clientes" on clientes for all using (auth.uid() = user_id);
exception
  when duplicate_object then null;
end $$;
do $$ begin
  create trigger update_clientes_modtime before update on clientes for each row execute procedure update_updated_at_column();
exception
  when duplicate_object then null;
end $$;

-- TABLE: fornecedores
create table if not exists fornecedores (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  nome text not null,
  cpf_cnpj text,
  telefone text,
  endereco text,
  produtos text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table fornecedores enable row level security;
do $$ begin
  create policy "Users can manage their own fornecedores" on fornecedores for all using (auth.uid() = user_id);
exception
  when duplicate_object then null;
end $$;
do $$ begin
  create trigger update_fornecedores_modtime before update on fornecedores for each row execute procedure update_updated_at_column();
exception
  when duplicate_object then null;
end $$;

-- TABLE: lotes
create table if not exists lotes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  quantidade integer not null default 0,
  fornecedor text,
  data_compra date,
  valor_lote numeric(10,2) default 0,
  valor_ave numeric(10,2) default 0,
  tipo text,
  raca text,
  femeas integer default 0,
  machos integer default 0,
  nome text,
  localizacao text,
  finalidade text,
  observacoes text,
  documentos text[],
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table lotes enable row level security;
do $$ begin
  create policy "Users can manage their own lotes" on lotes for all using (auth.uid() = user_id);
exception
  when duplicate_object then null;
end $$;
do $$ begin
  create trigger update_lotes_modtime before update on lotes for each row execute procedure update_updated_at_column();
exception
  when duplicate_object then null;
end $$;

-- TABLE: visitas_veterinarias
create table if not exists visitas_veterinarias (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  lote_id uuid references lotes(id) on delete cascade,
  data date not null,
  tipo_procedimento text,
  veterinario text,
  observacoes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table visitas_veterinarias enable row level security;
do $$ begin
  create policy "Users can manage their own visitas" on visitas_veterinarias for all using (auth.uid() = user_id);
exception
  when duplicate_object then null;
end $$;
do $$ begin
  create trigger update_visitas_modtime before update on visitas_veterinarias for each row execute procedure update_updated_at_column();
exception
  when duplicate_object then null;
end $$;

-- TABLE: manejo_diario
create table if not exists manejo_diario (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  data date not null,
  periodo text not null check (periodo in ('manha', 'tarde')),
  lote_id uuid references lotes(id) on delete set null,
  status text,
  ovos integer default 0,
  ovos_danificados integer default 0,
  racao numeric(10,2) default 0,
  agua numeric(10,2) default 0,
  porta text,
  outros text,
  peso_ovos numeric(10,2) default 0,
  classificacao text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, data, periodo, lote_id)
);
alter table manejo_diario enable row level security;
do $$ begin
  create policy "Users can manage their own manejo" on manejo_diario for all using (auth.uid() = user_id);
exception
  when duplicate_object then null;
end $$;
do $$ begin
  create trigger update_manejo_modtime before update on manejo_diario for each row execute procedure update_updated_at_column();
exception
  when duplicate_object then null;
end $$;

-- TABLE: estoque
create table if not exists estoque (
  user_id uuid primary key references auth.users(id) on delete cascade,
  ovos integer default 0,
  galinhas_vivas integer default 0,
  galinhas_limpas integer default 0,
  cama_aves numeric(10,2) default 0,
  updated_at timestamptz default now()
);
alter table estoque enable row level security;
do $$ begin
  create policy "Users can manage their own estoque" on estoque for all using (auth.uid() = user_id);
exception
  when duplicate_object then null;
end $$;
do $$ begin
  create trigger update_estoque_modtime before update on estoque for each row execute procedure update_updated_at_column();
exception
  when duplicate_object then null;
end $$;

-- TABLE: aplicacoes_saude
create table if not exists aplicacoes_saude (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  lote_id uuid references lotes(id) on delete set null,
  data date not null,
  fase text,
  tipo text,
  nome text,
  veterinario text,
  quantidade numeric(10,2) default 0,
  observacoes text,
  proxima_dose text,
  data_proxima date,
  formulacao_id text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table aplicacoes_saude enable row level security;
do $$ begin
  create policy "Users can manage their own saude" on aplicacoes_saude for all using (auth.uid() = user_id);
exception
  when duplicate_object then null;
end $$;
do $$ begin
  create trigger update_saude_modtime before update on aplicacoes_saude for each row execute procedure update_updated_at_column();
exception
  when duplicate_object then null;
end $$;

-- TABLE: mortalidade
create table if not exists mortalidade (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  lote_id uuid references lotes(id) on delete set null,
  data date not null,
  quantidade integer default 0,
  causa text,
  observacoes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table mortalidade enable row level security;
do $$ begin
  create policy "Users can manage their own mortalidade" on mortalidade for all using (auth.uid() = user_id);
exception
  when duplicate_object then null;
end $$;
do $$ begin
  create trigger update_mortalidade_modtime before update on mortalidade for each row execute procedure update_updated_at_column();
exception
  when duplicate_object then null;
end $$;

-- TABLE: compras
create table if not exists compras (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  data date not null,
  fornecedor_id uuid references fornecedores(id) on delete set null,
  fornecedor_nome text,
  tipo text,
  quantidade numeric(10,2) default 0,
  valor numeric(10,2) default 0,
  descricao text,
  categoria text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table compras enable row level security;
do $$ begin
  create policy "Users can manage their own compras" on compras for all using (auth.uid() = user_id);
exception
  when duplicate_object then null;
end $$;
do $$ begin
  create trigger update_compras_modtime before update on compras for each row execute procedure update_updated_at_column();
exception
  when duplicate_object then null;
end $$;

-- TABLE: vendas
create table if not exists vendas (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  data date not null,
  cliente_id uuid references clientes(id) on delete set null,
  cliente_nome text,
  produto text,
  quantidade numeric(10,2) default 0,
  pagamento text,
  valor numeric(10,2) default 0,
  lote_id uuid references lotes(id) on delete set null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table vendas enable row level security;
do $$ begin
  create policy "Users can manage their own vendas" on vendas for all using (auth.uid() = user_id);
exception
  when duplicate_object then null;
end $$;
do $$ begin
  create trigger update_vendas_modtime before update on vendas for each row execute procedure update_updated_at_column();
exception
  when duplicate_object then null;
end $$;

-- TABLE: tip_feedbacks
create table if not exists tip_feedbacks (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  action text,
  ts bigint,
  path text,
  created_at timestamptz default now()
);
alter table tip_feedbacks enable row level security;
do $$ begin
  create policy "Users can manage their own tip_feedbacks" on tip_feedbacks for all using (auth.uid() = user_id);
exception
  when duplicate_object then null;
end $$;

-- TABLE: tip_preferences
create table if not exists tip_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  dismissed text[],
  irrelevant text[],
  last_shown jsonb,
  updated_at timestamptz default now()
);
alter table tip_preferences enable row level security;
do $$ begin
  create policy "Users can manage their own tip_preferences" on tip_preferences for all using (auth.uid() = user_id);
exception
  when duplicate_object then null;
end $$;
do $$ begin
  create trigger update_tip_prefs_modtime before update on tip_preferences for each row execute procedure update_updated_at_column();
exception
  when duplicate_object then null;
end $$;

-- TABLE: audit_logs
create table if not exists audit_logs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  timestamp timestamptz default now(),
  action text,
  entity text,
  entity_id text,
  details text,
  user_metadata text
);
alter table audit_logs enable row level security;
do $$ begin
  create policy "Users can manage their own audit_logs" on audit_logs for all using (auth.uid() = user_id);
exception
  when duplicate_object then null;
end $$;

-- 4. Índices de Performance (IF NOT EXISTS)
-- =======================================
create index if not exists idx_clientes_user_id on clientes(user_id);
create index if not exists idx_fornecedores_user_id on fornecedores(user_id);
create index if not exists idx_lotes_user_id on lotes(user_id);
create index if not exists idx_visitas_user_id on visitas_veterinarias(user_id);
create index if not exists idx_manejo_user_id on manejo_diario(user_id);
create index if not exists idx_estoque_user_id on estoque(user_id);
create index if not exists idx_saude_user_id on aplicacoes_saude(user_id);
create index if not exists idx_mortalidade_user_id on mortalidade(user_id);
create index if not exists idx_compras_user_id on compras(user_id);
create index if not exists idx_vendas_user_id on vendas(user_id);
create index if not exists idx_tip_feedbacks_user_id on tip_feedbacks(user_id);
create index if not exists idx_tip_preferences_user_id on tip_preferences(user_id);
create index if not exists idx_audit_logs_user_id on audit_logs(user_id);

-- FIM DO SCRIPT!
