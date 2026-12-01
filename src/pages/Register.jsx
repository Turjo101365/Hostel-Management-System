// src/pages/Register.jsx
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Mail, Lock, UserPlus } from 'lucide-react'
import toast from 'react-hot-toast'
import { getApiErrorMessage } from '../services/api'
import Input from '../components/common/Input'
import Button from '../components/common/Button'
import { useAuth } from '../auth/AuthContext'
import AuthShell from '../components/layout/AuthShell'

const Register = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: ''
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { register } = useAuth()
  const [searchParams] = useSearchParams()
  const inviteToken = searchParams.get('token')?.trim() || ''
  const hasValidInviteToken = Boolean(inviteToken)

  const validateForm = () => {
    const newErrors = {}

    if (!formData.email) newErrors.email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Please enter a valid email'

    if (!formData.password) newErrors.password = 'Password is required'
    else if (formData.password.length < 6) newErrors.password = 'Password must be at least 6 characters'

    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match'

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateForm()) return

    setLoading(true)
    try {
      await register({
        email: formData.email,
        password: formData.password,
        token: inviteToken,
      })
      toast.success('Registration successful! You are now logged in.')
      navigate('/admin', { replace: true })
    } catch (err) {
      const message = getApiErrorMessage(err, 'Registration failed.')
      toast.error(message)
      setErrors({ general: message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell audience="staff" backTo="/login" backLabel="Back to sign in" eyebrow="Admin invitation" title="Set up your account." subtitle="Finish registering with the invite link from your Super Admin.">
      {!hasValidInviteToken ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-800 dark:bg-red-900/20">
          <h2 className="text-lg font-semibold text-red-700 dark:text-red-300">Invalid Invite Link</h2>
          <p className="mt-2 text-sm text-red-600 dark:text-red-400">
            This admin registration page requires a valid invite token. Please use the link sent by your Super Admin.
          </p>
          <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
            Already have an account?{' '}
            <Link to="/login" className="text-primary dark:text-blue-400 font-medium hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      ) : (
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
            placeholder="Enter your email"
            value={formData.email}
            onChange={handleChange}
            error={errors.email}
            icon={<Mail className="w-5 h-5 text-gray-400" />}
          />

          <Input
            label="Password"
            name="password"
            type="password"
            placeholder="Enter your password"
            value={formData.password}
            onChange={handleChange}
            error={errors.password}
            icon={<Lock className="w-5 h-5 text-gray-400" />}
          />

          <Input
            label="Confirm Password"
            name="confirmPassword"
            type="password"
            placeholder="Confirm your password"
            value={formData.confirmPassword}
            onChange={handleChange}
            error={errors.confirmPassword}
            icon={<Lock className="w-5 h-5 text-gray-400" />}
          />

          <Button type="submit" className="w-full" size="lg" loading={loading}>
            Register
          </Button>
        </form>
      )}
      {hasValidInviteToken && (
        <div className="mt-6 text-center">
          <p className="text-gray-600 dark:text-gray-400">
            Already have an account?{' '}
            <Link to="/login" className="text-primary dark:text-blue-400 font-medium hover:underline">
              Sign In
            </Link>
          </p>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Student account instead?{' '}
            <Link to="/student/register" className="text-primary dark:text-blue-400 font-medium hover:underline">
              Use student registration
            </Link>
          </p>
        </div>
      )}
    </AuthShell>
  )
}

export default Register
