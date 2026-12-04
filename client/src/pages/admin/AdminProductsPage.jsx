import { useCallback, useEffect, useRef, useState } from 'react'
import { Search, X, ChevronLeft, ChevronRight, Plus, Pencil, Trash2, UploadCloud } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../lib/api'
import Button from '../../components/ui/Button'
import Card, { CardContent, CardHeader, CardTitle } from '../../components/ui/Card'
import { imageUrl, imageUrls } from '../../lib/image'

const SIZES = ['SH', 'SM', 'LG', 'UK 7', 'UK 8', 'UK 9', 'UK 10']

function useDebounce(value, delay = 400) {
  const [deb, setDeb] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDeb(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return deb
}

const inputClass =
  'min-h-11 w-full rounded-sm border border-storefront-border bg-storefront-surface px-3 py-2.5 text-sm text-storefront-ink placeholder:text-storefront-placeholder focus-visible:border-storefront-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-storefront-ink'

const selectClass =
  'min-h-10 rounded-sm border border-storefront-border bg-storefront-surface px-3 py-2 text-sm text-storefront-ink focus-visible:border-storefront-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-storefront-ink'

function ConfirmModal({ message, onConfirm, onCancel, loading }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="w-full max-w-sm rounded-md border border-storefront-border bg-storefront-surface shadow-xl p-6 space-y-5">
        <p className="text-sm text-storefront-ink">{message}</p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onCancel} disabled={loading}>Cancel</Button>
          <Button variant="sale" onClick={onConfirm} disabled={loading}>
            {loading ? 'Deleting…' : 'Delete'}
          </Button>
        </div>
      </div>
    </div>
  )
}

const MAX_IMAGE_MB = 10

function ImageDropzone({ images, onChange }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(0)

  async function uploadFiles(fileList) {
    const files = Array.from(fileList).filter((f) => {
      if (!f.type.startsWith('image/')) {
        toast.error(`${f.name} is not an image`)
        return false
      }
      if (f.size > MAX_IMAGE_MB * 1024 * 1024) {
        toast.error(`${f.name} is larger than ${MAX_IMAGE_MB} MB`)
        return false
      }
      return true
    })
    if (files.length === 0) return
    setUploading((n) => n + files.length)
    const uploaded = []
    await Promise.all(
      files.map(async (file) => {
        try {
          const { data } = await api.post('/admin/uploads', file, {
            headers: { 'Content-Type': file.type },
          })
          uploaded.push(data.url ?? data.data?.url)
        } catch (err) {
          toast.error(err.response?.data?.message ?? `Upload failed: ${file.name}`)
        } finally {
          setUploading((n) => n - 1)
        }
      }),
    )
    const urls = uploaded.filter(Boolean)
    if (urls.length) onChange([...images, ...urls])
  }

  function onDrop(e) {
    e.preventDefault()
    setDragging(false)
    uploadFiles(e.dataTransfer.files)
  }

  return (
    <div className="grid gap-3">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={[
          'flex cursor-pointer flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed px-4 py-6 text-center text-sm transition-colors',
          dragging
            ? 'border-storefront-sale bg-storefront-subtle'
            : 'border-storefront-border hover:border-storefront-ink',
        ].join(' ')}
      >
        <UploadCloud className="h-6 w-6 text-storefront-muted" />
        <span className="font-semibold text-storefront-ink">
          {uploading > 0 ? `Uploading ${uploading}…` : 'Drag & drop images here, or click to browse'}
        </span>
        <span className="text-xs text-storefront-muted">PNG, JPG or WebP, up to {MAX_IMAGE_MB} MB each</span>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => { uploadFiles(e.target.files); e.target.value = '' }}
        />
      </div>

      {images.length > 0 && (
        <ul className="grid grid-cols-4 gap-2 sm:grid-cols-5">
          {images.map((url, i) => (
            <li key={url} className="relative">
              <img src={url} alt="" className="aspect-square w-full rounded-sm border border-storefront-border object-cover" />
              {i === 0 && (
                <span className="absolute left-1 top-1 rounded-sm bg-storefront-ink px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  Primary
                </span>
              )}
              <button
                type="button"
                aria-label="Remove image"
                onClick={() => onChange(images.filter((u) => u !== url))}
                className="absolute right-1 top-1 rounded-full bg-black/70 p-0.5 text-white hover:bg-black"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ProductModal({ product, categories, brands, onClose, onSaved }) {
  const isNew = !product?.id
  const [form, setForm] = useState({
    name: product?.name ?? '',
    description: product?.description ?? '',
    price: product?.price ?? '',
    discount: product?.discount ?? '',
    stock: product?.stock ?? '',
    sizes: product?.sizes ?? [],
    categoryId: product?.categoryId?.id ?? product?.categoryId ?? '',
    brandId: product?.brandId?.id ?? product?.brandId ?? '',
    images: imageUrls(product?.images),
    isActive: product?.isActive ?? true,
    specs: product?.specs
      ? Object.entries(product.specs).map(([k, v]) => ({ key: k, value: v }))
      : [],
  })
  const [saving, setSaving] = useState(false)

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function toggleSize(size) {
    setForm((f) => ({
      ...f,
      sizes: f.sizes.includes(size)
        ? f.sizes.filter((s) => s !== size)
        : [...f.sizes, size],
    }))
  }

  function addSpec() {
    setForm((f) => ({ ...f, specs: [...f.specs, { key: '', value: '' }] }))
  }

  function updateSpec(i, field, val) {
    setForm((f) => {
      const specs = [...f.specs]
      specs[i] = { ...specs[i], [field]: val }
      return { ...f, specs }
    })
  }

  function removeSpec(i) {
    setForm((f) => ({ ...f, specs: f.specs.filter((_, idx) => idx !== i) }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const specs = {}
      form.specs.forEach(({ key, value }) => {
        if (key.trim()) specs[key.trim()] = value
      })
      const payload = {
        name: form.name,
        description: form.description,
        price: Number(form.price),
        discount: Number(form.discount) || 0,
        stock: Number(form.stock),
        sizes: form.sizes,
        categoryId: form.categoryId || undefined,
        brandId: form.brandId || undefined,
        images: form.images.map((url, i) => ({
          url,
          altText: form.name,
          isPrimary: i === 0,
          sortOrder: i,
        })),
        isActive: form.isActive,
        specs,
      }
      if (isNew) {
        await api.post('/products', payload)
        toast.success('Product created')
      } else {
        await api.patch(`/products/${product.id}`, payload)
        toast.success('Product updated')
      }
      onSaved()
      onClose()
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 bg-black/50">
      <div className="relative my-8 w-full max-w-2xl rounded-md border border-storefront-border bg-storefront-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-storefront-border px-6 py-4">
          <h2 className="font-heading text-lg font-bold text-storefront-ink">
            {isNew ? 'Create Product' : 'Edit Product'}
          </h2>
          <button
            onClick={onClose}
            className="rounded-sm p-1 text-storefront-muted hover:text-storefront-ink"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-sm font-semibold text-storefront-ink">Name *</label>
              <input
                className={inputClass}
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                required
              />
            </div>
            <div className="grid gap-1.5">
              <label className="text-sm font-semibold text-storefront-ink">Price *</label>
              <input
                className={inputClass}
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(e) => setField('price', e.target.value)}
                required
              />
            </div>
            <div className="grid gap-1.5">
              <label className="text-sm font-semibold text-storefront-ink">Discount (%)</label>
              <input
                className={inputClass}
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={form.discount}
                onChange={(e) => setField('discount', e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <label className="text-sm font-semibold text-storefront-ink">Stock *</label>
              <input
                className={inputClass}
                type="number"
                min="0"
                value={form.stock}
                onChange={(e) => setField('stock', e.target.value)}
                required
              />
            </div>
            <div className="grid gap-1.5">
              <label className="text-sm font-semibold text-storefront-ink">Category</label>
              <select
                className={`${selectClass} w-full`}
                value={form.categoryId}
                onChange={(e) => setField('categoryId', e.target.value)}
              >
                <option value="">— None —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="grid gap-1.5">
              <label className="text-sm font-semibold text-storefront-ink">Brand</label>
              <select
                className={`${selectClass} w-full`}
                value={form.brandId}
                onChange={(e) => setField('brandId', e.target.value)}
              >
                <option value="">— None —</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-1.5">
            <label className="text-sm font-semibold text-storefront-ink">Description</label>
            <textarea
              className={`${inputClass} resize-y`}
              rows={3}
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
            />
          </div>

          <div className="grid gap-1.5">
            <label className="text-sm font-semibold text-storefront-ink">Images</label>
            <ImageDropzone images={form.images} onChange={(imgs) => setField('images', imgs)} />
          </div>

          <div className="grid gap-1.5">
            <label className="text-sm font-semibold text-storefront-ink">Sizes</label>
            <div className="flex flex-wrap gap-2">
              {SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => toggleSize(size)}
                  className={[
                    'rounded-sm border px-3 py-1.5 text-xs font-semibold transition-colors',
                    form.sizes.includes(size)
                      ? 'border-storefront-sale bg-storefront-sale text-storefront-surface'
                      : 'border-storefront-border bg-storefront-surface text-storefront-ink hover:border-storefront-ink',
                  ].join(' ')}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-storefront-ink">Specs</label>
              <button
                type="button"
                onClick={addSpec}
                className="text-xs text-storefront-sale hover:underline flex items-center gap-1"
              >
                <Plus size={12} /> Add spec
              </button>
            </div>
            {form.specs.map((spec, i) => (
              <div key={i} className="flex gap-2">
                <input
                  className={`${inputClass} flex-1`}
                  placeholder="Key (e.g. Material)"
                  value={spec.key}
                  onChange={(e) => updateSpec(i, 'key', e.target.value)}
                />
                <input
                  className={`${inputClass} flex-1`}
                  placeholder="Value"
                  value={spec.value}
                  onChange={(e) => updateSpec(i, 'value', e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => removeSpec(i)}
                  className="shrink-0 rounded-sm p-2 text-storefront-muted hover:text-storefront-sale transition-colors"
                  aria-label="Remove spec"
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              id="product-isActive"
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setField('isActive', e.target.checked)}
              className="h-4 w-4 rounded border-storefront-border accent-storefront-sale"
            />
            <label
              htmlFor="product-isActive"
              className="text-sm font-semibold text-storefront-ink cursor-pointer select-none"
            >
              Active (visible in storefront)
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-storefront-border">
            <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
            <Button variant="sale" type="submit" disabled={saving}>
              {saving ? 'Saving…' : isNew ? 'Create Product' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

function CRUDTable({ title, items, onCreate, onUpdate, onDelete }) {
  const [newName, setNewName] = useState('')
  const [editId, setEditId] = useState(null)
  const [editName, setEditName] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  async function handleCreate(e) {
    e.preventDefault()
    if (!newName.trim()) return
    await onCreate(newName.trim())
    setNewName('')
  }

  async function handleUpdate(id) {
    if (!editName.trim()) return
    await onUpdate(id, editName.trim())
    setEditId(null)
  }

  async function handleDelete(id) {
    setDeleting(true)
    await onDelete(id)
    setDeleting(false)
    setConfirmDelete(null)
  }

  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <form onSubmit={handleCreate} className="flex gap-2">
          <input
            className={`${inputClass} flex-1`}
            placeholder={`New ${title.slice(0, -1).toLowerCase()} name…`}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
          />
          <Button type="submit" variant="sale" size="sm">
            <Plus size={15} /> Add
          </Button>
        </form>

        <ul className="divide-y divide-storefront-border rounded-sm border border-storefront-border overflow-hidden">
          {items.length === 0 && (
            <li className="py-4 text-center text-sm text-storefront-muted">No items yet</li>
          )}
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-2 px-3 py-2.5">
              {editId === item.id ? (
                <>
                  <input
                    className={`${inputClass} flex-1 min-h-8 py-1`}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    autoFocus
                  />
                  <Button size="sm" variant="sale" onClick={() => handleUpdate(item.id)}>
                    Save
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditId(null)}>
                    Cancel
                  </Button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-sm text-storefront-ink">{item.name}</span>
                  <button
                    onClick={() => { setEditId(item.id); setEditName(item.name) }}
                    className="rounded-sm p-1.5 text-storefront-muted hover:text-storefront-ink transition-colors"
                    aria-label="Edit"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => setConfirmDelete(item.id)}
                    className="rounded-sm p-1.5 text-storefront-muted hover:text-storefront-sale transition-colors"
                    aria-label="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      </CardContent>

      {confirmDelete && (
        <ConfirmModal
          message={`Delete this ${title.slice(0, -1).toLowerCase()}? This cannot be undone.`}
          onConfirm={() => handleDelete(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
          loading={deleting}
        />
      )}
    </Card>
  )
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 20, pages: 1 })
  const [loading, setLoading] = useState(false)
  const [categories, setCategories] = useState([])
  const [brands, setBrands] = useState([])

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [brandFilter, setBrandFilter] = useState('')
  const [inStockFilter, setInStockFilter] = useState('')
  const [page, setPage] = useState(1)

  const [editProduct, setEditProduct] = useState(undefined)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const debouncedSearch = useDebounce(search)

  const fetchProducts = useCallback(() => {
    setLoading(true)
    const params = { page, limit: 20, includeInactive: true }
    if (debouncedSearch) params.search = debouncedSearch
    if (categoryFilter) params.categoryId = categoryFilter
    if (brandFilter) params.brandId = brandFilter
    if (inStockFilter !== '') params.inStock = inStockFilter === 'true'

    api
      .get('/products', { params })
      .then(({ data }) => {
        setProducts(data.data?.products ?? data.products ?? data.data ?? [])
        setMeta(data.data?.meta ?? data.meta ?? { total: 0, page: 1, limit: 20, pages: 1 })
      })
      .catch((err) => toast.error(err.response?.data?.message ?? 'Failed to load products'))
      .finally(() => setLoading(false))
  }, [page, debouncedSearch, categoryFilter, brandFilter, inStockFilter])

  useEffect(() => { fetchProducts() }, [fetchProducts])
  useEffect(() => { setPage(1) }, [debouncedSearch, categoryFilter, brandFilter, inStockFilter])

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data.categories ?? [])).catch(() => {})
    api.get('/brands').then(({ data }) => setBrands(data.brands ?? [])).catch(() => {})
  }, [])

  async function handleDelete(id) {
    setDeleting(true)
    try {
      await api.delete(`/products/${id}`)
      toast.success('Product deleted')
      fetchProducts()
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Delete failed')
    } finally {
      setDeleting(false)
      setConfirmDelete(null)
    }
  }

  async function createCategory(name) {
    try {
      const { data } = await api.post('/categories', { name })
      setCategories((c) => [...c, data.category ?? data])
      toast.success('Category created')
    } catch (err) { toast.error(err.response?.data?.message ?? 'Failed') }
  }
  async function updateCategory(id, name) {
    try {
      const { data } = await api.patch(`/categories/${id}`, { name })
      setCategories((c) => c.map((x) => (x.id === id ? data.category ?? data : x)))
      toast.success('Category updated')
    } catch (err) { toast.error(err.response?.data?.message ?? 'Failed') }
  }
  async function deleteCategory(id) {
    try {
      await api.delete(`/categories/${id}`)
      setCategories((c) => c.filter((x) => x.id !== id))
      toast.success('Category deleted')
    } catch (err) { toast.error(err.response?.data?.message ?? 'Failed') }
  }

  async function createBrand(name) {
    try {
      const { data } = await api.post('/brands', { name })
      setBrands((b) => [...b, data.brand ?? data])
      toast.success('Brand created')
    } catch (err) { toast.error(err.response?.data?.message ?? 'Failed') }
  }
  async function updateBrand(id, name) {
    try {
      const { data } = await api.patch(`/brands/${id}`, { name })
      setBrands((b) => b.map((x) => (x.id === id ? data.brand ?? data : x)))
      toast.success('Brand updated')
    } catch (err) { toast.error(err.response?.data?.message ?? 'Failed') }
  }
  async function deleteBrand(id) {
    try {
      await api.delete(`/brands/${id}`)
      setBrands((b) => b.filter((x) => x.id !== id))
      toast.success('Brand deleted')
    } catch (err) { toast.error(err.response?.data?.message ?? 'Failed') }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-bold text-storefront-ink">Products</h1>
        <Button variant="sale" size="sm" onClick={() => setEditProduct(null)}>
          <Plus size={16} /> New Product
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap gap-3 p-4">
          <div className="flex items-center gap-2 rounded-sm border border-storefront-border bg-storefront-surface px-3 py-2 min-w-[220px] flex-1">
            <Search size={16} className="shrink-0 text-storefront-muted" />
            <input
              className="flex-1 bg-transparent text-sm text-storefront-ink placeholder:text-storefront-placeholder outline-none"
              placeholder="Search products…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button onClick={() => setSearch('')} className="text-storefront-muted hover:text-storefront-ink">
                <X size={14} />
              </button>
            )}
          </div>

          <select
            className={selectClass}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>

          <select
            className={selectClass}
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
          >
            <option value="">All Brands</option>
            {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>

          <select
            className={selectClass}
            value={inStockFilter}
            onChange={(e) => setInStockFilter(e.target.value)}
          >
            <option value="">All Stock</option>
            <option value="true">In Stock</option>
            <option value="false">Out of Stock</option>
          </select>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-storefront-border text-left text-xs text-storefront-muted">
                  <th className="px-5 py-3 font-semibold">Product</th>
                  <th className="px-5 py-3 font-semibold">Category</th>
                  <th className="px-5 py-3 font-semibold">Brand</th>
                  <th className="px-5 py-3 font-semibold text-right">Price</th>
                  <th className="px-5 py-3 font-semibold text-right">Stock</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold"></th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-sm text-storefront-muted">
                      Loading…
                    </td>
                  </tr>
                )}
                {!loading && products.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-sm text-storefront-muted">
                      No products found
                    </td>
                  </tr>
                )}
                {!loading && products.map((product) => (
                  <tr
                    key={product.id}
                    className="border-b border-storefront-border last:border-0 hover:bg-storefront-subtle/50"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        {imageUrl(product.images?.[0]) ? (
                          <img
                            src={imageUrl(product.images[0])}
                            alt={product.name}
                            className="h-10 w-10 rounded-sm object-cover bg-storefront-subtle shrink-0"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-sm bg-storefront-subtle shrink-0" />
                        )}
                        <span className="font-semibold text-storefront-ink max-w-[160px] truncate">
                          {product.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-storefront-muted">
                      {product.category?.name ?? '—'}
                    </td>
                    <td className="px-5 py-3 text-storefront-muted">
                      {product.brandId?.name ?? '—'}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold whitespace-nowrap">
                      ${Number(product.price).toFixed(2)}
                      {product.discount > 0 && (
                        <span className="ml-1 text-xs text-storefront-sale">-{product.discount}%</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className={product.stock === 0 ? 'text-storefront-sale font-semibold' : ''}>
                        {product.stock}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          product.isActive
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {product.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setEditProduct(product)}
                          className="rounded-sm p-1.5 text-storefront-muted hover:text-storefront-ink transition-colors"
                          title="Edit product"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => setConfirmDelete(product.id)}
                          className="rounded-sm p-1.5 text-storefront-muted hover:text-storefront-sale transition-colors"
                          title="Delete product"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta.pages > 1 && (
            <div className="flex items-center justify-between border-t border-storefront-border px-5 py-3 text-sm">
              <span className="text-storefront-muted">
                {((meta.page - 1) * meta.limit) + 1}–{Math.min(meta.page * meta.limit, meta.total)} of {meta.total}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                >
                  <ChevronLeft size={16} />
                </Button>
                <span className="font-semibold">{page} / {meta.pages}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(meta.pages, p + 1))}
                  disabled={page >= meta.pages}
                >
                  <ChevronRight size={16} />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Category and Brand management */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <CRUDTable
          title="Categories"
          items={categories}
          onCreate={createCategory}
          onUpdate={updateCategory}
          onDelete={deleteCategory}
        />
        <CRUDTable
          title="Brands"
          items={brands}
          onCreate={createBrand}
          onUpdate={updateBrand}
          onDelete={deleteBrand}
        />
      </div>

      {editProduct !== undefined && (
        <ProductModal
          product={editProduct}
          categories={categories}
          brands={brands}
          onClose={() => setEditProduct(undefined)}
          onSaved={fetchProducts}
        />
      )}

      {confirmDelete && (
        <ConfirmModal
          message="Permanently delete this product? This cannot be undone."
          onConfirm={() => handleDelete(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
          loading={deleting}
        />
      )}
    </div>
  )
}
