
-- Migration 011 - Formulção tables
-- This migration adds tables to support feed formulation feature

-- 1. Table: ingredientes (ingredients for formulations)
CREATE TABLE IF NOT EXISTS ingredientes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    nome TEXT NOT NULL, -- e.g., "Milho", "Farelo de soja"
    proteina NUMERIC(5, 2) DEFAULT 0, -- % of protein
    energia NUMERIC(7, 2) DEFAULT 0, -- Kcal/kg
    calcio NUMERIC(5, 3) DEFAULT 0, -- % calcium
    fosforo NUMERIC(5, 3) DEFAULT 0, -- % phosphorus
    metionina NUMERIC(5, 3) DEFAULT 0, -- % methionine
    lisina NUMERIC(5, 3) DEFAULT 0, -- % lysine
    fibra NUMERIC(5, 2) DEFAULT 0, -- % fiber
    preco NUMERIC(8, 2) DEFAULT 0, -- price per kg
    estoque NUMERIC(10, 2) DEFAULT 0, -- current stock in kg
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE ingredientes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own ingredientes"
    ON ingredientes FOR ALL
    USING (auth.uid() = user_id);

-- 2. Table: formulacoes (feed formulations)
CREATE TABLE IF NOT EXISTS formulacoes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    nome TEXT NOT NULL,
    descricao TEXT,
    fase TEXT CHECK (fase IN ('inicial', 'crescimento', 'postura')) NOT NULL,
    ativa BOOLEAN DEFAULT FALSE,
    duracao_dias INTEGER,
    quantidade_total NUMERIC(10, 2),
    consumo_diario NUMERIC(10, 2),
    lote_id UUID REFERENCES lotes(id) ON DELETE SET NULL,
    ajuste_ambiental JSONB, -- { temperatura: 'normal' | 'frio' | 'quente', forrageamento: number }
    data_termino_prevista TEXT, -- DD/MM/YYYY (local format)
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE formulacoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own formulacoes"
    ON formulacoes FOR ALL
    USING (auth.uid() = user_id);

-- 3. Table: formulacao_itens (ingredients used in a formulation)
CREATE TABLE IF NOT EXISTS formulacao_itens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    formulacao_id UUID REFERENCES formulacoes(id) ON DELETE CASCADE NOT NULL,
    ingrediente_id UUID REFERENCES ingredientes(id) ON DELETE CASCADE NOT NULL,
    percentual NUMERIC(5, 2) DEFAULT 0, -- % of ingredient in formulation
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (formulacao_id, ingrediente_id) -- same ingredient can't be added twice to same formulation
);

ALTER TABLE formulacao_itens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own formulacao_itens"
    ON formulacao_itens FOR ALL
    USING (auth.uid() = user_id);

-- 4. Table: estoque_racoes (stock of formulated feeds)
CREATE TABLE IF NOT EXISTS estoque_racoes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    formulacao_id UUID REFERENCES formulacoes(id) ON DELETE SET NULL,
    nome TEXT NOT NULL,
    fase TEXT CHECK (fase IN ('inicial', 'crescimento', 'postura')),
    quantidade NUMERIC(10, 2) DEFAULT 0, -- kg of feed in stock
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE estoque_racoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own estoque_racoes"
    ON estoque_racoes FOR ALL
    USING (auth.uid() = user_id);

-- 5. Table: historico_precos_ingredientes (price history for ingredients)
CREATE TABLE IF NOT EXISTS historico_precos_ingredientes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    ingrediente_id UUID REFERENCES ingredientes(id) ON DELETE CASCADE,
    data TEXT, -- DD/MM/YYYY
    preco NUMERIC(8, 2) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE historico_precos_ingredientes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own historico_precos"
    ON historico_precos_ingredientes FOR ALL
    USING (auth.uid() = user_id);

-- 6. Triggers to automatically update the updated_at column
-- Trigger: ingredientes
CREATE OR REPLACE FUNCTION update_ingredientes_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN
    CREATE TRIGGER update_ingredientes_modtime BEFORE UPDATE ON ingredientes FOR EACH ROW EXECUTE FUNCTION update_ingredientes_updated_at_column();
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- Trigger: formulacoes
CREATE OR REPLACE FUNCTION update_formulacoes_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN
    CREATE TRIGGER update_formulacoes_modtime BEFORE UPDATE ON formulacoes FOR EACH ROW EXECUTE FUNCTION update_formulacoes_updated_at_column();
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- Trigger: formulacao_itens
CREATE OR REPLACE FUNCTION update_formulacao_itens_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN
    CREATE TRIGGER update_formulacao_itens_modtime BEFORE UPDATE ON formulacao_itens FOR EACH ROW EXECUTE FUNCTION update_formulacao_itens_updated_at_column();
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- Trigger: estoque_racoes
CREATE OR REPLACE FUNCTION update_estoque_racoes_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN
    CREATE TRIGGER update_estoque_racoes_modtime BEFORE UPDATE ON estoque_racoes FOR EACH ROW EXECUTE FUNCTION update_estoque_racoes_updated_at_column();
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- 7. Indexes for performance
CREATE INDEX IF NOT EXISTS idx_ingredientes_user_id ON ingredientes(user_id);
CREATE INDEX IF NOT EXISTS idx_formulacoes_user_id ON formulacoes(user_id);
CREATE INDEX IF NOT EXISTS idx_formulacao_itens_formulacao_id ON formulacao_itens(formulacao_id);
CREATE INDEX IF NOT EXISTS idx_formulacao_itens_user_id ON formulacao_itens(user_id);
CREATE INDEX IF NOT EXISTS idx_estoque_racoes_user_id ON estoque_racoes(user_id);
CREATE INDEX IF NOT EXISTS idx_historico_precos_ingredientes_user_id ON historico_precos_ingredientes(user_id);

-- 8. Also add "formulacao_id" column to aplicacoes_saude if it doesn't exist yet
-- This allows associating health applications to specific formulations
DO $$ BEGIN
    ALTER TABLE aplicacoes_saude ADD COLUMN formulacao_id UUID REFERENCES formulacoes(id) ON DELETE SET NULL;
EXCEPTION
    WHEN duplicate_column THEN NULL;
END $$;

-- Update existing "aplicacoes_saude" index to include formulacao_id
CREATE INDEX IF NOT EXISTS idx_aplicacoes_saude_formulacao_id ON aplicacoes_saude(formulacao_id);
