export type ExpenseFieldKey = 'categoryId' | 'amount' | 'date' | 'description';

export type ExpenseFormValues = {
  categoryId: string;
  amount: string;
  date: string;
  description: string;
};

export type ExpenseFieldErrors = Partial<Record<ExpenseFieldKey, string>>;

export function validateExpenseForm(
  values: ExpenseFormValues,
  messages: {
    required: string;
    amountMin: string;
  },
): ExpenseFieldErrors {
  const errors: ExpenseFieldErrors = {};

  if (!values.categoryId) {
    errors.categoryId = messages.required;
  }
  const amount = Number(values.amount);
  if (!values.amount.trim() || Number.isNaN(amount) || amount < 0.01) {
    errors.amount = messages.amountMin;
  }
  if (!values.date) {
    errors.date = messages.required;
  }
  if (!values.description.trim()) {
    errors.description = messages.required;
  }

  return errors;
}