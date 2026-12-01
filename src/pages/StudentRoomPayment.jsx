import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  BadgeCheck,
  CreditCard,
  Lock,
} from 'lucide-react'
import toast from 'react-hot-toast'
import Badge from '../components/common/Badge'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import Input from '../components/common/Input'
import { getApiErrorMessage } from '../services/api'
import publicRoomsService from '../services/publicRoomsService'
import studentBookingService from '../services/studentBookingService'
import { clearBookingIntent, getBookingIntent } from '../utils/bookingIntent'
import { formatCurrency } from '../utils/helpers'
import { handleRoomImageError } from '../utils/roomImageFallback'

const getDigitsOnly = (value) => String(value || '').replace(/\D/g, '')

const formatCardNumber = (value) => {
  const digits = getDigitsOnly(value).slice(0, 16)
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim()
}

const formatExpiry = (value) => {
  const digits = getDigitsOnly(value).slice(0, 4)
  if (digits.length < 3) return digits
  return `${digits.slice(0, 2)}/${digits.slice(2)}`
}

const detectCardBrand = (digits) => {
  if (/^4/.test(digits)) return 'Visa'
  if (/^5[1-5]/.test(digits)) return 'Mastercard'
  if (/^3[47]/.test(digits)) return 'Amex'
  if (/^6(?:011|5)/.test(digits)) return 'Discover'
  return 'Card'
}

const validateExpiry = (expiry) => {
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
    return false
  }

  const [monthText, yearText] = expiry.split('/')
  const month = Number(monthText)
  const year = 2000 + Number(yearText)
  const expiryDate = new Date(year, month, 0, 23, 59, 59, 999)
  return !Number.isNaN(expiryDate.getTime()) && expiryDate >= new Date()
}

const StudentRoomPayment = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [room, setRoom] = useState(null)
  const [loadingRoom, setLoadingRoom] = useState(true)
  const [roomError, setRoomError] = useState('')
  const [processing, setProcessing] = useState(false)
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [successPayload, setSuccessPayload] = useState(null)
  const [redirectCountdown, setRedirectCountdown] = useState(4)
  const [errors, setErrors] = useState({})
  const timeoutRef = useRef(null)
  const intervalRef = useRef(null)
  const [formData, setFormData] = useState({
    cardholderName: '',
    cardNumber: '',
    expiry: '',
    cvv: '',
    pin: '',
  })

  const selectedRoomId = useMemo(() => {
    const fromQuery = Number.parseInt(searchParams.get('roomId') || '', 10)
    if (Number.isInteger(fromQuery) && fromQuery > 0) {
      return fromQuery
    }

    const intent = getBookingIntent()
    return intent?.roomId || null
  }, [searchParams])

  useEffect(() => {
    let active = true

    const loadRoom = async () => {
      if (!selectedRoomId) {
        setRoomError('No room was selected. Please choose a room first.')
        setLoadingRoom(false)
        return
      }

      setLoadingRoom(true)
      setRoomError('')

      try {
        const data = await publicRoomsService.getById(selectedRoomId)
        if (!active) return

        setRoom(data)
      } catch (error) {
        if (!active) return
        setRoom(null)
        setRoomError(getApiErrorMessage(error, 'Unable to load the selected room right now.'))
      } finally {
        if (active) {
          setLoadingRoom(false)
        }
      }
    }

    loadRoom()

    return () => {
      active = false
    }
  }, [selectedRoomId])

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current)
      }
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current)
      }
    }
  }, [])

  const cardDigits = getDigitsOnly(formData.cardNumber)
  const cardBrand = detectCardBrand(cardDigits)
  const payableAmount = Number(room?.price_min || room?.price_max || 0)

  const handleFieldChange = (field, value) => {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }))

    if (errors[field]) {
      setErrors((current) => ({
        ...current,
        [field]: '',
      }))
    }
  }

  const validateForm = () => {
    const nextErrors = {}

    if (!formData.cardholderName.trim()) {
      nextErrors.cardholderName = 'Cardholder name is required.'
    }

    if (cardDigits.length < 15 || cardDigits.length > 16) {
      nextErrors.cardNumber = 'Enter a valid card number.'
    }

    if (!validateExpiry(formData.expiry)) {
      nextErrors.expiry = 'Enter a valid future expiry date.'
    }

    if (!/^\d{3,4}$/.test(formData.cvv)) {
      nextErrors.cvv = 'CVV must be 3 or 4 digits.'
    }

    if (!/^\d{4}$/.test(formData.pin)) {
      nextErrors.pin = 'PIN must be 4 digits.'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const startRedirectCountdown = () => {
    setRedirectCountdown(4)
    intervalRef.current = window.setInterval(() => {
      setRedirectCountdown((current) => {
        if (current <= 1) {
          if (intervalRef.current) {
            window.clearInterval(intervalRef.current)
            intervalRef.current = null
          }
          return 0
        }
        return current - 1
      })
    }, 1000)

    timeoutRef.current = window.setTimeout(() => {
      navigate('/student', { replace: true })
    }, 4000)
  }

  const handlePayNow = async (event) => {
    event.preventDefault()

    if (!room) {
      toast.error('Please select a room before making payment.')
      return
    }

    if (!room.is_available) {
      toast.error('This room option is currently unavailable.')
      return
    }

    if (!validateForm()) {
      return
    }

    setProcessing(true)

    try {
      const response = await studentBookingService.checkout({
        showcaseRoomId: room.id,
        amount: payableAmount,
        cardLast4: cardDigits.slice(-4),
        cardBrand,
      })

      clearBookingIntent()
      setSuccessPayload(response)
      setShowSuccessModal(true)
      toast.success(
        response.message
        || 'Request sent. The office will confirm your booking soon.'
      )
      startRedirectCountdown()
    } catch (error) {
      const message = getApiErrorMessage(error, 'Unable to process payment right now.')
      toast.error(message)
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fadeIn">
      <Link
        to="/rooms"
        className="inline-flex items-center gap-1.5 text-sm text-stone-500 transition hover:text-ink dark:text-stone-400 dark:hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to rooms
      </Link>

      <div>
        <h2 className="font-serif text-3xl font-medium text-ink dark:text-stone-50">Book and pay</h2>
        <p className="mt-1 text-stone-600 dark:text-stone-400">
          Pay the first month to send your booking request. The office confirms it within a working day.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.9fr,1.1fr]">
        <section className="h-fit rounded-lg border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
          {loadingRoom ? (
            <div className="animate-pulse space-y-4 p-5">
              <div className="h-44 rounded-md bg-stone-200 dark:bg-stone-800" />
              <div className="h-5 w-40 rounded bg-stone-200 dark:bg-stone-800" />
              <div className="h-4 w-64 rounded bg-stone-200 dark:bg-stone-800" />
            </div>
          ) : roomError ? (
            <div className="p-5 text-sm text-red-700 dark:text-red-300">{roomError}</div>
          ) : room ? (
            <>
              <img
                src={room.image}
                alt={room.title}
                onError={handleRoomImageError}
                className="h-48 w-full rounded-t-lg object-cover"
              />
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-ink dark:text-stone-100">{room.title}</h3>
                    <p className="text-sm text-stone-500 dark:text-stone-400">{room.capacity}</p>
                  </div>
                  <Badge variant={room.is_available ? 'success' : 'danger'}>
                    {room.availability_status || (room.is_available ? 'Available' : 'Unavailable')}
                  </Badge>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-400">{room.description}</p>

                <dl className="mt-5 space-y-2 border-t border-stone-200 pt-4 text-sm dark:border-stone-800">
                  <div className="flex justify-between">
                    <dt className="text-stone-500 dark:text-stone-400">First month</dt>
                    <dd className="tabular-nums text-ink dark:text-stone-100">{formatCurrency(payableAmount)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-stone-200 pt-3 text-base font-semibold dark:border-stone-800">
                    <dt className="text-ink dark:text-stone-100">Due today</dt>
                    <dd className="tabular-nums text-ink dark:text-stone-100">{formatCurrency(payableAmount)}</dd>
                  </div>
                </dl>
              </div>
            </>
          ) : null}
        </section>

        <Card title="Card details">
          <form className="space-y-4" onSubmit={handlePayNow}>
            <Input
              label="Name on card"
              name="cardholderName"
              placeholder="As printed on the card"
              value={formData.cardholderName}
              onChange={(event) => handleFieldChange('cardholderName', event.target.value)}
              error={errors.cardholderName}
            />

            <div>
              <Input
                label="Card number"
                name="cardNumber"
                placeholder="1234 5678 9012 3456"
                value={formData.cardNumber}
                onChange={(event) => handleFieldChange('cardNumber', formatCardNumber(event.target.value))}
                error={errors.cardNumber}
                icon={<CreditCard className="h-5 w-5 text-stone-400" />}
              />
              {cardBrand && cardBrand !== 'Card' ? (
                <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">{cardBrand}</p>
              ) : null}
            </div>

            <div className="grid grid-cols-3 gap-4">
              <Input
                label="Expiry"
                name="expiry"
                placeholder="MM/YY"
                value={formData.expiry}
                onChange={(event) => handleFieldChange('expiry', formatExpiry(event.target.value))}
                error={errors.expiry}
              />
              <Input
                label="CVV"
                name="cvv"
                type="password"
                placeholder="123"
                value={formData.cvv}
                onChange={(event) => handleFieldChange('cvv', getDigitsOnly(event.target.value).slice(0, 4))}
                error={errors.cvv}
              />
              <Input
                label="PIN"
                name="pin"
                type="password"
                placeholder="4 digits"
                value={formData.pin}
                onChange={(event) => handleFieldChange('pin', getDigitsOnly(event.target.value).slice(0, 4))}
                error={errors.pin}
              />
            </div>

            <Button
              type="submit"
              size="lg"
              loading={processing}
              disabled={loadingRoom || !room || !room.is_available}
              className="w-full"
            >
              Pay {formatCurrency(payableAmount)}
            </Button>

            <p className="flex items-center justify-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
              <Lock className="h-3.5 w-3.5" />
              Demo checkout — no real card is charged.
            </p>
          </form>
        </Card>
      </div>

      {showSuccessModal && successPayload ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-950/50 px-4">
          <div className="w-full max-w-md rounded-lg border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-700 dark:bg-stone-900">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
              <BadgeCheck className="h-6 w-6" />
            </span>
            <h3 className="mt-4 font-serif text-2xl font-medium text-ink dark:text-stone-50">Request sent</h3>
            <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
              We’ve recorded {formatCurrency(successPayload.payment?.amount)} for{' '}
              <span className="font-medium text-ink dark:text-stone-100">
                {successPayload.room?.requested?.title || 'your room'}
              </span>
              . You’ll see it as confirmed once the office approves the booking and the payment.
            </p>

            <p className="mt-4 text-xs text-stone-500 dark:text-stone-400">
              Taking you to your dashboard in {redirectCountdown}s…
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <Button type="button" onClick={() => navigate('/student', { replace: true })}>
                Go to dashboard
              </Button>
              <Button type="button" variant="ghost" onClick={() => navigate('/rooms', { replace: true })}>
                Browse rooms
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default StudentRoomPayment
