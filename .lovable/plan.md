# Liquidações passadas no Calendário Financeiro

## Objetivo
Mostrar no Calendário Financeiro, nos dias passados (até hoje), o que a Pagando.net de fato liquidou, ao lado das contas já pagas/recebidas no TAI Finance. Os dias futuros continuam com a agenda prevista.

## O que o usuário verá
- Dias passados com chip "Pagando.net · Liquidado" (cor diferente da agenda prevista), com o valor que entrou na conta digital: lote de vendas líquidas e repasse ao domicílio bancário.
- Contas locais já baixadas (pagas/recebidas) aparecendo nos dias em que foram realizadas, marcadas como "Realizado".
- Totais do dia separados em "Previsto" e "Realizado", para não misturar.
- "Ver agenda" em dia passado abre a mesma janela de composição do lote, com as vendas daquele lote (a mesma usada em Vendas & Recebimentos → Consolidado diário).
- O aviso "somente a agenda futura" sai; meses passados passam a mostrar o histórico.

## Regras
- Histórico vem ao vivo do extrato Pagando.net, sem gravar cópia no TAI Finance.
- Só aparece como liquidado o que o extrato registra; nada é deduzido.
- Linhas informativas (saldo disponível, acumulado) continuam fora.
- Respeita empresa selecionada e permissões atuais.

## Detalhes técnicos
- `PayablesReceivablesCalendarPage.tsx`: nova query `necta-api` `banking_statement` para a parte do mês até hoje (chave por empresa + período), reaproveitando o saneamento e a classificação de lotes já existentes.
- `src/lib/financialCalendar.ts`: `calendarHistoryPeriod` (recorta até hoje) e `calendarSettledDays` (agrupa créditos de lote/repasse por dia em centavos); `calendarReceivableCents` passa a separar previsto e realizado.
- Itens locais com status pago/recebido incluídos pela data de realização.
- Dia passado com lote abre `NectaBatchSalesDrawer` no modo lote (ação `banking_statement_batch_sales`).
- Testes em `scripts/test-financial-calendar.mts` para recorte de período e agrupamento por dia.
- Regra nova no AGENTS.md substituindo "historical provider dates stay unavailable".
