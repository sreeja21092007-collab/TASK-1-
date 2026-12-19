import { useEffect, useState, type FormEvent } from 'react';
import { LogOut } from 'lucide-react';
import { apiFetch } from '../api';
import { useStore } from '../context/StoreContext';
import type { UserProfile } from '../types';

export function ProfilePage() {
  const { user, authReady, setUser, logout, navigate, showToast, setPendingRedirect } =
    useStore();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authReady && !user) {
      setPendingRedirect('/profile');
      navigate('/login', { replace: true });
    }
  }, [authReady, navigate, setPendingRedirect, user]);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setPhone(user.phone || '');
      setAddress(user.address || '');
      setCity(user.city || '');
      setStateName(user.state || '');
      setPostalCode(user.postal_code || '');
    }
  }, [user]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const res = await apiFetch<{ user: UserProfile; message: string }>('/api/profile/', {
      method: 'PATCH',
      body: JSON.stringify({
        full_name: fullName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        state: stateName.trim(),
        postal_code: postalCode.trim(),
      }),
    });
    setSaving(false);

    if (!res.ok || !res.data) {
      setError(res.error || 'Could not update profile.');
      return;
    }

    setUser(res.data.user);
    showToast('success', 'Profile information updated.');
  };

  if (!authReady || !user) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E9EF]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#263B55]">
            My Profile
          </h1>
          <p className="mt-1.5 text-sm text-[#5C6777]">
            Manage your contact information and saved delivery address.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void logout()}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#E05252] border border-[#E5E9EF] bg-white hover:bg-[#F8F9FB] rounded-lg transition-colors self-start sm:self-auto cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-8 bg-white rounded-2xl border border-[#E5E9EF] p-6 sm:p-8 space-y-5"
      >
        {error && (
          <div className="p-3.5 rounded-lg bg-[#E05252]/10 border border-[#E05252]/25 text-sm text-[#E05252]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-sm font-medium text-[#202938] mb-1.5">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] focus:bg-white focus:border-[#263B55] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-email" className="block text-sm font-medium text-[#202938] mb-1.5">
              Email Address
            </label>
            <input
              id="prof-email"
              type="email"
              readOnly
              value={user.email}
              className="w-full bg-[#EFF2F6] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#5C6777] cursor-not-allowed"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="prof-phone" className="block text-sm font-medium text-[#202938] mb-1.5">
              Phone Number
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] focus:bg-white focus:border-[#263B55] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="prof-address" className="block text-sm font-medium text-[#202938] mb-1.5">
              Saved Delivery Address
            </label>
            <textarea
              id="prof-address"
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street address, apartment, suite"
              className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] focus:bg-white focus:border-[#263B55] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-city" className="block text-sm font-medium text-[#202938] mb-1.5">
              City
            </label>
            <input
              id="prof-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] focus:bg-white focus:border-[#263B55] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="prof-state" className="block text-sm font-medium text-[#202938] mb-1.5">
                State
              </label>
              <input
                id="prof-state"
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] focus:bg-white focus:border-[#263B55] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-zip" className="block text-sm font-medium text-[#202938] mb-1.5">
                Postal Code
              </label>
              <input
                id="prof-zip"
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] tabular-nums focus:bg-white focus:border-[#263B55] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 text-sm font-semibold text-white bg-[#263B55] hover:bg-[#1D2E43] rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/orders')}
            className="px-5 py-3 text-sm font-semibold text-[#263B55] border border-[#E5E9EF] hover:bg-[#F8F9FB] rounded-lg transition-colors cursor-pointer"
          >
            View My Orders
          </button>
        </div>
      </form>
    </div>
  );
}
