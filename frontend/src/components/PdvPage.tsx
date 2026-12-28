import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { formatCurrency } from '../format'
import type { Shortcuts } from '../shortcuts'
import type { Product, Sale } from '../types'
import Modal from './Modal'
import PaymentModal from './PaymentModal'

interface CartItem {
  productId: number
  name: string
  price: number
  quantity: number
}

interface PdvPageProps {
  shortcuts: Shortcuts
  onOpenClosing: () => void
}

export default function PdvPage({ shortcuts, onOpenClosing }: PdvPageProps) {
  const [term, setTerm] = useState('')
  const [results, setResults] = useState<Product[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [finishedSale, setFinishedSale] = useState<Sale | null>(null)
  const [confirmClosingOpen, setConfirmClosingOpen] = useState(false)
  const [mode, setMode] = useState<'product' | 'quantity'>('product')
  const [pendingQuantity, setPendingQuantity] = useState(1)
  const inputRef = useRef<HTMLInputElement>(null)

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!paymentOpen && !finishedSale && !confirmClosingOpen) inputRef.current?.focus()
  }, [paymentOpen, finishedSale, confirmClosingOpen])

  useEffect(() => {
    function handleGlobalKey(e: KeyboardEvent) {
      if (e.key.toLowerCase() !== shortcuts.finalize) return
      if (paymentOpen || finishedSale || cart.length === 0) return
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' && (target as HTMLInputElement).value.trim() !== '') return
      e.preventDefault()
      setPaymentOpen(true)
    }
    window.addEventListener('keydown', handleGlobalKey)
    return () => window.removeEventListener('keydown', handleGlobalKey)
  }, [cart.length, paymentOpen, finishedSale, shortcuts.finalize])

  useEffect(() => {
    if (mode !== 'product') return
    const timer = setTimeout(async () => {
      const search = term.trim()
      if (!search) {
        setResults([])
        return
      }
      try {
        setResults(await api.getProducts(search))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Falha ao buscar produtos.')
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [term, mode])

  async function handleScan() {
    const code = term.trim()
    if (!code) return
    try {
      const product = await api.getByBarcode(code)
      addToCart(product)
      setTerm('')
      setError(null)
    } catch {
      // no exact barcode match; keep showing name search results
    }
  }

  function addToCart(product: Product) {
    const quantity = pendingQuantity
    setPendingQuantity(1)
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id)
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + quantity } : i,
        )
      }
      return [
        ...prev,
        { productId: product.id, name: product.name, price: product.price, quantity },
      ]
    })
    setError(null)
    setResults([])
    setTerm('')
  }

  function changeQuantity(productId: number, delta: number) {
    setCart((prev) =>
      prev
        .map((i) =>
          i.productId === productId ? { ...i, quantity: Math.max(1, i.quantity + delta) } : i,
        )
        .filter((i) => i.quantity > 0),
    )
  }

  function removeItem(productId: number) {
    setCart((prev) => prev.filter((i) => i.productId !== productId))
  }

  function clearCart() {
    setCart([])
    setError(null)
  }

  if (finishedSale) {
    return (
      <div className="sale-success">
        <div className="sale-success-icon">✅</div>
        <h2>Venda finalizada!</h2>
        <p className="sale-success-total">
          Total: <strong>{formatCurrency(finishedSale.totalAmount)}</strong>
        </p>
        <p className="sale-success-payment">
          Pagamento: {formatCurrency(finishedSale.amountPaid)}
        </p>
        {finishedSale.changeAmount > 0 && (
          <p className="sale-success-change">
            Troco: <strong>{formatCurrency(finishedSale.changeAmount)}</strong>
          </p>
        )}
        <button
          className="btn btn-big btn-primary"
          onClick={() => {
            setFinishedSale(null)
            setCart([])
            setTerm('')
            setResults([])
            setMode('product')
            setPendingQuantity(1)
            inputRef.current?.focus()
          }}
        >
          🛒 Nova venda
        </button>
      </div>
    )
  }

  return (
    <div className="pdv">
      <section className="pdv-left">
        <input
          ref={inputRef}
          className="pdv-search"
          placeholder={
            mode === 'quantity'
              ? '🔢 Digite a quantidade e aperte Enter'
              : '🔍 Buscar produto ou bipar código'
          }
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          onKeyDown={(e) => {
            if (e.key.toLowerCase() === shortcuts.quantity) {
              e.preventDefault()
              setTerm('')
              setMode((m) => (m === 'product' ? 'quantity' : 'product'))
              return
            }
            if (mode === 'quantity') {
              if (e.key === 'Escape') {
                e.preventDefault()
                setTerm('')
                setMode('product')
                return
              }
              if (e.key === 'Enter') {
                e.preventDefault()
                const qty = parseInt(term.trim(), 10)
                if (!Number.isNaN(qty) && qty > 0) setPendingQuantity(qty)
                setTerm('')
                setMode('product')
                return
              }
              return
            }
            if (e.key === 'Enter') {
              e.preventDefault()
              handleScan()
            }
          }}
        />

        {mode === 'quantity' && (
          <p className="pdv-qty-hint">
            Modo quantidade: digite a quantidade e aperte Enter (Esc para cancelar).
          </p>
        )}
        {mode === 'product' && pendingQuantity > 1 && (
          <p className="pdv-qty-hint">
            Próximo produto entra com {pendingQuantity} unidade(s).
          </p>
        )}

        {error && <p className="form-error">{error}</p>}

        {results.length > 0 && (
          <div className="product-grid">
            {results.map((p) => (
              <button key={p.id} className="product-card" onClick={() => addToCart(p)}>
                <span className="product-card-name">{p.name}</span>
                <span className="product-card-price">{formatCurrency(p.price)}</span>
                <span
                  className={`product-card-stock ${p.stockQuantity === 0 ? 'text-red' : ''}`}
                >
                  Estoque: {p.stockQuantity}
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="pdv-help">
          <p>💡 Digite o nome do produto e toque nele, ou bata o código de barras. Aperte {shortcuts.quantity.toUpperCase()} para digitar a quantidade e {shortcuts.finalize.toUpperCase()} para finalizar a venda.</p>
        </div>
      </section>

      <section className="pdv-right">
        <div className="pdv-cart-header">
          <h2>🛒 Itens da venda</h2>
          {cart.length > 0 ? (
            <button className="btn btn-small" onClick={clearCart}>
              Limpar
            </button>
          ) : (
            <button
              type="button"
              className="link-label"
              onClick={() => setConfirmClosingOpen(true)}
            >
              🔒 Fechar caixa
            </button>
          )}
        </div>

        {cart.length === 0 ? (
          <p className="empty">Nenhum item ainda.</p>
        ) : (
          <ul className="cart-list">
            {cart.map((item) => (
              <li key={item.productId} className="cart-item">
                <div className="cart-item-info">
                  <span className="cart-item-name">{item.name}</span>
                  <span className="cart-item-price">
                    {formatCurrency(item.price)} x {item.quantity}
                  </span>
                </div>
                <div className="cart-item-controls">
                  <button
                    className="btn btn-round"
                    onClick={() => changeQuantity(item.productId, -1)}
                    aria-label="Diminuir quantidade"
                  >
                    −
                  </button>
                  <span className="cart-item-qty">{item.quantity}</span>
                  <button
                    className="btn btn-round"
                    onClick={() => changeQuantity(item.productId, 1)}
                    aria-label="Aumentar quantidade"
                  >
                    +
                  </button>
                  <span className="cart-item-subtotal">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                  <button
                    className="btn btn-round btn-danger"
                    onClick={() => removeItem(item.productId)}
                    aria-label="Remover item"
                  >
                    ✕
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="pdv-total">
          <span>TOTAL</span>
          <strong>{formatCurrency(total)}</strong>
        </div>

        <button
          className="btn btn-big btn-primary"
          disabled={cart.length === 0}
          onClick={() => setPaymentOpen(true)}
        >
          💰 Finalizar venda
        </button>
      </section>

      {paymentOpen && (
        <PaymentModal
          total={total}
          items={cart.map((i) => ({ productId: i.productId, quantity: i.quantity }))}
          finalizeKey={shortcuts.finalize}
          onClose={() => setPaymentOpen(false)}
          onComplete={(sale) => {
            setPaymentOpen(false)
            setFinishedSale(sale)
          }}
        />
      )}

      {confirmClosingOpen && (
        <Modal
          title="Abrir o fechamento de caixa?"
          onClose={() => setConfirmClosingOpen(false)}
        >
          <p>
            Você vai conferir as vendas e o dinheiro. Nada será gravado até você confirmar.
          </p>
          <div className="form-actions">
            <button
              type="button"
              className="btn"
              onClick={() => setConfirmClosingOpen(false)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setConfirmClosingOpen(false)
                onOpenClosing()
              }}
            >
              Abrir fechamento
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
