/**
 * CD-GOV-006 · deterministic canonical JSON for idempotency hashing (F-005-02).
 * Rules (documented, not incidental JSON.stringify behaviour):
 *  - only JSON data: null, boolean, finite number, string, array, plain object;
 *  - object keys sorted by UTF-16 code unit; own enumerable string keys only;
 *  - object properties whose value is `undefined` are absent (JSON semantics);
 *  - array order is preserved and `undefined` inside an array is REJECTED
 *    (never silently turned into null, which would merge distinct payloads);
 *  - strings are preserved exactly (no Unicode normalization: composed and
 *    decomposed forms are materially different inputs, not silently merged);
 *  - numbers follow JSON's shortest round-trip form (1, 1.0 and 1e0 are equal;
 *    -0 is 0; NaN/Infinity rejected);
 *  - non-plain objects (Date, Map, class instances) are rejected: no toJSON is invoked;
 *  - cycles and depth > 32 are rejected.
 */
export class CanonicalJsonError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'CanonicalJsonError';
	}
}

const MAX_DEPTH = 32;

export function canonicalJson(value: unknown): string {
	const stack = new Set<object>();

	const walk = (v: unknown, depth: number): string => {
		if (depth > MAX_DEPTH) throw new CanonicalJsonError('payload nesting exceeds 32 levels');
		if (v === null) return 'null';
		switch (typeof v) {
			case 'boolean':
				return v ? 'true' : 'false';
			case 'number':
				if (!Number.isFinite(v)) throw new CanonicalJsonError('non-finite number');
				return JSON.stringify(v);
			case 'string':
				return JSON.stringify(v);
			case 'object': {
				if (stack.has(v)) throw new CanonicalJsonError('cyclic payload');
				stack.add(v);
				let out: string;
				if (Array.isArray(v)) {
					const parts = v.map((item) => {
						if (item === undefined) throw new CanonicalJsonError('undefined array element');
						return walk(item, depth + 1);
					});
					out = `[${parts.join(',')}]`;
				} else {
					const proto = Object.getPrototypeOf(v);
					if (proto !== Object.prototype && proto !== null) throw new CanonicalJsonError('non-plain object');
					const record = v as Record<string, unknown>;
					const parts: string[] = [];
					for (const key of Object.keys(record).sort()) {
						if (record[key] === undefined) continue;
						parts.push(`${JSON.stringify(key)}:${walk(record[key], depth + 1)}`);
					}
					out = `{${parts.join(',')}}`;
				}
				stack.delete(v);
				return out;
			}
			default:
				throw new CanonicalJsonError(`unsupported type ${typeof v}`);
		}
	};

	return walk(value, 0);
}
