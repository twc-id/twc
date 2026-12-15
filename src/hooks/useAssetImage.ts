import type { Asset } from '@hooks/useAsset'
import { useMediaQuery } from 'react-responsive'

export interface AssetImage {
    /** Image URL for the current viewport (mobile image below xl when set, otherwise the main image) */
    url?: string
    /** CSS position from the asset's focal point, e.g. "72% 50%". Undefined when not set (keep the component default). */
    position?: string
}

/**
 * Resolve a named media asset into the URL and crop position to render.
 * - Below the xl breakpoint (1279px), `media_mobile` replaces the main image when the editor set one.
 * - `focal_point` (set in WooCommerce › Media Assets) becomes an object-/background-position.
 */
export const getAssetImage = (assets: Asset[] | undefined, name: string, isMobile: boolean): AssetImage => {
    const asset = assets?.find((a) => a.name === name)
    if (!asset) return {}

    const url = (isMobile && asset.media_mobile?.url) || asset.media?.url
    const fp = asset.focal_point
    const isDefault = !fp || (Number(fp.x) === 50 && Number(fp.y) === 50)
    // A mobile image is already cropped for mobile, so the focal point of the main image does not apply to it
    const usesMobileImage = isMobile && !!asset.media_mobile?.url

    return {
        url,
        position: isDefault || usesMobileImage ? undefined : `${Number(fp.x)}% ${Number(fp.y)}%`
    }
}

/** Hook version: returns a resolver bound to the current viewport. */
export const useAssetImage = (assets: Asset[] | undefined) => {
    const isMobile = useMediaQuery({ maxWidth: 1279 })
    return (name: string) => getAssetImage(assets, name, isMobile)
}
