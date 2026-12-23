import '@testing-library/jest-dom/vitest';

// jsdom does not implement the native dialog methods used by Dialog/Drawer.
if (typeof HTMLDialogElement !== 'undefined') {
	const proto = HTMLDialogElement.prototype as HTMLDialogElement & { showModal?: () => void; close?: () => void };
	if (!proto.showModal) {
		proto.showModal = function showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); };
	}
	if (!proto.close) {
		proto.close = function close(this: HTMLDialogElement) { this.removeAttribute('open'); this.dispatchEvent(new Event('close')); };
	}
}

import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/svelte';
afterEach(() => cleanup());
