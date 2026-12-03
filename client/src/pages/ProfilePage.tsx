import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { getErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { saveAuth } from '../auth/storage';
import { PasswordField } from '../components/PasswordField';

export function ProfilePage() {
  const { user, signIn } = useAuth();
  const { t } = useTranslation();
  const [username, setUsername] = useState(user?.username ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const auth = await api.updateProfile({
        username: username.trim() || undefined,
        email: email.trim() || undefined,
        currentPassword: newPassword ? currentPassword : undefined,
        newPassword: newPassword || undefined,
      });
      saveAuth(auth);
      signIn(auth);
      setMessage(t('profile.updated'));
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setError(getErrorMessage(err, t));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="stack">
      <header className="page-head">
        <h1>{t('profile.title')}</h1>
        <p>{t('profile.subtitle')}</p>
      </header>

      <form className="panel stack-form narrow" onSubmit={onSubmit}>
        <label>
          {t('auth.username')}
          <input value={username} onChange={(e) => setUsername(e.target.value)} />
        </label>
        <label>
          {t('auth.email')}
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          {t('profile.currentPassword')}
          <PasswordField
            value={currentPassword}
            onChange={setCurrentPassword}
            autoComplete="current-password"
          />
        </label>
        <label>
          {t('profile.newPassword')}
          <PasswordField
            value={newPassword}
            onChange={setNewPassword}
            minLength={8}
            autoComplete="new-password"
          />
        </label>
        {message ? <p className="success">{message}</p> : null}
        {error ? <p className="error">{error}</p> : null}
        <button type="submit" className="primary-btn" disabled={loading}>
          {loading ? t('actions.saving') : t('actions.saveChanges')}
        </button>
      </form>
    </div>
  );
}