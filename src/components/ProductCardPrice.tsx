import { SHOW_SOLD_LABEL } from '@constant/env'
import { formatRupiah } from '@utils/currency'
import { useTranslation } from 'next-i18next'
import React from 'react'

interface ProductCardPriceProps {
    product: { stock_status?: string; price?: string } | null | undefined
    className?: string
}

/**
 * Price line for product cards.
 * - In stock with price → "IDR x"
 * - In stock without price (left empty in WooCommerce) → "Price on Request"
 * - Out of stock → "SOLD" when NEXT_PUBLIC_SHOW_SOLD_LABEL=true, otherwise nothing
 * - Otherwise (reservable / onbackorder) → nothing
 */
const ProductCardPrice = ({ product, className }: ProductCardPriceProps) => {
    const { t } = useTranslation('common')

    if (product?.stock_status === 'outofstock') {
        return SHOW_SOLD_LABEL ? <p className={`${className ?? ''} !text-grey-200 uppercase`}>{t('sold')}</p> : null
    }

    if (product?.stock_status !== 'instock') return null

    return (
        <p className={className}>
            {product.price !== '' ? formatRupiah(product.price as unknown as number) : t('price_on_request')}
        </p>
    )
}

export default ProductCardPrice
