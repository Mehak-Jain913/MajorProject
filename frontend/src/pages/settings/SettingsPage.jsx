import React, { useEffect, useRef, useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/forms/Input';
import { Checkbox } from '../../components/forms/Checkbox';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useToast } from '../../hooks/useToast';
import { useAuth } from '../../hooks/useAuth';
import { User, Mail, Building2, Phone, Lock, Camera, Trash2, Save } from 'lucide-react';

export const SettingsPage = () => {
  const { addToast } = useToast();
  const { user, updateProfile, changePassword } = useAuth();
  const fileInputRef = useRef(null);

  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    companyName: '',
    phone: '',
    avatarUrl: '',
  });

  const [preferences, setPreferences] = useState({
    lowStockAlerts: true,
    dailyLogAlerts: true,
    safetyEscalations: true,
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [profileError, setProfileError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        email: user.email || '',
        companyName: user.companyName || '',
        phone: user.phone || '',
        avatarUrl: user.avatarUrl || '',
      });
      setPreferences({
        lowStockAlerts: user.preferences?.lowStockAlerts ?? true,
        dailyLogAlerts: user.preferences?.dailyLogAlerts ?? true,
        safetyEscalations: user.preferences?.safetyEscalations ?? true,
      });
    }
  }, [user]);

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      addToast({ title: 'Invalid File', message: 'Please select an image file.', type: 'danger' });
      return;
    }
    if (file.size > 300 * 1024) {
      addToast({
        title: 'Image Too Large',
        message: 'Please select an image smaller than 300 KB.',
        type: 'warning',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setProfileForm((prev) => ({ ...prev, avatarUrl: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');

    if (!profileForm.name.trim()) {
      setProfileError('Full name is required.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!profileForm.email.trim() || !emailRegex.test(profileForm.email.trim())) {
      setProfileError('Please enter a valid email address.');
      return;
    }

    setIsSavingProfile(true);
    const res = await updateProfile({
      name: profileForm.name.trim(),
      email: profileForm.email.trim(),
      companyName: profileForm.companyName.trim(),
      phone: profileForm.phone.trim(),
      avatarUrl: profileForm.avatarUrl,
      preferences,
    });
    setIsSavingProfile(false);

    if (res.success) {
      addToast({
        title: 'Profile Updated',
        message: 'Your Project Manager profile and preferences have been saved.',
        type: 'success',
      });
    } else {
      setProfileError(res.error || 'Failed to save profile.');
      addToast({
        title: 'Update Failed',
        message: res.error || 'Failed to save profile.',
        type: 'danger',
      });
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');

    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      setPasswordError('Please fill in your current and new password.');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.');
      return;
    }
    if (!/[A-Za-z]/.test(passwordForm.newPassword) || !/[0-9]/.test(passwordForm.newPassword)) {
      setPasswordError('New password must contain at least one letter and one number.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setIsSavingPassword(true);
    const res = await changePassword(passwordForm);
    setIsSavingPassword(false);

    if (res.success) {
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      addToast({
        title: 'Password Updated',
        message: 'Your account password has been changed successfully.',
        type: 'success',
      });
    } else {
      setPasswordError(res.error || 'Failed to update password.');
    }
  };

  const initials =
    user?.avatarInitials ||
    profileForm.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') ||
    'PM';

  return (
    <div>
      <PageHeader
        title="Account Settings"
        subtitle="Manage your Project Manager profile, password security, and notification preferences."
      />

      <div className="space-y-6 max-w-3xl">
        {/* Profile & Preferences Form */}
        <form onSubmit={handleSaveProfile} className="space-y-6">
          <Card
            header="Project Manager Profile"
            subtitle="Keep your personal and organization details up to date across your workspace."
            action={
              <Badge variant="amber" size="sm">
                {user?.roleName || 'Project Manager'}
              </Badge>
            }
          >
            <div className="space-y-5">
              {/* Avatar Preview & Upload */}
              <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
                {profileForm.avatarUrl ? (
                  <img
                    src={profileForm.avatarUrl}
                    alt={profileForm.name || 'Profile'}
                    className="w-16 h-16 rounded-full object-cover border-2 border-amber-400 shadow-xs"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-slate-900 text-amber-400 font-bold text-lg flex items-center justify-center border-2 border-slate-700 shadow-xs">
                    {initials}
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      leftIcon={Camera}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Upload Photo
                    </Button>
                    {profileForm.avatarUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        leftIcon={Trash2}
                        onClick={() => setProfileForm((prev) => ({ ...prev, avatarUrl: '' }))}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    JPG or PNG up to 300 KB. Synced with your top navigation profile.
                  </p>
                </div>
              </div>

              {profileError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
                  {profileError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full Name"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm((prev) => ({ ...prev, name: e.target.value }))}
                  leftIcon={User}
                  required
                />
                <Input
                  label="Email Address"
                  type="email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm((prev) => ({ ...prev, email: e.target.value }))}
                  leftIcon={Mail}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Company Name"
                  value={profileForm.companyName}
                  onChange={(e) =>
                    setProfileForm((prev) => ({ ...prev, companyName: e.target.value }))
                  }
                  placeholder="e.g. Apex Infra Builders"
                  leftIcon={Building2}
                />
                <Input
                  label="Phone Number"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((prev) => ({ ...prev, phone: e.target.value }))}
                  placeholder="+91 98765 00000"
                  leftIcon={Phone}
                />
              </div>
            </div>
          </Card>

          <Card header="Notification Preferences" subtitle="Configure workspace alert preferences">
            <div className="space-y-3">
              <Checkbox
                id="pref-low-stock"
                label="Low-Stock Material Alerts"
                description="Receive workspace alerts when site inventory drops below reorder levels"
                checked={preferences.lowStockAlerts}
                onChange={(e) =>
                  setPreferences((prev) => ({ ...prev, lowStockAlerts: e.target.checked }))
                }
              />
              <Checkbox
                id="pref-daily-logs"
                label="Daily Site Log Updates"
                description="Track daily site report submissions across active projects"
                checked={preferences.dailyLogAlerts}
                onChange={(e) =>
                  setPreferences((prev) => ({ ...prev, dailyLogAlerts: e.target.checked }))
                }
              />
              <Checkbox
                id="pref-safety"
                label="Safety Incident Escalations"
                description="Highlight open safety incidents and high-priority site issues"
                checked={preferences.safetyEscalations}
                onChange={(e) =>
                  setPreferences((prev) => ({ ...prev, safetyEscalations: e.target.checked }))
                }
              />
            </div>
          </Card>

          <div className="flex justify-end">
            <Button
              variant="secondary"
              type="submit"
              leftIcon={Save}
              isLoading={isSavingProfile}
            >
              Save Profile & Preferences
            </Button>
          </div>
        </form>

        {/* Password Update Form */}
        <form onSubmit={handleChangePassword}>
          <Card header="Change Password" subtitle="Keep your Project Manager account secure">
            <div className="space-y-4">
              {passwordError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
                  {passwordError}
                </div>
              )}

              <Input
                label="Current Password"
                type="password"
                value={passwordForm.currentPassword}
                onChange={(e) =>
                  setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))
                }
                leftIcon={Lock}
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="New Password"
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))
                  }
                  placeholder="Min 8 chars, letters & numbers"
                  leftIcon={Lock}
                  required
                />
                <Input
                  label="Confirm New Password"
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))
                  }
                  placeholder="Re-enter new password"
                  leftIcon={Lock}
                  required
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  variant="primary"
                  type="submit"
                  isLoading={isSavingPassword}
                >
                  Update Password
                </Button>
              </div>
            </div>
          </Card>
        </form>
      </div>
    </div>
  );
};
