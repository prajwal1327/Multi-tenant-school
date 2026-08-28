import { useState, useMemo, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { Search, Download, Printer, Receipt, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'

interface Payment {
  id: string
  receipt_number: string
  amount: number
  payment_date: string
  payment_method: string
  reference_number: string | null
  notes: string | null
  students: { first_name: string; last_name: string; admission_number: string } | null
  student_fee_assignments: {
    fee_structures: { name: string } | null
    students: {
      student_enrollments: {
        classes: { name: string } | null
      }[]
    } | null
  } | null
  profiles: { full_name: string } | null
}

// ─────────────────────────────────────────────────────────────
// Receipt Print Dialog
// ─────────────────────────────────────────────────────────────

interface ReceiptDialogProps {
  open: boolean
  onClose: () => void
  payment: Payment | null
  schoolName: string
  schoolLogo?: string | null
}

function ReceiptDialog({ open, onClose, payment, schoolName, schoolLogo }: ReceiptDialogProps) {
  const receiptRef = useRef<HTMLDivElement>(null)

  function handlePrint() {
    const content = receiptRef.current
    if (!content) return
    const printWindow = window.open('', '_blank', 'width=600,height=800')
    if (!printWindow) return
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Receipt ${payment?.receipt_number}</title>
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { font-family: Arial, sans-serif; font-size: 14px; color: #1a1a1a; padding: 24px; }
            .school-header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 12px; margin-bottom: 16px; }
            .school-name { font-size: 20px; font-weight: bold; }
            .receipt-title { font-size: 16px; font-weight: bold; text-align: center; background: #f0f0f0; padding: 6px; margin: 12px 0; }
            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px; }
            .label { color: #666; font-size: 12px; }
            .value { font-weight: 600; }
            .amount-box { border: 2px solid #000; padding: 12px; text-align: center; margin: 16px 0; }
            .amount-big { font-size: 24px; font-weight: bold; }
            .signatures { display: flex; justify-content: space-between; margin-top: 40px; padding-top: 8px; border-top: 1px solid #ccc; }
            @media print {
              body { padding: 12px; }
            }
          </style>
        </head>
        <body>
          ${content.innerHTML}
        </body>
      </html>
    `)
    printWindow.document.close()
    printWindow.focus()
    printWindow.print()
    printWindow.close()
  }

  if (!payment) return null
  const enrollment = payment.student_fee_assignments?.students?.student_enrollments?.[0]
  const className = enrollment?.classes?.name ?? '—'
  const feeName = payment.student_fee_assignments?.fee_structures?.name ?? '—'

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5" /> Payment Receipt
          </DialogTitle>
        </DialogHeader>

        {/* Printable content */}
        <div ref={receiptRef} className="bg-white p-4 rounded border space-y-3 text-sm">
          <div className="school-header text-center border-b pb-3 mb-3">
            {schoolLogo && (
              <img src={schoolLogo} alt="School Logo" className="h-12 mx-auto mb-2 object-contain" />
            )}
            <div className="school-name font-bold text-lg">{schoolName}</div>
          </div>

          <div className="receipt-title bg-muted/50 text-center font-semibold py-1.5 rounded">
            PAYMENT RECEIPT
          </div>

          <div className="info-grid grid grid-cols-2 gap-2">
            <div>
              <div className="label text-xs text-muted-foreground">Receipt No.</div>
              <div className="value font-mono font-semibold">{payment.receipt_number}</div>
            </div>
            <div>
              <div className="label text-xs text-muted-foreground">Date</div>
              <div className="value">{format(new Date(payment.payment_date), 'dd MMM yyyy')}</div>
            </div>
            <div>
              <div className="label text-xs text-muted-foreground">Student Name</div>
              <div className="value">{payment.students?.first_name} {payment.students?.last_name}</div>
            </div>
            <div>
              <div className="label text-xs text-muted-foreground">Admission No.</div>
              <div className="value">{payment.students?.admission_number ?? '—'}</div>
            </div>
            <div>
              <div className="label text-xs text-muted-foreground">Class</div>
              <div className="value">{className}</div>
            </div>
            <div>
              <div className="label text-xs text-muted-foreground">Payment Method</div>
              <div className="value">{payment.payment_method}</div>
            </div>
            <div>
              <div className="label text-xs text-muted-foreground">Fee</div>
              <div className="value">{feeName}</div>
            </div>
            {payment.reference_number && (
              <div>
                <div className="label text-xs text-muted-foreground">Reference No.</div>
                <div className="value">{payment.reference_number}</div>
              </div>
            )}
          </div>

          <div className="amount-box border-2 rounded p-3 text-center bg-green-50">
            <div className="text-xs text-muted-foreground mb-1">Amount Paid</div>
            <div className="amount-big text-2xl font-bold text-green-700">
              ₹{payment.amount.toLocaleString()}
            </div>
          </div>

          {payment.notes && (
            <div>
              <div className="text-xs text-muted-foreground">Notes</div>
              <div className="text-sm">{payment.notes}</div>
            </div>
          )}

          <Separator />

          <div className="signatures flex justify-between pt-6">
            <div className="text-center">
              <div className="border-t border-gray-400 pt-1 text-xs text-muted-foreground w-32">Collected By</div>
              <div className="text-xs font-medium mt-1">{payment.profiles?.full_name ?? '—'}</div>
            </div>
            <div className="text-center">
              <div className="border-t border-gray-400 pt-1 text-xs text-muted-foreground w-32">Parent/Guardian</div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}><X className="mr-2 h-4 w-4" /> Close</Button>
          <Button onClick={handlePrint}><Printer className="mr-2 h-4 w-4" /> Print</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ─────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────

export default function PaymentsPage() {
  const { schoolId, school } = useAuth()

  const [search, setSearch] = useState('')
  const [fromDate, setFromDate] = useState(
    format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), 'yyyy-MM-dd')
  )
  const [toDate, setToDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null)

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ['fee-payments-all', schoolId, fromDate, toDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fee_payments')
        .select(`
          id, receipt_number, amount, payment_date, payment_method, reference_number, notes,
          students(first_name, last_name, admission_number),
          student_fee_assignments(
            fee_structures(name),
            students(student_enrollments(classes(name)))
          ),
          profiles!fee_payments_collected_by_fkey(full_name)
        `)
        .eq('school_id', schoolId!)
        .gte('payment_date', fromDate)
        .lte('payment_date', toDate)
        .order('payment_date', { ascending: false })
      if (error) throw error
      return (data ?? []) as unknown as Payment[]
    },
    enabled: !!schoolId,
  })

  const filtered = useMemo(() => {
    if (!search.trim()) return payments
    const q = search.toLowerCase()
    return payments.filter((p) => {
      const studentName = `${p.students?.first_name ?? ''} ${p.students?.last_name ?? ''}`.toLowerCase()
      return studentName.includes(q) || p.receipt_number.toLowerCase().includes(q)
    })
  }, [payments, search])

  const totalCollected = useMemo(() => filtered.reduce((s, p) => s + p.amount, 0), [filtered])

  function exportCSV() {
    const header = ['Receipt No', 'Student', 'Admission No', 'Class', 'Fee', 'Amount', 'Date', 'Method', 'Reference', 'Collected By']
    const rows = filtered.map((p) => {
      const enrollment = p.student_fee_assignments?.students?.student_enrollments?.[0]
      return [
        p.receipt_number,
        `${p.students?.first_name ?? ''} ${p.students?.last_name ?? ''}`,
        p.students?.admission_number ?? '',
        enrollment?.classes?.name ?? '',
        p.student_fee_assignments?.fee_structures?.name ?? '',
        p.amount,
        p.payment_date,
        p.payment_method,
        p.reference_number ?? '',
        p.profiles?.full_name ?? '',
      ]
    })
    const csv = [header, ...rows].map((r) => r.map((v) => `"${v}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `payments-${fromDate}-${toDate}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Receipt className="h-6 w-6" /> Payment Receipts
          </h1>
          <p className="text-muted-foreground mt-1">View and print all payment receipts</p>
        </div>
        <Button variant="outline" onClick={exportCSV} disabled={filtered.length === 0}>
          <Download className="mr-2 h-4 w-4" /> Export CSV
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search by student name or receipt no."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <input
          type="date"
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
        />
        <input
          type="date"
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
        />
      </div>

      {/* Summary */}
      <div className="flex items-center justify-between mb-4 text-sm">
        <span className="text-muted-foreground">{filtered.length} payment(s)</span>
        <span className="font-semibold">
          Total: <span className="text-green-600">₹{totalCollected.toLocaleString()}</span>
        </span>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-2 font-medium">Receipt No.</th>
                <th className="text-left px-4 py-2 font-medium">Student</th>
                <th className="text-left px-4 py-2 font-medium">Class</th>
                <th className="text-right px-4 py-2 font-medium">Amount</th>
                <th className="text-left px-4 py-2 font-medium">Date</th>
                <th className="text-left px-4 py-2 font-medium">Method</th>
                <th className="text-left px-4 py-2 font-medium">Ref No.</th>
                <th className="text-left px-4 py-2 font-medium">Collected By</th>
                <th className="text-right px-4 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const enrollment = p.student_fee_assignments?.students?.student_enrollments?.[0]
                const className = enrollment?.classes?.name ?? '—'
                return (
                  <tr key={p.id} className="border-t hover:bg-muted/20">
                    <td className="px-4 py-2 font-mono text-xs text-primary font-semibold">{p.receipt_number}</td>
                    <td className="px-4 py-2">
                      <div className="font-medium">{p.students?.first_name} {p.students?.last_name}</div>
                      <div className="text-xs text-muted-foreground">{p.students?.admission_number}</div>
                    </td>
                    <td className="px-4 py-2 text-muted-foreground">{className}</td>
                    <td className="px-4 py-2 text-right font-semibold">₹{p.amount.toLocaleString()}</td>
                    <td className="px-4 py-2 text-muted-foreground">{format(new Date(p.payment_date), 'dd MMM yyyy')}</td>
                    <td className="px-4 py-2">
                      <Badge variant="outline" className="text-xs">{p.payment_method}</Badge>
                    </td>
                    <td className="px-4 py-2 text-muted-foreground text-xs">{p.reference_number ?? '—'}</td>
                    <td className="px-4 py-2 text-muted-foreground">{p.profiles?.full_name ?? '—'}</td>
                    <td className="px-4 py-2 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setReceiptPayment(p)}
                      >
                        <Printer className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-muted-foreground">
                    No payments found for the selected range.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <ReceiptDialog
        open={!!receiptPayment}
        onClose={() => setReceiptPayment(null)}
        payment={receiptPayment}
        schoolName={school?.name ?? 'School'}
        schoolLogo={school?.logo_url}
      />
    </div>
  )
}
