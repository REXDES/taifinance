import { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Check, Loader2, Plus, Wallet, Tags, Sparkles, CalendarIcon, Paperclip, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { AiCategoryHelper } from './AiCategoryHelper';
import { cn } from '@/lib/utils';
import { useRecentSelections } from '@/hooks/useRecentSelections';
import { useAccounts } from '@/hooks/useAccounts';
import { useTransactionCategories } from '@/hooks/useTransactionCategories';
import { useTransactions } from '@/hooks/useTransactions';
import { useToast } from '@/hooks/use-toast';
import { TagPicker } from './TagPicker';
import { setEntityTags, useFinanceTags } from '@/hooks/useFinanceTags';
import { analyzeReceiptFile, uploadReceiptFile } from '@/hooks/useStatementImport';
import { supabase } from '@/integrations/supabase/client';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import { parseLocalDate, formatLocalISO } from '@/lib/dateUtils';
import { AccountName } from '@/components/AccountName';

interface DuplicateCandidate {
  id: string;
  date: string;
  amount: number;
  description: string | null;
}


interface QuickEntryPageProps {
  companyId: string;
}

export function QuickEntryPage({ companyId }: QuickEntryPageProps) {
  const { toast } = useToast();
  const { recentAccounts, recentSubcategories, loading: loadingRecent, refetch: refetchRecent } = useRecentSelections(companyId);
  const { accounts, loading: loadingAccounts } = useAccounts(companyId);
  const { categories, loading: loadingCategories } = useTransactionCategories(companyId);
  const { createTransaction } = useTransactions(companyId);
  const { tags: financeTags } = useFinanceTags(companyId);

  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [isIncome, setIsIncome] = useState(false);
  const [showMoreAccounts, setShowMoreAccounts] = useState(false);
  const [showMoreSubcategories, setShowMoreSubcategories] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptDetails, setReceiptDetails] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [duplicates, setDuplicates] = useState<DuplicateCandidate[]>([]);
  const [duplicateConfirmed, setDuplicateConfirmed] = useState(false);



  const activeAccounts = accounts.filter(a => a.is_active && !a.is_mirror);
  const filteredCategories = categories.filter(c => c.type === (isIncome ? 'income' : 'expense') || c.type === 'both');
  
  // Build flat list of all subcategories with parent info
  const allSubcategories = useMemo(() => {
    return filteredCategories.flatMap(cat => 
      (cat.subcategories || []).map(sub => ({
        id: sub.id,
        name: sub.name,
        category_id: cat.id,
        category_name: cat.name,
        category_color: cat.color,
      }))
    );
  }, [filteredCategories]);

  // For expenses: show recent subcategories if available, otherwise show first 4 from all
  // For income: always show first 4 from all (since recentSubcategories only tracks expenses)
  const displayedSubcategories = isIncome 
    ? allSubcategories.slice(0, 4) 
    : (recentSubcategories.length > 0 ? recentSubcategories : allSubcategories.slice(0, 4));
  
  const selectedAccount = accounts.find(a => a.id === selectedAccountId);
  const selectedSubcategory = allSubcategories.find(s => s.id === selectedSubcategoryId) || 
    recentSubcategories.find(s => s.id === selectedSubcategoryId);

  // Reset subcategory when switching between income/expense
  const handleTypeChange = (checked: boolean) => {
    setIsIncome(checked);
    setSelectedSubcategoryId(null);
  };

  const formatAmountValue = (value: number) => {
    return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const checkDuplicates = async (params: {
    amount: number;
    date: Date;
    type: 'income' | 'expense';
    accountId?: string | null;
  }): Promise<DuplicateCandidate[]> => {
    try {
      const from = parseLocalDate(params.date); from.setDate(from.getDate() - 3);
      const to = parseLocalDate(params.date); to.setDate(to.getDate() + 3);
      const iso = (d: Date) => formatLocalISO(d);

      let query = supabase
        .from('transactions')
        .select('id, date, amount, description, account_id')
        .eq('company_id', companyId)
        .eq('type', params.type)
        .gte('date', iso(from))
        .lte('date', iso(to));

      const { data, error } = await query;
      if (error) throw error;

      return (data || [])
        .filter((t: any) => Math.abs(Number(t.amount) - params.amount) < 0.01)
        .filter((t: any) => !params.accountId || t.account_id === params.accountId)
        .map((t: any) => ({ id: t.id, date: t.date, amount: Number(t.amount), description: t.description }));
    } catch {
      return [];
    }
  };

  const handleReceiptSelected = async (file: File) => {
    setReceiptFile(file);
    setReceiptDetails(null);
    setDuplicates([]);
    setDuplicateConfirmed(false);
    setAnalyzing(true);

    try {
      const analysis = await analyzeReceiptFile(file, {
        categories: categories.map(c => ({
          id: c.id,
          name: c.name,
          type: c.type,
          subcategories: (c.subcategories || []).map(s => ({ id: s.id, name: s.name })),
        })),
        tags: financeTags.map(t => ({ id: t.id, name: t.name })),
        accounts: activeAccounts.map(a => ({ id: a.id, name: a.name })),
      });

      const filled: string[] = [];
      if (analysis.type) { setIsIncome(analysis.type === 'income'); filled.push('tipo'); }
      if (analysis.amount) { setAmount(formatAmountValue(analysis.amount)); filled.push('valor'); }
      if (analysis.description) { setDescription(analysis.description); filled.push('descrição'); }
      if (analysis.date) { setSelectedDate(parseLocalDate(analysis.date)); filled.push('data'); }
      if (analysis.subcategory_id) { setSelectedSubcategoryId(analysis.subcategory_id); setShowMoreSubcategories(true); filled.push('subcategoria'); }
      if (analysis.tag_ids.length > 0) { setSelectedTags(analysis.tag_ids); filled.push('tags'); }
      if (analysis.account_id && activeAccounts.some(a => a.id === analysis.account_id)) {
        setSelectedAccountId(analysis.account_id);
        filled.push('conta');
      }
      if (analysis.details) setReceiptDetails(analysis.details);

      toast({
        title: filled.length > 0 ? 'Comprovante interpretado' : 'Não foi possível extrair dados',
        description: filled.length > 0 ? `Campos preenchidos: ${filled.join(', ')}` : 'Preencha manualmente os campos.',
        variant: filled.length > 0 ? 'default' : 'destructive',
      });

      if (analysis.amount && analysis.type) {
        const refDate = analysis.date ? parseLocalDate(analysis.date) : new Date();
        const found = await checkDuplicates({
          amount: analysis.amount,
          date: refDate,
          type: analysis.type as 'income' | 'expense',
          accountId: analysis.account_id && activeAccounts.some(a => a.id === analysis.account_id) ? analysis.account_id : null,
        });
        setDuplicates(found);
        if (found.length > 0) {
          toast({
            title: 'Possível duplicidade',
            description: `Encontrei ${found.length} lançamento(s) com o mesmo valor em datas próximas.`,
            variant: 'destructive',
          });
        }
      }

    } catch (error: any) {
      toast({ title: 'Erro ao analisar comprovante', description: error?.message, variant: 'destructive' });
    } finally {
      setAnalyzing(false);
    }
  };


  const handleSubmit = async () => {
    if (!selectedAccountId) {
      toast({ title: 'Selecione uma conta', variant: 'destructive' });
      return;
    }
    if (!selectedSubcategoryId) {
      toast({ title: 'Selecione uma subcategoria', variant: 'destructive' });
      return;
    }
    // Remove dots (thousands separator) and replace comma with dot for parsing
    const cleanAmount = amount.replace(/\./g, '').replace(',', '.');
    const numAmount = parseFloat(cleanAmount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast({ title: 'Informe um valor válido', variant: 'destructive' });
      return;
    }

    if (receiptFile && !duplicateConfirmed) {
      const found = await checkDuplicates({
        amount: numAmount,
        date: selectedDate,
        type: isIncome ? 'income' : 'expense',
        accountId: selectedAccountId,
      });
      if (found.length > 0) {
        setDuplicates(found);
        setDuplicateConfirmed(true);
        toast({
          title: 'Possível duplicidade',
          description: 'Já existe lançamento com o mesmo valor em data próxima. Clique novamente em salvar para confirmar.',
          variant: 'destructive',
        });
        return;
      }
    }

    // Find the category_id from the subcategory
    const subcatInfo = allSubcategories.find(s => s.id === selectedSubcategoryId) || 
      recentSubcategories.find(s => s.id === selectedSubcategoryId);

    setSubmitting(true);

    try {
      let receiptPath: string | null = null;
      if (receiptFile) {
        try { receiptPath = await uploadReceiptFile(companyId, receiptFile, 'quick-entry'); } catch {}
      }
      const notes = [receiptDetails, receiptPath ? `Comprovante: ${receiptPath}` : null]
        .filter(Boolean).join('\n') || undefined;

      const created = await createTransaction({
        account_id: selectedAccountId,
        category_id: subcatInfo?.category_id,
        subcategory_id: selectedSubcategoryId,
        amount: numAmount,
        type: isIncome ? 'income' : 'expense',
        description: description || (isIncome ? 'Receita rápida' : 'Despesa rápida'),
        date: formatLocalISO(selectedDate),
        notes,
      });

      if (created && selectedTags.length > 0) {
        try { await setEntityTags('transaction', (created as any).id, selectedTags); } catch {}
      }

      toast({ title: 'Lançamento registrado com sucesso!' });
      
      // Reset form
      setAmount('');
      setDescription('');
      setSelectedAccountId(null);
      setSelectedSubcategoryId(null);
      setShowMoreAccounts(false);
      setShowMoreSubcategories(false);
      setSelectedDate(new Date());
      setSelectedTags([]);
      setReceiptFile(null);
      setReceiptDetails(null);
      setDuplicates([]);
      setDuplicateConfirmed(false);


      
      // Refetch recent selections
      refetchRecent();
    } catch (error) {
      toast({ title: 'Erro ao registrar lançamento', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const loading = loadingRecent || loadingAccounts || loadingCategories;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-bold text-foreground">Lance Rápido</h1>
        <p className="text-muted-foreground">Registre uma transação de forma simples e rápida</p>
      </div>

      {/* Type Toggle */}
      <div className="flex items-center justify-center gap-4 py-2">
        <span className={cn("text-sm font-medium", !isIncome && "text-destructive")}>Despesa</span>
        <Switch 
          checked={isIncome} 
          onCheckedChange={handleTypeChange}
        />
        <span className={cn("text-sm font-medium", isIncome && "text-green-600")}>Receita</span>
      </div>

      {/* Receipt upload */}
      <Card className="border-dashed">
        <CardContent className="py-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between">
            <div className="flex items-center gap-2">
              <Paperclip className="w-4 h-4 text-muted-foreground" />
              <div>
                <Label className="text-sm font-medium">Comprovante (opcional)</Label>
                <p className="text-xs text-muted-foreground">A IA lê o comprovante e preenche valor, descrição, data, categoria e tags.</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="quick-entry-receipt"
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) handleReceiptSelected(file);
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={analyzing}
                onClick={() => document.getElementById('quick-entry-receipt')?.click()}
              >
                {analyzing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                {analyzing ? 'Analisando...' : 'Subir comprovante'}
              </Button>
            </div>
          </div>

          {receiptFile && (
            <div className="flex items-start justify-between gap-2 rounded-md bg-muted/50 p-2">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium truncate">{receiptFile.name}</p>
                {receiptDetails && <p className="text-xs text-muted-foreground whitespace-pre-line">{receiptDetails}</p>}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-6 w-6 flex-shrink-0"
                onClick={() => { setReceiptFile(null); setReceiptDetails(null); setDuplicates([]); setDuplicateConfirmed(false); }}
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
          )}

          {duplicates.length > 0 && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Possível duplicidade</AlertTitle>
              <AlertDescription className="space-y-1">
                <p className="text-xs">
                  Já existe(m) {duplicates.length} lançamento(s) com o mesmo valor em datas próximas:
                </p>
                <ul className="text-xs list-disc pl-4">
                  {duplicates.slice(0, 5).map(d => (
                    <li key={d.id}>
                      {format(parseLocalDate(d.date), 'dd/MM/yyyy', { locale: ptBR })} — R$ {formatAmountValue(d.amount)}
                      {d.description ? ` — ${d.description}` : ''}
                    </li>
                  ))}
                </ul>
                <p className="text-xs">Confira antes de salvar para não duplicar o lançamento.</p>
              </AlertDescription>
            </Alert>
          )}

        </CardContent>
      </Card>

      {/* Amount Input */}
      <Card className="border-2 border-primary/20">
        <CardContent className="py-4">
          <div className="text-center space-y-2">
            <Label className="text-muted-foreground flex items-center justify-center gap-2">
              Valor <span className="text-xl font-bold">R$</span>
            </Label>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0,00"
              value={amount}
              onChange={(e) => {
                // Get only digits and comma from input
                let value = e.target.value;
                
                // First, remove all thousand separators (dots used for formatting)
                // and keep only digits and commas
                const digitsAndComma = value.replace(/\./g, '').replace(/[^\d,]/g, '');
                
                // Split by comma to separate integer and decimal parts
                const parts = digitsAndComma.split(',');
                
                // Get integer part (remove leading zeros except for "0")
                let intPart = parts[0].replace(/^0+/, '') || '';
                
                // Get decimal part (limit to 2 digits)
                let decPart = parts.length > 1 ? parts.slice(1).join('').slice(0, 2) : '';
                
                // Format integer part with thousand separators (dots)
                if (intPart.length > 3) {
                  intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
                }
                
                // Combine parts: if user typed comma, always show it
                const hasComma = value.includes(',');
                const formattedValue = hasComma ? intPart + ',' + decPart : intPart;
                
                setAmount(formattedValue);
              }}
              style={{ fontSize: '3.5rem' }}
              className="font-bold text-center bg-transparent border-0 outline-none focus:ring-0 w-full max-w-[320px] text-foreground placeholder:text-muted-foreground/50"
            />
          </div>
        </CardContent>
      </Card>

      {/* Description and Date Input */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          placeholder="Descrição (opcional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="text-center"
        />
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="justify-start text-left font-normal"
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {format(selectedDate, "dd/MM/yyyy", { locale: ptBR })}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              initialFocus
              locale={ptBR}
              className="pointer-events-auto"
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* Tags */}
      <div>
        <Label className="text-sm font-medium mb-2 block">Tags (opcional)</Label>
        <TagPicker companyId={companyId} value={selectedTags} onChange={setSelectedTags} placeholder="Adicionar tags..." />
      </div>

      {/* Recent Accounts */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-muted-foreground" />
            <Label className="text-sm font-medium">Conta</Label>
          </div>
          {selectedAccount && (
            <span className="text-sm text-muted-foreground">
              Selecionado: <span className="font-medium text-foreground">{selectedAccount.name}</span>
            </span>
          )}
        </div>
        
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {recentAccounts.map((account) => (
            <Card
              key={account.id}
              className={cn(
                "cursor-pointer transition-all hover:shadow-md",
                selectedAccountId === account.id 
                  ? "ring-2 ring-primary border-primary" 
                  : "hover:border-primary/50"
              )}
              onClick={() => {
                setSelectedAccountId(account.id);
                setShowMoreAccounts(false);
              }}
            >
              <CardContent className="p-3 flex items-center gap-2">
                <div 
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: account.color }}
                />
                <span className="text-sm font-medium truncate flex-1"><AccountName account={account} /></span>
                {selectedAccountId === account.id && (
                  <Check className="w-4 h-4 text-primary flex-shrink-0" />
                )}
              </CardContent>
            </Card>
          ))}
          
          {/* Show more accounts button/select */}
          {activeAccounts.length > recentAccounts.length && (
            showMoreAccounts ? (
              <div className="col-span-2 sm:col-span-4">
                <Select 
                  value={selectedAccountId || ''} 
                  onValueChange={(value) => {
                    setSelectedAccountId(value);
                    setShowMoreAccounts(false);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione outra conta" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeAccounts.map((account) => (
                      <SelectItem key={account.id} value={account.id}>
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: account.color }}
                          />
                          <AccountName account={account} />
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <Card
                className="cursor-pointer transition-all hover:shadow-md hover:border-primary/50 border-dashed"
                onClick={() => setShowMoreAccounts(true)}
              >
                <CardContent className="p-3 flex items-center justify-center gap-2">
                  <Plus className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Mais</span>
                </CardContent>
              </Card>
            )
          )}
        </div>
      </div>

      {/* Recent Subcategories */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tags className="w-4 h-4 text-muted-foreground" />
            <Label className="text-sm font-medium">Subcategoria</Label>
            <AiCategoryHelper
              type={isIncome ? 'income' : 'expense'}
              categories={filteredCategories}
              initialDescription={description}
              companyId={companyId}
              onSelectTags={(ids) => setSelectedTags(prev => Array.from(new Set([...prev, ...ids])))}
              onSelectCategory={(categoryId, subcategoryId) => {
                if (subcategoryId) {
                  setSelectedSubcategoryId(subcategoryId);
                  setShowMoreSubcategories(false);
                } else if (categoryId) {
                  // Category selected but no subcategory - show subcategory selector with toast
                  const category = filteredCategories.find(c => c.id === categoryId);
                  if (category) {
                    toast({
                      title: `Categoria: ${category.name}`,
                      description: 'Selecione uma subcategoria abaixo ou crie uma nova.',
                    });
                  }
                  setShowMoreSubcategories(true);
                }
              }}
              trigger={
                <button
                  type="button"
                  className="text-xs text-primary hover:underline flex items-center gap-1 ml-2"
                >
                  <Sparkles className="w-3 h-3" />
                  Ajude-me
                </button>
              }
            />
          </div>
          {selectedSubcategory && (
            <span className="text-sm text-muted-foreground">
              Selecionado: <span className="font-medium text-foreground">{selectedSubcategory.category_name} → {selectedSubcategory.name}</span>
            </span>
          )}
        </div>
        
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {displayedSubcategories.map((subcategory) => (
            <Card
              key={subcategory.id}
              className={cn(
                "cursor-pointer transition-all hover:shadow-md",
                selectedSubcategoryId === subcategory.id 
                  ? "ring-2 ring-primary border-primary" 
                  : "hover:border-primary/50"
              )}
              onClick={() => {
                setSelectedSubcategoryId(subcategory.id);
                setShowMoreSubcategories(false);
              }}
            >
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: subcategory.category_color }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-muted-foreground truncate">{subcategory.category_name}</div>
                    <div className="text-sm font-medium truncate">{subcategory.name}</div>
                  </div>
                  {selectedSubcategoryId === subcategory.id && (
                    <Check className="w-4 h-4 text-primary flex-shrink-0" />
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
          
          {/* Show more subcategories button/select */}
          {allSubcategories.length > displayedSubcategories.length && (
            showMoreSubcategories ? (
              <div className="col-span-2 sm:col-span-4">
                <Select 
                  value={selectedSubcategoryId || ''} 
                  onValueChange={(value) => {
                    setSelectedSubcategoryId(value);
                    setShowMoreSubcategories(false);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione outra subcategoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredCategories.map((category) => (
                      category.subcategories && category.subcategories.length > 0 && (
                        <div key={category.id}>
                          <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: category.color }} />
                            {category.name}
                          </div>
                          {category.subcategories.map((sub) => (
                            <SelectItem key={sub.id} value={sub.id}>
                              <span className="ml-4">{sub.name}</span>
                            </SelectItem>
                          ))}
                        </div>
                      )
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <Card
                className="cursor-pointer transition-all hover:shadow-md hover:border-primary/50 border-dashed"
                onClick={() => setShowMoreSubcategories(true)}
              >
                <CardContent className="p-3 flex items-center justify-center gap-2">
                  <Plus className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Mais</span>
                </CardContent>
              </Card>
            )
          )}
          
          {/* Show message if no subcategories */}
          {allSubcategories.length === 0 && (
            <div className="col-span-2 sm:col-span-4 text-center py-4 text-muted-foreground">
              Nenhuma subcategoria de {isIncome ? 'receita' : 'despesa'} cadastrada
            </div>
          )}
        </div>
      </div>

      {/* Submit Button */}
      <div className="sticky bottom-0 bg-background pt-4 pb-2">
        <Button 
          className="w-full h-14 text-lg"
          onClick={handleSubmit}
          disabled={submitting || !selectedAccountId || !selectedSubcategoryId || !amount}
        >
          {submitting ? (
            <Loader2 className="w-5 h-5 animate-spin mr-2" />
          ) : null}
          {isIncome ? 'Lançar Receita' : 'Lançar Despesa'}
        </Button>
      </div>
    </div>
  );
}
