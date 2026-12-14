import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User as UserIcon,
  MapPin,
  Lock,
  Package,
  Plus,
  Trash2,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store';
import { checkAuth } from '../store/authSlice';
import { authService } from '../services/authService';
import { Address } from '../types';

/* ── Shared UI class strings (presentation only) ── */
const cardCls = 'rounded-3xl border border-[#EDE8E1] bg-white shadow-sm';
const labelCls = 'mb-1.5 block text-[13px] font-semibold text-[#13382B]';
const inputCls =
  'w-full rounded-xl border border-[#E2DBD1] bg-white px-4 py-3 text-base text-gray-900 placeholder:text-gray-400 transition-colors focus:border-[#13382B] focus:outline-none focus:ring-2 focus:ring-[#13382B]/10 sm:text-sm';
const disabledInputCls =
  'w-full cursor-not-allowed rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-base text-gray-500 sm:text-sm';
const primaryBtnCls =
  'inline-flex items-center justify-center gap-2 rounded-full bg-[#85CED1] px-7 py-3 text-sm font-bold text-[#0C241B] shadow-sm transition-colors hover:bg-[#6FBEC2] disabled:cursor-not-allowed disabled:opacity-50';
const sectionHeadCls = 'border-b border-[#EDE8E1] px-5 py-5 sm:px-8';
const sectionTitleCls = 'font-serif text-[22px] font-bold leading-tight text-[#13382B]';
const sectionDescCls = 'mt-1 text-sm text-gray-500';
const successCls = 'rounded-xl border border-[#B8DAC2] bg-[#EAF1EB] px-4 py-3 text-sm font-medium text-[#2E6B48]';

export const ProfilePage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user, isAuthenticated, loading } = useAppSelector((state) => state.auth);

  const [activeTab, setActiveTab] = useState<'profile' | 'addresses' | 'security'>('profile');

  // Profile Form State
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);

  // Address Form State
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [addressActionMsg, setAddressActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [addressLoading, setAddressLoading] = useState(false);
  const [newAddress, setNewAddress] = useState<Address>({
    fullName: user?.name || '',
    street: '',
    apartment: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    phone: user?.phone || '',
    isDefault: false,
    label: 'Home',
  });

  // Security Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [securityMsg, setSecurityMsg] = useState('');
  const [securityError, setSecurityError] = useState('');
  const [securityLoading, setSecurityLoading] = useState(false);

  if (!loading && !isAuthenticated) {
    navigate('/auth?redirect=/profile');
    return null;
  }

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileMsg('');

    try {
      await authService.updateProfile({ name, phone });
      await dispatch(checkAuth());
      setProfileMsg('Profile information updated successfully!');
    } catch (err: any) {
      setProfileMsg(err.message || 'Failed to update profile');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddressActionMsg(null);

    const currentCount = user?.addresses?.length || 0;
    if (currentCount >= 4) {
      setAddressActionMsg({
        type: 'error',
        text: 'Maximum limit of 4 addresses (1 Primary + 3 Extra) reached. Please delete an address before adding a new one.',
      });
      return;
    }

    setAddressLoading(true);
    try {
      await authService.addAddress(newAddress);
      await dispatch(checkAuth());
      setShowAddressModal(false);
      setAddressActionMsg({ type: 'success', text: 'Address added successfully!' });
      setNewAddress({
        fullName: user?.name || '',
        street: '',
        apartment: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
        phone: user?.phone || '',
        isDefault: false,
        label: 'Home',
      });
    } catch (err: any) {
      setAddressActionMsg({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to add address',
      });
    } finally {
      setAddressLoading(false);
    }
  };

  const handleDeleteAddress = async (addressId?: string, indexToDelete?: number) => {
    if (!window.confirm('Are you sure you want to delete this address?')) return;
    setAddressActionMsg(null);
    try {
      if (addressId) {
        await authService.deleteAddress(addressId);
      } else if (indexToDelete !== undefined) {
        const updated = (user?.addresses || []).filter((_, idx) => idx !== indexToDelete);
        await authService.updateProfile({ addresses: updated });
      }
      await dispatch(checkAuth());
      setAddressActionMsg({ type: 'success', text: 'Address removed successfully.' });
    } catch (err: any) {
      setAddressActionMsg({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to delete address',
      });
    }
  };

  const handleSetPrimaryAddress = async (addressId?: string, indexToPrimary?: number) => {
    setAddressActionMsg(null);
    try {
      if (addressId) {
        await authService.setDefaultAddress(addressId);
      } else if (indexToPrimary !== undefined) {
        const updated = (user?.addresses || []).map((addr, idx) => ({
          ...addr,
          isDefault: idx === indexToPrimary,
        }));
        await authService.updateProfile({ addresses: updated });
      }
      await dispatch(checkAuth());
      setAddressActionMsg({ type: 'success', text: 'Primary shipping address updated.' });
    } catch (err: any) {
      setAddressActionMsg({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to set primary address',
      });
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityError('');
    setSecurityMsg('');

    if (newPassword !== confirmPassword) {
      setSecurityError('New passwords do not match');
      return;
    }

    setSecurityLoading(true);
    try {
      await authService.changePassword({ currentPassword, newPassword });
      setSecurityMsg('Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setSecurityError(err.message || 'Failed to update password');
    } finally {
      setSecurityLoading(false);
    }
  };

  const addressCount = user?.addresses?.length || 0;
  const tabs = [
    { id: 'profile', label: 'Personal Information', hint: 'Name and contact number', icon: UserIcon },
    { id: 'addresses', label: `Address Book (${addressCount})`, hint: 'Delivery addresses', icon: MapPin },
    { id: 'security', label: 'Security & Password', hint: 'Change your password', icon: Lock },
  ] as const;

  return (
    <div className="w-full bg-[#FAF8F5] pb-24">
      {/* Header */}
      <div className="border-b border-[#EDE8E1] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-6 lg:px-8">
          <div>
            <h1 className="font-serif text-[28px] font-bold leading-tight text-[#13382B] sm:text-[32px]">
              Customer Portal
            </h1>
            <p className="mt-1 text-sm text-gray-500">Manage your details, addresses and account security.</p>
          </div>
          <Link
            to="/orders"
            className="inline-flex items-center gap-2 rounded-full border border-[#13382B]/20 bg-white px-5 py-2.5 text-sm font-semibold text-[#13382B] transition-colors hover:bg-[#FAF8F5]"
          >
            <Package className="h-4 w-4" />
            <span>View Orders</span>
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-12 lg:gap-8">
          {/* Left Nav Menu */}
          <aside className="space-y-4 md:sticky md:top-24 md:col-span-4">
            <div className={`${cardCls} overflow-hidden text-center`}>
              <div className="h-20 bg-[#EAF1EB]" />
              <div className="px-6 pb-6">
                <div className="mx-auto -mt-12 mb-3 flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-[#85CED1] font-serif text-4xl font-bold uppercase text-[#0C241B] shadow-md">
                  {user?.name?.charAt(0) || 'H'}
                </div>
                <h2 className="break-words font-serif text-xl font-bold text-gray-900">{user?.name}</h2>
                <p className="mt-1 break-all text-sm text-gray-500">{user?.email}</p>
                <span className="mt-3 inline-block rounded-full bg-[#EAF1EB] px-4 py-1.5 text-xs font-bold capitalize text-[#2E6B48]">
                  Hydra {user?.role || 'Customer'}
                </span>
              </div>
            </div>

            <nav aria-label="Account sections" className={`${cardCls} space-y-1 p-2`}>
              {tabs.map(({ id, label, hint, icon: Icon }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition-colors ${
                      isActive ? 'bg-[#85CED1] text-[#0C241B]' : 'text-gray-700 hover:bg-[#FAF8F5]'
                    }`}
                  >
                    <Icon className="h-5 w-5 flex-shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold">{label}</span>
                      <span className="block text-xs opacity-70">{hint}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 flex-shrink-0 opacity-50" />
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Right Content Panel */}
          <div className="md:col-span-8">
            {/* Tab 1: Profile Details */}
            {activeTab === 'profile' && (
              <div className={cardCls}>
                <div className={sectionHeadCls}>
                  <h3 className={sectionTitleCls}>Personal Information</h3>
                  <p className={sectionDescCls}>Used for your orders and delivery updates.</p>
                </div>

                <form onSubmit={handleProfileUpdate} className="space-y-5 px-5 py-6 sm:px-8">
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label className={labelCls}>Full Name</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className={inputCls}
                      />
                    </div>

                    <div>
                      <label className={labelCls}>Contact Phone</label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className={inputCls}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className={labelCls}>Email Address (Locked)</label>
                      <input type="email" disabled value={user?.email || ''} className={disabledInputCls} />
                    </div>
                  </div>

                  {profileMsg && <div className={successCls}>{profileMsg}</div>}

                  <div className="flex justify-end border-t border-[#EDE8E1] pt-5">
                    <button type="submit" disabled={profileLoading} className={`${primaryBtnCls} w-full sm:w-auto`}>
                      {profileLoading ? 'Saving...' : 'Save Profile Changes'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Tab 2: Addresses */}
            {activeTab === 'addresses' && (
              <div className={cardCls}>
                <div className={`${sectionHeadCls} flex flex-col justify-between gap-4 sm:flex-row sm:items-center`}>
                  <div>
                    <h3 className={sectionTitleCls}>Address Book</h3>
                    <p className={sectionDescCls}>
                      1 Primary Address + up to 3 extra addresses ({addressCount} / 4 saved)
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      if (addressCount >= 4) {
                        setAddressActionMsg({
                          type: 'error',
                          text: 'Maximum of 4 addresses (1 Primary + 3 Extra) reached. Please delete an address first.',
                        });
                        return;
                      }
                      setShowAddressModal(true);
                    }}
                    disabled={addressCount >= 4}
                    className={`${primaryBtnCls} flex-shrink-0 px-5 py-2.5`}
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add New Address</span>
                  </button>
                </div>

                <div className="space-y-6 px-5 py-6 sm:px-8">
                  {/* Feedback Message */}
                  {addressActionMsg && (
                    <div
                      className={`flex items-center justify-between gap-3 ${
                        addressActionMsg.type === 'success'
                          ? successCls
                          : 'rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600'
                      }`}
                    >
                      <span>{addressActionMsg.text}</span>
                      <button
                        onClick={() => setAddressActionMsg(null)}
                        aria-label="Dismiss message"
                        className="text-sm opacity-60 hover:opacity-100"
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  {/* Addresses List */}
                  {user?.addresses && user.addresses.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      {user.addresses.map((addr, idx) => {
                        const isPrimary = addr.isDefault;
                        return (
                          <div
                            key={addr._id || idx}
                            className={`relative flex flex-col justify-between rounded-2xl border p-5 transition-all ${
                              isPrimary
                                ? 'border-[#13382B] bg-[#F7FAF8] shadow-sm ring-1 ring-[#13382B]/20'
                                : 'border-[#EDE8E1] bg-white hover:shadow-md'
                            }`}
                          >
                            <div>
                              {/* Header: Label and Primary Tag */}
                              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <span className="rounded-lg border border-[#EDE8E1] bg-white px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-gray-500">
                                  {addr.label || 'Address'}
                                </span>
                                {isPrimary ? (
                                  <span className="flex items-center gap-1 rounded-full border border-[#B8DAC2] bg-[#EAF1EB] px-3 py-1 text-[11px] font-bold text-[#2E6B48]">
                                    <CheckCircle2 className="h-3.5 w-3.5 text-[#2E6B48]" />
                                    <span>PRIMARY ADDRESS</span>
                                  </span>
                                ) : (
                                  <span className="text-xs font-medium text-gray-400">Extra Address</span>
                                )}
                              </div>

                              <div className="space-y-1 text-sm leading-relaxed">
                                <p className="text-base font-bold text-gray-900">{addr.fullName}</p>
                                <p className="text-gray-700">{addr.street}</p>
                                {addr.apartment && <p className="text-gray-600">{addr.apartment}</p>}
                                <p className="text-gray-700">
                                  {addr.city}, {addr.state} - {addr.postalCode}
                                </p>
                                <p className="text-gray-500">{addr.country || 'India'}</p>
                                <p className="pt-1 font-semibold text-gray-800">Phone: {addr.phone}</p>
                              </div>
                            </div>

                            {/* Footer Actions */}
                            <div className="mt-4 flex items-center justify-between gap-3 border-t border-gray-200/60 pt-4">
                              {!isPrimary ? (
                                <button
                                  type="button"
                                  onClick={() => handleSetPrimaryAddress(addr._id, idx)}
                                  className="text-[13px] font-semibold text-[#13382B] hover:underline"
                                >
                                  Set as Primary
                                </button>
                              ) : (
                                <span className="text-[13px] font-bold text-[#2E6B48]">Default for Checkout</span>
                              )}

                              <button
                                type="button"
                                onClick={() => handleDeleteAddress(addr._id, idx)}
                                className="flex items-center gap-1.5 text-[13px] text-gray-500 transition-colors hover:text-red-600"
                              >
                                <Trash2 className="h-4 w-4" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-[#D9D0C4] bg-[#FAF8F5] px-4 py-12 text-center">
                      <MapPin className="mx-auto mb-3 h-10 w-10 text-gray-300" />
                      <p className="text-base font-semibold text-gray-700">No saved addresses</p>
                      <p className="mt-1 text-sm text-gray-500">
                        Add your primary shipping address for instant 1-click checkout.
                      </p>
                    </div>
                  )}

                  {/* Modal to Add New Address */}
                  {showAddressModal && (
                    <form onSubmit={handleAddAddress} className="space-y-5 border-t border-[#EDE8E1] pt-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-serif text-lg font-bold text-[#13382B]">Add Delivery Address (Max 4)</h4>
                        <span className="text-xs font-medium text-gray-500">Slot {addressCount + 1} of 4</span>
                      </div>

                      {/* Address Type / Label */}
                      <div>
                        <label className={labelCls}>Address Type</label>
                        <div className="flex flex-wrap gap-2">
                          {['Home', 'Office', 'Other'].map((l) => (
                            <button
                              key={l}
                              type="button"
                              onClick={() => setNewAddress({ ...newAddress, label: l })}
                              aria-pressed={newAddress.label === l}
                              className={`rounded-full border px-5 py-2 text-[13px] font-semibold transition-colors ${
                                newAddress.label === l
                                  ? 'border-[#85CED1] bg-[#85CED1] text-[#0C241B]'
                                  : 'border-[#E2DBD1] bg-white text-gray-700 hover:border-gray-400'
                              }`}
                            >
                              {l}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className={labelCls}>Full Name *</label>
                          <input
                            type="text"
                            required
                            placeholder="Recipient Name"
                            value={newAddress.fullName}
                            onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Phone Number (10 Digits) *</label>
                          <input
                            type="tel"
                            required
                            placeholder="e.g. 9876543210"
                            value={newAddress.phone}
                            onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Street Address *</label>
                          <input
                            type="text"
                            required
                            placeholder="Flat / House No., Building Name, Street"
                            value={newAddress.street}
                            onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Apartment / Landmark (Optional)</label>
                          <input
                            type="text"
                            placeholder="Suite, Landmark, Area"
                            value={newAddress.apartment || ''}
                            onChange={(e) => setNewAddress({ ...newAddress, apartment: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>City *</label>
                          <input
                            type="text"
                            required
                            placeholder="City"
                            value={newAddress.city}
                            onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>State *</label>
                          <input
                            type="text"
                            required
                            placeholder="State"
                            value={newAddress.state}
                            onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Postal PIN Code *</label>
                          <input
                            type="text"
                            required
                            placeholder="6-digit PIN"
                            value={newAddress.postalCode}
                            onChange={(e) => setNewAddress({ ...newAddress, postalCode: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Country</label>
                          <input type="text" disabled value="India" className={disabledInputCls} />
                        </div>
                      </div>

                      {/* Set as Primary Checkbox */}
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          id="isDefault"
                          checked={newAddress.isDefault || addressCount === 0}
                          onChange={(e) => setNewAddress({ ...newAddress, isDefault: e.target.checked })}
                          className="h-4 w-4 rounded accent-[#13382B]"
                        />
                        <label htmlFor="isDefault" className="cursor-pointer text-sm font-semibold text-gray-800">
                          Set as Primary Address for future orders
                        </label>
                      </div>

                      <div className="flex flex-col-reverse gap-3 border-t border-[#EDE8E1] pt-5 sm:flex-row sm:justify-end">
                        <button
                          type="button"
                          onClick={() => setShowAddressModal(false)}
                          className="rounded-full border border-gray-300 px-7 py-3 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
                        >
                          Cancel
                        </button>
                        <button type="submit" disabled={addressLoading} className={primaryBtnCls}>
                          {addressLoading ? 'Saving...' : 'Save Address'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            )}

            {/* Tab 3: Security & Password */}
            {activeTab === 'security' && (
              <div className={cardCls}>
                <div className={sectionHeadCls}>
                  <h3 className={sectionTitleCls}>Change Password</h3>
                  <p className={sectionDescCls}>Use a password you don't use anywhere else.</p>
                </div>

                <form onSubmit={handlePasswordChange} className="max-w-lg space-y-5 px-5 py-6 sm:px-8">
                  <div>
                    <label className={labelCls}>Current Password</label>
                    <input
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>New Password (Min. 6 Characters)</label>
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>Confirm New Password</label>
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  {securityMsg && <div className={successCls}>{securityMsg}</div>}
                  {securityError && (
                    <div className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
                      {securityError}
                    </div>
                  )}

                  <button type="submit" disabled={securityLoading} className={`${primaryBtnCls} w-full sm:w-auto`}>
                    {securityLoading ? 'Updating Password...' : 'Update Password'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
