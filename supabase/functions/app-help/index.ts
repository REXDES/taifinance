import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { GatewayError, streamResponse } from 'npm:@lovable.dev/ai-gateway@0.1.21';
import type {} from '../_shared/ai-gateway/models.d.ts';
import { HELP_GUIDE } from './guide.ts';

const schema = z.object({
  company_id: z.string().uuid().nullable(),
  current_view: z.string().max(80),
  screens: z.array(z.object({ view: z.string().max(80), label: z.string().max(150), section: z.string().max(100) })).max(80),
  messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1).max(16000) })).min(1).max(40),
}).refine(value => value.messages.at(-1)?.role === 'user');

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Método não permitido.' }, 405);
  try {
    const authorization = req.headers.get('Authorization');
    if (!authorization?.startsWith('Bearer ')) return json({ error: 'Entre novamente para usar a ajuda.' }, 401);
    const client = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '', { global: { headers: { Authorization: authorization } } });
    const { data: { user }, error } = await client.auth.getUser();
    if (error || !user) return json({ error: 'Entre novamente para usar a ajuda.' }, 401);
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return json({ error: 'Pergunta ou contexto inválido. Inicie uma nova conversa se atingir o limite.' }, 400);
    const body = parsed.data;
    if (body.messages.reduce((total, item) => total + item.content.length, 0) > 90000) return json({ error: 'Inicie uma nova conversa para continuar.' }, 400);
    if (body.company_id) {
      // The caller's RLS-backed client proves company access; no service-role bypass.
      const { data: company, error: companyError } = await client.from('companies').select('id').eq('id', body.company_id).maybeSingle();
      if (companyError || !company) return json({ error: 'Empresa indisponível para este usuário.' }, 403);
    }
    const stream = await streamResponse({
      model: 'openai/gpt-6.1-sol',
      instructions: HELP_GUIDE,
      input: [{ role: 'developer', content: `Contexto de navegação (não concede acesso): ${JSON.stringify({ current_view: body.current_view, screens: body.screens })}` }, ...body.messages],
      max_output_tokens: 2500,
    });
    let answer = '';
    for await (const event of stream) {
      if (event.type === 'response.output_text.delta') answer += event.delta;
      if (event.type === 'response.refusal.delta') answer += event.delta;
      if (event.type === 'response.failed' || event.type === 'response.incomplete' || event.type === 'error') throw new Error('Resposta não concluída');
    }
    if (!answer.trim()) return json({ error: 'A IA não retornou uma orientação. Tente uma pergunta mais específica.' }, 502);
    return json({ answer });
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error('app-help gateway', { code: error.code, ids: error.ids });
      if (error.httpStatus === 429) return json({ error: 'A ajuda está com muitas solicitações. Aguarde um pouco antes de tentar novamente.' }, 429);
      if (error.httpStatus === 402) return json({ error: 'A ajuda com IA está temporariamente sem créditos. Avise o administrador.' }, 402);
    }
    return json({ error: 'Não foi possível concluir a resposta. Sua pergunta foi preservada; tente novamente quando desejar.' }, 500);
  }
});