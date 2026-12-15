import Seo from '@components/Seo'
import ShareButton from '@components/ShareButton'
import { useAssets } from '@hooks/useAsset'
import { useAssetImage } from '@hooks/useAssetImage'
import { useProductPrice } from '@hooks/useProduct'
import CTADetail from '@modules/Collections/components/CTADetail'
import DetailItem from '@modules/Collections/components/DetailItem'
import Suggestion from '@modules/Collections/components/Suggestion'
import useProductStore from '@store/useProductStore'
import React, { useEffect } from 'react'

interface PageProps {
    product?: any
    priceHistory: any[]
}

const Detail: React.FC<PageProps> = ({ product, priceHistory }) => {
    // Use the product price hook instead of manual fetching
    const { data: productPrice } = useProductPrice(product?.id)
    const { assets } = useAssets()
    const assetImage = useAssetImage(assets)
    const setCurrentProduct = useProductStore((s) => s.setCurrentProduct)

    useEffect(() => {
        setCurrentProduct(product)
        return () => setCurrentProduct(null)
    }, [product, setCurrentProduct])
    const imageCta = assetImage('product-detail-1').url

    const title = `${product?.brands?.[0]?.name} - ${product?.name}`
    const titleCapitalized = title
        .toLowerCase()
        .split(' ')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')

    return (
        <>
            <Seo title={titleCapitalized} description={titleCapitalized} />
            <DetailItem product={product} priceHistory={priceHistory} productPrice={productPrice} />
            <Suggestion products={product} />
            <CTADetail image={imageCta} position={assetImage('product-detail-1').position} />
            <ShareButton
                offsetBottom
                pageName='Product details'
                title={product?.name}
                intro={{
                    en: 'Discover this exceptional timepiece from The Watch Collections.\nAuthentic. Trusted. Curated for watch collectors and enthusiast.\n\nView details:',
                    id: 'Temukan koleksi jam tangan istimewa dari The Watch Collections.\nAutentik. Terpercaya. Dikurasi untuk para kolektor dan penggemar jam tangan.\n\nLihat detail lengkapnya:'
                }}
                telegramIntro={{
                    en: 'Discover this exceptional timepiece from The Watch Collections.\nAuthentic. Trusted. Curated for watch collectors and enthusiast.',
                    id: 'Temukan koleksi jam tangan istimewa dari The Watch Collections.\nAutentik. Terpercaya. Dikurasi untuk para kolektor dan penggemar jam tangan.'
                }}
            />
        </>
    )
}

export default Detail
