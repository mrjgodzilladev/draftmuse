/** Pragmatic form validation, not RFC 5322 or deliverability. */
export function isValidEmail(value: string): boolean {
	return /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(value.trim());
}
