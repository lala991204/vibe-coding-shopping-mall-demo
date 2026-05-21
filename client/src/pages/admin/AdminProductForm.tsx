import { type FormEvent, useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  PRODUCT_CATEGORIES,
  createProduct,
  getAuthToken,
  getProduct,
  updateProduct,
  type ProductCategory,
  type ProductColorOption,
} from '@/lib/api'
import { normalizeProductColors } from '@/lib/productColors'
import { CloudinaryGalleryField } from './CloudinaryGalleryField'
import { CloudinaryImageField } from './CloudinaryImageField'
import { ProductColorsField } from './ProductColorsField'

type FormState = {
  sku: string
  name: string
  price: string
  category: ProductCategory | ''
  image: string
  images: string[]
  colors: ProductColorOption[]
  stock: string
  description: string
}

const EMPTY_FORM: FormState = {
  sku: '',
  name: '',
  price: '',
  category: '',
  image: '',
  images: [],
  colors: [],
  stock: '0',
  description: '',
}

export function AdminProductForm() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const isEdit = Boolean(id)

  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [loading, setLoading] = useState(isEdit)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    getProduct(id)
      .then((product) => {
        setForm({
          sku: product.sku,
          name: product.name,
          price: String(product.price),
          category: product.category,
          image: product.image,
          images: product.images ?? [],
          colors: normalizeProductColors(product.colors),
          stock: String(product.stock ?? 0),
          description: product.description ?? '',
        })
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : '상품을 불러오지 못했습니다.')
      })
      .finally(() => setLoading(false))
  }, [id])

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleImageChange = useCallback((url: string) => {
    setForm((prev) => ({
      ...prev,
      image: url,
      images: prev.images.filter((u) => u !== url.trim()),
    }))
  }, [])

  const handleGalleryChange = useCallback((urls: string[]) => {
    setForm((prev) => ({ ...prev, images: urls }))
  }, [])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccessMessage(null)

    if (!getAuthToken()) {
      setError('로그인이 필요합니다. 관리자 계정으로 다시 로그인해 주세요.')
      return
    }

    if (!form.sku.trim() || !form.name.trim() || !form.price || !form.category || !form.image.trim()) {
      setError('SKU, 상품명, 가격, 카테고리, 대표이미지는 필수입니다.')
      return
    }

    const price = Number(form.price)
    const stock = Number(form.stock)
    if (!Number.isFinite(price) || price < 0) {
      setError('가격을 올바르게 입력해 주세요.')
      return
    }
    if (!Number.isInteger(stock) || stock < 0) {
      setError('재고는 0 이상의 정수로 입력해 주세요.')
      return
    }

    const mainImage = form.image.trim()
    const galleryImages = form.images
      .map((u) => u.trim())
      .filter((u) => u.length > 0 && u !== mainImage)

    const payload = {
      sku: form.sku.trim(),
      name: form.name.trim(),
      price,
      category: form.category as ProductCategory,
      image: mainImage,
      images: galleryImages,
      colors: form.colors,
      stock,
      description: form.description.trim() || undefined,
    }

    setSubmitting(true)
    try {
      if (isEdit && id) {
        await updateProduct(id, payload)
        navigate('/admin/products', { replace: true })
      } else {
        const { message } = await createProduct(payload)
        setSuccessMessage(message)
        setTimeout(() => {
          navigate('/admin/products', { replace: true })
        }, 600)
      }
    } catch (err) {
      if (err instanceof TypeError) {
        setError('서버에 연결할 수 없습니다. 백엔드(포트 5000)가 실행 중인지 확인해 주세요.')
        return
      }
      setError(err instanceof Error ? err.message : '저장에 실패했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <p className="admin-products-page__muted">불러오는 중…</p>
  }

  return (
    <div className="admin-products-page admin-products-page--form">
      <header className="admin-products-page__head">
        <div>
          <h2 className="admin-page-header__title">
            {isEdit ? '상품 수정' : '상품 등록'}
          </h2>
          {isEdit && (
            <p className="admin-page-header__subtitle">상품 정보를 수정합니다.</p>
          )}
        </div>
        <Link className="admin-products-page__back" to="/admin/products">
          목록으로
        </Link>
      </header>

      <form className="admin-card admin-product-form" onSubmit={handleSubmit} noValidate>
        <div className="admin-product-form__grid">
          <label className="admin-product-form__field">
            <span>SKU *</span>
            <input
              type="text"
              value={form.sku}
              onChange={(e) => updateField('sku', e.target.value)}
              placeholder="예: MOOD-001"
              disabled={submitting}
            />
          </label>

          <label className="admin-product-form__field">
            <span>상품명 *</span>
            <input
              type="text"
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="상품 이름"
              disabled={submitting}
            />
          </label>

          <label className="admin-product-form__field">
            <span>가격 (원) *</span>
            <input
              type="number"
              min={0}
              value={form.price}
              onChange={(e) => updateField('price', e.target.value)}
              placeholder="199000"
              disabled={submitting}
            />
          </label>

          <label className="admin-product-form__field">
            <span>재고 *</span>
            <input
              type="number"
              min={0}
              step={1}
              value={form.stock}
              onChange={(e) => updateField('stock', e.target.value)}
              disabled={submitting}
            />
          </label>

          <label className="admin-product-form__field admin-product-form__field--full">
            <span>카테고리 *</span>
            <select
              value={form.category}
              onChange={(e) =>
                updateField('category', e.target.value as ProductCategory | '')
              }
              disabled={submitting}
            >
              <option value="">선택</option>
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <CloudinaryImageField
            value={form.image}
            onChange={handleImageChange}
            disabled={submitting}
          />

          <CloudinaryGalleryField
            values={form.images}
            mainImage={form.image}
            onChange={handleGalleryChange}
            disabled={submitting}
          />

          <ProductColorsField
            values={form.colors}
            onChange={(colors) => updateField('colors', colors)}
            disabled={submitting}
          />

          <label className="admin-product-form__field admin-product-form__field--full">
            <span>설명 (선택)</span>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="상품 설명"
              disabled={submitting}
            />
          </label>
        </div>

        {error && (
          <p className="admin-products-page__error" role="alert">
            {error}
          </p>
        )}

        {successMessage && (
          <p className="admin-product-form__success" role="status">
            {successMessage}
          </p>
        )}

        <div className="admin-product-form__actions">
          <Link className="admin-product-form__cancel" to="/admin/products">
            취소
          </Link>
          <button
            type="submit"
            className="admin-products-page__add"
            disabled={submitting}
          >
            {submitting ? '저장 중…' : isEdit ? '수정 완료' : '상품 등록'}
          </button>
        </div>
      </form>
    </div>
  )
}
