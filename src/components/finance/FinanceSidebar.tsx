import { ModuleBrandMark } from '@/components/ModuleBrandMark';
import { Puzzle } from 'lucide-react';
import { useState } from 'react';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';
import { APP_VERSION } from '@/lib/appVersion';
import {
  ChevronDown,
  ChevronRight,
  Home,
  Wallet,
  ArrowUpDown,
  ArrowRightLeft,
  BarChart3,
  FileText,
  Tags,
  PanelLeftClose,
  PanelLeft,
  Building2,
  Plus,
  Settings,
  Users,
  UserPlus,
  FolderCog,
  Receipt,
  ClipboardList,
  PieChart,
  Activity,
  FileSearch,
  CreditCard,
  Calendar,
  TrendingUp,
  Zap,
  Landmark,
  Shield,
  ShieldCheck,
  LayoutDashboard,
  Wrench,
  Truck,
  HardHat,
  ClipboardCheck,
  Hammer,
  Briefcase,
  Split,
  Barcode,
  ArrowLeftRight,
  Moon,
  Sun,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { FinanceView } from '@/pages/Finance';
import { usePermissions } from '@/hooks/usePermissions';
import { FINANCE_VIEW_PERMISSION_KEY } from '@/lib/permissions';
import { canOpenEstablishments, isFinanceViewAvailable } from '@/lib/financeNavigation';

interface Company {
  id: string;
  name: string;
  color: string;
}

interface FinanceSidebarProps {
  companies: Company[];
  selectedCompanyId: string | null;
  onSelectCompany: (id: string) => void;
  currentView: FinanceView;
  onChangeView: (view: FinanceView) => void;
  isSupervisor?: boolean;
  isGerente?: boolean;
  accessMode?: 'admin' | 'normal';
  canCreateCompany?: boolean;
  companyLimit?: number | null;
  companiesCreated?: number;
  canInvite?: boolean;
  invitationLimit?: number | null;
  invitationsCreated?: number;
  onCreateCompany?: () => void;
  onManageCompanies?: () => void;
  onOpenUsers?: () => void;
  onOpenInvitations?: () => void;
  onOpenCompanySettings?: () => void;
  financeEnabled?: boolean;
  machinesEnabled?: boolean;
  creditEnabled?: boolean;
  isFinancier?: boolean;
  anticipationEnabled?: boolean;
  bankDigitalEnabled?: boolean;
  paymentsEnabled?: boolean;
}

import {
  type MenuItem,
  mainMenuItems,
  bankDigitalMenuItem,
  transacoesMenuItems,
  relatoriosMainItems,
  movimentacoesMenuItems,
  pagarReceberMenuItems,
  allRelatoriosItems,
  cadastrosMenuItems,
  machinesTopMenuItems,
  machinesGestaoMenuItems,
  machinesCadastrosMenuItems,
  machinesMenuItems,
  creditMenuItems,
  creditAdminMenuItems,
  paymentsMenuItems,
  paymentsRegistryMenuItems,
  paymentsTransferMenuItems,
  manualTransferMenuItem,
  paymentsAdminMenuItems,
} from '@/components/finance/financeMenuItems';



export function FinanceSidebar({
  companies,
  selectedCompanyId,
  onSelectCompany,
  currentView,
  onChangeView,
  isSupervisor = false,
  isGerente = false,
  accessMode = 'normal',
  canCreateCompany = false,
  companyLimit,
  companiesCreated = 0,
  canInvite = false,
  invitationLimit,
  invitationsCreated = 0,
  onCreateCompany,
  onManageCompanies,
  onOpenUsers,
  onOpenInvitations,
  onOpenCompanySettings,
  financeEnabled = true,
  machinesEnabled = false,
  creditEnabled = false,
  isFinancier = false,
  anticipationEnabled = false,
  bankDigitalEnabled = false,
  paymentsEnabled = false,
}: FinanceSidebarProps) {
  const [collapsed, setCollapsed] = useState(true);
  const selectedCompany = companies.find(c => c.id === selectedCompanyId);
  const isAdminMode = accessMode === 'admin';
  const { can } = usePermissions();
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme !== 'light';

  // Filter helper: hide sidebar items whose permission key is denied for this role.
  // Supervisor and unknown views always pass (unmapped views default to allowed).
  const filterAllowed = (items: MenuItem[]) =>
    items.filter(i => isFinanceViewAvailable(i.view, { financeEnabled, paymentsEnabled, machinesEnabled })).filter(i => i.view !== 'payments-establishments' || canOpenEstablishments(isSupervisor, accessMode)).filter(i => {
          if (isAdminMode || isSupervisor) return true;
           const key = FINANCE_VIEW_PERMISSION_KEY[i.view];
           return !!key && can(key);
        });

  // "Financiador" só existe quando a empresa está definida como financiadora.
  const creditAdminItems = creditAdminMenuItems.filter(i => i.view !== 'credit-financier' || isFinancier);


  // Accordion state for top-level groups in normal mode (only one open at a time)
  type TopGroup = 'gestao' | 'machines' | 'credit' | 'payments';
  type SubGroup = 'transacoes' | 'relatorios' | 'cadastros';
  const isInGestao =
    transacoesMenuItems.some(i => currentView === i.view) ||
    allRelatoriosItems.some(i => currentView === i.view) ||
    cadastrosMenuItems.some(i => currentView === i.view);
  const initialOpenGroup: TopGroup | null =
    isInGestao ? 'gestao'
    : machinesMenuItems.some(i => currentView === i.view) ? 'machines'
    : creditMenuItems.some(i => currentView === i.view) ? 'credit'
    : [...paymentsMenuItems, ...paymentsAdminMenuItems].some(i => currentView === i.view) ? 'payments'
    : null;
  const initialOpenSub: SubGroup | null =
    transacoesMenuItems.some(i => currentView === i.view) ? 'transacoes'
    : allRelatoriosItems.some(i => currentView === i.view) ? 'relatorios'
    : cadastrosMenuItems.some(i => currentView === i.view) ? 'cadastros'
    : null;
  const [openGroup, setOpenGroup] = useState<TopGroup | null>(initialOpenGroup);
  const [openSubGroup, setOpenSubGroup] = useState<SubGroup | null>(initialOpenSub);
  const setGroup = (g: TopGroup) => (open: boolean) => setOpenGroup(open ? g : null);
  const setSubGroup = (g: SubGroup) => (open: boolean) => setOpenSubGroup(open ? g : null);

  // Ao clicar em qualquer item de menu, recolhe todos os grupos expandidos.
  const handleNavigate = (view: FinanceView) => {
    setOpenGroup(null);
    setOpenSubGroup(null);
    onChangeView(view);
  };

  const renderMenuItem = (item: MenuItem) => (
    collapsed ? (
      <Tooltip key={item.view}>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={item.label}
            className={cn("w-full", currentView === item.view && "bg-accent")}
            onClick={() => handleNavigate(item.view)}
          >
            {item.icon}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="right">{item.label}</TooltipContent>
      </Tooltip>
    ) : (
      <Button
        key={item.view}
        variant="ghost"
        className={cn(
          "w-full justify-start gap-2 text-foreground hover:bg-accent whitespace-normal h-auto min-h-9 text-left",
          currentView === item.view && "bg-accent"
        )}
        onClick={() => handleNavigate(item.view)}
      >
        {item.icon}
        {item.label}
      </Button>
    )
  );

  return (
    <TooltipProvider delayDuration={0}>
      <aside className={cn(
        "h-full bg-card border-r border-border flex flex-col transition-all duration-300",
        collapsed ? "w-14" : "w-64",
        isAdminMode && "border-r-primary/30"
      )}>
        {/* Logo */}
        <div className={cn("p-4 border-b border-border", collapsed && "px-2", isAdminMode && "bg-primary/5")}>
          <div className={cn(
            "flex",
            collapsed ? "flex-col items-center gap-2" : "items-center justify-between"
          )}>
            <div className="flex items-center gap-2">
              <div className={cn(
                "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0",
                isAdminMode ? "bg-primary" : "bg-primary"
              )}>
                {isAdminMode ? (
                  <Shield className="w-4 h-4 text-primary-foreground" />
                ) : (
                  <span className="text-primary-foreground font-bold text-sm">TAI</span>
                )}
              </div>
              {!collapsed && (
                <div className="flex flex-col">
                  <span className="font-semibold text-foreground leading-tight">Tai Finance</span>
                  {isAdminMode && (
                    <span className="text-[10px] uppercase tracking-wider text-primary font-semibold">Admin</span>
                  )}
                </div>
              )}
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-6 h-6"
                  aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
                  onClick={() => setCollapsed(!collapsed)}
                >
                  {collapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">{collapsed ? 'Expandir menu' : 'Recolher menu'}</TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Company Selector — escondido em admin mode (admin trabalha global; seleção via dialog) */}
        {!isAdminMode && !collapsed && companies.length > 0 && (
          <div className="p-2 border-b border-border">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 px-2 py-2 rounded-md bg-accent/50 w-full hover:bg-accent transition-colors">
                  <div
                    className="w-6 h-6 rounded flex items-center justify-center text-xs font-bold text-primary-foreground flex-shrink-0"
                    style={{ backgroundColor: selectedCompany ? `hsl(${selectedCompany.color})` : 'hsl(var(--muted))' }}
                  >
                    {selectedCompany?.name.charAt(0) || '?'}
                  </div>
                  <span className="text-sm font-medium text-foreground flex-1 truncate text-left">
                    {selectedCompany?.name || 'Selecione uma empresa'}
                  </span>
                  <ChevronDown className="w-4 h-4 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                {companies.map((company) => (
                  <DropdownMenuItem key={company.id} onClick={() => onSelectCompany(company.id)}>
                    <div
                      className="w-4 h-4 rounded mr-2"
                      style={{ backgroundColor: `hsl(${company.color})` }}
                    />
                    {company.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}

        {!isAdminMode && collapsed && selectedCompany && (
          <div className="p-2 border-b border-border">
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="w-full flex items-center justify-center p-2 rounded-md hover:bg-accent">
                  <div
                    className="w-6 h-6 rounded flex items-center justify-center text-xs font-bold text-primary-foreground"
                    style={{ backgroundColor: `hsl(${selectedCompany.color})` }}
                  >
                    {selectedCompany.name.charAt(0)}
                  </div>
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">{selectedCompany.name}</TooltipContent>
            </Tooltip>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-2">
          <div className="space-y-1">
            {isAdminMode ? (
              /* ============== ADMIN MODE MENU ============== */
              <>
                {renderMenuItem({ view: 'admin-dashboard', label: 'Dashboard Admin', icon: <LayoutDashboard className="w-4 h-4" /> })}
                {renderMenuItem({ view: 'admin-users', label: 'Usuários', icon: <Users className="w-4 h-4" /> })}
                {renderMenuItem({ view: 'admin-roles', label: 'Cargos & Permissões', icon: <ShieldCheck className="w-4 h-4" /> })}
                {renderMenuItem({ view: 'admin-modules', label: 'Configuração de Módulos', icon: <Puzzle className="w-4 h-4" /> })}
                {bankDigitalEnabled && renderMenuItem({ view: 'bank-digital', label: 'Banco Digital (config)', icon: <Landmark className="w-4 h-4" /> })}
                {renderMenuItem({ view: 'credit-admin', label: 'Gestão de Crédito (config)', icon: <CreditCard className="w-4 h-4" /> })}

                {collapsed ? (
                  filterAllowed(paymentsAdminMenuItems).map(renderMenuItem)
                ) : (
                  <Collapsible open={openGroup === 'payments'} onOpenChange={setGroup('payments')}>
                    <CollapsibleTrigger asChild>
                      <Button variant="ghost" className="w-full justify-between text-foreground hover:bg-accent">
                        <span className="flex items-center gap-2">
                          <ModuleBrandMark module="payments" fallbackIcon={<CreditCard className="w-4 h-4" />} />
                        </span>
                        <ChevronRight className="w-4 h-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="pl-4 space-y-1 mt-1">
                      {filterAllowed(paymentsAdminMenuItems).map(renderMenuItem)}
                    </CollapsibleContent>
                  </Collapsible>
                )}

                {!collapsed && (

                  <div className="pt-2 pb-1 px-2">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                      Gestão da Plataforma
                    </span>
                  </div>
                )}

                {/* Configurações da Empresa */}
                {selectedCompanyId && onOpenCompanySettings && (
                  collapsed ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="w-full" onClick={onOpenCompanySettings}>
                          <Settings className="w-4 h-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="right">Configurações da Empresa</TooltipContent>
                    </Tooltip>
                  ) : (
                    <Button
                      variant="ghost"
                      className="w-full justify-start gap-2 text-foreground hover:bg-accent"
                      onClick={onOpenCompanySettings}
                    >
                      <Settings className="w-4 h-4" />
                      Configurações da Empresa
                    </Button>
                  )
                )}

                {/* "Gerenciar Empresas" removido — era duplicata de "Configurações da Empresa".
                    Use o seletor de empresa no topo do sidebar para escolher qual empresa configurar. */}

                {/* Nova Empresa */}
                {canCreateCompany && onCreateCompany && (
                  collapsed ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="w-full" onClick={onCreateCompany}>
                          <Plus className="w-4 h-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="right">Nova Empresa</TooltipContent>
                    </Tooltip>
                  ) : (
                    <Button
                      variant="ghost"
                      className="w-full justify-start gap-2 text-foreground hover:bg-accent"
                      onClick={onCreateCompany}
                    >
                      <Plus className="w-4 h-4" />
                      Nova Empresa
                      {isGerente && companyLimit !== null && (
                        <Badge variant="secondary" className="ml-auto text-xs">
                          {companiesCreated}/{companyLimit}
                        </Badge>
                      )}
                    </Button>
                  )
                )}

                {/* "Usuários" (dialog por empresa) removido — use o menu "Usuários" global acima. */}


                {/* Convites */}
                {canInvite && onOpenInvitations && (
                  collapsed ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="w-full" onClick={onOpenInvitations}>
                          <UserPlus className="w-4 h-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="right">Convites</TooltipContent>
                    </Tooltip>
                  ) : (
                    <Button
                      variant="ghost"
                      className="w-full justify-start gap-2 text-foreground hover:bg-accent"
                      onClick={onOpenInvitations}
                    >
                      <UserPlus className="w-4 h-4" />
                      Convites
                      {isGerente && invitationLimit !== null && (
                        <Badge variant="secondary" className="ml-auto text-xs">
                          {invitationsCreated}/{invitationLimit}
                        </Badge>
                      )}
                    </Button>
                  )
                )}

                {/* Logs de Auditoria */}
                {isSupervisor && renderMenuItem({ view: 'audit-logs', label: 'Logs de Auditoria', icon: <FileSearch className="w-4 h-4" /> })}
              </>
            ) : (
              /* ============== NORMAL MODE MENU ============== */
              <>
                {filterAllowed(mainMenuItems).map(renderMenuItem)}
                {bankDigitalEnabled && can('finance.bank_digital') && renderMenuItem(bankDigitalMenuItem)}

                {/* Gestão Financeira (engloba Transações, Relatórios, Cadastros) */}
                {financeEnabled && (collapsed ? (
                  <>
                    {filterAllowed(paymentsEnabled ? transacoesMenuItems.map(i => i.view === 'transfers' ? manualTransferMenuItem : i) : transacoesMenuItems).map(renderMenuItem)}
                    {filterAllowed(allRelatoriosItems).map(renderMenuItem)}
                    {filterAllowed(cadastrosMenuItems).map(renderMenuItem)}
                  </>
                ) : (
                  <Collapsible open={openGroup === 'gestao'} onOpenChange={setGroup('gestao')}>
                    <CollapsibleTrigger asChild>
                      <Button variant="ghost" className="w-full justify-between text-foreground hover:bg-accent">
                        <span className="flex items-center gap-2">
                          <ModuleBrandMark module="finance" fallbackIcon={<Briefcase className="w-4 h-4" />} />
                        </span>
                        <ChevronRight className="w-4 h-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="pl-4 space-y-1 mt-1">
                      {/* Transações */}
                      <Collapsible open={openSubGroup === 'transacoes'} onOpenChange={setSubGroup('transacoes')}>
                        <CollapsibleTrigger asChild>
                          <Button variant="ghost" className="w-full justify-between text-foreground hover:bg-accent">
                            <span className="flex items-center gap-2">
                              <Receipt className="w-4 h-4" />
                              Movimentos
                            </span>
                            <ChevronRight className="w-4 h-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                          </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="pl-4 space-y-1 mt-1">
                          {filterAllowed(transacoesMenuItems.filter(i => !paymentsEnabled || i.view !== 'transfers')).map(renderMenuItem)}
                          {paymentsEnabled && filterAllowed([manualTransferMenuItem, ...paymentsTransferMenuItems]).length > 0 && (
                            <Collapsible>
                              <CollapsibleTrigger asChild>
                                <Button variant="ghost" className="w-full justify-between text-foreground">
                                  Transferências <ChevronRight className="h-4 w-4" />
                                </Button>
                              </CollapsibleTrigger>
                              <CollapsibleContent className="pl-3 space-y-1">
                                {filterAllowed([manualTransferMenuItem]).map(renderMenuItem)}
                                {filterAllowed(paymentsTransferMenuItems).length > 0 && <Collapsible>
                                  <CollapsibleTrigger asChild><Button variant="ghost" className="w-full justify-between whitespace-normal h-auto min-h-9 text-left">Transferências Pagando.net <ChevronRight className="h-4 w-4 shrink-0" /></Button></CollapsibleTrigger>
                                  <CollapsibleContent className="pl-2">{filterAllowed(paymentsTransferMenuItems).map(renderMenuItem)}</CollapsibleContent>
                                </Collapsible>}
                              </CollapsibleContent>
                            </Collapsible>
                          )}
                        </CollapsibleContent>
                      </Collapsible>

                      {/* Relatórios */}
                      <Collapsible open={openSubGroup === 'relatorios'} onOpenChange={setSubGroup('relatorios')}>
                        <CollapsibleTrigger asChild>
                          <Button variant="ghost" className="w-full justify-between text-foreground hover:bg-accent">
                            <span className="flex items-center gap-2">
                              <ClipboardList className="w-4 h-4" />
                              Relatórios
                            </span>
                            <ChevronRight className="w-4 h-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                          </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="pl-4 space-y-1 mt-1">
                          {filterAllowed(relatoriosMainItems).map(renderMenuItem)}

                          <Collapsible defaultOpen={movimentacoesMenuItems.some(item => currentView === item.view)}>
                            <CollapsibleTrigger asChild>
                              <Button variant="ghost" className="w-full justify-between text-foreground hover:bg-accent">
                                <span className="flex items-center gap-2">
                                  <Activity className="w-4 h-4" />
                                  Demonstrativos
                                </span>
                                <ChevronRight className="w-4 h-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                              </Button>
                            </CollapsibleTrigger>
                            <CollapsibleContent className="pl-4 space-y-1 mt-1">
                              {filterAllowed(movimentacoesMenuItems).map(renderMenuItem)}
                            </CollapsibleContent>
                          </Collapsible>

                          <Collapsible defaultOpen={pagarReceberMenuItems.some(item => currentView === item.view)}>
                            <CollapsibleTrigger asChild>
                              <Button variant="ghost" className="w-full justify-between text-foreground hover:bg-accent">
                                <span className="flex items-center gap-2">
                                  <CreditCard className="w-4 h-4" />
                                  Pagar/Receber
                                </span>
                                <ChevronRight className="w-4 h-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                              </Button>
                            </CollapsibleTrigger>
                            <CollapsibleContent className="pl-4 space-y-1 mt-1">
                              {filterAllowed(pagarReceberMenuItems).map(renderMenuItem)}
                            </CollapsibleContent>
                          </Collapsible>
                        </CollapsibleContent>
                      </Collapsible>

                      {/* Cadastros */}
                      <Collapsible open={openSubGroup === 'cadastros'} onOpenChange={setSubGroup('cadastros')}>
                        <CollapsibleTrigger asChild>
                          <Button variant="ghost" className="w-full justify-between text-foreground hover:bg-accent">
                            <span className="flex items-center gap-2">
                              <FolderCog className="w-4 h-4" />
                              Cadastros
                            </span>
                            <ChevronRight className="w-4 h-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                          </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="pl-4 space-y-1 mt-1">
                          {filterAllowed(cadastrosMenuItems).map(renderMenuItem)}
                        </CollapsibleContent>
                      </Collapsible>
                    </CollapsibleContent>
                  </Collapsible>
                ))}

                {/* Máquinas & Locação (módulo opcional por empresa) */}
                {machinesEnabled && (
                  collapsed ? (
                    filterAllowed(machinesMenuItems).map(renderMenuItem)
                  ) : (
                    <Collapsible open={openGroup === 'machines'} onOpenChange={setGroup('machines')}>
                      <CollapsibleTrigger asChild>
                        <Button variant="ghost" className="w-full justify-between text-foreground hover:bg-accent">
                          <span className="flex items-center gap-2">
                            <ModuleBrandMark module="machines" fallbackIcon={<Truck className="w-4 h-4" />} />
                          </span>
                          <ChevronRight className="w-4 h-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                        </Button>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="pl-4 space-y-1 mt-1">
                        {filterAllowed(machinesTopMenuItems).map(renderMenuItem)}

                        <Collapsible defaultOpen={machinesGestaoMenuItems.some(i => currentView === i.view)}>
                          <CollapsibleTrigger asChild>
                            <Button variant="ghost" className="w-full justify-between text-foreground hover:bg-accent">
                              <span className="flex items-center gap-2">
                                <Briefcase className="w-4 h-4" />
                                Gestão
                              </span>
                              <ChevronRight className="w-4 h-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                            </Button>
                          </CollapsibleTrigger>
                          <CollapsibleContent className="pl-4 space-y-1 mt-1">
                            {filterAllowed(machinesGestaoMenuItems).map(renderMenuItem)}
                          </CollapsibleContent>
                        </Collapsible>

                        <Collapsible defaultOpen={machinesCadastrosMenuItems.some(i => currentView === i.view)}>
                          <CollapsibleTrigger asChild>
                            <Button variant="ghost" className="w-full justify-between text-foreground hover:bg-accent">
                              <span className="flex items-center gap-2">
                                <FolderCog className="w-4 h-4" />
                                Cadastros
                              </span>
                              <ChevronRight className="w-4 h-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                            </Button>
                          </CollapsibleTrigger>
                          <CollapsibleContent className="pl-4 space-y-1 mt-1">
                            {filterAllowed(machinesCadastrosMenuItems).map(renderMenuItem)}
                          </CollapsibleContent>
                        </Collapsible>
                      </CollapsibleContent>
                    </Collapsible>
                  )
                )}

                {/* Gestão de Crédito (módulo opcional por empresa) */}
                {creditEnabled && (
                  collapsed ? (
                    <>
                      {filterAllowed(creditMenuItems.filter(i => i.view !== 'credit-anticipation' || anticipationEnabled)).map(renderMenuItem)}
                      {(isSupervisor || isGerente) && filterAllowed(creditAdminItems).map(renderMenuItem)}
                    </>
                  ) : (
                    <Collapsible open={openGroup === 'credit'} onOpenChange={setGroup('credit')}>
                      <CollapsibleTrigger asChild>
                        <Button variant="ghost" className="w-full justify-between text-foreground hover:bg-accent">
                          <span className="flex items-center gap-2">
                            <ModuleBrandMark module="credit" fallbackIcon={<CreditCard className="w-4 h-4" />} />
                          </span>
                          <ChevronRight className="w-4 h-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                        </Button>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="pl-4 space-y-1 mt-1">
                        {filterAllowed(creditMenuItems.filter(i => i.view !== 'credit-anticipation' || anticipationEnabled)).map(renderMenuItem)}
                        {(isSupervisor || isGerente) && filterAllowed(creditAdminItems).map(renderMenuItem)}
                      </CollapsibleContent>
                    </Collapsible>
                  )
                )}

                {/* Pagamentos - Necta (módulo opcional por empresa) */}
                {paymentsEnabled && (
                  collapsed ? (
                    filterAllowed([...paymentsMenuItems, ...paymentsRegistryMenuItems]).map(renderMenuItem)
                  ) : (
                    <Collapsible open={openGroup === 'payments'} onOpenChange={setGroup('payments')}>
                      <CollapsibleTrigger asChild>
                        <Button variant="ghost" className="w-full justify-between text-foreground hover:bg-accent">
                          <span className="flex items-center gap-2">
                            <ModuleBrandMark module="payments" fallbackIcon={<CreditCard className="w-4 h-4" />} />
                          </span>
                          <ChevronRight className="w-4 h-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                        </Button>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="pl-4 space-y-1 mt-1">
                        {filterAllowed(paymentsMenuItems).map(renderMenuItem)}
                        {filterAllowed(paymentsRegistryMenuItems).length > 0 && <Collapsible>
                          <CollapsibleTrigger asChild><Button variant="ghost" className="w-full justify-between"><span className="flex items-center gap-2"><FolderCog className="h-4 w-4" />Cadastros</span><ChevronRight className="h-4 w-4" /></Button></CollapsibleTrigger>
                          <CollapsibleContent className="pl-3">{filterAllowed(paymentsRegistryMenuItems).map(renderMenuItem)}</CollapsibleContent>
                        </Collapsible>}
                      </CollapsibleContent>
                    </Collapsible>
                  )
                )}

                {/* Administração da empresa — disponível também no modo normal */}
                {!collapsed && (canCreateCompany || canInvite || (selectedCompanyId && onOpenCompanySettings && (isSupervisor || (isGerente && can('admin.companies'))))) && (
                  <div className="pt-2 pb-1 px-2">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                      Administração
                    </span>
                  </div>
                )}

                {canCreateCompany && onCreateCompany && (
                  collapsed ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="w-full" onClick={onCreateCompany}>
                          <Plus className="w-4 h-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="right">Nova Empresa</TooltipContent>
                    </Tooltip>
                  ) : (
                    <Button
                      variant="ghost"
                      className="w-full justify-start gap-2 text-foreground hover:bg-accent"
                      onClick={onCreateCompany}
                    >
                      <Plus className="w-4 h-4" />
                      Nova Empresa
                      {isGerente && companyLimit !== null && (
                        <Badge variant="secondary" className="ml-auto text-xs">
                          {companiesCreated}/{companyLimit}
                        </Badge>
                      )}
                    </Button>
                  )
                )}

                {canInvite && onOpenInvitations && selectedCompanyId && (
                  collapsed ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="w-full" onClick={onOpenInvitations}>
                          <UserPlus className="w-4 h-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="right">Convidar Usuário</TooltipContent>
                    </Tooltip>
                  ) : (
                    <Button
                      variant="ghost"
                      className="w-full justify-start gap-2 text-foreground hover:bg-accent"
                      onClick={onOpenInvitations}
                    >
                      <UserPlus className="w-4 h-4" />
                      Convidar Usuário
                      {isGerente && invitationLimit !== null && (
                        <Badge variant="secondary" className="ml-auto text-xs">
                          {invitationsCreated}/{invitationLimit}
                        </Badge>
                      )}
                    </Button>
                  )
                )}

                {/* Configurações da Empresa (supervisor e gerente) */}
                {selectedCompanyId && onOpenCompanySettings && (isSupervisor || (isGerente && can('admin.companies'))) && (
                  collapsed ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="w-full" onClick={onOpenCompanySettings}>
                          <Settings className="w-4 h-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="right">Configurações da Empresa</TooltipContent>
                    </Tooltip>
                  ) : (
                    <Button
                      variant="ghost"
                      className="w-full justify-start gap-2 text-foreground hover:bg-accent"
                      onClick={onOpenCompanySettings}
                    >
                      <Settings className="w-4 h-4" />
                      Configurações da Empresa
                    </Button>
                  )
                )}
              </>
            )}
          </div>
        </nav>

        {/* Create company button when no companies exist */}
        {companies.length === 0 && !collapsed && canCreateCompany && (
          <div className="p-2 border-t border-border">
            <Button
              variant="default"
              className="w-full justify-start gap-2"
              onClick={onCreateCompany}
            >
              <Plus className="w-4 h-4" />
              Criar Primeira Empresa
            </Button>
          </div>
        )}

        {/* Tema e versão do app */}
        {collapsed ? (
          <div className="p-2 border-t border-border flex flex-col items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setTheme(isDark ? 'light' : 'dark')}
                  aria-label={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
                >
                  {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">{isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="text-[10px] text-muted-foreground/70 select-none cursor-default">
                  v1
                </span>
              </TooltipTrigger>
              <TooltipContent side="right">Tai Finance v{APP_VERSION}</TooltipContent>
            </Tooltip>
          </div>
        ) : (
          <div className="px-3 py-2 border-t border-border space-y-2">
            <div className="grid grid-cols-2 gap-1 rounded-md bg-muted/40 p-1" aria-label="Escolher tema">
              <Button
                variant={isDark ? 'ghost' : 'secondary'}
                size="sm"
                className="h-8 gap-1.5"
                onClick={() => setTheme('light')}
              >
                <Sun className="h-3.5 w-3.5" />
                Claro
              </Button>
              <Button
                variant={isDark ? 'secondary' : 'ghost'}
                size="sm"
                className="h-8 gap-1.5"
                onClick={() => setTheme('dark')}
              >
                <Moon className="h-3.5 w-3.5" />
                Escuro
              </Button>
            </div>
            <span className="text-[10px] text-muted-foreground/70 select-none">
              Tai Finance v{APP_VERSION}
            </span>
          </div>
        )}
      </aside>
    </TooltipProvider>
  );
}
