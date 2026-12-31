import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import {
  Trash2,
  ChevronDown,
  ArrowUp,
  ArrowDown,
  Check,
  X,
  Disc,
  Plus,
  Layers,
  AlertCircle,
  Truck,
  Box,
  ListChecks,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { api, inr } from '../../../models/api'
import { adminBase } from '../../../config/adminPath'
import { PAYMENT_METHODS } from '../../../config/paymentMethods'
import { TRUST_BADGES } from '../../../config/trustBadges'
import {
  buildAdminSpecificationGroups,
  flattenSpecificationGroups,
  MULTILINE_SPEC_FIELDS,
} from '../../../config/productSpecifications'

const empty = {
  name: '',
  slug: '',
  sku: '',
  categoryId: '',
  categoryIds: [],
  brand: 'INVIHUB',
  shortDescription: '',
  description: '',
  features: [''],
  tags: [],
  price: 0,
  mrp: 0,
  discount: 0,
  taxRate: 18,
  stock: 0,
  lowStockThreshold: 5,
  status: 'ACTIVE',
  isFeatured: false,
  isNew: false,
  isBestSeller: false,
  allowCustomization: false,
  deadWeightGrams: 0,
  lengthCm: 0,
  widthCm: 0,
  heightCm: 0,
  paymentMethods: ['RAZORPAY'],
  images: [],
  specifications: [{ name: '', value: '' }],
  parts: [],
  trustBadges: [],
}

export default function AdminProductForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [cats, setCats] = useState([])
  const [form, setForm] = useState(empty)
  const [err, setErr] = useState('')
  const [catDropdownOpen, setCatDropdownOpen] = useState(false)
  const catDropdownRef = useRef(null)

  // Filament Variations
  const [allFilaments, setAllFilaments] = useState([])
  const [filamentVariations, setFilamentVariations] = useState([])
  const [selectedFilamentToAdd, setSelectedFilamentToAdd] = useState('')

  // Grouped Specifications (8 standard segments + custom segments/fields)
  const [specGroups, setSpecGroups] = useState(() => buildAdminSpecificationGroups([]))
  const [expandedSpecGroups, setExpandedSpecGroups] = useState(() => new Set(['product-details']))

  const toggleSpecGroup = (groupId) => {
    setExpandedSpecGroups((prev) => {
      const next = new Set(prev)
      if (next.has(groupId)) next.delete(groupId)
      else next.add(groupId)
      return next
    })
  }

  const expandAllSpecGroups = () => {
    setExpandedSpecGroups(new Set(specGroups.map((g) => g.id)))
  }

  const collapseAllSpecGroups = () => {
    setExpandedSpecGroups(new Set())
  }

  useEffect(() => {
    const handleOutside = (e) => {
      if (catDropdownRef.current && !catDropdownRef.current.contains(e.target)) {
        setCatDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  useEffect(() => {
    api.adminCategories().then(setCats)
    api.adminFilaments().then((res) => setAllFilaments(res?.filaments || [])).catch(() => { })
    if (id) {
      api.adminProductFilamentVariations(id).then((vars) => setFilamentVariations(vars || [])).catch(() => { })
      api.adminProducts().then((rows) => {
        const p = rows.find((r) => r.id === id || r.slug === id)
        if (!p) return
        if (p.id && p.id !== id) {
          api.adminProductFilamentVariations(p.id).then((vars) => setFilamentVariations(vars || [])).catch(() => { })
        }
        const catIds = Array.isArray(p.categoryIds) && p.categoryIds.length > 0
          ? p.categoryIds
          : p.category?.id
            ? [p.category.id]
            : []
        setForm({
          ...empty,
          ...p,
          categoryId: catIds[0] || '',
          categoryIds: catIds,
          features: p.features?.length ? p.features : [''],
          paymentMethods: (p.paymentMethods || []).filter((m) => m !== 'COD').length ? p.paymentMethods.filter((m) => m !== 'COD') : ['RAZORPAY'],
          deadWeightGrams: p.deadWeightGrams ?? p.dead_weight_grams ?? 0,
          lengthCm: p.lengthCm ?? p.length_cm ?? 0,
          widthCm: p.widthCm ?? p.width_cm ?? 0,
          heightCm: p.heightCm ?? p.height_cm ?? 0,
          specifications: p.specifications?.length ? p.specifications : [{ name: '', value: '' }],
          parts: Array.isArray(p.parts) ? p.parts : [],
          trustBadges: Array.isArray(p.trustBadges) ? p.trustBadges : [],
        })
        const merged = buildAdminSpecificationGroups(p.specifications || [])
        setSpecGroups(merged)
        const filledIds = merged
          .filter((g) => g.fields.some((f) => String(f.value || '').trim().length > 0))
          .map((g) => g.id)
        setExpandedSpecGroups(new Set(filledIds.length > 0 ? filledIds : [merged[0]?.id].filter(Boolean)))
      })
    }
  }, [id])

  const updateSpecGroupTitle = (groupIndex, title) => {
    setSpecGroups((prev) => prev.map((g, i) => (i === groupIndex ? { ...g, title } : g)))
  }

  const moveSpecGroup = (groupIndex, dir) => {
    setSpecGroups((prev) => {
      const target = groupIndex + dir
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      const [item] = next.splice(groupIndex, 1)
      next.splice(target, 0, item)
      return next
    })
  }

  const removeSpecGroup = (groupIndex) => {
    setSpecGroups((prev) => prev.filter((_, i) => i !== groupIndex))
  }

  const addCustomSpecGroup = () => {
    const newId = `grp-custom-${Date.now().toString(36)}`
    setSpecGroups((prev) => [
      ...prev,
      {
        id: newId,
        title: 'Custom Section',
        isStandard: false,
        fields: [{ id: `fld-${Date.now().toString(36)}`, name: '', value: '', isCustom: true }],
      },
    ])
    setExpandedSpecGroups((prev) => new Set([...prev, newId]))
  }

  const restoreStandardSpecGroups = () => {
    const currentFlat = flattenSpecificationGroups(specGroups)
    const merged = buildAdminSpecificationGroups(currentFlat)
    setSpecGroups(merged)
  }

  const updateSpecField = (groupIndex, fieldIndex, key, val) => {
    setSpecGroups((prev) =>
      prev.map((g, gi) =>
        gi === groupIndex
          ? {
            ...g,
            fields: g.fields.map((f, fi) => (fi === fieldIndex ? { ...f, [key]: val } : f)),
          }
          : g
      )
    )
  }

  const addSpecField = (groupIndex) => {
    setSpecGroups((prev) =>
      prev.map((g, gi) =>
        gi === groupIndex
          ? {
            ...g,
            fields: [
              ...g.fields,
              { id: `fld-${Date.now().toString(36)}-${g.fields.length}`, name: '', value: '', isCustom: true },
            ],
          }
          : g
      )
    )
  }

  const removeSpecField = (groupIndex, fieldIndex) => {
    setSpecGroups((prev) =>
      prev.map((g, gi) =>
        gi === groupIndex
          ? { ...g, fields: g.fields.filter((_, fi) => fi !== fieldIndex) }
          : g
      )
    )
  }

  const moveSpecField = (groupIndex, fieldIndex, dir) => {
    setSpecGroups((prev) =>
      prev.map((g, gi) => {
        if (gi !== groupIndex) return g
        const target = fieldIndex + dir
        if (target < 0 || target >= g.fields.length) return g
        const nextFields = [...g.fields]
        const [item] = nextFields.splice(fieldIndex, 1)
        nextFields.splice(target, 0, item)
        return { ...g, fields: nextFields }
      })
    )
  }

  const autoFillBasicProductDetails = (groupIndex) => {
    const selectedCatNames = (form.categoryIds?.length ? form.categoryIds : form.categoryId ? [form.categoryId] : [])
      .map((cid) => cats.find((c) => c.id === cid)?.name)
      .filter(Boolean)
      .join(', ')

    setSpecGroups((prev) =>
      prev.map((g, gi) => {
        if (gi !== groupIndex) return g
        return {
          ...g,
          fields: g.fields.map((f) => {
            if (String(f.value || '').trim()) return f
            const lower = f.name.toLowerCase()
            if (lower === 'product name' && form.name) return { ...f, value: form.name }
            if (lower === 'brand' && form.brand) return { ...f, value: form.brand }
            if (lower === 'product category' && selectedCatNames) return { ...f, value: selectedCatNames }
            if (lower === 'country of origin') return { ...f, value: 'India' }
            return f
          }),
        }
      })
    )
  }

  const addFilamentVariation = () => {
    if (!selectedFilamentToAdd) return
    const fil = allFilaments.find((f) => f.id === selectedFilamentToAdd)
    if (!fil) return
    if (filamentVariations.some((v) => (v.filamentId || v.filament_id) === fil.id)) {
      alert('This filament variation is already assigned to this product.')
      return
    }
    setFilamentVariations((prev) => [
      ...prev,
      {
        filamentId: fil.id,
        priceAdjustment: 0,
        isAvailable: true,
        filament: fil,
      },
    ])
    setSelectedFilamentToAdd('')
  }

  const removeFilamentVariation = (targetFilamentId) => {
    setFilamentVariations((prev) =>
      prev.filter((v) => (v.filamentId || v.filament_id) !== targetFilamentId)
    )
  }

  const updateFilamentVariation = (targetFilamentId, field, val) => {
    setFilamentVariations((prev) =>
      prev.map((v) =>
        (v.filamentId || v.filament_id) === targetFilamentId ? { ...v, [field]: val } : v
      )
    )
  }

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const save = async (e) => {
    e.preventDefault()
    if (!form.paymentMethods?.length) {
      setErr('Select at least one payment method')
      return
    }
    const catIds = form.categoryIds?.length
      ? form.categoryIds
      : form.categoryId
        ? [form.categoryId]
        : []
    if (!catIds.length) {
      setErr('Please select at least one category')
      return
    }
    try {
      const payload = {
        ...form,
        categoryId: catIds[0],
        categoryIds: catIds,
        slug:
          form.slug ||
          form.name
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9.]+/g, '-')
            .replace(/^-+|-+$/g, ''),
        features: (form.features || []).filter(Boolean),
        specifications: flattenSpecificationGroups(specGroups),
        trustBadges: Array.isArray(form.trustBadges) ? form.trustBadges : [],
        parts: (form.parts || [])
          .filter((p) => p && p.name && p.name.trim())
          .map((p) => ({
            id: p.id || `part-${Math.random().toString(36).slice(2, 7)}`,
            name: p.name.trim(),
            allowedColors: Array.isArray(p.allowedColors)
              ? p.allowedColors.map((c) => c.trim()).filter(Boolean)
              : typeof p.allowedColors === 'string'
                ? p.allowedColors.split(',').map((c) => c.trim()).filter(Boolean)
                : ['Black', 'White'],
          })),
      }
      const savedRes = await api.adminSaveProduct(payload, id)
      const targetId = savedRes?.id || savedRes?.product?.id || form?.id || id
      if (targetId) {
        await api.adminSaveProductFilamentVariations(targetId, filamentVariations)
      }
      navigate(`${adminBase}/products`)
    } catch (ex) {
      setErr(ex.message)
    }
  }

  return (
    <form onSubmit={save} autoComplete="off" className="space-y-6">
      <h1 className="font-serif text-4xl">{id ? 'Edit Product' : 'Add Product'}</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          {['name', 'sku', 'shortDescription'].map((k) => {
            const domKey = k === 'name' ? 'title' : k
            const domName = k === 'name' ? 'productTitle' : k
            return (
              <label key={k} htmlFor={`product-${domKey}`} className="block text-xs uppercase text-white/40">
                {k === 'name' ? 'Product Name' : k === 'sku' ? 'SKU' : 'Short Description'}
                <input
                  id={`product-${domKey}`}
                  name={domName}
                  autoComplete="off"
                  className="field-input mt-2"
                  value={form[k] || ''}
                  onChange={(e) => set(k, e.target.value)}
                  required
                />
              </label>
            )
          })}
          <div className="space-y-1.5" ref={catDropdownRef}>
            <div className="flex items-center justify-between">
              <span className="block text-xs uppercase text-white/40">
                Categories <span className="text-[#c5a059] font-normal lowercase">(select multiple in dropdown)</span>
              </span>
              {form.categoryIds?.length > 0 && (
                <span className="text-xs text-[#c5a059] font-medium">
                  {form.categoryIds.length} {form.categoryIds.length === 1 ? 'category selected' : 'categories selected'}
                </span>
              )}
            </div>

            {/* Custom Multi-Select Dropdown Field */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setCatDropdownOpen((prev) => !prev)}
                className={`field-input !h-auto min-h-[44px] w-full bg-black/60 text-left flex items-center justify-between gap-2 py-2 cursor-pointer transition-all ${catDropdownOpen ? 'border-[#c5a059]/60 ring-1 ring-[#c5a059]/40' : ''
                  }`}
              >
                {form.categoryIds && form.categoryIds.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5 flex-1">
                    {form.categoryIds.map((id) => {
                      const cat = cats.find((c) => c.id === id)
                      if (!cat) return null
                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#c5a059]/15 border border-[#c5a059]/30 px-2 py-0.5 text-xs text-[#c5a059] font-medium"
                        >
                          {cat.name}
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => {
                              e.stopPropagation()
                              const next = form.categoryIds.filter((cid) => cid !== id)
                              setForm((f) => ({
                                ...f,
                                categoryIds: next,
                                categoryId: next[0] || '',
                              }))
                            }}
                            className="hover:text-white text-[#c5a059]/60 cursor-pointer"
                            title="Remove category"
                          >
                            <X size={12} />
                          </span>
                        </span>
                      )
                    })}
                  </div>
                ) : (
                  <span className="text-xs text-white/40">Select one or more categories…</span>
                )}
                <ChevronDown
                  size={16}
                  className={`text-white/40 shrink-0 transition-transform duration-200 ${catDropdownOpen ? 'rotate-180 text-white' : ''
                    }`}
                />
              </button>

              {/* Popover Dropdown Menu */}
              {catDropdownOpen && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl border border-white/15 bg-[#141414] p-1.5 shadow-2xl backdrop-blur-md max-h-60 overflow-y-auto space-y-0.5 animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between px-2.5 py-1 text-[11px] text-white/40 border-b border-white/5 mb-1">
                    <span>Click to check/uncheck categories</span>
                    {form.categoryIds?.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            categoryIds: [],
                            categoryId: '',
                          }))
                        }
                        className="text-[10px] text-amber-400 hover:text-amber-300"
                      >
                        Clear All
                      </button>
                    )}
                  </div>
                  {cats.map((c) => {
                    const isSelected = (form.categoryIds || []).includes(c.id)
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          const current = form.categoryIds || []
                          const next = isSelected
                            ? current.filter((id) => id !== c.id)
                            : [...current, c.id]
                          setForm((f) => ({
                            ...f,
                            categoryIds: next,
                            categoryId: next[0] || '',
                          }))
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${isSelected
                          ? 'bg-[#c5a059]/15 text-[#c5a059]'
                          : 'text-white/70 hover:bg-white/5 hover:text-white'
                          }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`h-4 w-4 rounded border flex items-center justify-center transition-all ${isSelected
                              ? 'border-[#c5a059] bg-[#c5a059] text-black'
                              : 'border-white/20 bg-black/40'
                              }`}
                          >
                            {isSelected && <Check size={12} strokeWidth={3} />}
                          </div>
                          <span>{c.name}</span>
                        </div>
                        {isSelected && (
                          <span className="text-[10px] uppercase font-mono text-[#c5a059] tracking-wider">
                            Selected
                          </span>
                        )}
                      </button>
                    )
                  })}
                  {cats.length === 0 && (
                    <div className="p-3 text-xs text-white/40 text-center italic">No categories available.</div>
                  )}
                </div>
              )}
            </div>

            {(!form.categoryIds || form.categoryIds.length === 0) && (
              <p className="text-[11px] text-amber-400/80">Please select at least one category.</p>
            )}
          </div>
          <label htmlFor="product-description" className="block text-xs uppercase text-white/40">
            Description
            <textarea
              id="product-description"
              name="description"
              className="field-input mt-2 h-32 py-3"
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
            />
          </label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['price', 'Price'],
              ['mrp', 'MRP'],
              ['discount', 'Discount %'],
              ['stock', 'Stock'],
            ].map(([k, label]) => (
              <label key={k} htmlFor={`product-${k}`} className="block text-xs uppercase text-white/40">
                {label}
                <input
                  id={`product-${k}`}
                  name={k}
                  type="number"
                  className="field-input mt-2"
                  value={form[k]}
                  onChange={(e) => set(k, e.target.value)}
                />
              </label>
            ))}
          </div>

          {/* Shipping & Package Dimensions */}
          <div className="rounded-lg border border-white/10 bg-white/5 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck size={14} className="text-[#c5a059]" />
                <span className="text-xs uppercase tracking-wider font-semibold text-white/90">
                  Shipping Weight & Package Dimensions
                </span>
              </div>
              <span className="text-[10px] text-white/40">Used for volumetric freight calculation</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="product-deadWeightGrams" className="block text-[10px] uppercase text-white/50 mb-1">
                  Dead Weight (g)
                </label>
                <div className="relative">
                  <input
                    id="product-deadWeightGrams"
                    name="deadWeightGrams"
                    type="number"
                    min="0"
                    step="10"
                    placeholder="e.g. 650"
                    className="field-input text-xs pr-6"
                    value={form.deadWeightGrams}
                    onChange={(e) => set('deadWeightGrams', Math.max(0, Number(e.target.value)))}
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 text-[10px]">g</span>
                </div>
              </div>

              <div>
                <label htmlFor="product-lengthCm" className="block text-[10px] uppercase text-white/50 mb-1">
                  Length (cm)
                </label>
                <div className="relative">
                  <input
                    id="product-lengthCm"
                    name="lengthCm"
                    type="number"
                    min="0"
                    step="0.5"
                    placeholder="e.g. 15"
                    className="field-input text-xs pr-8"
                    value={form.lengthCm}
                    onChange={(e) => set('lengthCm', Math.max(0, Number(e.target.value)))}
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 text-[10px]">cm</span>
                </div>
              </div>

              <div>
                <label htmlFor="product-widthCm" className="block text-[10px] uppercase text-white/50 mb-1">
                  Width (cm)
                </label>
                <div className="relative">
                  <input
                    id="product-widthCm"
                    name="widthCm"
                    type="number"
                    min="0"
                    step="0.5"
                    placeholder="e.g. 10"
                    className="field-input text-xs pr-8"
                    value={form.widthCm}
                    onChange={(e) => set('widthCm', Math.max(0, Number(e.target.value)))}
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 text-[10px]">cm</span>
                </div>
              </div>

              <div>
                <label htmlFor="product-heightCm" className="block text-[10px] uppercase text-white/50 mb-1">
                  Height (cm)
                </label>
                <div className="relative">
                  <input
                    id="product-heightCm"
                    name="heightCm"
                    type="number"
                    min="0"
                    step="0.5"
                    placeholder="e.g. 10"
                    className="field-input text-xs pr-8"
                    value={form.heightCm}
                    onChange={(e) => set('heightCm', Math.max(0, Number(e.target.value)))}
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 text-[10px]">cm</span>
                </div>
              </div>
            </div>

            {form.lengthCm > 0 && form.widthCm > 0 && form.heightCm > 0 && (
              <div className="text-[11px] text-[#c5a059] flex items-center justify-between pt-1 border-t border-white/5">
                <span>
                  Volumetric Weight: {Math.round(((form.lengthCm * form.widthCm * form.heightCm) / 5000) * 1000)} g
                </span>
                <span className="text-white/40 text-[10px]">
                  Chargeable: {Math.max(Number(form.deadWeightGrams || 0), Math.round(((form.lengthCm * form.widthCm * form.heightCm) / 5000) * 1000))} g
                </span>
              </div>
            )}
          </div>
        </div>
        <div>
          <div className="text-xs uppercase text-white/40">Product Images</div>
          <label htmlFor="product-images-upload" className="mt-2 flex h-40 cursor-pointer items-center justify-center rounded-md border border-dashed border-[#c5a059]/50 text-center text-sm text-white/45">
            Upload images
            <input
              id="product-images-upload"
              name="images"
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={async (e) => {
                const files = [...(e.target.files || [])]
                e.target.value = ''
                if (!files.length) return
                const uploaded = []
                for (const file of files) {
                  const url = await api.upload(file)
                  uploaded.push({ url, alt: form.name })
                }
                setForm((f) => ({ ...f, images: [...(f.images || []), ...uploaded] }))
              }}
            />
          </label>
          <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
            {(form.images || []).map((im, i) => (
              <div key={im.id || im.url + i} className="w-24 shrink-0">
                <img src={im.url} alt="" className="h-20 w-24 rounded-md object-cover" />
                <button
                  type="button"
                  className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-md border border-red-500/30 bg-red-500/10 py-1 text-xs font-medium text-red-300 hover:bg-red-500/20 hover:border-red-500/50 transition-colors"
                  onClick={async () => {
                    try {
                      if (id) {
                        await api.adminDeleteProductImage(id, { imageId: im.id, url: im.url })
                      } else {
                        await api.deleteUpload(im.url)
                      }
                    } catch {
                      /* still drop from form */
                    }
                    setForm((f) => ({
                      ...f,
                      images: (f.images || []).filter((_, idx) => idx !== i),
                    }))
                  }}
                >
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
      <label htmlFor="product-status" className="block text-xs uppercase text-white/40">
        Status
        <select
          id="product-status"
          name="status"
          className="field-input mt-2 bg-black"
          value={form.status}
          onChange={(e) => set('status', e.target.value)}
        >
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </label>
      <div className="flex flex-wrap gap-4 text-sm">
        {['isFeatured', 'isNew', 'isBestSeller'].map((k) => (
          <label key={k} htmlFor={`product-${k}`} className="flex gap-2">
            <input
              id={`product-${k}`}
              name={k}
              type="checkbox"
              checked={!!form[k]}
              onChange={(e) => set(k, e.target.checked)}
            />{' '}
            {k}
          </label>
        ))}
        <label htmlFor="product-allowCustomization" className="flex gap-2 text-[#c5a059]">
          <input
            id="product-allowCustomization"
            name="allowCustomization"
            type="checkbox"
            checked={!!form.allowCustomization}
            onChange={(e) => set('allowCustomization', e.target.checked)}
          />
          allowCustomization
        </label>
      </div>
      <fieldset className="mt-4 space-y-2">
        <legend className="text-xs uppercase text-white/40">Payments accepted</legend>
        {PAYMENT_METHODS.map((m) => (
          <label key={m.id} htmlFor={`product-payment-${m.id}`} className="flex items-center gap-2 text-sm text-white/80">
            <input
              id={`product-payment-${m.id}`}
              name="paymentMethods"
              value={m.id}
              type="checkbox"
              checked={(form.paymentMethods || []).includes(m.id)}
              onChange={(e) => {
                const cur = form.paymentMethods || []
                set('paymentMethods', e.target.checked ? [...cur, m.id] : cur.filter((id) => id !== m.id))
              }}
            />
            {m.label}
          </label>
        ))}
      </fieldset>

      {/* Product Badges Section */}
      <div className="rounded-lg border border-white/10 bg-white/5 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-[#c5a059] font-bold">Product Badges</div>
            <p className="text-[11px] text-white/50 mt-0.5">
              Select trust guarantee badges to display on this product's detail page. All options are optional.
            </p>
          </div>
          {form.trustBadges?.length > 0 && (
            <span className="text-xs text-[#c5a059] font-medium bg-[#c5a059]/10 px-2.5 py-0.5 rounded border border-[#c5a059]/30">
              {form.trustBadges.length} {form.trustBadges.length === 1 ? 'badge selected' : 'badges selected'}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          {TRUST_BADGES.map((badge) => {
            const isChecked =
              (form.trustBadges || []).includes(badge.id) ||
              (form.trustBadges || []).includes(badge.label)
            return (
              <label
                key={badge.id}
                htmlFor={`product-badge-${badge.id}`}
                className={`flex items-center gap-3 p-3 rounded-lg border transition-all cursor-pointer ${isChecked
                  ? 'bg-[#c5a059]/15 border-[#c5a059] text-white shadow-sm'
                  : 'bg-black/40 border-white/10 text-white/70 hover:border-white/20'
                  }`}
              >
                <input
                  id={`product-badge-${badge.id}`}
                  name="trustBadges"
                  value={badge.id}
                  type="checkbox"
                  checked={isChecked}
                  onChange={(e) => {
                    const cur = form.trustBadges || []
                    const next = e.target.checked
                      ? [...cur.filter((x) => x !== badge.id && x !== badge.label), badge.id]
                      : cur.filter((x) => x !== badge.id && x !== badge.label)
                    set('trustBadges', next)
                  }}
                  className="rounded border-white/20 bg-black/40 text-[#c5a059] focus:ring-[#c5a059] focus:ring-offset-0"
                />
                <span className="text-xs font-semibold">{badge.label}</span>
              </label>
            )
          })}
        </div>
      </div>
      {/* ── STRUCTURED PRODUCT SPECIFICATIONS (8 SEGMENTS + CUSTOM) ── */}
      <div className="rounded-lg border border-white/10 bg-white/5 p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-wider text-[#c5a059] font-bold flex items-center gap-2">
              <ListChecks size={15} /> Product Specifications & Information Segments
            </div>
            <p className="text-[11px] text-white/50 mt-0.5">
              Fill in applicable specification segments below. Empty fields and empty segments are automatically hidden on the storefront.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={expandAllSpecGroups}
              className="rounded border border-white/15 bg-black/40 px-2.5 py-1 text-[11px] text-white/70 hover:text-white hover:border-white/30 transition-colors"
            >
              Expand All
            </button>
            <button
              type="button"
              onClick={collapseAllSpecGroups}
              className="rounded border border-white/15 bg-black/40 px-2.5 py-1 text-[11px] text-white/70 hover:text-white hover:border-white/30 transition-colors"
            >
              Collapse All
            </button>
            <button
              type="button"
              onClick={restoreStandardSpecGroups}
              className="inline-flex items-center gap-1 rounded border border-[#c5a059]/30 bg-[#c5a059]/10 px-2.5 py-1 text-[11px] text-[#c5a059] hover:bg-[#c5a059]/20 transition-colors"
              title="Ensure all 8 standard segments & fields are loaded without losing current entries"
            >
              <RotateCcw size={11} /> Load All 8 Segments
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {specGroups.map((group, gi) => {
            const isExpanded = expandedSpecGroups.has(group.id)
            const filledCount = (group.fields || []).filter((f) => String(f.name || '').trim() && String(f.value || '').trim()).length
            const totalCount = (group.fields || []).length
            const isProductDetails = group.title.toLowerCase() === 'product details'

            return (
              <div key={group.id} className="rounded-lg border border-white/10 bg-black/40 overflow-hidden">
                {/* Segment Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-white/[0.03] border-b border-white/5">
                  <div className="flex items-center gap-2.5 flex-1 min-w-[200px]">
                    <button
                      type="button"
                      onClick={() => toggleSpecGroup(group.id)}
                      className="p-1 rounded hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                      title={isExpanded ? 'Collapse segment' : 'Expand segment'}
                    >
                      <ChevronDown
                        size={15}
                        className={`transition-transform duration-200 ${isExpanded ? 'rotate-180 text-[#c5a059]' : ''}`}
                      />
                    </button>
                    <span className="text-[11px] font-mono text-white/40 w-5">{gi + 1}.</span>
                    <input
                      id={`spec-group-title-${group.id}`}
                      name={`specGroupTitle_${gi}`}
                      type="text"
                      value={group.title}
                      onChange={(e) => updateSpecGroupTitle(gi, e.target.value)}
                      placeholder="Segment / Group Title"
                      aria-label={`Specification group ${gi + 1} title`}
                      className="bg-transparent border border-transparent hover:border-white/15 focus:border-[#c5a059]/60 focus:bg-black/60 rounded px-2 py-1 text-xs font-bold uppercase tracking-wider text-white outline-none flex-1 max-w-sm"
                    />
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-medium border ${filledCount > 0
                        ? 'bg-[#c5a059]/15 border-[#c5a059]/30 text-[#c5a059]'
                        : 'bg-white/5 border-white/10 text-white/40'
                        }`}
                    >
                      {filledCount} / {totalCount} filled
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isProductDetails && (
                      <button
                        type="button"
                        onClick={() => autoFillBasicProductDetails(gi)}
                        className="inline-flex items-center gap-1 rounded border border-[#c5a059]/30 bg-[#c5a059]/10 px-2 py-1 text-[10px] font-medium text-[#c5a059] hover:bg-[#c5a059]/20 transition-colors mr-1"
                        title="Fill blank Name, Brand, Category & Origin from basic fields above"
                      >
                        <Sparkles size={11} /> Auto-Fill Basic
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={gi === 0}
                      onClick={() => moveSpecGroup(gi, -1)}
                      className="p-1 rounded border border-white/10 bg-white/5 text-white/60 hover:text-white disabled:opacity-30"
                      title="Move segment up"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={gi === specGroups.length - 1}
                      onClick={() => moveSpecGroup(gi, 1)}
                      className="p-1 rounded border border-white/10 bg-white/5 text-white/60 hover:text-white disabled:opacity-30"
                      title="Move segment down"
                    >
                      <ArrowDown size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSpecGroup(gi)}
                      className="p-1 rounded border border-red-500/20 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                      title="Remove entire segment"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>

                {/* Segment Body / Fields */}
                {isExpanded && (
                  <div className="p-3.5 space-y-2.5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {(group.fields || []).map((field, fi) => {
                        const isMultiline = MULTILINE_SPEC_FIELDS.has(field.name)
                        return (
                          <div
                            key={field.id || fi}
                            className={`rounded-md border border-white/10 bg-black/50 p-2.5 space-y-1.5 ${isMultiline ? 'md:col-span-2' : ''}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <input
                                id={`spec-field-name-${group.id}-${fi}`}
                                name={`specFieldName_${gi}_${fi}`}
                                type="text"
                                autoComplete="off"
                                value={field.name}
                                onChange={(e) => updateSpecField(gi, fi, 'name', e.target.value)}
                                placeholder="Field Name"
                                aria-label={`Specification field name ${fi + 1}`}
                                className="bg-transparent border border-transparent hover:border-white/15 focus:border-[#c5a059]/60 rounded px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white/75 outline-none flex-1"
                              />
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={fi === 0}
                                  onClick={() => moveSpecField(gi, fi, -1)}
                                  className="p-0.5 text-white/40 hover:text-white disabled:opacity-20"
                                  title="Move row up"
                                >
                                  <ArrowUp size={11} />
                                </button>
                                <button
                                  type="button"
                                  disabled={fi === group.fields.length - 1}
                                  onClick={() => moveSpecField(gi, fi, 1)}
                                  className="p-0.5 text-white/40 hover:text-white disabled:opacity-20"
                                  title="Move row down"
                                >
                                  <ArrowDown size={11} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeSpecField(gi, fi)}
                                  className="p-0.5 text-red-400/60 hover:text-red-400"
                                  title="Remove field"
                                >
                                  <X size={12} />
                                </button>
                              </div>
                            </div>

                            {isMultiline ? (
                              <textarea
                                id={`spec-field-value-${group.id}-${fi}`}
                                name={`specFieldValue_${gi}_${fi}`}
                                rows={2}
                                value={field.value}
                                onChange={(e) => updateSpecField(gi, fi, 'value', e.target.value)}
                                placeholder={`Enter ${field.name || 'details'} (leave blank to hide)`}
                                aria-label={field.name || `Specification value ${fi + 1}`}
                                className="field-input !h-auto py-2 text-xs leading-relaxed"
                              />
                            ) : (
                              <input
                                id={`spec-field-value-${group.id}-${fi}`}
                                name={`specFieldValue_${gi}_${fi}`}
                                type="text"
                                autoComplete="off"
                                value={field.value}
                                onChange={(e) => updateSpecField(gi, fi, 'value', e.target.value)}
                                placeholder={`Enter ${field.name || 'value'} (optional)`}
                                aria-label={field.name || `Specification value ${fi + 1}`}
                                className="field-input !h-9 text-xs"
                              />
                            )}
                          </div>
                        )
                      })}
                    </div>

                    <div className="pt-1 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => addSpecField(gi)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#c5a059] hover:underline"
                      >
                        <Plus size={13} /> Add Custom Row to {group.title || 'Segment'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div className="pt-1">
          <button
            type="button"
            onClick={addCustomSpecGroup}
            className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-[#c5a059]/40 bg-[#c5a059]/5 px-3 py-2 text-xs font-semibold text-[#c5a059] hover:bg-[#c5a059]/15 transition-colors"
          >
            <Plus size={14} /> Add New Specification Segment
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-white/10 bg-white/5 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-[#c5a059] font-bold">Components & Multi-Color Configuration</div>
            <p className="text-[11px] text-white/50 mt-0.5">
              Define separate printable parts (e.g. Main Body, Front Panel, Buttons) and the allowed colors for each part.
            </p>
          </div>
          <button
            type="button"
            className="text-[11px] text-[#c5a059] hover:underline"
            onClick={() => {
              set('parts', [
                { id: 'part-body', name: 'Main Body', allowedColors: ['Black', 'White', 'Grey', 'Orange'] },
                { id: 'part-panel', name: 'Front Panel', allowedColors: ['Orange', 'Blue', 'Black', 'White'] },
                { id: 'part-buttons', name: 'Buttons', allowedColors: ['White', 'Yellow', 'Red', 'Black'] },
                { id: 'part-logo', name: 'Logo / Accent', allowedColors: ['Blue', 'White', 'Orange'] },
              ])
            }}
          >
            + Load Enclosure Preset
          </button>
        </div>

        {(form.parts || []).map((part, i) => (
          <div key={part.id || i} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-black/40 p-2.5 rounded border border-white/5">
            <div className="md:col-span-4">
              <label htmlFor={`product-part-name-${i}`} className="block text-[10px] uppercase text-white/40 mb-1">Part / Component Name</label>
              <input
                id={`product-part-name-${i}`}
                name={`partName_${i}`}
                className="field-input text-xs"
                placeholder="e.g. Main Body"
                value={part.name || ''}
                onChange={(e) => {
                  const next = [...(form.parts || [])]
                  next[i] = { ...part, name: e.target.value }
                  set('parts', next)
                }}
              />
            </div>
            <div className="md:col-span-7">
              <label htmlFor={`product-part-colors-${i}`} className="block text-[10px] uppercase text-white/40 mb-1">Allowed Colors (comma separated)</label>
              <input
                id={`product-part-colors-${i}`}
                name={`partAllowedColors_${i}`}
                className="field-input text-xs"
                placeholder="e.g. Black, White, Orange, Blue"
                value={Array.isArray(part.allowedColors) ? part.allowedColors.join(', ') : (part.allowedColors || '')}
                onChange={(e) => {
                  const next = [...(form.parts || [])]
                  next[i] = { ...part, allowedColors: e.target.value }
                  set('parts', next)
                }}
              />
            </div>
            <div className="md:col-span-1 flex justify-end pt-3 md:pt-0">
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-300 hover:bg-red-500/20 hover:border-red-500/50 transition-colors"
                onClick={() => {
                  const next = (form.parts || []).filter((_, idx) => idx !== i)
                  set('parts', next)
                }}
                title="Remove part"
              >
                <Trash2 size={12} /> Remove
              </button>
            </div>
          </div>
        ))}

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            className="text-xs text-[#c5a059] font-medium hover:underline"
            onClick={() => {
              set('parts', [
                ...(form.parts || []),
                {
                  id: `part-${Date.now().toString(36)}`,
                  name: '',
                  allowedColors: ['Black', 'White', 'Orange', 'Blue'],
                },
              ])
            }}
          >
            + Add Component / Part
          </button>
        </div>
      </div>

      {/* ── FILAMENT VARIATIONS SECTION ── */}
      {/* Assigned Colors Section */}
      <div className="rounded-lg border border-white/10 bg-white/5 p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="text-xs uppercase tracking-wider text-[#c5a059] font-bold flex items-center gap-2">
              <Disc size={15} /> Assigned Colors
            </div>
            <p className="text-[11px] text-white/50 mt-0.5">
              Assign colors from filament inventory to make them available for this product.
            </p>
          </div>
          <Link
            to={`${adminBase}/filaments`}
            className="text-[11px] text-white/40 hover:text-[#c5a059] underline self-start sm:self-auto"
          >
            Manage Filament Inventory →
          </Link>
        </div>

        {/* Add from inventory dropdown */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <select
            id="assign-filament-color"
            name="assignFilamentColor"
            value={selectedFilamentToAdd}
            onChange={(e) => setSelectedFilamentToAdd(e.target.value)}
            className="field-input h-9 flex-1 min-w-[240px] bg-black text-xs text-white border-white/20"
            aria-label="Choose color to assign"
          >
            <option value="">-- Choose color to assign --</option>
            {allFilaments.map((f) => {
              const already = filamentVariations.some((v) => (v.filamentId || v.filament_id) === f.id)
              return (
                <option key={f.id} value={f.id} disabled={already}>
                  ● {f.colorName} {already ? '(Assigned)' : ''}
                </option>
              )
            })}
          </select>
          <button
            type="button"
            onClick={addFilamentVariation}
            disabled={!selectedFilamentToAdd}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#c5a059] px-3.5 py-2 text-xs font-semibold text-black hover:bg-[#d4b069] disabled:opacity-40 transition-colors"
          >
            <Plus size={14} /> Assign Color
          </button>
        </div>

        {/* Assigned Colors List */}
        {filamentVariations.length === 0 ? (
          <div className="rounded-md border border-dashed border-white/10 p-5 text-center text-xs text-white/40">
            No colors assigned yet. Select a color above to assign it to this product, or leave empty if this product does not have color options.
          </div>
        ) : (
          <div className="flex flex-wrap gap-2 pt-1">
            {filamentVariations.map((v) => {
              const filId = v.filamentId || v.filament_id
              const fil = v.filament || allFilaments.find((f) => f.id === filId)
              return (
                <div
                  key={filId}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-black/60 px-3 py-2 text-xs text-white shadow-sm"
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-white/20 shrink-0 shadow-inner"
                    style={{ backgroundColor: fil?.colorHex || '#000000' }}
                  />
                  <span className="font-medium text-white">{fil?.colorName || 'Color'}</span>
                  <button
                    type="button"
                    onClick={() => removeFilamentVariation(filId)}
                    className="ml-1 text-white/40 hover:text-red-400 p-0.5 rounded transition-colors"
                    title="Remove color"
                  >
                    <X size={14} />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {err && <p className="text-red-400">{err}</p>}
      <div className="flex gap-3">
        <button type="button" className="btn-outline-white w-auto" onClick={() => navigate(`${adminBase}/products`)}>
          Cancel
        </button>
        <button className="btn-gold w-auto" type="submit">
          Save Product
        </button>
      </div>
    </form>
  )
}
