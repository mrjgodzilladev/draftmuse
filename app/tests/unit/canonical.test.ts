import { describe, expect, it } from 'vitest';
import { canonicalJson, CanonicalJsonError } from '#lib/domain/canonical';

describe('canonical JSON for idempotency', () => {
	it('is insensitive to object key order at any depth', () => {
		expect(canonicalJson({ a: 1, b: { c: 2, d: 3 } })).toBe(canonicalJson({ b: { d: 3, c: 2 }, a: 1 }));
	});

	it('preserves array order', () => {
		expect(canonicalJson([1, 2])).not.toBe(canonicalJson([2, 1]));
	});

	it('distinguishes null from an absent property', () => {
		expect(canonicalJson({ a: null })).not.toBe(canonicalJson({}));
		expect(canonicalJson({ a: undefined })).toBe(canonicalJson({}));
	});

	it('treats JSON-equal numbers as equal and keeps types distinct', () => {
		expect(canonicalJson({ n: 1 })).toBe(canonicalJson({ n: 1.0 }));
		expect(canonicalJson({ n: 1 })).not.toBe(canonicalJson({ n: '1' }));
		expect(canonicalJson(-0)).toBe(canonicalJson(0));
	});

	it('does not normalize Unicode: composed and decomposed are distinct', () => {
		expect(canonicalJson('é')).not.toBe(canonicalJson('e\u0301'));
	});

	it('rejects values JSON.stringify would silently change or accept incidentally', () => {
		expect(() => canonicalJson([undefined])).toThrow(CanonicalJsonError);
		expect(() => canonicalJson({ d: new Date() })).toThrow(CanonicalJsonError);
		expect(() => canonicalJson({ m: new Map() })).toThrow(CanonicalJsonError);
		expect(() => canonicalJson({ n: NaN })).toThrow(CanonicalJsonError);
		expect(() => canonicalJson({ n: Infinity })).toThrow(CanonicalJsonError);
		expect(() => canonicalJson({ f: () => 1 })).toThrow(CanonicalJsonError);
		expect(() => canonicalJson(10n)).toThrow(CanonicalJsonError);
	});

	it('rejects cycles and excessive depth', () => {
		const cyclic: Record<string, unknown> = {};
		cyclic.self = cyclic;
		expect(() => canonicalJson(cyclic)).toThrow(CanonicalJsonError);
		let deep: unknown = 0;
		for (let i = 0; i < 40; i++) deep = { deep };
		expect(() => canonicalJson(deep)).toThrow(CanonicalJsonError);
	});

	it('allows the same object twice when it is not a cycle', () => {
		const shared = { x: 1 };
		expect(canonicalJson({ a: shared, b: shared })).toBe('{"a":{"x":1},"b":{"x":1}}');
	});
});
