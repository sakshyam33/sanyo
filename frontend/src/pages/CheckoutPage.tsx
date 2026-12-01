import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Banknote,
  Check,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../contexts/AuthContext'
import { useCart } from '../contexts/CartContext'
import { usePageTitle } from '../hooks/usePageTitle'
import { authService } from '../services/auth'
import { orderService, type CheckoutPayload } from '../services/orders'
import type { Address, PaymentMethod } from '../types'
import { cn, formatMoney, getErrorMessage, isFutureExpiry } from '../lib/utils'
import { ProductImage } from '../components/ProductImage'
import {
  Button,
  EmptyState,
  Field,
  LinkButton,
  PageLoader,
} from '../components/ui'

interface CardErrors {
  card_name?: string
  card_number?: string
  card_expiry?: string
  card_cvc?: string
}

export function CheckoutPage() {
  usePageTitle('Checkout')
  const { user } = useAuth()
  const { cart, loading, refresh } = useCart()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState(user?.full_name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [line1, setLine1] = useState('')
  const [line2, setLine2] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [country, setCountry] = useState('Nepal')
  const [notes, setNotes] = useState('')
  const [saveAddress, setSaveAddress] = useState(true)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card')
  const [cardName, setCardName] = useState(user?.full_name ?? '')
  const [cardNumber, setCardNumber] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvc, setCardCvc] = useState('')
  const [cardErrors, setCardErrors] = useState<CardErrors>({})
  const [addresses, setAddresses] = useState<Address[]>([])
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const applyAddress = (address: Address) => {
    setFullName(address.full_name)
    setPhone(address.phone)
    setLine1(address.line1)
    setLine2(address.line2)
    setCity(address.city)
    setState(address.state)
    setPostalCode(address.postal_code)
    setCountry(address.country)
  }

  useEffect(() => {
    let active = true
    authService
      .addresses()
      .then((data) => {
        if (!active) return
        setAddresses(data)
        const preferred = data.find((address) => address.is_default) ?? data[0]
        if (preferred && !line1) {
          applyAddress(preferred)
        }
      })
      .catch(() => setAddresses([]))
    return () => {
      active = false
    }
    // Prefill only once on mount; the user may edit fields afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const totals = useMemo(
    () => ({
      subtotal: Number(cart?.subtotal ?? 0),
      shipping: Number(cart?.shipping_fee ?? 0),
      total: Number(cart?.total ?? 0),
    }),
    [cart],
  )

  const validateCard = () => {
    const errors: CardErrors = {}
    const digits = cardNumber.replace(/\s/g, '')
    if (!cardName.trim()) errors.card_name = 'Enter the name on the card.'
    if (!/^\d{15,16}$/.test(digits)) {
      errors.card_number = 'Enter a 15 or 16 digit card number.'
    }
    if (!isFutureExpiry(cardExpiry)) {
      errors.card_expiry = 'Enter a future expiry as MM/YY.'
    }
    if (!/^\d{3,4}$/.test(cardCvc)) {
      errors.card_cvc = 'Enter the 3 or 4 digit security code.'
    }
    setCardErrors(errors)
    return Object.keys(errors).length === 0
  }

  const fillDemoCard = () => {
    setCardName(fullName || 'PaperNest Customer')
    setCardNumber('4242 4242 4242 4242')
    setCardExpiry('12/30')
    setCardCvc('123')
    setCardErrors({})
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)
    if (!cart || cart.items.length === 0) {
      setFormError('Your bag is empty.')
      return
    }
    if (cart.has_unavailable_items) {
      setFormError('Remove unavailable pieces from your bag before checking out.')
      return
    }
    if (
      !fullName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !line1.trim() ||
      !city.trim() ||
      !postalCode.trim() ||
      !country.trim()
    ) {
      setFormError('Please complete the required contact and shipping fields.')
      return
    }
    if (phone.replace(/\D/g, '').length < 7) {
      setFormError('Enter a valid phone number so the courier can reach you.')
      return
    }
    if (paymentMethod === 'card' && !validateCard()) {
      setFormError('Please check the card details below.')
      return
    }

    const payload: CheckoutPayload = {
      shipping_name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      shipping_line1: line1.trim(),
      shipping_line2: line2.trim(),
      shipping_city: city.trim(),
      shipping_state: state.trim(),
      shipping_postal_code: postalCode.trim(),
      shipping_country: country.trim(),
      payment_method: paymentMethod,
      notes: notes.trim(),
      save_address: saveAddress,
    }

    setSubmitting(true)
    try {
      const order = await orderService.create(payload)
      await refresh()
      toast.success('Order placed', {
        description: `${order.order_number} is confirmed and on its way to the studio queue.`,
      })
      navigate(`/order-confirmation/${order.order_number}`, { replace: true })
    } catch (error) {
      const message = getErrorMessage(error)
      setFormError(message)
      toast.error('Checkout could not be completed', { description: message })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading && !cart) return <PageLoader label="Preparing checkout…" />

  if (!cart || cart.items.length === 0) {
    return (
      <div className="container-pn py-16">
        <EmptyState
          icon={<ShoppingBag className="size-6" />}
          title="There is nothing to check out"
          description="Add a piece or two to your bag first, then come back."
          action={<LinkButton to="/shop">Browse the collection</LinkButton>}
        />
      </div>
    )
  }

  return (
    <div className="container-pn py-8 lg:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 pb-7">
        <div>
          <p className="eyebrow">A few last details</p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-ink sm:text-5xl">
            Checkout
          </h1>
        </div>
        <Link
          to="/cart"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-forest"
        >
          <ArrowLeft className="size-4" />
          Back to bag
        </Link>
      </div>

      <form onSubmit={submit} className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          {addresses.length > 0 && (
            <section className="rounded-2xl border border-ink/10 bg-white/50 p-5">
              <div className="flex items-center gap-2">
                <MapPin className="size-4 text-forest" />
                <h2 className="text-sm font-semibold text-ink">Saved addresses</h2>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {addresses.map((address) => (
                  <button
                    key={address.id}
                    type="button"
                    onClick={() => applyAddress(address)}
                    className="rounded-xl border border-ink/15 bg-white/70 px-3 py-2 text-left text-xs transition hover:border-forest/40 hover:bg-sage-light/60"
                  >
                    <span className="block font-semibold text-ink">
                      {address.label}
                      {address.is_default && (
                        <span className="ml-1.5 text-[0.6rem] uppercase tracking-wide text-forest">
                          default
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-ink-soft">
                      {address.line1}, {address.city}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-2xl border border-ink/10 bg-white/55 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-sage-light text-xs font-bold text-forest">
                1
              </span>
              <h2 className="font-display text-xl font-semibold text-ink">
                Contact & shipping
              </h2>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="checkout-name" required>
                <input
                  id="checkout-name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  className="field-input"
                  autoComplete="name"
                  required
                />
              </Field>
              <Field label="Email" htmlFor="checkout-email" required>
                <input
                  id="checkout-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="field-input"
                  autoComplete="email"
                  required
                />
              </Field>
              <Field label="Phone" htmlFor="checkout-phone" required>
                <input
                  id="checkout-phone"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  className="field-input"
                  autoComplete="tel"
                  placeholder="+977 98…"
                  required
                />
              </Field>
              <Field label="Country" htmlFor="checkout-country" required>
                <input
                  id="checkout-country"
                  value={country}
                  onChange={(event) => setCountry(event.target.value)}
                  className="field-input"
                  autoComplete="country-name"
                  required
                />
              </Field>
              <Field
                label="Address line 1"
                htmlFor="checkout-line1"
                required
                className="sm:col-span-2"
              >
                <input
                  id="checkout-line1"
                  value={line1}
                  onChange={(event) => setLine1(event.target.value)}
                  className="field-input"
                  autoComplete="address-line1"
                  placeholder="Street, house number"
                  required
                />
              </Field>
              <Field
                label="Address line 2"
                htmlFor="checkout-line2"
                className="sm:col-span-2"
              >
                <input
                  id="checkout-line2"
                  value={line2}
                  onChange={(event) => setLine2(event.target.value)}
                  className="field-input"
                  autoComplete="address-line2"
                  placeholder="Apartment, suite, landmark (optional)"
                />
              </Field>
              <Field label="City" htmlFor="checkout-city" required>
                <input
                  id="checkout-city"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  className="field-input"
                  autoComplete="address-level2"
                  required
                />
              </Field>
              <Field label="State / province" htmlFor="checkout-state">
                <input
                  id="checkout-state"
                  value={state}
                  onChange={(event) => setState(event.target.value)}
                  className="field-input"
                  autoComplete="address-level1"
                />
              </Field>
              <Field label="Postal code" htmlFor="checkout-postal" required>
                <input
                  id="checkout-postal"
                  value={postalCode}
                  onChange={(event) => setPostalCode(event.target.value)}
                  className="field-input"
                  autoComplete="postal-code"
                  required
                />
              </Field>
              <Field label="Order note" htmlFor="checkout-notes">
                <input
                  id="checkout-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  className="field-input"
                  placeholder="Anything we should know?"
                />
              </Field>
            </div>

            <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-ink/10 bg-paper/60 px-3.5 py-3">
              <input
                type="checkbox"
                checked={saveAddress}
                onChange={(event) => setSaveAddress(event.target.checked)}
                className="mt-0.5 size-4 accent-forest"
              />
              <span className="text-xs leading-relaxed text-ink-soft">
                Save this address to my account for next time.
                {addresses.length === 0 && (
                  <span className="text-ink-soft/60"> It will be the default.</span>
                )}
              </span>
            </label>
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white/55 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-sage-light text-xs font-bold text-forest">
                2
              </span>
              <h2 className="font-display text-xl font-semibold text-ink">Payment</h2>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('card')}
                className={cn(
                  'flex items-start gap-3 rounded-xl border p-3.5 text-left transition',
                  paymentMethod === 'card'
                    ? 'border-forest bg-sage-light/60 ring-2 ring-sage'
                    : 'border-ink/15 bg-white/60 hover:border-forest/30',
                )}
              >
                <CreditCard className="mt-0.5 size-5 text-forest" />
                <span>
                  <span className="block text-sm font-semibold text-ink">
                    Card (mock)
                  </span>
                  <span className="mt-0.5 block text-[0.68rem] text-ink-soft">
                    Simulated payment — no real charge.
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('cod')}
                className={cn(
                  'flex items-start gap-3 rounded-xl border p-3.5 text-left transition',
                  paymentMethod === 'cod'
                    ? 'border-forest bg-sage-light/60 ring-2 ring-sage'
                    : 'border-ink/15 bg-white/60 hover:border-forest/30',
                )}
              >
                <Banknote className="mt-0.5 size-5 text-forest" />
                <span>
                  <span className="block text-sm font-semibold text-ink">
                    Cash on delivery
                  </span>
                  <span className="mt-0.5 block text-[0.68rem] text-ink-soft">
                    Pay the courier when it arrives.
                  </span>
                </span>
              </button>
            </div>

            {paymentMethod === 'card' && (
              <div className="mt-4 rounded-2xl border border-ink/10 bg-paper/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Lock className="size-3.5 text-forest" />
                    Demo card details
                  </p>
                  <button
                    type="button"
                    onClick={fillDemoCard}
                    className="text-[0.68rem] font-semibold text-forest underline-offset-4 hover:underline"
                  >
                    Fill test card
                  </button>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field
                    label="Name on card"
                    htmlFor="card-name"
                    error={cardErrors.card_name}
                    className="sm:col-span-2"
                  >
                    <input
                      id="card-name"
                      value={cardName}
                      onChange={(event) => setCardName(event.target.value)}
                      className="field-input"
                      autoComplete="cc-name"
                    />
                  </Field>
                  <Field
                    label="Card number"
                    htmlFor="card-number"
                    error={cardErrors.card_number}
                    className="sm:col-span-2"
                  >
                    <input
                      id="card-number"
                      value={cardNumber}
                      onChange={(event) => {
                        const digits = event.target.value
                          .replace(/\D/g, '')
                          .slice(0, 16)
                        const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ')
                        setCardNumber(formatted)
                      }}
                      className="field-input tracking-[0.08em]"
                      inputMode="numeric"
                      autoComplete="cc-number"
                      placeholder="0000 0000 0000 0000"
                    />
                  </Field>
                  <Field
                    label="Expiry (MM/YY)"
                    htmlFor="card-expiry"
                    error={cardErrors.card_expiry}
                  >
                    <input
                      id="card-expiry"
                      value={cardExpiry}
                      onChange={(event) => {
                        const digits = event.target.value
                          .replace(/\D/g, '')
                          .slice(0, 4)
                        setCardExpiry(
                          digits.length > 2
                            ? `${digits.slice(0, 2)}/${digits.slice(2)}`
                            : digits,
                        )
                      }}
                      className="field-input"
                      inputMode="numeric"
                      autoComplete="cc-exp"
                      placeholder="MM/YY"
                    />
                  </Field>
                  <Field
                    label="Security code"
                    htmlFor="card-cvc"
                    error={cardErrors.card_cvc}
                  >
                    <input
                      id="card-cvc"
                      value={cardCvc}
                      onChange={(event) =>
                        setCardCvc(
                          event.target.value.replace(/\D/g, '').slice(0, 4),
                        )
                      }
                      className="field-input"
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      placeholder="123"
                    />
                  </Field>
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-[0.68rem] text-ink-soft">
                  <ShieldCheck className="size-3.5 text-forest" />
                  This is a demo storefront. Card fields are validated locally and
                  never sent to a payment processor.
                </p>
              </div>
            )}

            {paymentMethod === 'cod' && (
              <p className="mt-4 rounded-xl border border-sage/80 bg-sage-light/60 px-4 py-3 text-xs leading-relaxed text-ink-soft">
                Pay in cash when your parcel arrives. The studio will confirm your
                order by email before dispatch.
              </p>
            )}
          </section>

          {formError && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {formError}
            </p>
          )}
        </div>

        <aside>
          <div className="sticky top-24 surface-card p-6">
            <h2 className="font-display text-xl font-semibold text-ink">
              Your order
            </h2>
            <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
              {cart.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3">
                  <div className="relative shrink-0">
                    <ProductImage
                      src={item.product.primary_image}
                      alt={item.product.name}
                      className="size-14 rounded-lg"
                    />
                    <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-forest text-[0.6rem] font-bold text-cream">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-xs font-semibold leading-snug text-ink">
                      {item.product.name}
                    </p>
                    <p className="mt-0.5 text-[0.65rem] text-ink-soft">
                      {item.product.category.name}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-ink">
                    {formatMoney(item.line_total)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-5 space-y-2.5 border-t border-ink/10 pt-4 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-ink-soft">Subtotal</dt>
                <dd className="font-semibold text-ink">
                  {formatMoney(totals.subtotal)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-soft">Shipping</dt>
                <dd className="font-semibold text-ink">
                  {totals.shipping === 0 ? (
                    <span className="text-forest">Free</span>
                  ) : (
                    formatMoney(totals.shipping)
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-ink/10 pt-3">
                <dt className="font-semibold text-ink">Total</dt>
                <dd className="font-display text-xl font-bold text-ink">
                  {formatMoney(totals.total)}
                </dd>
              </div>
            </dl>

            <Button
              type="submit"
              size="lg"
              loading={submitting}
              className="mt-5 w-full"
              icon={<Lock className="size-4" />}
            >
              Place order · {formatMoney(totals.total)}
            </Button>

            <div className="mt-4 space-y-2 text-[0.68rem] text-ink-soft">
              <p className="flex items-center gap-1.5">
                <Truck className="size-3.5 text-forest" />
                Dispatched within 24 hours on weekdays
              </p>
              <p className="flex items-center gap-1.5">
                <Check className="size-3.5 text-forest" />
                30-day returns on unused pieces
              </p>
              <p className="flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-forest" />
                Mock payment — no real charge
              </p>
            </div>
          </div>
        </aside>
      </form>
    </div>
  )
}
