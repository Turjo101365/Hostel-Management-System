import { useEffect, useState } from 'react'
import { Mail, Phone, Save, ShieldCheck, User } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../auth/AuthContext'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import Input from '../components/common/Input'
import { getApiErrorMessage } from '../services/api'
import { formatDateTime, validatePhone } from '../utils/helpers'

const ProfileSettings = () => {
  const { user, updateProfile } = useAuth()
  const isStudent = user?.role === 'Student'
  const [formData, setFormData] = useState({
    name: '',
    phoneNumber: '',
    guardianContact: '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setFormData({
      name: user?.name || '',
      phoneNumber: user?.phoneNumber || '',
      guardianContact: user?.guardianContact || '',
    })
  }, [user])

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((current) => ({
      ...current,
      [name]: value,
    }))

    if (errors[name]) {
      setErrors((current) => ({
        ...current,
        [name]: '',
      }))
    }
  }

  const validateForm = () => {
    const nextErrors = {}

    if (!formData.name.trim()) {
      nextErrors.name = 'Name is required.'
    }

    if (formData.phoneNumber.trim() && !validatePhone(formData.phoneNumber.trim())) {
      nextErrors.phoneNumber = 'Please enter a valid phone number.'
    }

    if (isStudent && formData.guardianContact.trim() && !validatePhone(formData.guardianContact.trim())) {
      nextErrors.guardianContact = 'Please enter a valid guardian phone number.'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!validateForm()) {
      return
    }

    setSaving(true)

    try {
      await updateProfile({
        name: formData.name.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        guardianContact: formData.guardianContact.trim(),
      })
      toast.success('Profile updated successfully.')
    } catch (error) {
      const message = getApiErrorMessage(error, 'Unable to update profile right now.')
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  const displayName = user?.name || (isStudent ? 'Student' : 'Administrator')

  return (
    <div className="mx-auto max-w-3xl space-y-8 animate-fadeIn">
      <div className="flex items-center gap-4">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary font-serif text-2xl text-white dark:bg-amber-400 dark:text-stone-950">
          {displayName.charAt(0).toUpperCase()}
        </span>
        <div>
          <p className="font-serif text-2xl font-medium text-ink dark:text-stone-50">{displayName}</p>
          <p className="flex items-center gap-1.5 text-sm text-stone-500 dark:text-stone-400">
            <Mail className="h-3.5 w-3.5" />
            {user?.email || '—'}
            <span className="text-stone-300 dark:text-stone-700">·</span>
            {isStudent ? 'Student' : user?.role || 'Admin'}
          </p>
        </div>
      </div>

      <Card title="Your details" subtitle="This is what the hostel office sees.">
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Full name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              error={errors.name}
              placeholder="Your name"
              icon={<User className="h-5 w-5 text-stone-400" />}
            />

            <Input
              label="Phone number"
              name="phoneNumber"
              value={formData.phoneNumber}
              onChange={handleChange}
              error={errors.phoneNumber}
              placeholder="01XXXXXXXXX"
              icon={<Phone className="h-5 w-5 text-stone-400" />}
            />

            {isStudent ? (
              <Input
                label="Guardian’s phone"
                name="guardianContact"
                value={formData.guardianContact}
                onChange={handleChange}
                error={errors.guardianContact}
                placeholder="Who we call in an emergency"
                icon={<ShieldCheck className="h-5 w-5 text-stone-400" />}
                className="sm:col-span-2"
              />
            ) : null}
          </div>

          <div className="flex items-center justify-between border-t border-stone-200 pt-5 dark:border-stone-800">
            <p className="text-sm text-stone-500 dark:text-stone-400">
              Last login: {user?.lastLogin ? formatDateTime(user.lastLogin) : '—'}
            </p>
            <Button type="submit" loading={saving}>
              <Save className="mr-2 h-4 w-4" />
              Save
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

export default ProfileSettings
