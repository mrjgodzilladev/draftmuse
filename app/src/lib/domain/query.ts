/** CD-GOV-006B · shared, pure query helpers for paginated lists. */

/** Escapes LIKE wildcards so user input is matched literally. */
export function escapeLike(value: string): string {
	return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** Normalizes untrusted pagination parameters with hard caps. */
export function pageParams(
	raw: { page?: unknown; pageSize?: unknown },
	options: { defaultSize?: number; maxSize?: number; maxPage?: number } = {}
): { page: number; pageSize: number } {
	const { defaultSize = 10, maxSize = 50, maxPage = 10_000 } = options;
	const pageRaw = Number(raw.page);
	const page = Number.isSafeInteger(pageRaw) && pageRaw > 0 ? Math.min(pageRaw, maxPage) : 1;
	const sizeRaw = Number(raw.pageSize);
	const pageSize = Number.isSafeInteger(sizeRaw) && sizeRaw > 0 ? Math.min(sizeRaw, maxSize) : defaultSize;
	return { page, pageSize };
}

/** True for a real calendar date in YYYY-MM-DD (rejects rolled-over dates such as 2027-02-30). */
export function isIsoDate(value: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const date = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
