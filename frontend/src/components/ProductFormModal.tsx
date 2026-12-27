import { useState, type FormEvent } from 'react'
import { api } from '../api'
import { formatDecimalInput, parseDecimal } from '../format'
import type { Product } from '../types'
import Modal from './Modal'

interface ProductFormModalProps {
  product: Product | null
  onClose: () => void
  onSaved: () => void
}

export default function ProductFormModal({ product, onClose, onSaved }: ProductFormModalProps) {
  const isEditing = product !== null
  const [name, setName] = useState(product?.name ?? '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [barcode, setBarcode] = useState(product?.barcode ?? '')
  const [price, setPrice] = useState(product ? formatDecimalInput(product.price) : '')
  const [initialStock, setInitialStock] = useState('0')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const priceValue = parseDecimal(price)
    if (Number.isNaN(priceValue) || priceValue <= 0) {
      setError('Digite um preço válido.')
      return
    }
    setError(null)
    setSaving(true)
    try {
      if (isEditing) {
        await api.updateProduct(product.id, {
          name,
          description: description || undefined,
          barcode: barcode || undefined,
          price: priceValue,
        })
      } else {
        await api.createProduct({
          name,
          description: description || undefined,
          barcode: barcode || undefined,
          price: priceValue,
          initialStock: Number(initialStock),
        })
      }
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo deu errado.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={isEditing ? 'Editar produto' : 'Novo produto'} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <label>
          Nome *
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={100}
            autoFocus
          />
        </label>

        <label>
          Descrição
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={500}
            rows={3}
          />
        </label>

        <label>
          Código de barras
          <input
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            maxLength={50}
            placeholder="Bipável no caixa"
          />
        </label>

        <label>
          Preço *
          <input
            type="text"
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Ex.: 12,50"
            required
          />
        </label>

        {!isEditing && (
          <label>
            Estoque inicial
            <input
              type="number"
              value={initialStock}
              onChange={(e) => setInitialStock(e.target.value)}
              min="0"
              step="1"
            />
          </label>
        )}

        {error && <p className="form-error">{error}</p>}

        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
