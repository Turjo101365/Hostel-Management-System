import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, GraduationCap, Lock, Mail } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../auth/AuthContext'
import { getApiErrorMessage } from '../services/api'
import Input from '../components/common/Input'
import Button from '../components/common/Button'
import AuthShell from '../components/layout/AuthShell'
import { saveBookingIntent } from '../utils/bookingIntent'

const StudentLogin = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const fromState = location.state?.from
  const from =
    typeof fromState === 'string'
      ? fromState
      : `${fromState?.pathname || '/student'}${fromState?.search || ''}${fromState?.hash || ''}`
  const prefilledEmail = location.state?.email || ''
  const bookingIntent = location.state?.bookingIntent || null

  useEffect(() => {
    if (prefilledEmail) {
      setFormData((current) => ({ ...current, email: prefilledEmail }))
    }
  }, [prefilledEmail])

  useEffect(() => {
    if (bookingIntent?.roomId) {
      saveBookingIntent(bookingIntent)
    }
  }, [bookingIntent])

  const validateForm = () => {
    const nextErrors = {}

    if (!formData.email) nextErrors.email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(formData.email)) nextErrors.email = 'Please enter a valid email'

    if (!formData.password) nextErrors.password = 'Password is required'
    else if (formData.password.length < 6) nextErrors.password = 'Password must be at least 6 characters'

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((current) => ({ ...current, [name]: value }))

    if (errors[name]) {
      setErrors((current) => ({ ...current, [name]: '' }))
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!validateForm()) {
      return
    }

    setLoading(true)

    try {
      await login(formData.email, formData.password, 'Student')
      toast.success('Student login successful!')
      navigate(from, { replace: true })
    } catch (error) {
      const message = getApiErrorMessage(error, 'Student login failed. Please try again.')
      toast.error(message)
      setErrors({ general: message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell audience="student" backTo="/" backLabel="Back to home" eyebrow="Student portal" title="Good to see you." subtitle="Log in to check your room, payments and requests.">
      <form onSubmit={handleSubmit} className="space-y-5">
        {errors.general ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-800 dark:bg-red-900/20">
            <p className="text-sm text-red-600 dark:text-red-400">{errors.general}</p>
          </div>
        ) : null}

        <Input
          label="Email Address"
          name="email"
          type="email"
          placeholder="Enter your student email"
          value={formData.email}
          onChange={handleChange}
          error={errors.email}
          icon={<Mail className="h-5 w-5 text-gray-400" />}
        />

        <Input
          label="Password"
          name="password"
          type="password"
          placeholder="Enter your password"
          value={formData.password}
          onChange={handleChange}
          error={errors.password}
          icon={<Lock className="h-5 w-5 text-gray-400" />}
        />

        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500 dark:text-gray-400">Student account access</span>
          <Link to="/student/forgot-password" className="text-primary hover:underline dark:text-blue-400">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" className="w-full" size="lg" loading={loading}>
          Sign In
        </Button>
      </form>

      <div className="mt-6 space-y-2 text-center">
        <p className="text-gray-600 dark:text-gray-400">
          Need a student account?{' '}
          <Link to="/student/register" className="font-medium text-primary hover:underline dark:text-blue-400">
            Register here
          </Link>
        </p>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Admin?{' '}
          <Link to="/login" className="font-medium text-primary hover:underline dark:text-blue-400">
            Go to admin login
          </Link>
        </p>
      </div>
    </AuthShell>
  )
}

export default StudentLogin
