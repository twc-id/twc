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
 * - Otherwise (sold / out of stock / reservable) → nothing
 */
const ProductCardPrice = ({ product, className }: ProductCardPriceProps) => {
    const { t } = useTranslation('common')

    if (product?.stock_status !== 'instock') return null

    return (
        <p className={className}>
            {product.price !== '' ? formatRupiah(product.price as unknown as number) : t('price_on_request')}
        </p>
    )
}

export default ProductCardPrice
