export type ProductionStatus = 'draft' | 'quoted' | 'active' | 'in_review' | 'delivered' | 'closed' | 'cancelled';

const ALLOWED: Record<ProductionStatus, ProductionStatus[]> = {
	draft: ['quoted', 'cancelled'],
	quoted: ['active', 'cancelled'],
	active: ['in_review', 'cancelled'],
	in_review: ['active', 'delivered'],
	delivered: ['closed', 'in_review'],
	closed: [],
	cancelled: []
};

/** Production state only. Financial and acceptance state are separate machines. */
export function canMove(from: ProductionStatus, to: ProductionStatus): boolean {
	return ALLOWED[from].includes(to);
}
