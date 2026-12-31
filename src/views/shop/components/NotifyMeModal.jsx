import { useEffect, useState } from 'react'
import { Bell, BellRing, CheckCircle2, Mail, User, X, AlertCircle } from 'lucide-react'
import { api } from '../../../models/api'

export default function NotifyMeModal({
  isOpen,
  onClose,
  product,
  filamentId = null,
  variationLabel = '',
  onSubscribed,
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  useEffect(() => {
    if (!isOpen) return
    setErr('')
    setSuccessMsg('')
    api
      .customerMe()
      .then((res) => {
        const cust = res?.customer || res
        if (cust) {
          setName((prev) => prev || cust.name || '')
          setEmail((prev) => prev || cust.email || '')
        }
      })
      .catch(() => {})
  }, [isOpen])

  if (!isOpen || !product) return null

  const img = product.images?.[0]?.url || ''

  const handleSubmit = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    const cleanEmail = String(email || '').trim().toLowerCase()
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setErr('Please enter a valid email address.')
      return
    }

    setSubmitting(true)
    setErr('')
    try {
      const res = await api.subscribeStockNotification({
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        email: cleanEmail,
        name: String(name || '').trim(),
        filamentId,
        variationLabel,
      })
      setSuccessMsg(
        res?.message || `We'll notify you at ${cleanEmail} as soon as this item is back in stock!`
      )
      if (onSubscribed) onSubscribed(res)
    } catch (ex) {
      setErr(ex?.message || 'Unable to save stock notification request.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
      onClick={(e) => {
        e.stopPropagation()
        onClose()
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-100 text-[#f97316]">
              {successMsg ? <BellRing size={17} /> : <Bell size={17} />}
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Notify Me When In Stock</h3>
              <p className="text-[11px] text-slate-500">Get an instant alert when this item returns</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition-colors"
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Product Summary */}
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            {img ? (
              <img
                src={img}
                alt={product.name}
                className="h-12 w-12 rounded-lg bg-white object-contain border border-slate-200 p-1 shrink-0"
              />
            ) : (
              <div className="h-12 w-12 rounded-lg bg-slate-100 flex items-center justify-center text-[10px] text-slate-400 shrink-0">
                No img
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-slate-900 line-clamp-2">{product.name}</div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                {variationLabel && (
                  <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#f97316] border border-orange-200">
                    {variationLabel}
                  </span>
                )}
                {product.sku && <span>SKU: {product.sku}</span>}
              </div>
            </div>
          </div>

          {successMsg ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800 flex items-start gap-2.5">
                <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-emerald-900">Stock Alert Confirmed!</div>
                  <p className="mt-1 leading-relaxed">{successMsg}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="btn-shop-primary w-full py-2.5 text-xs font-bold"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label htmlFor={`notify-name-${product.id}`} className="block text-xs font-bold text-slate-700 mb-1">
                  Your Name (optional)
                </label>
                <div className="relative">
                  <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id={`notify-name-${product.id}`}
                    name="customerName"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2.5 text-xs text-slate-900 outline-none focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor={`notify-email-${product.id}`} className="block text-xs font-bold text-slate-700 mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id={`notify-email-${product.id}`}
                    name="customerEmail"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2.5 text-xs text-slate-900 outline-none focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]"
                  />
                </div>
              </div>

              {err && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-600 flex items-center gap-2">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{err}</span>
                </div>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-shop-outline flex-1 py-2.5 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-shop-primary flex-1 py-2.5 text-xs font-bold gap-1.5"
                >
                  <Bell size={14} />
                  <span>{submitting ? 'Saving…' : 'Notify Me'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
