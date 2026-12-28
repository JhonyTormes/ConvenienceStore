import { useEffect, useState } from 'react'
import { api } from './api'
import CashClosingPage from './components/CashClosingPage'
import CustomerFormModal from './components/CustomerFormModal'
import MovementsModal from './components/MovementsModal'
import PaymentMethodFormModal from './components/PaymentMethodFormModal'
import PdvPage from './components/PdvPage'
import ProductFormModal from './components/ProductFormModal'
import SalesHistory from './components/SalesHistory'
import SalesReport from './components/SalesReport'
import SettingsPage from './components/SettingsPage'
import StockAdjustModal from './components/StockAdjustModal'
import { formatCurrency, formatDate, movementTypeLabel, paymentMethodIcon } from './format'
import { getInitialShortcuts, saveShortcuts, type Shortcuts } from './shortcuts'
import { applyTheme, getInitialTheme, saveTheme, type Theme } from './theme'
import type { Customer, PaymentMethod, Product, StockMovement } from './types'

type Tab =
  | 'pdv'
  | 'products'
  | 'sales'
  | 'report'
  | 'movements'
  | 'customers'
  | 'payments'
  | 'settings'

const TABS: { id: Tab; label: string }[] = [
  { id: 'pdv', label: '🛒 Caixa' },
  { id: 'products', label: '📦 Produtos' },
  { id: 'sales', label: '🧾 Vendas' },
  { id: 'report', label: '📈 Relatório' },
  { id: 'movements', label: '📊 Estoque' },
  { id: 'customers', label: '👥 Clientes' },
  { id: 'payments', label: '💳 Pagamentos' },
  { id: 'settings', label: '⚙️ Configurações' },
]

export default function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const [shortcuts, setShortcuts] = useState<Shortcuts>(getInitialShortcuts)
  const [tab, setTab] = useState<Tab>('pdv')
  const [closingOpen, setClosingOpen] = useState(false)
  const [products, setProducts] = useState<Product[] | null>(null)
  const [movements, setMovements] = useState<StockMovement[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [adjustProduct, setAdjustProduct] = useState<Product | null>(null)
  const [movementsProduct, setMovementsProduct] = useState<Product | null>(null)

  const [customers, setCustomers] = useState<Customer[] | null>(null)
  const [customerSearch, setCustomerSearch] = useState('')
  const [customerFormOpen, setCustomerFormOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)

  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[] | null>(null)
  const [paymentFormOpen, setPaymentFormOpen] = useState(false)
  const [editingPayment, setEditingPayment] = useState<PaymentMethod | null>(null)

  const loading = products === null
  const customersLoading = customers === null

  useEffect(() => {
    applyTheme(theme)
    saveTheme(theme)
  }, [theme])

  useEffect(() => {
    saveShortcuts(shortcuts)
  }, [shortcuts])

  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const data = await api.getProducts(search || undefined)
        if (!cancelled) {
          setProducts(data)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setProducts([])
          setError(err instanceof Error ? err.message : 'Falha ao carregar produtos.')
        }
      }
    }, 300)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [search])

  useEffect(() => {
    if (tab !== 'movements') return
    let cancelled = false
    api
      .getStockMovements()
      .then((data) => {
        if (!cancelled) setMovements(data)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Falha ao carregar movimentos.')
      })
    return () => {
      cancelled = true
    }
  }, [tab])

  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const data = await api.getCustomers(customerSearch || undefined)
        if (!cancelled) {
          setCustomers(data)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setCustomers([])
          setError(err instanceof Error ? err.message : 'Falha ao carregar clientes.')
        }
      }
    }, 300)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [customerSearch])

  async function reloadProducts() {
    try {
      setProducts(await api.getProducts(search || undefined))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao carregar produtos.')
    }
  }

  async function reloadMovements() {
    try {
      setMovements(await api.getStockMovements())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao carregar movimentos.')
    }
  }

  async function handleDelete(product: Product) {
    if (!window.confirm(`Excluir "${product.name}"?`)) return
    try {
      await api.deleteProduct(product.id)
      await reloadProducts()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Falha ao excluir produto.')
    }
  }

  function openNewProduct() {
    setEditingProduct(null)
    setFormOpen(true)
  }

  function openEditProduct(product: Product) {
    setEditingProduct(product)
    setFormOpen(true)
  }

  async function reloadCustomers() {
    try {
      setCustomers(await api.getCustomers(customerSearch || undefined))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao carregar clientes.')
    }
  }

  async function handleDeleteCustomer(customer: Customer) {
    if (!window.confirm(`Excluir "${customer.name}"?`)) return
    try {
      await api.deleteCustomer(customer.id)
      await reloadCustomers()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Falha ao excluir cliente.')
    }
  }

  function openNewCustomer() {
    setEditingCustomer(null)
    setCustomerFormOpen(true)
  }

  function openEditCustomer(customer: Customer) {
    setEditingCustomer(customer)
    setCustomerFormOpen(true)
  }

  async function reloadPaymentMethods() {
    try {
      setPaymentMethods(await api.getPaymentMethods())
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao carregar as formas de pagamento.')
    }
  }

  useEffect(() => {
    let cancelled = false
    api
      .getPaymentMethods()
      .then((data) => {
        if (!cancelled) setPaymentMethods(data)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Falha ao carregar as formas de pagamento.')
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function handleTogglePayment(paymentMethod: PaymentMethod) {
    try {
      await api.updatePaymentMethod(paymentMethod.id, {
        name: paymentMethod.name,
        isActive: !paymentMethod.isActive,
      })
      await reloadPaymentMethods()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Falha ao atualizar a forma de pagamento.')
    }
  }

  async function handleDeletePayment(paymentMethod: PaymentMethod) {
    if (!window.confirm(`Excluir "${paymentMethod.name}"?`)) return
    try {
      await api.deletePaymentMethod(paymentMethod.id)
      await reloadPaymentMethods()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Falha ao excluir a forma de pagamento.')
    }
  }

  function openNewPayment() {
    setEditingPayment(null)
    setPaymentFormOpen(true)
  }

  function openEditPayment(paymentMethod: PaymentMethod) {
    setEditingPayment(paymentMethod)
    setPaymentFormOpen(true)
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>MP Conveniência</h1>
        <div className="header-actions">
          <nav>
            {TABS.map((t) => (
              <button
                key={t.id}
                className={`tab ${tab === t.id ? 'tab-active' : ''}`}
                onClick={() => {
                  setTab(t.id)
                  setClosingOpen(false)
                }}
              >
                {t.label}
              </button>
            ))}
          </nav>
          <button
            className="btn theme-toggle"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? '☀️ Modo claro' : '🌙 Modo escuro'}
          </button>
        </div>
      </header>

      <main>
        {error && tab !== 'pdv' && <p className="form-error">{error}</p>}

        {tab === 'pdv' &&
          (closingOpen ? (
            <CashClosingPage onBack={() => setClosingOpen(false)} />
          ) : (
            <PdvPage shortcuts={shortcuts} onOpenClosing={() => setClosingOpen(true)} />
          ))}

        {tab === 'products' && (
          <>
            <div className="toolbar">
              <input
                className="search"
                placeholder="Buscar produtos..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button className="btn btn-primary" onClick={openNewProduct}>
                ➕ Novo produto
              </button>
            </div>

            {loading ? (
              <p className="empty">Carregando...</p>
            ) : products.length === 0 ? (
              <p className="empty">Nenhum produto encontrado.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Descrição</th>
                    <th>Código de barras</th>
                    <th className="align-right">Preço</th>
                    <th className="align-right">Estoque</th>
                    <th className="align-right">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="product-name">{p.name}</td>
                      <td className="product-description">{p.description || '-'}</td>
                      <td>{p.barcode || '-'}</td>
                      <td className="align-right">{formatCurrency(p.price)}</td>
                      <td className={`align-right ${p.stockQuantity === 0 ? 'text-red' : ''}`}>
                        {p.stockQuantity}
                      </td>
                      <td className="align-right actions">
                        <button className="btn btn-small" onClick={() => openEditProduct(p)}>
                          Editar
                        </button>
                        <button className="btn btn-small" onClick={() => setAdjustProduct(p)}>
                          Ajustar estoque
                        </button>
                        <button className="btn btn-small" onClick={() => setMovementsProduct(p)}>
                          Histórico
                        </button>
                        <button className="btn btn-small btn-danger" onClick={() => handleDelete(p)}>
                          Excluir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}

        {tab === 'sales' && <SalesHistory />}

        {tab === 'report' && <SalesReport />}

        {tab === 'movements' && (
          <div className="movements-panel">
            <div className="toolbar">
              <h2>📊 Histórico de estoque</h2>
              <button className="btn" onClick={reloadMovements}>
                Atualizar
              </button>
            </div>

            {movements.length === 0 ? (
              <p className="empty">Nenhum movimento ainda.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Produto</th>
                    <th>Tipo</th>
                    <th className="align-right">Quantidade</th>
                    <th className="align-right">Saldo</th>
                    <th>Motivo</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map((m) => (
                    <tr key={m.id}>
                      <td>{formatDate(m.createdAt)}</td>
                      <td>{m.productName}</td>
                      <td>
                        <span className={`badge badge-${m.type}`}>{movementTypeLabel(m.type)}</span>
                      </td>
                      <td
                        className={`align-right ${m.quantityChange > 0 ? 'text-green' : 'text-red'}`}
                      >
                        {m.quantityChange > 0 ? '+' : ''}
                        {m.quantityChange}
                      </td>
                      <td className="align-right">{m.stockAfter}</td>
                      <td>{m.reason || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
        {tab === 'customers' && (
          <>
            <div className="toolbar">
              <input
                className="search"
                placeholder="Buscar clientes..."
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
              />
              <button className="btn btn-primary" onClick={openNewCustomer}>
                ➕ Novo cliente
              </button>
            </div>

            {customersLoading ? (
              <p className="empty">Carregando...</p>
            ) : customers.length === 0 ? (
              <p className="empty">Nenhum cliente encontrado.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>CPF</th>
                    <th>Telefone</th>
                    <th className="align-right">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td className="product-name">{c.name}</td>
                      <td>{c.cpf || '-'}</td>
                      <td>{c.phone || '-'}</td>
                      <td className="align-right actions">
                        <button className="btn btn-small" onClick={() => openEditCustomer(c)}>
                          Editar
                        </button>
                        <button
                          className="btn btn-small btn-danger"
                          onClick={() => handleDeleteCustomer(c)}
                        >
                          Excluir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
        {tab === 'payments' && (
          <>
            <div className="toolbar">
              <h2>💳 Formas de pagamento</h2>
              <button className="btn btn-primary" onClick={openNewPayment}>
                ➕ Nova forma
              </button>
            </div>

            {paymentMethods === null ? (
              <p className="empty">Carregando...</p>
            ) : paymentMethods.length === 0 ? (
              <p className="empty">Nenhuma forma de pagamento cadastrada.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Situação</th>
                    <th className="align-right">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {paymentMethods.map((pm) => (
                    <tr key={pm.id}>
                      <td className="product-name">
                        {paymentMethodIcon(pm.id)} {pm.name}
                      </td>
                      <td>
                        <span className={pm.isActive ? 'text-green' : 'text-red'}>
                          {pm.isActive ? 'Ativa' : 'Desativada'}
                        </span>
                      </td>
                      <td className="align-right actions">
                        <button
                          className="btn btn-small"
                          onClick={() => handleTogglePayment(pm)}
                        >
                          {pm.isActive ? 'Desativar' : 'Ativar'}
                        </button>
                        <button className="btn btn-small" onClick={() => openEditPayment(pm)}>
                          Editar
                        </button>
                        <button
                          className="btn btn-small btn-danger"
                          onClick={() => handleDeletePayment(pm)}
                        >
                          Excluir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <p className="field-hint">
              Formas desativadas não aparecem na tela de pagamento do caixa. Formas que já foram
              usadas em vendas não podem ser excluídas.
            </p>
          </>
        )}

        {tab === 'settings' && (
          <SettingsPage shortcuts={shortcuts} onChange={setShortcuts} />
        )}
      </main>

      {formOpen && (
        <ProductFormModal
          product={editingProduct}
          onClose={() => setFormOpen(false)}
          onSaved={() => {
            setFormOpen(false)
            reloadProducts()
          }}
        />
      )}

      {adjustProduct && (
        <StockAdjustModal
          product={adjustProduct}
          onClose={() => setAdjustProduct(null)}
          onSaved={() => {
            setAdjustProduct(null)
            reloadProducts()
          }}
        />
      )}

      {movementsProduct && (
        <MovementsModal product={movementsProduct} onClose={() => setMovementsProduct(null)} />
      )}

      {customerFormOpen && (
        <CustomerFormModal
          customer={editingCustomer}
          onClose={() => setCustomerFormOpen(false)}
          onSaved={() => {
            setCustomerFormOpen(false)
            reloadCustomers()
          }}
        />
      )}

      {paymentFormOpen && (
        <PaymentMethodFormModal
          paymentMethod={editingPayment}
          onClose={() => setPaymentFormOpen(false)}
          onSaved={() => {
            setPaymentFormOpen(false)
            reloadPaymentMethods()
          }}
        />
      )}
    </div>
  )
}
