import Seo from '@components/Seo'
import { useAssets } from '@hooks/useAsset'
import { useAssetImage } from '@hooks/useAssetImage'
import { buildProductFiltersQuery, useProductBrands } from '@hooks/useProduct'
import { WooCommerce } from '@lib/api'
import CTA from '@modules/Collections/components/CTA'
import Hero from '@modules/Collections/components/Hero'
import Wrapper from '@modules/Collections/components/Wrapper'
import useCollectionsFilterStore from '@store/useCollectionsFilterStore'
import { applyClientFilters } from '@utils/search'
import { useRouter } from 'next/router'
import { useTranslation } from 'next-i18next'
import React, { useEffect, useRef, useState } from 'react'
import { useMediaQuery } from 'react-responsive'

const TAB_MAP = {
    watches: 0,
    accessories: 1
} as const

type TabKey = keyof typeof TAB_MAP

const DEFAULT_TAB: TabKey = 'watches'

const Collections = () => {
    const { t } = useTranslation(['collection'])
    const { assets } = useAssets()
    const assetImage = useAssetImage(assets)

    const [data, setData] = useState<any[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [page, setPage] = useState(1)
    const [hasMore, setHasMore] = useState(false)
    const [total, setTotal] = useState<number | null>(null)
    const [isLoadingMore, setIsLoadingMore] = useState(false)

    const [selectedTab, setSelectedTab] = useState<number>(0)
    const [isInitialized, setIsInitialized] = useState(false)

    const router = useRouter()
    const isMobile = useMediaQuery({ maxWidth: 1279 })
    const setFilter = useCollectionsFilterStore.useSetFilter()
    const resetFilters = useCollectionsFilterStore.useResetFilters()

    const filters = useCollectionsFilterStore.useFilters()

    // Incremented on non-shallow route changes to re-trigger URL→store sync
    const [navKey, setNavKey] = useState(0)

    const heroBanner = assetImage('our-collection-1').url
    const ctaImage = assetImage('our-collection-2').url

    const categoryId = selectedTab === 0 ? 15 : 16
    const tabLabels = [t('home:highlight.tabs.watches'), t('home:highlight.tabs.accessories')]

    // Use the product brands hook instead of manual fetching
    const { data: brands = [], isLoading: isLoadingBrands } = useProductBrands()

    // Transform brands to the format expected by the component
    const brandOptions = brands.map((b) => ({ id: String(b.id), name: b.name }))

    // Cache of the full (client-filtered) search result list, keyed by search+category+filters,
    // so "Show more" paginates locally instead of re-fetching.
    const searchCacheRef = useRef<{ key: string; items: any[] } | null>(null)

    const fetchAllSearchResults = async (term: string): Promise<any[]> => {
        const perPage = 100
        // by-meta `search` also matches reference, series, model, listing code and brand name
        // (native `products?search=` only looks at title/content/SKU). Same default order.
        const base = `products/by-meta?search=${encodeURIComponent(term)}&category=${categoryId}&per_page=${perPage}`
        const first = await WooCommerce.get(`${base}&page=1`)
        let items: any[] = first.data?.data || []
        const totalPages = parseInt(String(first.data?.pagination?.total_pages ?? '1'), 10) || 1
        if (totalPages > 1) {
            // Cap at 5 pages (500 products) to keep the payload sane
            const rest = await Promise.all(
                Array.from({ length: Math.min(totalPages, 5) - 1 }, (_, i) => WooCommerce.get(`${base}&page=${i + 2}`))
            )
            rest.forEach((r) => {
                items = items.concat(r.data?.data || [])
            })
        }
        return items
    }

    const fetchPage = async (pageToFetch: number, append = false) => {
        const searchTerm = (filters?.search ?? '').trim()
        try {
            if (append) {
                setIsLoadingMore(true)
                // Yield one animation frame so React can render the skeleton and
                // the browser can paint it before the API call starts.
                // flushSync is avoided here — it breaks on subsequent clicks in Safari.
                await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
            } else {
                setIsLoading(true)
            }

            const perPage = isMobile ? 6 : 9

            if (searchTerm) {
                // Fetch all search results for the category, then apply the remaining
                // filters + sorting on the client.
                const cacheKey = JSON.stringify({ searchTerm, categoryId, filters })
                if (!append || searchCacheRef.current?.key !== cacheKey) {
                    const all = await fetchAllSearchResults(searchTerm)
                    searchCacheRef.current = { key: cacheKey, items: applyClientFilters(all, filters) }
                }
                const items = searchCacheRef.current?.items ?? []
                const pageItems = items.slice((pageToFetch - 1) * perPage, pageToFetch * perPage)

                setTotal(items.length)
                if (append) setData((prev) => [...prev, ...pageItems])
                else setData(pageItems)
                setHasMore(pageToFetch * perPage < items.length)
                return
            }

            const baseParams: string[] = [`page=${pageToFetch}`, `per_page=${perPage}`, `category=${categoryId}`]

            // Build filter queries using shared function from useProduct.ts
            const { queryParams: filterParams, metaArr, useMetaEndpoint } = buildProductFiltersQuery(filters || {})

            const hasFilters = useMetaEndpoint || filterParams.length > 0

            if (!hasFilters) {
                // No filters - use simple products endpoint
                const response = await WooCommerce.get(`products?${baseParams.join('&')}`)
                const fetched = response.data || []
                const totalHeader =
                    parseInt(response.headers?.['x-wp-total'] ?? response.headers?.['X-WP-Total'] ?? '0', 10) || null
                setTotal(totalHeader)

                if (append) setData((prev) => [...prev, ...fetched])
                else setData(fetched)

                setHasMore(fetched.length === perPage)
            } else {
                // Has filters - use by-meta endpoint
                const allParams = [...baseParams, ...filterParams]
                const metaParam = encodeURIComponent(JSON.stringify(metaArr))
                const response = await WooCommerce.get(
                    `products/by-meta?meta=${metaParam}&relation=AND&${allParams.join('&')}`
                )
                const fetched = response.data?.data || response.data || []
                const totalHeader =
                    parseInt(response.headers?.['x-wp-total'] ?? response.headers?.['X-WP-Total'] ?? '0', 10) || null
                setTotal(totalHeader)

                if (append) setData((prev) => [...prev, ...fetched])
                else setData(fetched)

                setHasMore(fetched.length === perPage)
            }
        } catch (error) {
            console.error('Error fetching products:', error)
        } finally {
            setIsLoading(false)
            setIsLoadingMore(false)
        }
    }

    useEffect(() => {
        if (!router.isReady || !isInitialized) return
        setPage(1)
        fetchPage(1, false)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filters, selectedTab, router.isReady, isInitialized])

    // Re-sync URL → store on non-shallow route changes (e.g. header filter links)
    // Shallow router.replace (from Sidebar URL sync) is ignored to prevent loops.
    useEffect(() => {
        const handleRouteChange = (_url: string, { shallow }: { shallow: boolean }) => {
            if (!shallow) setNavKey((k) => k + 1)
        }
        router.events.on('routeChangeComplete', handleRouteChange)
        return () => router.events.off('routeChangeComplete', handleRouteChange)
    }, [router.events])

    // Sync URL query params → Zustand store on mount and on navigation from header
    useEffect(() => {
        if (!router.isReady) return

        // Check if there are filter-related query parameters
        const hasFilterParams =
            router.query.product_brand ||
            router.query.availability ||
            router.query.condition ||
            router.query.gender ||
            router.query.min_price ||
            router.query.max_price ||
            router.query.sortby ||
            router.query.search

        // Always reset first, then apply only what's in the URL
        resetFilters()

        if (hasFilterParams) {
            if (router.query.product_brand) {
                const brandVal = Array.isArray(router.query.product_brand)
                    ? router.query.product_brand
                    : [router.query.product_brand]
                setFilter('brands', brandVal)
            }
            if (router.query.availability) {
                const availVal = Array.isArray(router.query.availability)
                    ? router.query.availability
                    : [router.query.availability]
                setFilter('availability', availVal)
            }
            if (router.query.condition) {
                const condVal = Array.isArray(router.query.condition)
                    ? router.query.condition
                    : [router.query.condition]
                // Legacy links/bookmarks used graded values (e.g. `pre-owned-very-good`);
                // they now map to the single `pre-owned` option.
                const normalized = Array.from(
                    new Set(condVal.map((c) => (String(c).startsWith('pre-owned-') ? 'pre-owned' : String(c))))
                )
                setFilter('condition', normalized)
            }
            if (router.query.gender) {
                const genderVal = Array.isArray(router.query.gender) ? router.query.gender : [router.query.gender]
                setFilter('gender', genderVal)
            }
            if (router.query.min_price || router.query.max_price) {
                setFilter('priceRange', {
                    min: router.query.min_price ? String(router.query.min_price) : undefined,
                    max: router.query.max_price ? String(router.query.max_price) : undefined
                })
            }
            if (router.query.search) {
                const searchVal = Array.isArray(router.query.search) ? router.query.search[0] : router.query.search
                setFilter('search', String(searchVal).trim())
            }
            if (router.query.sortby) {
                const sortVal = router.query.sortby as string
                // Validate sortBy value
                if (['default', 'price-asc', 'price-desc', 'year-asc', 'year-desc'].includes(sortVal)) {
                    setFilter('sortBy', sortVal as 'default' | 'price-asc' | 'price-desc' | 'year-asc' | 'year-desc')
                }
            }
        }

        // No default availability filter — the list shows all watches unless an
        // explicit `availability` param is present in the URL (e.g. the Header
        // "Available" menu item links to /collections?availability=instock).
        // Accessories intentionally clears all filters on entry (see handleTabChange).
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router.isReady, navKey])

    const handleLoadMore = async () => {
        const nextPage = page + 1
        setPage(nextPage)
        await fetchPage(nextPage, true)
    }

    const handleTabChange = (idx: number) => {
        // hindari replace jika sama
        if (idx === selectedTab) return

        const tabKey: TabKey = idx === 0 ? 'watches' : 'accessories'

        // update selectedTab immediately so fetchPage uses correct category
        setSelectedTab(idx)

        // reset filters when switching to accessories
        if (tabKey === 'accessories') {
            setFilter('brands', [])
            setFilter('availability', [])
            setFilter('condition', [])
            setFilter('gender', [])
            setFilter('priceRange', {})
            setFilter('sortBy', 'default')
        }

        // update URL (remove tab param for watches, add for accessories)
        setTimeout(() => {
            router.replace(
                {
                    pathname: router.pathname,
                    query: {
                        ...(tabKey === DEFAULT_TAB ? {} : { tab: tabKey }),
                        ...(filters.search?.trim() ? { search: filters.search.trim() } : {})
                    }
                },
                undefined,
                { shallow: true }
            )
        }, 0)
    }

    // Sync tab from URL when user navigates with browser back/forward
    useEffect(() => {
        if (!router.isReady) return

        const tabFromUrl = (router.query.tab as TabKey) || DEFAULT_TAB
        const nextTabIndex = TAB_MAP[tabFromUrl]

        // Set tab from URL and mark as initialized
        if (nextTabIndex !== selectedTab) {
            setSelectedTab(nextTabIndex)

            // reset filters when navigating to accessories
            if (tabFromUrl === 'accessories') {
                setFilter('brands', [])
                setFilter('availability', [])
                setFilter('condition', [])
                setFilter('gender', [])
                setFilter('priceRange', {})
                setFilter('sortBy', 'default')
            }
        }

        // Mark as initialized after first sync
        if (!isInitialized) {
            setIsInitialized(true)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router.query.tab, router.isReady])

    const decodeHTMLEntities = (text: string) => {
        if (typeof window === 'undefined') return text // SSR safety
        const txt = document.createElement('textarea')
        txt.innerHTML = text
        return txt.value
    }

    const filterBrandsName = brandOptions
        .filter((b) => filters.brands.includes(b.id))
        .map((b) => decodeHTMLEntities(b.name))

    const filterBrands = filterBrandsName.join(', ')

    const title = filterBrands
        ? `${filterBrands} | The Watch Collections`
        : 'The Watch Collections - Your proper wristgame supply'

    return (
        <>
            <Seo title={title} />
            <Hero image={heroBanner} position={assetImage('our-collection-1').position} />
            <Wrapper
                data={data}
                isLoading={isLoading}
                onLoadMore={handleLoadMore}
                hasMore={hasMore}
                isLoadingMore={isLoadingMore}
                total={total}
                tabs={tabLabels}
                selectedTab={selectedTab}
                onTabChange={handleTabChange}
                brandOptions={brandOptions}
                brandLoading={isLoadingBrands}
            />
            <CTA image={ctaImage} position={assetImage('our-collection-2').position} />
        </>
    )
}

export default Collections
