import { SHOW_SOLD_LABEL } from '@constant/env'
import { useComponentVisibility } from '@hooks/useComponentVisibility'
import { formatRupiah } from '@utils/currency'
import { useTranslation } from 'next-i18next'
import React from 'react'

interface ProductCardPriceProps {
    product:
        | {
              stock_status?: string
              price?: string
              meta_data?: Array<{ key: string; value: any }>
          }
        | null
        | undefined
    className?: string
}

/**
 * Whether to show "SOLD" for an out-of-stock product. Priority:
 * 1. Per product: `others-show-sold-label` = "Yes" / "No" (Edit Product › Others)
 * 2. Global: `show_sold_label` from WooCommerce › Component Selector
 * 3. Fallback: NEXT_PUBLIC_SHOW_SOLD_LABEL (used when the API value is unavailable)
 */
const shouldShowSold = (meta: Array<{ key: string; value: any }> | undefined, globalSwitch: boolean | undefined) => {
    const perProduct = String(meta?.find((m) => m.key === 'others-show-sold-label')?.value ?? '')
    if (perProduct === 'Yes') return true
    if (perProduct === 'No') return false
    return globalSwitch ?? SHOW_SOLD_LABEL
}

/**
 * Price line for product cards.
 * - In stock with price → "IDR x"
 * - In stock without price (left empty in WooCommerce) → "Price on Request"
 * - Out of stock → "SOLD" when enabled (see shouldShowSold), otherwise nothing
 * - Otherwise (reservable / onbackorder) → nothing
 */
const ProductCardPrice = ({ product, className }: ProductCardPriceProps) => {
    const { t } = useTranslation('common')
    const { data: visibility } = useComponentVisibility()

    if (product?.stock_status === 'outofstock') {
        return shouldShowSold(product.meta_data, visibility?.show_sold_label) ? (
            <p className={`${className ?? ''} !text-grey-200 uppercase`}>{t('sold')}</p>
        ) : null
    }

    if (product?.stock_status !== 'instock') return null

    return (
        <p className={className}>
            {product.price !== '' ? formatRupiah(product.price as unknown as number) : t('price_on_request')}
        </p>
    )
}

export default ProductCardPrice
