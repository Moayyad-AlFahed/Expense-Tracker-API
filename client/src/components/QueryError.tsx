import { useTranslation } from 'react-i18next';
import { getErrorMessage } from '../api/errors';

type QueryErrorProps = {
  error: unknown;
};

export function QueryError({ error }: QueryErrorProps) {
  const { t } = useTranslation();
  if (!error) return null;
  return <p className="error">{getErrorMessage(error, t)}</p>;
}