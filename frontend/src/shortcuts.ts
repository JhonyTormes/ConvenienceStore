export type ShortcutAction = 'finalize' | 'quantity'

export interface Shortcuts {
  finalize: string
  quantity: string
}

export const DEFAULT_SHORTCUTS: Shortcuts = {
  finalize: 'f',
  quantity: 'x',
}

export const SHORTCUT_LABELS: Record<ShortcutAction, string> = {
  finalize: 'Finalizar venda',
  quantity: 'Digitar quantidade',
}

export const SHORTCUT_DESCRIPTIONS: Record<ShortcutAction, string> = {
  finalize:
    'No caixa, abre a tela de pagamento. Na tela de pagamento, preenche o valor total no dinheiro ou confirma a venda.',
  quantity: 'No caixa, muda para digitar a quantidade do próximo produto.',
}

const STORAGE_KEY = 'shortcuts'

export function normalizeKey(key: string): string | null {
  const lower = key.toLowerCase()
  return /^[a-z]$/.test(lower) ? lower : null
}

export function getInitialShortcuts(): Shortcuts {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<Shortcuts> | null
    if (!stored) return DEFAULT_SHORTCUTS
    const finalize = typeof stored.finalize === 'string' ? normalizeKey(stored.finalize) : null
    const quantity = typeof stored.quantity === 'string' ? normalizeKey(stored.quantity) : null
    if (!finalize || !quantity || finalize === quantity) return DEFAULT_SHORTCUTS
    return { finalize, quantity }
  } catch {
    return DEFAULT_SHORTCUTS
  }
}

export function saveShortcuts(shortcuts: Shortcuts) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(shortcuts))
}
