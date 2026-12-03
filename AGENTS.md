# AGENTS

- Public biometry status is fetched through the token-validated analysis endpoint, never anonymous table/storage reads; statement receipts use company-folder RLS so authorized colleagues retain shared access.

- AI help is guidance-only: reuse the global search catalog for current authorized shortcuts, authenticate company-scoped requests with the caller's RLS-backed client, keep conversations in memory and reset on company/mode changes so help cannot execute operations or carry context across companies.

- Company finance-module availability uses the shared financeNavigation predicate across menus, search and content; preserve provider statements and shared registries for other enabled modules, while quick entry always belongs to finance. Module selection changes are supervisor-only and never delete financial data.
- FinanceHome mounts financial analytics only when finance is enabled; shortcut ranking filters the shared authorized screen catalog before ranking company/user usage so disabled modules never reappear through shortcuts. The calendar reuses its existing permission in both finance and payment menus.

- Render provider account labels through AccountName and resolve statement account names from module branding, not legacy stored names; this keeps the configured name and icon consistent without mutating financial records.

- Payment navigation shortcuts reuse existing views and permission keys; activity tabs gate their original permissions and consolidated statements select only the provider mirror account, preserving company isolation and avoiding duplicate registries.
- Establishment UI access uses the shared supervisor/admin-mode predicate in navigation and content; backend authorization remains independent because hiding a menu is not an authorization boundary.

- Statement balance suggestions use the pure `statementBalanceMatch` helper and exact cents to select only a verified chronological remainder; never auto-post entries; lines flagged as possible duplicates are treated as already in the account balance (linked, not posted) unless the verified balance chain proves they are missing.

- Anticipation settlement is centralized in `supabase/functions/_shared/anticipation.ts`, triggered after payment by `necta-webhook` and idempotent by assignment request ID; use the assignment's financier company so administrator configuration remains authoritative and the cedent does not perform a manual onward transfer.
- Proposal WhatsApp sends must validate company access and the qualification recipient, persist provider results, and distinguish API acceptance from delivery because send responses do not prove arrival.
- Anticipation disbursement offers four methods (Pagando.net transfer, cedent-issued PIX/boleto charge against the financier, or manual "cobrança própria" with proof) so financiers without a homologated Necta account can still pay; charges are idempotent per assignment via `disbursement_sale_id`.
- Public identity capture starts camera streams after the video mounts and keeps native camera/gallery inputs accessible on permission failure so mobile users can complete verification.
- Finance tag catalog mutations publish company-scoped updates to all mounted picker hooks so newly created tags are immediately reusable.
- TagPicker uses the Fast Refresh reset directive so live changes to its nested catalog hook cannot reuse an incompatible React hook queue.
- Statement line refreshes reject stale import callbacks; upload results replace only the active import's lines so async suggestions cannot empty an open reconciliation.
- Reconciliation edits reuse the persisted suggested description and create categories inline through the existing catalog hook so the bank history is preserved and selectors refresh without navigation.
- Protected workspaces remain mounted during session recovery when a user is still present so long-running imports are not interrupted.
- Pagando.net (Necta) movements and balances are queried live via `necta-api` (`list_movements`) with short in-memory caching; Tai Finance only persists user-applied classifications (`necta_classifications`) keyed by `(company_id, necta_ref_type, necta_ref_id)`.
- Pagando.net composition and agenda remain subviews of the statement permission; server reads revalidate company/seller ownership, preserve unknown installment/balance values, and prove a repasse only with a direct provider reference plus an exact-cent total because date/amount matches and paid sales do not prove bank settlement.
- The receivables agenda uses only the read-only anticipation simulation and labels its discounted net separately from the scheduled gross because simulation fees are not ordinary settlement fees.
- Financial calendar merges local pending and paid items with company-keyed live provider future agenda dates (scheduled gross cents) and past `banking_statement` settlements (sales batches and bank transfers), keeping planned and realized totals separate.
- Calendar provider-day details reuse the batch sales drawer and filter installments by provider date or explicitly estimated D+30 weekday projections; provider orders override estimates and projected amounts remain separate from the official daily agenda because estimates never prove settlement.
- Statement tag selectors persist Pagando.net tags through the statement classification ID and load/filter those links separately from local transaction tags, preserving existing classification fields.
- Linking a company to a Pagando.net seller hydrates bank account details, sets `companies.necta_seller_id`, and auto-provisions seller API credentials; POS terminals, fee plans, and banking profile load live via `necta-api` (`list_pos`, `list_fee_plans`, `banking_profile`) so linked companies work without manual re-entry.
- `companyCredentials` resolves manual credentials, cached `necta_seller_credentials` by `resolveCompanySellerId`, or auto-provisions via Pagando.net `/api-tokens` (creating a minimal own establishment profile if needed) and surfaces provisioning errors instead of swallowing them; `necta-sale` `sync_open` returns a non-fatal warning when credentials are unavailable.
- Pagando.net payments and its mirrored financial account are a single company module (`payments_module_enabled` keeps `necta_mirror_enabled` synchronized via database trigger and provisions the mirror account); optional per-company API credentials are managed inline in Company Settings through `necta-api` (`set_company_credentials`/`clear_company_credentials`) and never returned to the client.
