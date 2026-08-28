import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatDate(date: string | Date, options?: Intl.DateTimeFormatOptions): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...options,
  }).format(d)
}

export function formatDateTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim()
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout>
  return (...args: Parameters<T>) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}

export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str
  return str.slice(0, maxLength) + '...'
}

export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
}

export function getAttendanceStatusColor(status: string): string {
  const colors: Record<string, string> = {
    PRESENT: 'text-green-700 bg-green-50 border-green-200',
    ABSENT: 'text-red-700 bg-red-50 border-red-200',
    LATE: 'text-yellow-700 bg-yellow-50 border-yellow-200',
    EXCUSED: 'text-blue-700 bg-blue-50 border-blue-200',
  }
  return colors[status] ?? 'text-gray-700 bg-gray-50 border-gray-200'
}

export function getFeeStatusColor(status: string): string {
  const colors: Record<string, string> = {
    PAID: 'text-green-700 bg-green-50',
    PENDING: 'text-yellow-700 bg-yellow-50',
    PARTIAL: 'text-blue-700 bg-blue-50',
    OVERDUE: 'text-red-700 bg-red-50',
    WAIVED: 'text-gray-700 bg-gray-50',
  }
  return colors[status] ?? 'text-gray-700 bg-gray-50'
}

export function getAdmissionStatusColor(status: string): string {
  const colors: Record<string, string> = {
    APPLIED: 'text-blue-700 bg-blue-50',
    UNDER_REVIEW: 'text-yellow-700 bg-yellow-50',
    APPROVED: 'text-green-700 bg-green-50',
    REJECTED: 'text-red-700 bg-red-50',
    WAITLISTED: 'text-purple-700 bg-purple-50',
    ENROLLED: 'text-emerald-700 bg-emerald-50',
  }
  return colors[status] ?? 'text-gray-700 bg-gray-50'
}
