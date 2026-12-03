# Unificar módulo Pagando.net + chaves de API por empresa

## O que muda para o usuário

Em **Configurações da Empresa → Módulos**, os dois cartões atuais ("Pagando.net" e "Conta Pagando.net espelhada") viram um único cartão **Pagando.net**:

```text
┌ Pagando.net ─────────────────────────────── [ligado] ┐
│ Meios de pagamento, cobranças, vendas, extrato e    │
│ a Conta Pagando.net na gestão financeira.           │
│                                                      │
│ Chaves de API (opcional)                             │
│  Client Secret  [••••••••••••]                      │
│  Secret Key     [••••••••••••]                      │
│  Status: ✓ Validada em 03/12/2026  | [Remover]      │
│  Sem chaves, o app tenta usar o vínculo automático. │
└──────────────────────────────────────────────────────┘
```

- Ligar o módulo ativa automaticamente a conta espelhada na gestão financeira (cria a conta se ainda não existir). Desligar oculta menus e a conta, sem apagar nenhum dado.
- Os campos de chave só aparecem com o módulo ligado e são opcionais.
- Ao salvar, as chaves são validadas na Pagando.net; se forem recusadas, aparece a mensagem clara e nada é gravado.
- As chaves gravadas nunca voltam para a tela: só aparece "Configurada / validada em". Para trocar, basta digitar novas.
- Empresas que hoje têm um módulo ligado e o outro não passam a ter os dois iguais ao módulo principal (Pagando.net).

## Detalhes técnicos

1. **Migração**: `UPDATE companies SET necta_mirror_enabled = payments_module_enabled` e trigger `BEFORE INSERT/UPDATE` que mantém `necta_mirror_enabled = payments_module_enabled` (coluna mantida por compatibilidade, comentada como derivada). Ao ligar, chamar `ensure_necta_mirror_account`.
2. **CompanySettingsDialog.tsx**: remover o cartão espelhado e o estado `nectaMirrorEnabled` do salvamento; adicionar bloco de credenciais no cartão Pagando.net, lendo apenas `companies.necta_credentials_at`.
3. **Salvar chaves**: reutilizar a ação existente `set_company_credentials` em `necta-api` (já valida acesso e testa na Pagando.net). Adicionar ação `clear_company_credentials` (apaga linha em `necta_company_credentials` e zera `necta_credentials_at`). Chaves salvas no clique de Salvar, após o update da empresa.
4. `useCompanyNectaMirrorFlag` passa a refletir `payments_module_enabled` (mesmo resultado via trigger, sem quebrar telas).
5. A aba "Credenciais de cobrança" do ADM continua funcionando, usando a mesma tabela.
6. Atualizar AGENTS.md (módulo único) e testar no navegador: ligar/desligar, salvar chave inválida (erro), sem chave (fluxo automático segue).
