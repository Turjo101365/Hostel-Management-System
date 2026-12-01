import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, GraduationCap, Mail } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import Input from '../components/common/Input'
import Button from '../components/common/Button'
import AuthShell from '../components/layout/AuthShell'

const StudentForgotPassword = () => {
  const [formData, setFormData] = useState({ email: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const validateForm = () => {
    const nextErrors = {}

    if (!formData.email) nextErrors.email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(formData.email)) nextErrors.email = 'Please enter a valid email'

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
      const { data } = await api.post('/student-auth/forgot-password', {
        email: formData.email,
      })

      toast.success(data.message)
      navigate(`/student/reset-password?email=${encodeURIComponent(formData.email)}`, {
        replace: true,
        state: {
          email: formData.email,
          emailSent: data.emailSent,
          previewResetCode: data.previewResetCode,
          deliveryError: data.deliveryError,
          expiresAt: data.expiresAt,
        },
      })
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to send the student reset code.'
      toast.error(message)
      setErrors({ general: message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell audience="student" backTo="/student/login" backLabel="Back to log in" eyebrow="Forgot password" title="Let’s get you back in." subtitle="Enter your student email and we’ll send you a reset code.">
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
          placeholder="Enter your registered student email"
          value={formData.email}
          onChange={handleChange}
          error={errors.email}
          icon={<Mail className="h-5 w-5 text-gray-400" />}
        />

        <Button type="submit" className="w-full" size="lg" loading={loading}>
          Continue to Reset
        </Button>
      </form>

      <div className="mt-6 text-center">
        <Link to="/student/login" className="font-medium text-primary hover:underline dark:text-blue-400">
          Back to student login
        </Link>
      </div>
    </AuthShell>
  )
}

export default StudentForgotPassword
