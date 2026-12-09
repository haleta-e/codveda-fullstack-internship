import { useState } from 'react';
import { KeyRound, Moon, Save, Sun, UserCog } from 'lucide-react';
import { authService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [savingAccount, setSavingAccount] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    setSavingAccount(true);
    try {
      await authService.updateAccount({ name, username });
      await refreshUser();
      showToast('Account settings updated.');
    } catch (err) {
      showToast(err.message || 'Failed to update account settings.', 'error');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast('New password and confirmation do not match.', 'warning');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await authService.changePassword({ currentPassword, newPassword });
      showToast(res.message || 'Password changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      showToast(err.message || 'Failed to change password.', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="container section" style={{ maxWidth: 820 }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <span className="badge badge-emerald">Account &amp; Security</span>
        <h1 style={{ marginTop: '0.35rem' }}>Settings</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Manage your sign-in identity, password, and display preferences.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Account Identity */}
        <form className="card" onSubmit={handleSaveAccount}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <UserCog size={18} color="var(--color-vibrant-emerald)" />
            <h3>Account Information</h3>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="set-name">Full Name *</label>
              <input
                id="set-name"
                className="form-input"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="set-username">Username</label>
              <input
                id="set-username"
                className="form-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. haleta.e"
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input className="form-input" value={user?.email || ''} disabled />
            </div>
            <div className="form-group">
              <label className="form-label">Account Role</label>
              <input className="form-input" value={user?.role || ''} disabled />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-sm" disabled={savingAccount}>
            <Save size={14} /> {savingAccount ? 'Saving...' : 'Save Account Details'}
          </button>
        </form>

        {/* Change Password */}
        <form className="card" onSubmit={handleChangePassword}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <KeyRound size={18} color="var(--color-accent-gold)" />
            <h3>Change Password</h3>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="set-cur-pw">Current Password *</label>
            <input
              id="set-cur-pw"
              type="password"
              className="form-input"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="set-new-pw">New Password (min 6 chars) *</label>
              <input
                id="set-new-pw"
                type="password"
                minLength={6}
                className="form-input"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="set-conf-pw">Confirm New Password *</label>
              <input
                id="set-conf-pw"
                type="password"
                minLength={6}
                className="form-input"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-sm" disabled={savingPassword}>
            <KeyRound size={14} /> {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>

        {/* Appearance */}
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3>Appearance</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              Current theme: <strong>{theme === 'light' ? 'Light Mode' : 'Night Mode'}</strong>
            </p>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={toggleTheme}>
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            Switch to {theme === 'light' ? 'Night Mode' : 'Light Mode'}
          </button>
        </div>
      </div>
    </div>
  );
}
