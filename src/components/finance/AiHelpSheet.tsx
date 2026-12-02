import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { z } from 'zod';
import { ArrowUp, ArrowUpRight, CircleHelp, Loader2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { supabase } from '@/integrations/supabase/client';
import type { FinanceView } from '@/pages/Finance';
import { listSearchableScreens, type SearchAccessContext } from './globalSearchIndex';
import { helpDestination, helpSuggestions } from '@/lib/helpNavigation';

interface Message { role: 'user' | 'assistant'; content: string }
interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: string | null;
  currentView: FinanceView;
  access: SearchAccessContext;
  onNavigate: (view: FinanceView) => void;
}
const questionSchema = z.string().trim().min(1).max(2000);
const replySchema = z.object({ answer: z.string().min(1) });

export function AiHelpSheet({ open, onOpenChange, companyId, currentView, access, onNavigate }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const scope = `${companyId ?? 'admin'}:${access.isAdminMode}`;
  const scopeRef = useRef(scope);
  const requestRef = useRef(0);
  const screens = listSearchableScreens(access);
  const availableViews = screens.map(screen => screen.view);
  const title = screens.find(screen => screen.view === currentView)?.label ?? 'Tai Finance';

  useEffect(() => {
    scopeRef.current = scope;
    requestRef.current += 1;
    setMessages([]); setQuestion(''); setError(''); setLoading(false);
  }, [scope]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ block: 'nearest' }); }, [messages, loading, open]);

  const ask = async (text = question) => {
    const parsed = questionSchema.safeParse(text);
    if (loading || !parsed.success) return;
    if (messages.length >= 38) { setError('Inicie uma nova conversa para continuar.'); return; }
    const input: Message = { role: 'user', content: parsed.data };
    const history = [...messages, input];
    const request = ++requestRef.current;
    const requestScope = scope;
    setMessages(history); setQuestion(''); setError(''); setLoading(true);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke('app-help', {
        body: { company_id: companyId, current_view: currentView, screens: screens.map(({ view, label, section }) => ({ view, label, section })), messages: history },
      });
      if (invokeError) {
        let detail = 'Não foi possível responder agora. Aguarde um pouco e envie sua pergunta novamente.';
        if (invokeError.context instanceof Response) {
          const response = await invokeError.context.json().catch(() => null);
          if (typeof response?.error === 'string') detail = response.error;
        }
        throw new Error(detail);
      }
      const reply = replySchema.parse(data);
      if (requestRef.current !== request || scopeRef.current !== requestScope) return;
      setMessages([...history, { role: 'assistant', content: reply.answer }]);
    } catch (failure) {
      if (requestRef.current !== request || scopeRef.current !== requestScope) return;
      setMessages(messages); setQuestion(parsed.data);
      setError(failure instanceof Error ? failure.message : 'Não foi possível responder agora.');
    } finally {
      if (requestRef.current === request) setLoading(false);
    }
  };

  return <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent className="w-full sm:max-w-lg flex flex-col h-[100dvh] gap-0 p-0">
      <SheetHeader className="px-5 pt-5 pb-4 border-b border-border text-left shrink-0">
        <SheetTitle className="flex items-center gap-2"><CircleHelp className="h-5 w-5 text-primary" />Ajuda com IA</SheetTitle>
        <SheetDescription>{title}</SheetDescription>
      </SheetHeader>
      <div className="flex-1 overflow-y-auto min-h-0 px-5 py-5 space-y-5" aria-live="polite" aria-busy={loading}>
        {messages.length === 0 && <div className="space-y-3">
          <p className="font-medium">Qual é sua dúvida?</p>
          {helpSuggestions(currentView).map(text => <Button key={text} variant="outline" className="h-auto min-h-10 w-full justify-between text-left whitespace-normal gap-3 py-3" disabled={loading} onClick={() => ask(text)}>{text}<ArrowUpRight className="h-4 w-4 shrink-0" /></Button>)}
        </div>}
        {messages.map((message, index) => <div key={index} className={message.role === 'user' ? 'ml-6 rounded-lg bg-muted px-4 py-3' : 'space-y-2'}>
          <p className="text-xs font-medium text-muted-foreground mb-2">{message.role === 'user' ? 'Você' : 'Ajuda Tai Finance'}</p>
          <div className="prose prose-sm dark:prose-invert max-w-none break-words text-foreground">
            <ReactMarkdown urlTransform={url => url.startsWith('help:') ? url : ''} components={{ a: ({ href, children }) => {
              const destination = helpDestination(href, availableViews);
              const screen = screens.find(item => item.view === destination);
              return screen ? <Button variant="outline" size="sm" className="h-auto whitespace-normal my-1 gap-2 text-left" onClick={() => { onOpenChange(false); onNavigate(screen.view); }}>{children}<ArrowUpRight className="h-3 w-3 shrink-0" /></Button> : <span>{children}</span>;
            } }}>{message.content}</ReactMarkdown>
          </div>
        </div>)}
        {loading && <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />Consultando a ajuda…</div>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div ref={bottomRef} />
      </div>
      <form className="shrink-0 border-t border-border p-4 space-y-3" onSubmit={event => { event.preventDefault(); ask(); }}>
        <div className="flex items-end gap-2">
          <Textarea aria-label="Sua pergunta para a ajuda" placeholder="Digite sua dúvida…" value={question} maxLength={2000} onChange={event => setQuestion(event.target.value)} className="min-h-20 max-h-40 resize-none" />
          <Button type="submit" size="icon" aria-label="Enviar pergunta" title="Enviar pergunta" disabled={loading || !question.trim()} className="shrink-0"><ArrowUp className="h-4 w-4" /></Button>
        </div>
        <div className="flex justify-between items-center gap-3">
          <p className="text-xs text-muted-foreground">A IA pode errar. Confira antes de agir.</p>
          <Button type="button" variant="ghost" size="icon" title="Nova conversa" aria-label="Nova conversa" disabled={loading} onClick={() => { setMessages([]); setError(''); setQuestion(''); }}><RotateCcw className="h-4 w-4" /></Button>
        </div>
      </form>
    </SheetContent>
  </Sheet>;
}