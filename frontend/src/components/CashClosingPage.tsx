import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { formatCurrency, formatDate, paymentMethodIcon } from '../format'
import type { CashClosing, CashClosingPayment, CashClosingPreview } from '../types'
import Modal from './Modal'

function saleCountLabel(count: number, canceled: number): string {
  const sales = `${count} ${count === 1 ? 'venda' : 'vendas'}`
  if (canceled === 0) return sales
  return `${sales} · ${canceled} cancelada${canceled === 1 ? '' : 's'} (fora do total)`
}

function differenceResult(difference: number): { text: string; className: string } {
  if (Math.abs(difference) < 0.005) {
    return { text: '✅ Caixa correto', className: 'closing-result-ok' }
  }
  if (difference > 0) {
    return { text: `Sobraram ${formatCurrency(difference)}`, className: 'closing-result-positive' }
  }
  return {
    text: `Faltaram ${formatCurrency(Math.abs(difference))}`,
    className: 'closing-result-negative',
  }
}

function historyDifference(difference: number | null | undefined): {
  text: string
  className: string
} {
  if (difference === null || difference === undefined) return { text: '—', className: '' }
  if (Math.abs(difference) < 0.005) return { text: 'Correto', className: 'text-green' }
  if (difference > 0) {
    return { text: `+${formatCurrency(difference)}`, className: 'text-green' }
  }
  return { text: formatCurrency(difference), className: 'text-red' }
}

function TotalBox({ total }: { total: number }) {
  return (
    <div className="closing-total-box">
      <span>Total de vendas</span>
      <strong>{formatCurrency(total)}</strong>
    </div>
  )
}

function PaymentTable({ payments }: { payments: CashClosingPayment[] }) {
  if (payments.length === 0) {
    return <p className="empty">Nenhuma venda neste período.</p>
  }

  return (
    <table className="table">
      <thead>
        <tr>
          <th>Forma de pagamento</th>
          <th className="align-right">Vendas</th>
          <th className="align-right">Total</th>
        </tr>
      </thead>
      <tbody>
        {payments.map((payment) => (
          <tr key={payment.paymentMethodId}>
            <td>
              {paymentMethodIcon(payment.paymentMethodId)} {payment.paymentMethodName}
            </td>
            <td className="align-right">{payment.salesCount}</td>
            <td className="align-right">{formatCurrency(payment.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function CashBox({
  cashSales,
  cashFund,
  cashCounted,
  difference,
}: {
  cashSales: number
  cashFund: number
  cashCounted: number | null
  difference: number | null
}) {
  const expected = cashSales + cashFund
  const result = difference === null ? null : differenceResult(difference)

  return (
    <div className="closing-cash-box">
      <div className="closing-cash-row">
        <span>Dinheiro das vendas</span>
        <strong>{formatCurrency(cashSales)}</strong>
      </div>
      {cashFund > 0 && (
        <div className="closing-cash-row">
          <span>Troco que já estava na gaveta</span>
          <strong>{formatCurrency(cashFund)}</strong>
        </div>
      )}
      <div className="closing-cash-row closing-cash-expected">
        <span>Esperado na gaveta</span>
        <strong>{formatCurrency(expected)}</strong>
      </div>
      <div className="closing-cash-row">
        <span>Dinheiro contado</span>
        <strong>{cashCounted === null ? '—' : formatCurrency(cashCounted)}</strong>
      </div>
      {result && <div className={`closing-result ${result.className}`}>{result.text}</div>}
    </div>
  )
}

function ClosingDetails({ closing }: { closing: CashClosing }) {
  return (
    <>
      <p className="closing-period">
        Período: {formatDate(closing.periodStart)} até {formatDate(closing.periodEnd)}
      </p>
      <TotalBox total={closing.totalSales} />
      <p className="closing-meta">
        {saleCountLabel(closing.salesCount, closing.canceledSalesCount)}
      </p>
      <PaymentTable payments={closing.payments} />
      <CashBox
        cashSales={closing.cashSales}
        cashFund={closing.cashFund}
        cashCounted={closing.cashCounted ?? null}
        difference={closing.cashDifference ?? null}
      />
    </>
  )
}

export default function CashClosingPage() {
  const [preview, setPreview] = useState<CashClosingPreview | null>(null)
  const [history, setHistory] = useState<CashClosing[]>([])
  const [cashFund, setCashFund] = useState('')
  const [cashCounted, setCashCounted] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [closed, setClosed] = useState<CashClosing | null>(null)
  const [selected, setSelected] = useState<CashClosing | null>(null)

  const load = useCallback(
    () =>
      Promise.all([api.getCashClosingPreview(), api.getCashClosings()])
        .then(([previewData, historyData]) => {
          setPreview(previewData)
          setHistory(historyData)
          setCashFund((current) =>
            current === '' ? String(previewData.suggestedCashFund) : current,
          )
          setError(null)
        })
        .catch((err) => {
          setError(
            err instanceof Error ? err.message : 'Falha ao carregar o fechamento de caixa.',
          )
        })
        .finally(() => setLoading(false)),
    [],
  )

  useEffect(() => {
    load()
  }, [load])

  const cashFundValue = Math.max(0, Number(cashFund) || 0)
  const countedValue = cashCounted.trim() === '' ? null : Number(cashCounted)
  const expected = (preview?.cashSales ?? 0) + cashFundValue
  const difference =
    countedValue === null || Number.isNaN(countedValue) ? null : countedValue - expected
  const canClose =
    preview !== null &&
    countedValue !== null &&
    !Number.isNaN(countedValue) &&
    countedValue >= 0 &&
    !saving

  async function handleConfirm() {
    if (!canClose) return

    setSaving(true)
    setError(null)
    try {
      const closing = await api.createCashClosing({
        cashFund: cashFundValue,
        cashCounted: countedValue,
      })
      setConfirmOpen(false)
      setClosed(closing)
      setCashCounted('')
      setCashFund(String(closing.cashFund))
      setSaving(false)
      setHistory((current) => [closing, ...current])
      setPreview({
        periodStart: closing.periodEnd,
        periodEnd: closing.periodEnd,
        hasPreviousClosing: true,
        salesCount: 0,
        canceledSalesCount: 0,
        totalSales: 0,
        cashSales: 0,
        suggestedCashFund: closing.cashFund,
        payments: [],
      })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao fechar o caixa.')
      setSaving(false)
    }
  }

  if (closed) {
    return (
      <div className="closing-success">
        <div className="sale-success-icon">✅</div>
        <h2>Caixa fechado</h2>
        <ClosingDetails closing={closed} />
        <button className="btn btn-primary btn-big" onClick={() => setClosed(null)}>
          Concluir
        </button>
      </div>
    )
  }

  return (
    <div className="closing-page">
      <div className="toolbar">
        <h2>🔒 Fechamento de caixa</h2>
        <button
          className="btn"
          onClick={() => {
            setLoading(true)
            load()
          }}
          disabled={loading || saving}
        >
          Atualizar
        </button>
      </div>

      {error && !confirmOpen && <p className="form-error">{error}</p>}

      {loading ? (
        <p className="empty">Carregando...</p>
      ) : preview ? (
        <>
          <div className="closing-card">
            <p className="closing-period">
              {preview.hasPreviousClosing
                ? `Vendas desde o último fechamento: ${formatDate(preview.periodStart)}`
                : `Primeiro fechamento: inclui as vendas desde ${formatDate(preview.periodStart)}`}
            </p>
            <TotalBox total={preview.totalSales} />
            <p className="closing-meta">
              {saleCountLabel(preview.salesCount, preview.canceledSalesCount)}
            </p>
            <PaymentTable payments={preview.payments} />
          </div>

          <div className="closing-card">
            <h3>Conferência do dinheiro</h3>
            <div className="closing-inputs">
              <label>
                Troco que já estava na gaveta (R$)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={cashFund}
                  onChange={(e) => setCashFund(e.target.value)}
                />
              </label>
              <label>
                Dinheiro contado agora (R$)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={cashCounted}
                  onChange={(e) => setCashCounted(e.target.value)}
                  placeholder="Digite o valor contado"
                />
              </label>
            </div>
            <CashBox
              cashSales={preview.cashSales}
              cashFund={cashFundValue}
              cashCounted={countedValue}
              difference={difference}
            />
          </div>

          <button
            className="btn btn-primary btn-big"
            onClick={() => {
              setError(null)
              setConfirmOpen(true)
            }}
            disabled={!canClose}
          >
            Fechar caixa
          </button>
          {!canClose && (
            <p className="field-hint">Digite o dinheiro contado para poder fechar o caixa.</p>
          )}
        </>
      ) : null}

      <div className="closing-history">
        <div className="toolbar">
          <h2>Fechamentos anteriores</h2>
        </div>

        {history.length === 0 ? (
          <p className="empty">Nenhum fechamento ainda.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Fechado em</th>
                <th className="align-right">Vendas</th>
                <th className="align-right">Total</th>
                <th className="align-right">Diferença</th>
                <th className="align-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {history.map((closing) => {
                const result = historyDifference(closing.cashDifference)
                return (
                  <tr key={closing.id}>
                    <td>{formatDate(closing.periodEnd)}</td>
                    <td className="align-right">{closing.salesCount}</td>
                    <td className="align-right">{formatCurrency(closing.totalSales)}</td>
                    <td className={`align-right ${result.className}`}>{result.text}</td>
                    <td className="align-right">
                      <button
                        className="btn btn-small"
                        onClick={() => setSelected(closing)}
                      >
                        Ver
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {confirmOpen && preview && (
        <Modal title="Fechar o caixa agora?" onClose={() => setConfirmOpen(false)}>
          <p className="closing-period">
            {preview.hasPreviousClosing
              ? `Período: ${formatDate(preview.periodStart)} até agora`
              : `Primeiro fechamento: ${formatDate(preview.periodStart)} até agora`}
          </p>
          <TotalBox total={preview.totalSales} />
          <p className="closing-meta">
            {saleCountLabel(preview.salesCount, preview.canceledSalesCount)}
          </p>
          <CashBox
            cashSales={preview.cashSales}
            cashFund={cashFundValue}
            cashCounted={countedValue}
            difference={difference}
          />

          {error && <p className="form-error">{error}</p>}

          <p className="field-hint">
            Depois de fechar, as vendas continuam funcionando normalmente. O próximo fechamento
            começa agora.
          </p>

          <div className="form-actions">
            <button
              type="button"
              className="btn"
              onClick={() => setConfirmOpen(false)}
              disabled={saving}
            >
              Voltar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleConfirm}
              disabled={saving}
            >
              {saving ? 'Fechando...' : 'Confirmar fechamento'}
            </button>
          </div>
        </Modal>
      )}

      {selected && (
        <Modal title="Detalhes do fechamento" onClose={() => setSelected(null)}>
          <ClosingDetails closing={selected} />
          <div className="form-actions">
            <button type="button" className="btn" onClick={() => setSelected(null)}>
              Fechar
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
