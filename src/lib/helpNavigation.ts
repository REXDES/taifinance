/** AI text may never introduce a destination outside the current authorized catalog. */
export function helpDestination(href: string | undefined, availableViews: readonly string[]) {
  if (!href?.startsWith('help:')) return null;
  const view = href.slice(5);
  return availableViews.includes(view) ? view : null;
}

export function helpSuggestions(view: string) {
  if (view === 'statement-import') return ['Como conciliar sem duplicar lançamentos?', 'Como editar a descrição e criar uma subcategoria?'];
  if (view === 'statement') return ['Como consultar a composição de um repasse?', 'Qual a diferença entre saldo e recebíveis?'];
  if (view.startsWith('payments-')) return ['Como emitir uma nova cobrança?', 'Onde vejo minhas taxas e maquininhas?'];
  if (view.startsWith('admin-') || view === 'company-settings') return ['Como ativar um módulo para a empresa?', 'Como configurar os acessos de um usuário?'];
  return ['Como registrar uma receita ou despesa?', 'Onde consulto contas a pagar e receber?'];
}