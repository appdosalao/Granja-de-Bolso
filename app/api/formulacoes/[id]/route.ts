
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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

    // 1. Update the formulacao
    const { data: formulacao, error: formulacaoError } = await supabaseAdmin
      .from('formulacoes')
      .update(formulacaoData)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single();

    if (formulacaoError) {
      return NextResponse.json({ error: formulacaoError.message }, { status: 500 });
    }

    // 2. Update items if any
    if (itens) {
      // Delete existing items for this formulacao
      const { error: deleteError } = await supabaseAdmin
        .from('formulacao_itens')
        .delete()
        .eq('formulacao_id', id)
        .eq('user_id', user.id);

      if (deleteError) {
        return NextResponse.json({ error: deleteError.message }, { status: 500 });
      }

      if (itens.length > 0) {
        const itemsToInsert = itens.map((item: any) => ({
          user_id: user.id,
          formulacao_id: id,
          ...item
        }));

        const { error: itemsError } = await supabaseAdmin
          .from('formulacao_itens')
          .insert(itemsToInsert);

        if (itemsError) {
          return NextResponse.json({ error: itemsError.message }, { status: 500 });
        }
      }
    }

    return NextResponse.json(formulacao);
  } catch (error) {
    console.error('Error in PUT formulacoes/[id]:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];

    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { error } = await supabaseAdmin
      .from('formulacoes')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error in DELETE formulacoes/[id]:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
