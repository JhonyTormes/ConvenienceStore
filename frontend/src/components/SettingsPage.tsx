import { useEffect, useState } from 'react'
import {
  DEFAULT_SHORTCUTS,
  SHORTCUT_DESCRIPTIONS,
  SHORTCUT_LABELS,
  normalizeKey,
  type ShortcutAction,
  type Shortcuts,
} from '../shortcuts'

interface SettingsPageProps {
  shortcuts: Shortcuts
  onChange: (shortcuts: Shortcuts) => void
}

const ACTIONS = Object.keys(SHORTCUT_LABELS) as ShortcutAction[]

export default function SettingsPage({ shortcuts, onChange }: SettingsPageProps) {
  const [section, setSection] = useState<'menu' | 'shortcuts'>('menu')
  const [listening, setListening] = useState<ShortcutAction | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!listening) return
    const action = listening
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        setListening(null)
        return
      }
      if (e.ctrlKey || e.altKey || e.metaKey) return
      const key = normalizeKey(e.key)
      if (!key) return
      e.preventDefault()
      const other = ACTIONS.find((item) => item !== action && shortcuts[item] === key)
      if (other) {
        setError(
          `A tecla ${key.toUpperCase()} já é usada para "${SHORTCUT_LABELS[other]}". Escolha outra tecla.`,
        )
        return
      }
      onChange({ ...shortcuts, [action]: key })
      setListening(null)
      setError(null)
      setMessage(`Tecla de "${SHORTCUT_LABELS[action]}" alterada para ${key.toUpperCase()}.`)
    }
    window.addEventListener('keydown', handleKey, true)
    return () => window.removeEventListener('keydown', handleKey, true)
  }, [listening, shortcuts, onChange])

  function startListening(action: ShortcutAction) {
    setListening(action)
    setMessage(null)
    setError(null)
  }

  function restoreDefaults() {
    onChange({ ...DEFAULT_SHORTCUTS })
    setListening(null)
    setError(null)
    setMessage('Teclas padrão restauradas: F para finalizar e X para quantidade.')
  }

  function openShortcuts() {
    setSection('shortcuts')
    setListening(null)
    setError(null)
    setMessage(null)
  }

  function goBack() {
    setSection('menu')
    setListening(null)
    setError(null)
    setMessage(null)
  }

  if (section === 'menu') {
    return (
      <div className="settings-page">
        <section className="closing-card settings-card">
          <h2>⚙️ Configurações</h2>
          <p className="field-hint settings-hint">Escolha o que deseja configurar.</p>

          <div className="settings-list">
            <button className="settings-item" onClick={openShortcuts}>
              <span className="settings-item-icon">⌨️</span>
              <span className="settings-item-info">
                <strong>Teclas de função</strong>
                <span>Escolher as letras usadas para finalizar a venda e digitar a quantidade.</span>
              </span>
              <span className="settings-item-arrow">›</span>
            </button>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="settings-page">
      <section className="closing-card settings-card">
        <button className="btn settings-back" onClick={goBack}>
          ← Voltar
        </button>
        <h2>⌨️ Teclas de função</h2>
        <p className="field-hint settings-hint">
          Escolha as letras usadas durante a venda. As teclas 1, 2, 3... e Enter continuam
          funcionando normalmente.
        </p>

        {ACTIONS.map((action) => (
          <div key={action} className="shortcut-row">
            <div className="shortcut-info">
              <strong>{SHORTCUT_LABELS[action]}</strong>
              <span>{SHORTCUT_DESCRIPTIONS[action]}</span>
            </div>
            <div className="shortcut-control">
              <kbd className="shortcut-key">{shortcuts[action].toUpperCase()}</kbd>
              <button className="btn" onClick={() => startListening(action)}>
                {listening === action ? 'Pressione uma tecla...' : 'Alterar tecla'}
              </button>
            </div>
          </div>
        ))}

        {listening && (
          <p className="shortcut-listening">
            Pressione a nova letra no teclado (Esc para cancelar).
          </p>
        )}
        {error && <p className="form-error">{error}</p>}
        {message && <p className="shortcut-success">{message}</p>}

        <div className="form-actions">
          <button className="btn" onClick={restoreDefaults}>
            Restaurar padrão
          </button>
        </div>
      </section>
    </div>
  )
}
