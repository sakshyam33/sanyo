import { useEffect, useState, type FormEvent } from 'react'
import { Calendar, Check, Mail, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../../contexts/AuthContext'
import { usePageTitle } from '../../hooks/usePageTitle'
import { authService } from '../../services/auth'
import { formatDate, getErrorMessage, initials } from '../../lib/utils'
import { Button, Field } from '../../components/ui'

export function AccountProfilePage() {
  usePageTitle('My profile')
  const { user, updateUser } = useAuth()
  const [fullName, setFullName] = useState(user?.full_name ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [dob, setDob] = useState(user?.profile?.date_of_birth ?? '')
  const [newsletter, setNewsletter] = useState(
    user?.profile?.newsletter_opt_in ?? false,
  )
  const [saving, setSaving] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changing, setChanging] = useState(false)

  useEffect(() => {
    if (!user) return
    setFullName(user.full_name ?? '')
    setPhone(user.phone ?? '')
    setDob(user.profile?.date_of_birth ?? '')
    setNewsletter(user.profile?.newsletter_opt_in ?? false)
  }, [user])

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault()
    if (!fullName.trim()) {
      toast.error('Please enter your name.')
      return
    }
    setSaving(true)
    try {
      const updated = await authService.updateMe({
        full_name: fullName.trim(),
        phone: phone.trim(),
        date_of_birth: dob || null,
        newsletter_opt_in: newsletter,
      })
      updateUser(updated)
      toast.success('Profile updated', {
        description: 'Your details are saved for next time.',
      })
    } catch (error) {
      toast.error('Could not save your profile', {
        description: getErrorMessage(error),
      })
    } finally {
      setSaving(false)
    }
  }

  const changePassword = async (event: FormEvent) => {
    event.preventDefault()
    if (newPassword.length < 8) {
      toast.error('Choose a password with at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('The new passwords do not match.')
      return
    }
    setChanging(true)
    try {
      await authService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      toast.success('Password updated', {
        description: 'Use your new password next time you sign in.',
      })
    } catch (error) {
      toast.error('Could not change your password', {
        description: getErrorMessage(error),
      })
    } finally {
      setChanging(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="surface-card flex flex-wrap items-center gap-4 p-5">
        <span className="flex size-14 items-center justify-center rounded-full bg-sage font-display text-lg font-bold text-forest">
          {initials(user?.full_name || user?.email || 'PN')}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-2xl font-semibold text-ink">
            {user?.full_name || 'PaperNest friend'}
          </h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-soft">
            <Mail className="size-3.5" />
            {user?.email}
          </p>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-forest/15 bg-sage-light px-3 py-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.1em] text-forest">
          <ShieldCheck className="size-3.5" />
          {user?.is_admin ? 'Studio admin' : 'Customer'}
        </div>
      </div>

      <section className="surface-card p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-ink/10 pb-4">
          <div>
            <h3 className="font-display text-xl font-semibold text-ink">
              Personal details
            </h3>
            <p className="mt-0.5 text-xs text-ink-soft">
              Used to prefill checkout and keep your account tidy.
            </p>
          </div>
          <span className="hidden items-center gap-1.5 text-[0.68rem] text-ink-soft sm:flex">
            <Calendar className="size-3.5" />
            Joined {formatDate(user?.date_joined)}
          </span>
        </div>

        <form onSubmit={saveProfile} className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="profile-name" required>
            <input
              id="profile-name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="field-input"
              autoComplete="name"
            />
          </Field>
          <Field label="Email address" htmlFor="profile-email">
            <input
              id="profile-email"
              value={user?.email ?? ''}
              readOnly
              className="field-input bg-paper/70 text-ink-soft"
            />
          </Field>
          <Field label="Phone" htmlFor="profile-phone">
            <input
              id="profile-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="field-input"
              autoComplete="tel"
              placeholder="+977 98…"
            />
          </Field>
          <Field label="Date of birth" htmlFor="profile-dob">
            <input
              id="profile-dob"
              type="date"
              value={dob ?? ''}
              onChange={(event) => setDob(event.target.value)}
              className="field-input"
              autoComplete="bday"
            />
          </Field>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-ink/10 bg-paper/50 px-3.5 py-3 sm:col-span-2">
            <input
              type="checkbox"
              checked={newsletter}
              onChange={(event) => setNewsletter(event.target.checked)}
              className="mt-0.5 size-4 accent-forest"
            />
            <span className="text-xs leading-relaxed text-ink-soft">
              Send me the PaperNest letter — new arrivals, studio notes, and small
              rituals, twice a month.
            </span>
          </label>

          <div className="flex items-center gap-3 sm:col-span-2">
            <Button type="submit" loading={saving}>
              Save changes
            </Button>
            <span className="flex items-center gap-1.5 text-[0.68rem] text-ink-soft">
              <Check className="size-3.5 text-forest" />
              Your email cannot be changed in this demo.
            </span>
          </div>
        </form>
      </section>

      <section className="surface-card p-5 sm:p-6">
        <div className="border-b border-ink/10 pb-4">
          <h3 className="font-display text-xl font-semibold text-ink">
            Password & security
          </h3>
          <p className="mt-0.5 text-xs text-ink-soft">
            Choose something long and memorable. At least 8 characters.
          </p>
        </div>

        <form onSubmit={changePassword} className="mt-5 grid gap-4 sm:grid-cols-3">
          <Field label="Current password" htmlFor="current-password" required>
            <input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className="field-input"
              autoComplete="current-password"
              required
            />
          </Field>
          <Field label="New password" htmlFor="new-password" required>
            <input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="field-input"
              autoComplete="new-password"
              required
            />
          </Field>
          <Field label="Confirm new password" htmlFor="confirm-password" required>
            <input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="field-input"
              autoComplete="new-password"
              required
            />
          </Field>
          <div className="sm:col-span-3">
            <Button type="submit" variant="outline" loading={changing}>
              Update password
            </Button>
          </div>
        </form>
      </section>
    </div>
  )
}
