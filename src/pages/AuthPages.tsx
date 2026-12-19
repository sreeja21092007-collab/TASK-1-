import { useState, type FormEvent } from 'react';
import { apiFetch } from '../api';
import { useStore } from '../context/StoreContext';
import type { UserProfile } from '../types';

function evaluatePasswordStrength(pw: string): { label: string; score: number; color: string } {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Za-z]/.test(pw) && /\d/.test(pw)) score += 1;
  if (pw.length >= 12 || /[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score === 0) return { label: 'Too short', score: 0, color: '#E05252' };
  if (score === 1) return { label: 'Weak', score: 1, color: '#E05252' };
  if (score === 2) return { label: 'Good', score: 2, color: '#D4A373' };
  return { label: 'Strong', score: 3, color: '#2EAD77' };
}

export function LoginPage() {
  const { navigate, setUser, refreshCart, showToast, pendingRedirect, setPendingRedirect } =
    useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    const res = await apiFetch<{ user: UserProfile; message: string }>('/api/login/', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), password, remember }),
    });
    setSubmitting(false);

    if (!res.ok || !res.data) {
      setError(res.error || 'Sign in failed.');
      return;
    }

    setUser(res.data.user);
    await refreshCart();
    showToast('success', `Welcome back, ${res.data.user.full_name.split(' ')[0]}.`);
    const target = pendingRedirect || '/';
    setPendingRedirect(null);
    navigate(target, { replace: true });
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-14">
      <div className="bg-white rounded-2xl border border-[#E5E9EF] p-7 sm:p-9">
        <h1 className="font-display text-3xl font-semibold text-[#263B55]">Sign in</h1>
        <p className="mt-2 text-sm text-[#5C6777]">
          Access your orders, saved delivery address, and checkout.
        </p>

        {error && (
          <div className="mt-5 p-3.5 rounded-lg bg-[#E05252]/10 border border-[#E05252]/25 text-sm text-[#E05252]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-[#202938] mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] focus:bg-white focus:border-[#263B55] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-[#202938] mb-1.5">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] focus:bg-white focus:border-[#263B55] focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#5C6777] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="w-4 h-4 rounded accent-[#263B55]"
            />
            Remember my login session for 30 days
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#263B55] hover:bg-[#1D2E43] rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#5C6777]">
          New to ShopSphere?{' '}
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="font-semibold text-[#263B55] hover:text-[#52796F] transition-colors cursor-pointer"
          >
            Create an account
          </button>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { navigate, setUser, refreshCart, showToast, pendingRedirect, setPendingRedirect } =
    useStore();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const strength = evaluatePasswordStrength(password);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const localErrors: Record<string, string> = {};
    if (fullName.trim().length < 2) localErrors.full_name = 'Please enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      localErrors.email = 'Please enter a valid email address.';
    }
    if (phone.replace(/\D/g, '').length < 7) {
      localErrors.phone = 'Please enter a valid phone number.';
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      localErrors.password = 'Use at least 8 characters with both letters and numbers.';
    }
    if (password !== confirmPassword) {
      localErrors.confirm_password = 'Passwords do not match.';
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setError(Object.values(localErrors)[0]);
      return;
    }

    setSubmitting(true);
    const res = await apiFetch<{ user: UserProfile; message: string }>('/api/register/', {
      method: 'POST',
      body: JSON.stringify({
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        confirm_password: confirmPassword,
      }),
    });
    setSubmitting(false);

    if (!res.ok || !res.data) {
      setError(res.error || 'Registration failed.');
      setFieldErrors(res.fieldErrors);
      return;
    }

    setUser(res.data.user);
    await refreshCart();
    showToast('success', 'Account created! Welcome to ShopSphere.');
    const target = pendingRedirect || '/';
    setPendingRedirect(null);
    navigate(target, { replace: true });
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white rounded-2xl border border-[#E5E9EF] p-7 sm:p-9">
        <h1 className="font-display text-3xl font-semibold text-[#263B55]">Create account</h1>
        <p className="mt-2 text-sm text-[#5C6777]">
          Register to save your cart, place orders, and track deliveries.
        </p>

        {error && (
          <div className="mt-5 p-3.5 rounded-lg bg-[#E05252]/10 border border-[#E05252]/25 text-sm text-[#E05252]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-sm font-medium text-[#202938] mb-1.5">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Avery Collins"
              className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] focus:bg-white focus:border-[#263B55] focus:outline-none"
            />
            {fieldErrors.full_name && (
              <p className="mt-1 text-xs text-[#E05252]">{fieldErrors.full_name}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-medium text-[#202938] mb-1.5">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="avery@example.com"
              className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] focus:bg-white focus:border-[#263B55] focus:outline-none"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-[#E05252]">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-phone" className="block text-sm font-medium text-[#202938] mb-1.5">
              Phone Number
            </label>
            <input
              id="reg-phone"
              type="tel"
              required
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555 234 5678"
              className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] focus:bg-white focus:border-[#263B55] focus:outline-none"
            />
            {fieldErrors.phone && (
              <p className="mt-1 text-xs text-[#E05252]">{fieldErrors.phone}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-sm font-medium text-[#202938] mb-1.5">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters with letters & numbers"
              className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] focus:bg-white focus:border-[#263B55] focus:outline-none"
            />
            {password.length > 0 && (
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-[#E5E9EF] overflow-hidden">
                  <div
                    className="h-full transition-all duration-200"
                    style={{
                      width: `${(strength.score / 3) * 100}%`,
                      backgroundColor: strength.color,
                    }}
                  />
                </div>
                <span className="text-xs font-medium" style={{ color: strength.color }}>
                  {strength.label}
                </span>
              </div>
            )}
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-[#E05252]">{fieldErrors.password}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-confirm" className="block text-sm font-medium text-[#202938] mb-1.5">
              Confirm Password
            </label>
            <input
              id="reg-confirm"
              type="password"
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] focus:bg-white focus:border-[#263B55] focus:outline-none"
            />
            {fieldErrors.confirm_password && (
              <p className="mt-1 text-xs text-[#E05252]">{fieldErrors.confirm_password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#263B55] hover:bg-[#1D2E43] rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#5C6777]">
          Already have an account?{' '}
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="font-semibold text-[#263B55] hover:text-[#52796F] transition-colors cursor-pointer"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}
