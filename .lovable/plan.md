# Pagando.net (Necta) espelhada ao vivo, com classificação sob demanda

## Ideia
Os dados da Pagando.net (vendas, cobranças, saldos, liquidações) são lidos da Necta na hora em que o usuário abre a tela, de qualquer época e de qualquer origem (portal, maquininha ou Tai Finance). O Tai Finance grava algo só quando o usuário classifica um item (categoria, subcategoria, tag, observação, conciliação), usando o ID da Necta como chave de correspondência. Na exibição, o app junta as duas coisas.

```text
Tela  ──► função de consulta ──► API Necta (vendas / liquidações / saldo)
  │                                   │
  └──► classificações Tai (por ID Necta) ──► junção na tela
Usuário classifica ──► grava 1 registro (id_necta + categoria/tag)
```

## Viabilidade
Viável. A integração já tem um canal genérico de consulta à Necta e já consulta vendas por ID e a lista de liquidações. Falta confirmar, como primeiro passo, quais listagens a API aceita com filtro de período e paginação (vendas, liquidações e, se existir, saldo/extrato) e com qual token (o de cada seller).

## Problemas e riscos
1. **Saldo e extrato bancário:** se a Necta não tiver uma rota de saldo ou extrato, o saldo será calculado somando liquidações, e pode divergir do saldo real do app Pagando.net (tarifas, saques, ajustes). É o ponto mais crítico, e é verificado primeiro.
2. **Relatórios e Balancete:** hoje eles somam lançamentos do banco do Tai. Sem gravar os dados, o fluxo de caixa, o DRE e o balancete com dados Necta exigem uma consulta ao vivo a cada relatório. Isso fica lento em períodos longos e depende da Necta estar no ar.
3. **Desempenho e limites:** listar meses de vendas a cada abertura gera muitas chamadas. Mitigação: paginação, filtro por período e um cache curto (minutos) na função, sem virar cópia permanente.
4. **Indisponibilidade da Necta:** se a API cair, a tela fica sem dados. Mostraremos um aviso claro e manteremos visíveis as classificações já feitas.
5. **Fluxos que já gravam hoje:** emissão de cobrança, antecipação, split e webhooks usam o registro local da venda para controle (idempotência, vínculo com contas a receber). Esses registros continuam, porque são operacionais, mas a tela de consulta deixa de depender deles.
6. **Conta Necta espelho atual:** o saldo dela é gerado a partir das vendas do Tai. Ela passa a mostrar o saldo vindo da Necta.

## Etapas
1. Verificar na API Necta as listagens disponíveis (vendas, liquidações, saldo/extrato), com filtros e paginação, usando o token da empresa do Daniel Rebouço.
2. Criar a consulta ao vivo: período, status, tipo, paginação, por empresa/seller, com cache curto.
3. Criar a tabela de classificações por ID Necta (empresa, id da venda/liquidação, categoria, subcategoria, tags, descrição, status de conciliação).
4. Nova tela "Movimentações Pagando.net": lista ao vivo + classificações aplicadas na hora; ao classificar, grava só a classificação.
5. Conta Necta: saldo exibido vindo da Necta (ou somado das liquidações, se não houver rota).
6. Relatórios: incluir itens Necta classificados via consulta ao vivo do período (fase 2, após medir desempenho).

## Detalhes técnicos
- Nova ação em `necta-api` (ex.: `list_movements`) com validação de acesso à empresa, usando `necta_seller_credentials`.
- Tabela `necta_classifications` (company_id, necta_ref_type, necta_ref_id único por empresa, category_id, subcategory_id, description, reconciled_at), tags em tabela de ligação; RLS por `has_company_access`.
- Junção no cliente por `necta_ref_id`; `necta_sales` permanece só para operações emitidas pelo Tai.
- Registrar no AGENTS.md a regra: dados Necta são lidos ao vivo, o Tai só persiste classificações.

## Ideias opcionais
- Cache persistente de leitura (opcional) caso os relatórios fiquem lentos demais.
