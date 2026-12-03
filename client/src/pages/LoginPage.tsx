import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { AuthChrome } from '../components/AuthChrome';
import { PasswordField } from '../components/PasswordField';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      navigate('/');
    } catch (err) {
      setError(getErrorMessage(err, t));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthChrome>
      <p className="eyebrow">{t('appName')}</p>
      <h1>{t('auth.welcomeBack')}</h1>
      <p className="lede">{t('auth.ledeLogin')}</p>
      <form className="stack-form" onSubmit={onSubmit}>
        <label>
          {t('auth.username')}
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="username"
          />
        </label>
        <label>
          {t('auth.password')}
          <PasswordField
            value={password}
            onChange={setPassword}
            required
            autoComplete="current-password"
          />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button type="submit" disabled={loading} className="primary-btn">
          {loading ? t('actions.signingIn') : t('actions.signIn')}
        </button>
      </form>
      <p className="meta-link">
        {t('auth.newHere')}{' '}
        <Link to="/register">{t('auth.createAnAccount')}</Link>
      </p>
    </AuthChrome>
  );
}