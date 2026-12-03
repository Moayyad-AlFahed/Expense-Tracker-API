import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MaterialIcon } from './MaterialIcon';

type PasswordFieldProps = {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  required?: boolean;
  minLength?: number;
  autoComplete?: string;
};

export function PasswordField({
  value,
  onChange,
  id: idProp,
  required,
  minLength,
  autoComplete = 'current-password',
}: PasswordFieldProps) {
  const { t } = useTranslation();
  const genId = useId();
  const id = idProp ?? genId;
  const [visible, setVisible] = useState(false);

  return (
    <div className="password-wrap">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        className="password-wrap__input"
      />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? t('password.hide') : t('password.show')}
        aria-pressed={visible}
        aria-controls={id}
      >
        <MaterialIcon name={visible ? 'visibility_off' : 'visibility'} />
      </button>
    </div>
  );
}