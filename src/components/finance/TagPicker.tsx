// @refresh reset
// Remount on live updates: useFinanceTags changes can alter the nested hook order.
import { useState, useMemo } from 'react';
import { Check, Plus, X, Tag as TagIcon } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useFinanceTags } from '@/hooks/useFinanceTags';

interface TagPickerProps {
  companyId: string | null;
  value: string[]; // tag ids
  onChange: (ids: string[]) => void;
  placeholder?: string;
  allowCreate?: boolean;
  className?: string;
  size?: 'sm' | 'default';
  iconOnly?: boolean;
}

const PALETTE = ['#6366f1', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#8b5cf6', '#14b8a6'];

export function TagPicker({
  companyId,
  value,
  onChange,
  placeholder = 'Selecionar tags...',
  allowCreate = true,
  className,
  size = 'default',
  iconOnly = false,
}: TagPickerProps) {
  const { tags, createTag } = useFinanceTags(companyId);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);

  const selected = useMemo(() => tags.filter(t => value.includes(t.id)), [tags, value]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tags;
    return tags.filter(t => t.name.toLowerCase().includes(q));
  }, [tags, query]);

  const exactExists = useMemo(
    () => tags.some(t => t.name.toLowerCase() === query.trim().toLowerCase()),
    [tags, query],
  );

  const toggle = (id: string) => {
    if (value.includes(id)) onChange(value.filter(v => v !== id));
    else onChange([...value, id]);
  };

  const handleCreate = async () => {
    const name = query.trim();
    if (!name || !companyId) return;
    setCreating(true);
    const color = PALETTE[tags.length % PALETTE.length];
    const created = await createTag({ name, color });
    setCreating(false);
    if (created) {
      onChange([...value, created.id]);
      setQuery('');
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size={iconOnly ? 'icon' : size}
          aria-label={iconOnly ? `Tags${selected.length ? `: ${selected.map(t => t.name).join(', ')}` : ''}` : undefined}
          title={iconOnly ? (selected.map(t => t.name).join(', ') || 'Selecionar ou criar tag') : undefined}
          className={cn(iconOnly ? 'h-8 w-8 shrink-0 relative' : 'justify-start font-normal min-h-9 h-auto py-1.5 w-full', className)}
        >
          <TagIcon className={cn('w-3.5 h-3.5 shrink-0', selected.length ? 'text-primary' : 'text-muted-foreground', !iconOnly && 'mr-2')} />
          {iconOnly ? null : selected.length === 0 ? (
            <span className="text-muted-foreground">{placeholder}</span>
          ) : (
            <div className="flex flex-wrap gap-1">
              {selected.map(t => (
                <Badge
                  key={t.id}
                  variant="outline"
                  className="text-[10px] px-1.5 py-0 border-0"
                  style={{ backgroundColor: `${t.color}22`, color: t.color }}
                >
                  {t.name}
                </Badge>
              ))}
            </div>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="start">
        <div className="p-2 border-b">
          <Input
            autoFocus
            placeholder="Buscar ou criar tag..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="h-8"
          />
        </div>
        <div className="max-h-64 overflow-y-auto py-1">
          {filtered.length === 0 && !query && (
            <p className="text-xs text-muted-foreground text-center py-4 px-2">
              Nenhuma tag cadastrada
            </p>
          )}
          {filtered.map(tag => {
            const checked = value.includes(tag.id);
            return (
              <Button
                key={tag.id}
                type="button"
                variant="ghost"
                onClick={() => toggle(tag.id)}
                className="w-full justify-start h-auto rounded-none gap-2 px-2 py-1.5 text-sm text-left font-normal"
              >
                <div className={cn('w-4 h-4 rounded border flex items-center justify-center', checked ? 'bg-primary border-primary' : 'border-input')}>
                  {checked && <Check className="w-3 h-3 text-primary-foreground" />}
                </div>
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: tag.color }} />
                <span className="flex-1 truncate">{tag.name}</span>
              </Button>
            );
          })}
          {allowCreate && query.trim() && !exactExists && (
            <Button
              type="button"
              variant="ghost"
              disabled={creating}
              onClick={handleCreate}
              className="w-full justify-start h-auto rounded-none gap-2 px-2 py-1.5 text-sm text-left border-t mt-1 text-primary font-normal"
            >
              <Plus className="w-4 h-4" />
              Criar "{query.trim()}"
            </Button>
          )}
        </div>
        {selected.length > 0 && (
          <div className="border-t p-2 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{selected.length} selecionada(s)</span>
            <Button type="button" variant="ghost" size="sm" className="h-6 text-xs" onClick={() => onChange([])}>
              <X className="w-3 h-3 mr-1" /> Limpar
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
