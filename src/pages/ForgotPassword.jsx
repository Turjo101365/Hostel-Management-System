import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, ArrowLeft, KeyRound } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import Input from '../components/common/Input'
import Button from '../components/common/Button'
import AuthShell from '../components/layout/AuthShell'

const ForgotPassword = () => {
  const [formData, setFormData] = useState({
    email: ''
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const validateForm = () => {
    const newErrors = {}
    
    if (!formData.email) {
      newErrors.email = 'Email is required'
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setLoading(true)
    try {
      const { data } = await api.post('/auth/forgot-password', { email: formData.email })
      toast.success(data.message)
      navigate(`/reset-password?email=${encodeURIComponent(formData.email)}`, {
        replace: true,
        state: {
          email: formData.email,
          emailSent: data.emailSent,
          previewResetCode: data.previewResetCode,
          deliveryError: data.deliveryError,
          expiresAt: data.expiresAt,
        }
      })
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to send reset link. Please try again.'
      toast.error(message)
      setErrors({ general: message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell audience="staff" backTo="/login" backLabel="Back to sign in" eyebrow="Forgot password" title="Let’s get you back in." subtitle="Enter your registered email and we’ll send you a reset code.">
      <form onSubmit={handleSubmit} className="space-y-5">
        {errors.general && (
          <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-sm text-red-600 dark:text-red-400">{errors.general}</p>
          </div>
        )}

        <Input
          label="Email Address"
          name="email"
          type="email"
          placeholder="Enter your registered email"
          value={formData.email}
          onChange={handleChange}
          error={errors.email}
          icon={<Mail className="w-5 h-5 text-gray-400" />}
        />

        <Button
          type="submit"
          className="w-full"
          size="lg"
          loading={loading}
        >
          Continue to Reset Password
        </Button>
      </form>

      <div className="mt-6 text-center">
        <p className="text-gray-600 dark:text-gray-400">
          Remember your password?{' '}
          <Link
            to="/login"
            className="text-primary dark:text-blue-400 font-medium hover:underline"
          >
            Sign In
          </Link>
        </p>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          Student account?{' '}
          <Link to="/student/forgot-password" className="font-medium text-primary dark:text-blue-400 hover:underline">
            Reset student password
          </Link>
        </p>
      </div>
    </AuthShell>
  )
}

export default ForgotPassword
