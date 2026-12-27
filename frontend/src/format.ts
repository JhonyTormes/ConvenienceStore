import type { StockMovementType } from './types'

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

export function parseDecimal(value: string): number {
  const trimmed = value.trim().replace(/\s/g, '')
  if (!trimmed) return NaN
  if (trimmed.includes(',')) {
    return Number(trimmed.replace(/\./g, '').replace(',', '.'))
  }
  return Number(trimmed)
}

export function formatDecimalInput(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatDate(value: string): string {
  return new Date(value).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function movementTypeLabel(type: StockMovementType): string {
  switch (type) {
    case 1:
      return 'Entrada'
    case 2:
      return 'Saída'
    case 3:
      return 'Ajuste'
  }
}

export function paymentMethodIcon(methodId: number): string {
  switch (methodId) {
    case 1:
      return '💵'
    case 2:
      return '💳'
    case 3:
      return '📱'
    case 4:
      return '⚡'
    default:
      return '💲'
  }
}
