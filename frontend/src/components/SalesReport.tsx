import { useState } from 'react'

function toDateValue(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

type Preset = 'today' | 'last7' | 'month'

function presetRange(preset: Preset): { from: string; to: string } {
  const today = new Date()
  const to = toDateValue(today)

  if (preset === 'today') return { from: to, to }

  if (preset === 'last7') {
    const start = new Date(today)
    start.setDate(start.getDate() - 6)
    return { from: toDateValue(start), to }
  }

  const start = new Date(today.getFullYear(), today.getMonth(), 1)
  return { from: toDateValue(start), to }
}

const REPORTS = [{ id: 'sales', label: 'Vendas por período' }]

export default function SalesReport() {
  const initial = presetRange('month')
  const [reportId, setReportId] = useState('sales')
  const [from, setFrom] = useState(initial.from)
  const [to, setTo] = useState(initial.to)
  const [error, setError] = useState<string | null>(null)

  function applyPreset(preset: Preset) {
    const range = presetRange(preset)
    setFrom(range.from)
    setTo(range.to)
    setError(null)
  }

  function openReport() {
    if (!from || !to) {
      setError('Informe a data inicial e a data final.')
      return
    }
    if (from > to) {
      setError('A data inicial não pode ser depois da data final.')
      return
    }

    setError(null)
    const params = new URLSearchParams({ from, to })
    const url = `/api/reports/${reportId}/print?${params.toString()}`
    const opened = window.open(url, '_blank')
    if (!opened) {
      setError('Não foi possível abrir o relatório. Verifique se o navegador bloqueou a nova aba.')
    }
  }

  return (
    <div className="report-page">
      <div className="toolbar">
        <h2>📈 Relatório</h2>
      </div>

      <div className="closing-card">
        <h3>Escolha o relatório e o período</h3>

        <label className="report-field">
          Relatório
          <select value={reportId} onChange={(e) => setReportId(e.target.value)}>
            {REPORTS.map((report) => (
              <option key={report.id} value={report.id}>
                {report.label}
              </option>
            ))}
          </select>
        </label>

        <div className="report-presets">
          <button type="button" className="btn" onClick={() => applyPreset('today')}>
            Hoje
          </button>
          <button type="button" className="btn" onClick={() => applyPreset('last7')}>
            Últimos 7 dias
          </button>
          <button type="button" className="btn" onClick={() => applyPreset('month')}>
            Este mês
          </button>
        </div>

        <div className="closing-inputs">
          <label>
            Data inicial
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              max={to || undefined}
            />
          </label>
          <label>
            Data final
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              min={from || undefined}
            />
          </label>
        </div>

        {error && <p className="form-error">{error}</p>}

        <button type="button" className="btn btn-primary" onClick={openReport}>
          Abrir relatório
        </button>
        <p className="field-hint report-hint">
          O relatório será aberto em uma nova aba, pronto para imprimir.
        </p>
      </div>
    </div>
  )
}
