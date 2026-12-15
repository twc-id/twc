import type { FilterOptions } from '@store/useCollectionsFilterStore'

/**
 * Keywords that indicate the visitor is looking for watch services
 * (overhaul, repair, etc.) rather than a specific watch.
 */
export const SERVICE_KEYWORDS = [
    'service',
    'servis',
    'overhaul',
    'repair',
    'reparasi',
    'perbaikan',
    'resize',
    'polish',
    'poles',
    'battery',
    'baterai',
    'maintenance',
    'perawatan',
    'cleaning',
    'adjust'
]

export const WATCH_SERVICES_HREF = '/#service'

/** True when the query contains a watch-service keyword (case-insensitive, prefix match per word). */
export const isServiceQuery = (query?: string | null): boolean => {
    const words = String(query ?? '')
        .toLowerCase()
        .split(/[^a-z]+/)
        .filter((w) => w.length >= 4)
    return words.some((w) => SERVICE_KEYWORDS.some((k) => w.startsWith(k) || k.startsWith(w)))
}

const getMeta = (product: any, key: string) =>
    String((product?.meta_data || []).find((m: any) => String(m.key) === key)?.value ?? '')

const CONDITION_MATCHERS: Record<string, (p: any) => boolean> = {
    'brand-new': (p) => getMeta(p, 'basic-info-status').toLowerCase() === 'brand new',
    'new-old-stock': (p) => getMeta(p, 'basic-info-status').toLowerCase() === 'new old stock',
    'pre-owned': (p) => getMeta(p, 'basic-info-status').toLowerCase() === 'pre-owned'
}

/**
 * Apply collection filters on the client. Used when a search keyword is active,
 * because the `products/by-meta` endpoint ignores `search`.
 * Values within a group are OR-ed, groups are AND-ed.
 */
export const applyClientFilters = (products: any[], filters: FilterOptions): any[] => {
    let result = products.filter((p) => {
        if (filters.brands.length > 0) {
            const ids = (p?.brands || []).map((b: any) => String(b.id))
            if (!filters.brands.some((id) => ids.includes(String(id)))) return false
        }
        if (filters.availability.length > 0 && !filters.availability.includes(p?.stock_status)) return false
        if (filters.condition.length > 0) {
            if (!filters.condition.some((c) => CONDITION_MATCHERS[c]?.(p))) return false
        }
        if (filters.gender.length > 0) {
            const g = getMeta(p, 'basic-info-gender').toLowerCase()
            if (!filters.gender.some((v) => v.toLowerCase() === g)) return false
        }
        const price = parseFloat(p?.price)
        if (filters.priceRange.min && !(price >= parseFloat(filters.priceRange.min))) return false
        if (filters.priceRange.max && !(price <= parseFloat(filters.priceRange.max))) return false
        return true
    })

    const byPrice = (p: any) => {
        const n = parseFloat(p?.price)
        return Number.isFinite(n) ? n : null
    }
    const byDate = (p: any) => new Date(p?.date_created || 0).getTime()

    switch (filters.sortBy) {
        case 'price-asc':
        case 'price-desc': {
            const dir = filters.sortBy === 'price-asc' ? 1 : -1
            // Products without a price always go last
            result = [...result].sort((a, b) => {
                const pa = byPrice(a)
                const pb = byPrice(b)
                if (pa === null && pb === null) return 0
                if (pa === null) return 1
                if (pb === null) return -1
                return (pa - pb) * dir
            })
            break
        }
        case 'year-asc':
            result = [...result].sort((a, b) => byDate(a) - byDate(b))
            break
        case 'year-desc':
            result = [...result].sort((a, b) => byDate(b) - byDate(a))
            break
        default:
            break
    }

    return result
}
