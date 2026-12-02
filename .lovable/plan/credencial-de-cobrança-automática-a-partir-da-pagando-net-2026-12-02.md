# Credencial de cobrança automática a partir da Pagando.net

## O que foi encontrado
- A mensagem vem da função de cobranças (emitir, sincronizar, cancelar, documento). Ela só procura a credencial em dois lugares: a credencial cadastrada manualmente no ADM, ou o estabelecimento próprio da empresa.
- Se a geração automática do token na Pagando.net falha, o erro é escondido e a tela mostra "solicite ao administrador".
- Ela ignora o vínculo da empresa com a Pagando.net (o mesmo usado no extrato, dashboard, maquininhas e taxas).
- Situação atual: Daniel Rebouço e Pagando Meios de Pagamento têm vínculo, mas nenhuma credencial salva. MGM Consult e NEXUS Cred têm vínculo, mas nenhum estabelecimento próprio. Por isso a busca falha.

## O que será feito
1. A busca da credencial passa a usar a mesma ordem das outras telas: credencial manual → token já salvo → vínculo da empresa com a Pagando.net → estabelecimento próprio. Na falta de um token, ele é criado na hora na Pagando.net e guardado para as próximas vezes.
2. Se a Pagando.net recusar a criação do token, a tela mostra o motivo real em vez de pedir cadastro manual.
3. Ao abrir Cobranças Emitidas, a tela não mostra mais erro quando não há credencial: continua listando as cobranças salvas e mostra um aviso discreto. O erro só aparece ao emitir.
4. Teste com as empresas reais Daniel Rebouço e Rone Filho: abrir a tela, sincronizar e checar que o token foi gerado e salvo.

## Detalhes técnicos
- `_shared/nectaSeller.ts` → `companyCredentials`: depois de `necta_company_credentials`, usa `resolveCompanySellerId`. Procura em `necta_seller_credentials` por `necta_seller_id`. Se não encontrar, chama `provisionSellerCredentials` (cria o estabelecimento próprio mínimo quando ele não existir, por causa do `onConflict` em `establishment_id`). Expõe o erro de provisionamento em vez do `catch → null`.
- `necta-sale`: `sync_open` sem credencial devolve `{ ok, warning, code: 'missing_company_credentials' }` com status 200. As ações `issue`, `void` e `document` devolvem o motivo real.
- `NectaChargesPage.tsx`: trata `warning` como aviso, não como toast de erro.
- Deploy de `necta-sale` e `necta-api`, já que as duas usam o mesmo helper. Regra registrada em AGENTS.md.
