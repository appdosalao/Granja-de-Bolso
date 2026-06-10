
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];

    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // Get formulacoes with their items
    const { data, error } = await supabaseAdmin
      .from('formulacoes')
      .select(`
        *,
        formulacao_itens (
          *,
          ingredientes (*)
        )
      `)
      .eq('user_id', user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data || []);
  } catch (error) {
    console.error('Error in GET formulacoes:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const body = await request.json();
    const { itens, ...formulacaoData } = body;

    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // 1. Create the formulacao
    const { data: formulacao, error: formulacaoError } = await supabaseAdmin
      .from('formulacoes')
      .insert({
        user_id: user.id,
        ...formulacaoData
      })
      .select()
      .single();

    if (formulacaoError) {
      return NextResponse.json({ error: formulacaoError.message }, { status: 500 });
    }

    // 2. Create items if any
    if (itens && itens.length > 0) {
      const itemsToInsert = itens.map((item: any) => ({
        user_id: user.id,
        formulacao_id: formulacao.id,
        ...item
      }));

      const { error: itemsError } = await supabaseAdmin
        .from('formulacao_itens')
        .insert(itemsToInsert);

      if (itemsError) {
        return NextResponse.json({ error: itemsError.message }, { status: 500 });
      }
    }

    return NextResponse.json(formulacao);
  } catch (error) {
    console.error('Error in POST formulacoes:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
