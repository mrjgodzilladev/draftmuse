/**
 * Example 7 - a typed form contract with a discriminated result.
 * Run: node edu/examples/07-typed-form.ts
 */
import { isValidEmail } from '#lib/domain/validation.ts';

type Field = { value: string; touched: boolean };
type FormResult = { ok: true; data: { name: string; email: string } } | { ok: false; errors: Record<string, string> };

function validate(name: Field, email: Field): FormResult {
	const errors: Record<string, string> = {};
	if (name.value.trim().length < 2) errors.name = 'Informe ao menos 2 caracteres.';
	if (!isValidEmail(email.value)) errors.email = 'E-mail inválido.';
	return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data: { name: name.value.trim(), email: email.value.trim() } };
}

const bad = validate({ value: 'A', touched: true }, { value: 'nope', touched: true });
const good = validate({ value: 'Aurora', touched: true }, { value: 'aurora@example.test', touched: true });
console.log({ bad, good });
if (bad.ok || !good.ok) throw new Error('validation contract broken');
