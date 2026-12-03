import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { AuthChrome } from '../components/AuthChrome';
import { PasswordField } from '../components/PasswordField';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(username, email, password);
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
      <h1>{t('auth.createAccount')}</h1>
      <p className="lede">{t('auth.ledeRegister')}</p>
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
          {t('auth.email')}
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </label>
        <label>
          {t('auth.password')}
          <PasswordField
            value={password}
            onChange={setPassword}
            required
            minLength={8}
            autoComplete="new-password"
          />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button type="submit" disabled={loading} className="primary-btn">
          {loading ? t('actions.creating') : t('actions.register')}
        </button>
      </form>
      <p className="meta-link">
        {t('auth.alreadyHave')}{' '}
        <Link to="/login">{t('actions.signIn')}</Link>
      </p>
    </AuthChrome>
  );
}