export type ToastItem = { id: number; message: string; tone: 'default' | 'success' | 'danger' };
let nextId = 1;
export const toasts = $state<ToastItem[]>([]);

export function pushToast(message: string, tone: ToastItem['tone'] = 'default', ttlMs = 4500): number {
	const id = nextId++;
	toasts.push({ id, message, tone });
	if (ttlMs > 0 && typeof setTimeout !== 'undefined') setTimeout(() => dismissToast(id), ttlMs);
	return id;
}

export function dismissToast(id: number): void {
	const index = toasts.findIndex((t) => t.id === id);
	if (index >= 0) toasts.splice(index, 1);
}
