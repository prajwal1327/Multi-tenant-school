import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import {
  Package,
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  RotateCcw,
  Sliders,
  Plus,
  Search,
  Download,
  Edit,
  Eye,
  Trash2,
  MoreHorizontal,
  Tag,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useToast } from '@/hooks/useToast'
import type {
  InventoryCategory,
  InventoryItem,
  InventoryTransaction,
  InventoryTransactionType,
} from '@/types/database'

// ─── helpers ─────────────────────────────────────────────────────────────────

function getItemStatus(item: InventoryItem): 'in-stock' | 'low-stock' | 'out-of-stock' {
  if (item.available_quantity <= 0) return 'out-of-stock'
  if (item.available_quantity <= item.minimum_stock) return 'low-stock'
  return 'in-stock'
}

function StatusBadge({ item }: { item: InventoryItem }) {
  const status = getItemStatus(item)
  if (status === 'out-of-stock')
    return <Badge className="bg-red-100 text-red-700 border-red-200">Out of Stock</Badge>
  if (status === 'low-stock')
    return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">Low Stock</Badge>
  return <Badge className="bg-green-100 text-green-700 border-green-200">In Stock</Badge>
}

function TxTypeBadge({ type }: { type: InventoryTransactionType }) {
  const map: Record<InventoryTransactionType, { label: string; cls: string }> = {
    PURCHASE: { label: 'Purchase', cls: 'bg-blue-100 text-blue-700 border-blue-200' },
    ISSUE: { label: 'Issue', cls: 'bg-orange-100 text-orange-700 border-orange-200' },
    RETURN: { label: 'Return', cls: 'bg-green-100 text-green-700 border-green-200' },
    ADJUSTMENT: { label: 'Adjustment', cls: 'bg-purple-100 text-purple-700 border-purple-200' },
    DAMAGED: { label: 'Damaged', cls: 'bg-red-100 text-red-700 border-red-200' },
    DISPOSED: { label: 'Disposed', cls: 'bg-gray-100 text-gray-700 border-gray-200' },
  }
  const { label, cls } = map[type] ?? { label: type, cls: '' }
  return <Badge className={cls}>{label}</Badge>
}

function exportToCSV(data: Record<string, unknown>[], filename: string) {
  if (!data.length) return
  const headers = Object.keys(data[0])
  const csv = [
    headers.join(','),
    ...data.map((row) =>
      headers.map((h) => JSON.stringify(row[h] ?? '')).join(',')
    ),
  ].join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

// ─── types for forms ─────────────────────────────────────────────────────────

interface ItemFormData {
  item_code: string
  name: string
  category_id: string
  description: string
  quantity: number
  unit: string
  location: string
  minimum_stock: number
}

interface CategoryFormData {
  name: string
  description: string
}

interface TxFormData {
  transaction_type: InventoryTransactionType
  quantity: number
  issued_to: string
  returned_by: string
  reference: string
  remarks: string
  transaction_date: string
}

const BLANK_ITEM: ItemFormData = {
  item_code: '',
  name: '',
  category_id: '',
  description: '',
  quantity: 0,
  unit: 'pieces',
  location: '',
  minimum_stock: 5,
}

const BLANK_TX: TxFormData = {
  transaction_type: 'ISSUE',
  quantity: 1,
  issued_to: '',
  returned_by: '',
  reference: '',
  remarks: '',
  transaction_date: format(new Date(), 'yyyy-MM-dd'),
}

// ─── sub-components ───────────────────────────────────────────────────────────

interface ItemDialogProps {
  open: boolean
  onClose: () => void
  categories: InventoryCategory[]
  editItem?: InventoryItem | null
  schoolId: string
  onSuccess: () => void
}

function ItemDialog({ open, onClose, categories, editItem, schoolId, onSuccess }: ItemDialogProps) {
  const { toast } = useToast()
  const [form, setForm] = useState<ItemFormData>(
    editItem
      ? {
          item_code: editItem.item_code,
          name: editItem.name,
          category_id: editItem.category_id ?? '',
          description: editItem.description ?? '',
          quantity: editItem.quantity,
          unit: editItem.unit,
          location: editItem.location ?? '',
          minimum_stock: editItem.minimum_stock,
        }
      : { ...BLANK_ITEM }
  )
  const [saving, setSaving] = useState(false)

  const autoCode = () => {
    const y = new Date().getFullYear()
    const rnd = String(Math.floor(Math.random() * 900) + 100)
    const cat = categories.find((c) => c.id === form.category_id)
    const prefix = cat ? cat.name.slice(0, 3).toUpperCase() : 'ITM'
    setForm((f) => ({ ...f, item_code: `${prefix}-${y}-${rnd}` }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) {
      toast({ title: 'Name is required', variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      if (editItem) {
        const { error } = await supabase
          .from('inventory_items')
          .update({
            item_code: form.item_code,
            name: form.name,
            category_id: form.category_id || null,
            description: form.description || null,
            unit: form.unit,
            location: form.location || null,
            minimum_stock: form.minimum_stock,
          })
          .eq('id', editItem.id)
        if (error) throw error
        toast({ title: 'Item updated successfully' })
      } else {
        const { error } = await supabase.from('inventory_items').insert({
          school_id: schoolId,
          item_code: form.item_code,
          name: form.name,
          category_id: form.category_id || null,
          description: form.description || null,
          quantity: form.quantity,
          available_quantity: form.quantity,
          unit: form.unit,
          location: form.location || null,
          minimum_stock: form.minimum_stock,
          status: 'ACTIVE',
        })
        if (error) throw error
        toast({ title: 'Item added successfully' })
      }
      onSuccess()
      onClose()
    } catch (err: unknown) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to save item',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editItem ? 'Edit Item' : 'Add New Item'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Item Code</Label>
              <div className="flex gap-2">
                <Input
                  value={form.item_code}
                  onChange={(e) => setForm((f) => ({ ...f, item_code: e.target.value }))}
                  placeholder="CAT-2026-001"
                />
                <Button type="button" variant="outline" size="sm" onClick={autoCode}>
                  Auto
                </Button>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Name *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Item name"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Category</Label>
              <Select
                value={form.category_id}
                onValueChange={(v) => setForm((f) => ({ ...f, category_id: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Unit</Label>
              <Select
                value={form.unit}
                onValueChange={(v) => setForm((f) => ({ ...f, unit: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {['pieces', 'kg', 'litres', 'sets', 'boxes', 'reams', 'rolls', 'pairs'].map(
                    (u) => (
                      <SelectItem key={u} value={u}>
                        {u}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <Label>Description</Label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Optional description"
              rows={2}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            {!editItem && (
              <div className="space-y-1">
                <Label>Initial Quantity</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.quantity}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, quantity: Number(e.target.value) }))
                  }
                />
              </div>
            )}
            <div className="space-y-1">
              <Label>Minimum Stock</Label>
              <Input
                type="number"
                min={0}
                value={form.minimum_stock}
                onChange={(e) =>
                  setForm((f) => ({ ...f, minimum_stock: Number(e.target.value) }))
                }
              />
            </div>
            <div className={cn('space-y-1', !editItem ? '' : 'col-span-2')}>
              <Label>Location (Room/Shelf)</Label>
              <Input
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                placeholder="e.g. Store Room A"
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : editItem ? 'Save Changes' : 'Add Item'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface TxDialogProps {
  open: boolean
  onClose: () => void
  item: InventoryItem | null
  initialType?: InventoryTransactionType
  schoolId: string
  profileId: string
  onSuccess: () => void
}

function TransactionDialog({
  open,
  onClose,
  item,
  initialType = 'ISSUE',
  schoolId,
  profileId,
  onSuccess,
}: TxDialogProps) {
  const { toast } = useToast()
  const [form, setForm] = useState<TxFormData>({ ...BLANK_TX, transaction_type: initialType })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.quantity <= 0) {
      toast({ title: 'Quantity must be greater than zero', variant: 'destructive' })
      return
    }
    if (!item) return
    setSaving(true)
    try {
      const { error } = await supabase.from('inventory_transactions').insert({
        school_id: schoolId,
        item_id: item.id,
        transaction_type: form.transaction_type,
        quantity: form.quantity,
        issued_to: form.issued_to || null,
        returned_by: form.returned_by || null,
        reference: form.reference || null,
        remarks: form.remarks || null,
        transaction_date: form.transaction_date,
        created_by: profileId,
      })
      if (error) throw error

      // Manually update quantity since trigger may not exist in dev
      let delta = 0
      if (form.transaction_type === 'PURCHASE') delta = form.quantity
      else if (form.transaction_type === 'ISSUE') delta = -form.quantity
      else if (form.transaction_type === 'RETURN') delta = form.quantity
      else if (form.transaction_type === 'DAMAGED' || form.transaction_type === 'DISPOSED')
        delta = -form.quantity

      if (delta !== 0) {
        await supabase
          .from('inventory_items')
          .update({
            quantity:
              form.transaction_type === 'PURCHASE'
                ? item.quantity + form.quantity
                : item.quantity + delta,
            available_quantity: Math.max(0, item.available_quantity + delta),
          })
          .eq('id', item.id)
      }

      toast({ title: 'Transaction recorded successfully' })
      onSuccess()
      onClose()
      setForm({ ...BLANK_TX, transaction_type: initialType })
    } catch (err: unknown) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to record transaction',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const isIssue = form.transaction_type === 'ISSUE'
  const isReturn = form.transaction_type === 'RETURN'

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            Record Transaction — {item?.name}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label>Transaction Type</Label>
            <Select
              value={form.transaction_type}
              onValueChange={(v) =>
                setForm((f) => ({ ...f, transaction_type: v as InventoryTransactionType }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(
                  [
                    'PURCHASE',
                    'ISSUE',
                    'RETURN',
                    'ADJUSTMENT',
                    'DAMAGED',
                    'DISPOSED',
                  ] as InventoryTransactionType[]
                ).map((t) => (
                  <SelectItem key={t} value={t}>
                    {t.charAt(0) + t.slice(1).toLowerCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Quantity *</Label>
              <Input
                type="number"
                min={1}
                value={form.quantity}
                onChange={(e) =>
                  setForm((f) => ({ ...f, quantity: Number(e.target.value) }))
                }
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Date *</Label>
              <Input
                type="date"
                value={form.transaction_date}
                onChange={(e) =>
                  setForm((f) => ({ ...f, transaction_date: e.target.value }))
                }
                required
              />
            </div>
          </div>

          {isIssue && (
            <div className="space-y-1">
              <Label>Issued To</Label>
              <Input
                value={form.issued_to}
                onChange={(e) => setForm((f) => ({ ...f, issued_to: e.target.value }))}
                placeholder="Student / Teacher name or ID"
              />
            </div>
          )}
          {isReturn && (
            <div className="space-y-1">
              <Label>Returned By</Label>
              <Input
                value={form.returned_by}
                onChange={(e) => setForm((f) => ({ ...f, returned_by: e.target.value }))}
                placeholder="Student / Teacher name or ID"
              />
            </div>
          )}

          <div className="space-y-1">
            <Label>Reference Number</Label>
            <Input
              value={form.reference}
              onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))}
              placeholder="PO/GRN/REF number"
            />
          </div>

          <div className="space-y-1">
            <Label>Remarks</Label>
            <Textarea
              value={form.remarks}
              onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))}
              rows={2}
              placeholder="Optional notes"
            />
          </div>

          {item && (
            <p className="text-xs text-muted-foreground">
              Current available: <strong>{item.available_quantity}</strong> {item.unit}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Record Transaction'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface CategoryDialogProps {
  open: boolean
  onClose: () => void
  editCategory?: InventoryCategory | null
  schoolId: string
  onSuccess: () => void
}

function CategoryDialog({ open, onClose, editCategory, schoolId, onSuccess }: CategoryDialogProps) {
  const { toast } = useToast()
  const [form, setForm] = useState<CategoryFormData>({
    name: editCategory?.name ?? '',
    description: editCategory?.description ?? '',
  })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) {
      toast({ title: 'Name is required', variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      if (editCategory) {
        const { error } = await supabase
          .from('inventory_categories')
          .update({ name: form.name, description: form.description || null })
          .eq('id', editCategory.id)
        if (error) throw error
        toast({ title: 'Category updated' })
      } else {
        const { error } = await supabase
          .from('inventory_categories')
          .insert({ school_id: schoolId, name: form.name, description: form.description || null })
        if (error) throw error
        toast({ title: 'Category created' })
      }
      onSuccess()
      onClose()
    } catch (err: unknown) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to save category',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{editCategory ? 'Edit Category' : 'New Category'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label>Name *</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Stationery"
              required
            />
          </div>
          <div className="space-y-1">
            <Label>Description</Label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={2}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : editCategory ? 'Save Changes' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ─── main page ────────────────────────────────────────────────────────────────

export default function InventoryPage() {
  const { schoolId, profile } = useAuth()
  const queryClient = useQueryClient()
  const { toast } = useToast()

  // dialog states
  const [itemDialogOpen, setItemDialogOpen] = useState(false)
  const [editItem, setEditItem] = useState<InventoryItem | null>(null)
  const [txDialogOpen, setTxDialogOpen] = useState(false)
  const [txItem, setTxItem] = useState<InventoryItem | null>(null)
  const [txType, setTxType] = useState<InventoryTransactionType>('ISSUE')
  const [catDialogOpen, setCatDialogOpen] = useState(false)
  const [editCategory, setEditCategory] = useState<InventoryCategory | null>(null)
  const [viewItemOpen, setViewItemOpen] = useState(false)
  const [viewItem, setViewItem] = useState<InventoryItem | null>(null)

  // filter states
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [txTypeFilter, setTxTypeFilter] = useState('all')
  const [txDateFrom, setTxDateFrom] = useState('')
  const [txDateTo, setTxDateTo] = useState('')

  const refetch = () => {
    queryClient.invalidateQueries({ queryKey: ['inventory-items', schoolId] })
    queryClient.invalidateQueries({ queryKey: ['inventory-transactions', schoolId] })
    queryClient.invalidateQueries({ queryKey: ['inventory-categories', schoolId] })
  }

  // ─── data ──────────────────────────────────────────────────────────────────

  const { data: categories = [] } = useQuery({
    queryKey: ['inventory-categories', schoolId],
    queryFn: async () => {
      if (!schoolId) return []
      const { data, error } = await supabase
        .from('inventory_categories')
        .select('*')
        .eq('school_id', schoolId)
        .order('name')
      if (error) throw error
      return data as InventoryCategory[]
    },
    enabled: !!schoolId,
  })

  const { data: items = [], isLoading: itemsLoading } = useQuery({
    queryKey: ['inventory-items', schoolId],
    queryFn: async () => {
      if (!schoolId) return []
      const { data, error } = await supabase
        .from('inventory_items')
        .select('*')
        .eq('school_id', schoolId)
        .order('name')
      if (error) throw error
      return data as InventoryItem[]
    },
    enabled: !!schoolId,
  })

  const { data: transactions = [], isLoading: txLoading } = useQuery({
    queryKey: ['inventory-transactions', schoolId],
    queryFn: async () => {
      if (!schoolId) return []
      const { data, error } = await supabase
        .from('inventory_transactions')
        .select(`
          *,
          inventory_items(name, item_code)
        `)
        .eq('school_id', schoolId)
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(500)
      if (error) throw error
      return data as (InventoryTransaction & { inventory_items: { name: string; item_code: string } | null })[]
    },
    enabled: !!schoolId,
  })

  const deleteItemMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('inventory_items').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      toast({ title: 'Item deleted' })
      refetch()
    },
    onError: (err: unknown) => {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to delete item',
        variant: 'destructive',
      })
    },
  })

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('inventory_categories').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      toast({ title: 'Category deleted' })
      refetch()
    },
    onError: (err: unknown) => {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to delete category',
        variant: 'destructive',
      })
    },
  })

  // ─── computed stats ────────────────────────────────────────────────────────

  const stats = useMemo(() => {
    const totalItems = items.length
    const availableItems = items.filter((i) => i.available_quantity > 0).length
    const issuedCount = transactions.filter((t) => t.transaction_type === 'ISSUE').reduce(
      (sum, t) => sum + t.quantity,
      0
    )
    const lowStockItems = items.filter((i) => getItemStatus(i) !== 'in-stock').length
    return { totalItems, availableItems, issuedCount, lowStockItems }
  }, [items, transactions])

  // ─── filtered data ─────────────────────────────────────────────────────────

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchSearch =
        !search ||
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.item_code.toLowerCase().includes(search.toLowerCase())
      const matchCat = filterCategory === 'all' || item.category_id === filterCategory
      const status = getItemStatus(item)
      const matchStatus =
        filterStatus === 'all' ||
        (filterStatus === 'in-stock' && status === 'in-stock') ||
        (filterStatus === 'low-stock' && status === 'low-stock') ||
        (filterStatus === 'out-of-stock' && status === 'out-of-stock')
      return matchSearch && matchCat && matchStatus
    })
  }, [items, search, filterCategory, filterStatus])

  const filteredTx = useMemo(() => {
    return transactions.filter((t) => {
      const matchType = txTypeFilter === 'all' || t.transaction_type === txTypeFilter
      const matchFrom = !txDateFrom || t.transaction_date >= txDateFrom
      const matchTo = !txDateTo || t.transaction_date <= txDateTo
      return matchType && matchFrom && matchTo
    })
  }, [transactions, txTypeFilter, txDateFrom, txDateTo])

  // ─── category item count map ───────────────────────────────────────────────

  const categoryItemCount = useMemo(() => {
    const map: Record<string, number> = {}
    for (const item of items) {
      if (item.category_id) {
        map[item.category_id] = (map[item.category_id] ?? 0) + 1
      }
    }
    return map
  }, [items])

  const openTx = (item: InventoryItem, type: InventoryTransactionType) => {
    setTxItem(item)
    setTxType(type)
    setTxDialogOpen(true)
  }

  const exportTransactions = () => {
    const data = filteredTx.map((t) => ({
      Date: t.transaction_date,
      'Item Code': t.inventory_items?.item_code ?? '',
      'Item Name': t.inventory_items?.name ?? '',
      Type: t.transaction_type,
      Quantity: t.quantity,
      'Issued To': t.issued_to ?? '',
      'Returned By': t.returned_by ?? '',
      Reference: t.reference ?? '',
      Remarks: t.remarks ?? '',
    }))
    exportToCSV(data, `inventory-transactions-${format(new Date(), 'yyyy-MM-dd')}.csv`)
  }

  if (!schoolId) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        No school context available.
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Inventory Management</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Track and manage school assets, consumables, and equipment
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Package className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Items</p>
                <p className="text-2xl font-bold">{stats.totalItems}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <ArrowUpCircle className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Available</p>
                <p className="text-2xl font-bold">{stats.availableItems}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <ArrowDownCircle className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Issued</p>
                <p className="text-2xl font-bold">{stats.issuedCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className={cn(stats.lowStockItems > 0 && 'border-yellow-400')}>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <AlertTriangle className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Low / Out of Stock</p>
                <p className="text-2xl font-bold">{stats.lowStockItems}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {stats.lowStockItems > 0 && (
        <div className="flex items-center gap-2 rounded-md border border-yellow-300 bg-yellow-50 px-4 py-3 text-yellow-800 text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            <strong>{stats.lowStockItems}</strong> item(s) are at or below minimum stock levels.
            Please reorder soon.
          </span>
        </div>
      )}

      {/* Tabs */}
      <Tabs defaultValue="items">
        <TabsList>
          <TabsTrigger value="items">Items</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
        </TabsList>

        {/* ── Items Tab ── */}
        <TabsContent value="items" className="space-y-4">
          <div className="flex flex-wrap gap-2 items-center justify-between">
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or code…"
                  className="pl-8 w-56"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="in-stock">In Stock</SelectItem>
                  <SelectItem value="low-stock">Low Stock</SelectItem>
                  <SelectItem value="out-of-stock">Out of Stock</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={() => { setEditItem(null); setItemDialogOpen(true) }}>
              <Plus className="h-4 w-4 mr-2" />
              Add Item
            </Button>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item Code</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Available</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead className="text-right">Min Stock</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {itemsLoading ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                      Loading…
                    </TableCell>
                  </TableRow>
                ) : filteredItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                      No items found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredItems.map((item) => {
                    const cat = categories.find((c) => c.id === item.category_id)
                    return (
                      <TableRow key={item.id}>
                        <TableCell className="font-mono text-xs">{item.item_code}</TableCell>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell>{cat?.name ?? '—'}</TableCell>
                        <TableCell className="text-right">{item.quantity}</TableCell>
                        <TableCell className="text-right font-medium">
                          {item.available_quantity}
                        </TableCell>
                        <TableCell>{item.unit}</TableCell>
                        <TableCell>{item.location ?? '—'}</TableCell>
                        <TableCell className="text-right">{item.minimum_stock}</TableCell>
                        <TableCell>
                          <StatusBadge item={item} />
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => { setViewItem(item); setViewItemOpen(true) }}
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                View
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => { setEditItem(item); setItemDialogOpen(true) }}
                              >
                                <Edit className="h-4 w-4 mr-2" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => openTx(item, 'PURCHASE')}>
                                <ArrowUpCircle className="h-4 w-4 mr-2 text-blue-600" />
                                Stock In (Purchase)
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => openTx(item, 'ISSUE')}>
                                <ArrowDownCircle className="h-4 w-4 mr-2 text-orange-600" />
                                Issue
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => openTx(item, 'RETURN')}>
                                <RotateCcw className="h-4 w-4 mr-2 text-green-600" />
                                Return
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => openTx(item, 'ADJUSTMENT')}>
                                <Sliders className="h-4 w-4 mr-2 text-purple-600" />
                                Adjust
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-red-600"
                                onClick={() => {
                                  if (confirm('Delete this item? This cannot be undone.')) {
                                    deleteItemMutation.mutate(item.id)
                                  }
                                }}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-muted-foreground">
            Showing {filteredItems.length} of {items.length} items
          </p>
        </TabsContent>

        {/* ── Categories Tab ── */}
        <TabsContent value="categories" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => { setEditCategory(null); setCatDialogOpen(true) }}>
              <Plus className="h-4 w-4 mr-2" />
              New Category
            </Button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {categories.length === 0 ? (
              <div className="col-span-full text-center py-8 text-muted-foreground">
                No categories yet. Create one to get started.
              </div>
            ) : (
              categories.map((cat) => (
                <Card key={cat.id} className="relative">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <Tag className="h-5 w-5 text-primary" />
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7">
                            <MoreHorizontal className="h-3 w-3" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => { setEditCategory(cat); setCatDialogOpen(true) }}
                          >
                            <Edit className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => {
                              if (confirm('Delete this category?')) {
                                deleteCategoryMutation.mutate(cat.id)
                              }
                            }}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <CardTitle className="text-base mt-2">{cat.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {cat.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                        {cat.description}
                      </p>
                    )}
                    <p className="text-sm font-medium">
                      {categoryItemCount[cat.id] ?? 0}{' '}
                      <span className="text-muted-foreground font-normal">items</span>
                    </p>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* ── Transactions Tab ── */}
        <TabsContent value="transactions" className="space-y-4">
          <div className="flex flex-wrap gap-2 items-center justify-between">
            <div className="flex flex-wrap gap-2">
              <Select value={txTypeFilter} onValueChange={setTxTypeFilter}>
                <SelectTrigger className="w-36">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {(
                    ['PURCHASE', 'ISSUE', 'RETURN', 'ADJUSTMENT', 'DAMAGED', 'DISPOSED'] as InventoryTransactionType[]
                  ).map((t) => (
                    <SelectItem key={t} value={t}>
                      {t.charAt(0) + t.slice(1).toLowerCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex items-center gap-1">
                <Input
                  type="date"
                  className="w-36"
                  value={txDateFrom}
                  onChange={(e) => setTxDateFrom(e.target.value)}
                  placeholder="From"
                />
                <span className="text-muted-foreground text-xs">–</span>
                <Input
                  type="date"
                  className="w-36"
                  value={txDateTo}
                  onChange={(e) => setTxDateTo(e.target.value)}
                  placeholder="To"
                />
              </div>
            </div>
            <Button variant="outline" onClick={exportTransactions}>
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead>Issued To / Returned By</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Remarks</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {txLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Loading…
                    </TableCell>
                  </TableRow>
                ) : filteredTx.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No transactions found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTx.map((tx) => (
                    <TableRow key={tx.id}>
                      <TableCell className="text-sm whitespace-nowrap">
                        {format(new Date(tx.transaction_date), 'dd MMM yyyy')}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-sm">{tx.inventory_items?.name ?? '—'}</div>
                        <div className="text-xs text-muted-foreground font-mono">
                          {tx.inventory_items?.item_code}
                        </div>
                      </TableCell>
                      <TableCell>
                        <TxTypeBadge type={tx.transaction_type} />
                      </TableCell>
                      <TableCell className="text-right font-medium">{tx.quantity}</TableCell>
                      <TableCell className="text-sm">
                        {tx.issued_to ?? tx.returned_by ?? '—'}
                      </TableCell>
                      <TableCell className="text-sm font-mono">{tx.reference ?? '—'}</TableCell>
                      <TableCell className="text-sm max-w-[200px] truncate">{tx.remarks ?? '—'}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-muted-foreground">
            Showing {filteredTx.length} transactions
          </p>
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <ItemDialog
        open={itemDialogOpen}
        onClose={() => { setItemDialogOpen(false); setEditItem(null) }}
        categories={categories}
        editItem={editItem}
        schoolId={schoolId}
        onSuccess={refetch}
      />

      <TransactionDialog
        open={txDialogOpen}
        onClose={() => { setTxDialogOpen(false); setTxItem(null) }}
        item={txItem}
        initialType={txType}
        schoolId={schoolId}
        profileId={profile?.id ?? ''}
        onSuccess={refetch}
      />

      <CategoryDialog
        open={catDialogOpen}
        onClose={() => { setCatDialogOpen(false); setEditCategory(null) }}
        editCategory={editCategory}
        schoolId={schoolId}
        onSuccess={refetch}
      />

      {/* View Item Dialog */}
      <Dialog open={viewItemOpen} onOpenChange={() => setViewItemOpen(false)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Item Details</DialogTitle>
          </DialogHeader>
          {viewItem && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-muted-foreground text-xs">Item Code</p>
                  <p className="font-mono font-medium">{viewItem.item_code}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Status</p>
                  <StatusBadge item={viewItem} />
                </div>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Name</p>
                <p className="font-medium">{viewItem.name}</p>
              </div>
              {viewItem.description && (
                <div>
                  <p className="text-muted-foreground text-xs">Description</p>
                  <p>{viewItem.description}</p>
                </div>
              )}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <p className="text-muted-foreground text-xs">Total Qty</p>
                  <p className="font-medium">{viewItem.quantity}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Available</p>
                  <p className="font-medium">{viewItem.available_quantity}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Unit</p>
                  <p className="font-medium">{viewItem.unit}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-muted-foreground text-xs">Location</p>
                  <p className="font-medium">{viewItem.location ?? '—'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Min Stock</p>
                  <p className="font-medium">{viewItem.minimum_stock}</p>
                </div>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Category</p>
                <p className="font-medium">
                  {categories.find((c) => c.id === viewItem.category_id)?.name ?? 'Uncategorised'}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Added</p>
                <p>{format(new Date(viewItem.created_at), 'dd MMM yyyy, hh:mm a')}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewItemOpen(false)}>
              Close
            </Button>
            {viewItem && (
              <Button
                onClick={() => {
                  setEditItem(viewItem)
                  setViewItemOpen(false)
                  setItemDialogOpen(true)
                }}
              >
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
