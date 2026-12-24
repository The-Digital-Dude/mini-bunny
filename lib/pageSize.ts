export const PAGE_SIZES = [10, 20, 50]

/** Rows per page from the address bar, or the usual 20. */
export const pageSize = (raw: unknown) => (PAGE_SIZES.includes(Number(raw)) ? Number(raw) : 20)
