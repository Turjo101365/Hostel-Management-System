import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, GraduationCap, Lock, Mail, Phone, ShieldCheck, User } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../auth/AuthContext'
import { getApiErrorMessage } from '../services/api'
import Input from '../components/common/Input'
import Button from '../components/common/Button'
import AuthShell from '../components/layout/AuthShell'

const StudentRegister = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phoneNumber: '',
    guardianContact: '',
    password: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { register } = useAuth()

  const validateForm = () => {
    const nextErrors = {}

    if (!formData.name.trim()) nextErrors.name = 'Name is required'
    if (!formData.email) nextErrors.email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(formData.email)) nextErrors.email = 'Please enter a valid email'

    if (formData.phoneNumber && !/^\+?[\d\s()-]{7,20}$/.test(formData.phoneNumber)) {
      nextErrors.phoneNumber = 'Please enter a valid phone number'
    }

    if (!formData.password) nextErrors.password = 'Password is required'
    else if (formData.password.length < 6) nextErrors.password = 'Password must be at least 6 characters'

    if (formData.password !== formData.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match'
    }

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
      await register(
        {
          name: formData.name.trim(),
          email: formData.email.trim(),
          phoneNumber: formData.phoneNumber.trim(),
          guardianContact: formData.guardianContact.trim(),
          password: formData.password,
          confirmPassword: formData.confirmPassword,
        },
        'Student'
      )

      toast.success('Student registration successful!')
      navigate('/student', { replace: true })
    } catch (error) {
      const message = getApiErrorMessage(error, 'Student registration failed.')
      toast.error(message)
      setErrors({ general: message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell audience="student" backTo="/student/login" backLabel="Back to log in" eyebrow="New here?" title="Create your student account." subtitle="It takes a minute. You’ll use it to book a room and pay fees." wide>
      <form onSubmit={handleSubmit} className="space-y-5">
        {errors.general ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-800 dark:bg-red-900/20">
            <p className="text-sm text-red-600 dark:text-red-400">{errors.general}</p>
          </div>
        ) : null}

        <div className="grid gap-5 md:grid-cols-2">
          <Input
            label="Student Name"
            name="name"
            placeholder="Enter your full name"
            value={formData.name}
            onChange={handleChange}
            error={errors.name}
            icon={<User className="h-5 w-5 text-gray-400" />}
          />

          <Input
            label="Email Address"
            name="email"
            type="email"
            placeholder="Enter your email"
            value={formData.email}
            onChange={handleChange}
            error={errors.email}
            icon={<Mail className="h-5 w-5 text-gray-400" />}
          />

          <Input
            label="Phone Number"
            name="phoneNumber"
            placeholder="Enter your phone number"
            value={formData.phoneNumber}
            onChange={handleChange}
            error={errors.phoneNumber}
            icon={<Phone className="h-5 w-5 text-gray-400" />}
          />

          <Input
            label="Guardian Contact"
            name="guardianContact"
            placeholder="Enter guardian phone number"
            value={formData.guardianContact}
            onChange={handleChange}
            error={errors.guardianContact}
            icon={<ShieldCheck className="h-5 w-5 text-gray-400" />}
          />

          <Input
            label="Password"
            name="password"
            type="password"
            placeholder="Create a password"
            value={formData.password}
            onChange={handleChange}
            error={errors.password}
            icon={<Lock className="h-5 w-5 text-gray-400" />}
          />

          <Input
            label="Confirm Password"
            name="confirmPassword"
            type="password"
            placeholder="Confirm your password"
            value={formData.confirmPassword}
            onChange={handleChange}
            error={errors.confirmPassword}
            icon={<Lock className="h-5 w-5 text-gray-400" />}
          />
        </div>

        <Button type="submit" className="w-full" size="lg" loading={loading}>
          Create Student Account
        </Button>
      </form>

      <div className="mt-6 space-y-2 text-center">
        <p className="text-gray-600 dark:text-gray-400">
          Already registered?{' '}
          <Link to="/student/login" className="font-medium text-primary hover:underline dark:text-blue-400">
            Student sign in
          </Link>
        </p>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Admin account instead?{' '}
          <Link to="/register" className="font-medium text-primary hover:underline dark:text-blue-400">
            Use admin registration
          </Link>
        </p>
      </div>
    </AuthShell>
  )
}

export default StudentRegister
