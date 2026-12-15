import Seo from '@components/Seo'
import { useAssets } from '@hooks/useAsset'
import { useAssetImage } from '@hooks/useAssetImage'
import { useComponentVisibility } from '@hooks/useComponentVisibility'
import CTA from '@modules/Reserve/components/CTA'
import Hero from '@modules/Reserve/components/Hero'
import HowToReserve from '@modules/Reserve/components/HowToReserve'
import ImagePin from '@modules/Reserve/components/ImagePin'
import ReserveTimepiece from '@modules/Reserve/components/ReserveTimepiece'
import { useTranslation } from 'next-i18next'
import React from 'react'

const Reserve = () => {
    const { t } = useTranslation('reserve')
    const { assets } = useAssets()
    const assetImage = useAssetImage(assets)
    const { data: visibility } = useComponentVisibility()

    const heroImage1 = assetImage('reserve-1').url
    const heroImage2 = assetImage('reserve-2').url
    const heroImage3 = assetImage('reserve-3').url
    const reserveImagePin = assetImage('reserve-5').url
    const imagePin = assetImage('reserve-6').url
    const reserveImage1 = assetImage('reserve-7').url
    const reserveImage2 = assetImage('reserve-8').url
    const reserveImage3 = assetImage('reserve-9').url
    const reserveImage4 = assetImage('reserve-10').url
    const ctaImage = assetImage('reserve-11').url

    const showWatchTextSection = visibility?.reserve_watch_text_section ?? false

    return (
        <div className='bg-grey-black'>
            <Seo title={t('title')} />
            <Hero
                heroImage1={heroImage1}
                heroImage2={heroImage2}
                heroImage3={heroImage3}
                imagePin={reserveImagePin}
                showWatchTextSection={showWatchTextSection}
            />
            <ReserveTimepiece />
            <ImagePin image={imagePin} position={assetImage('reserve-6').position} />
            <HowToReserve
                reserveImage1={reserveImage1}
                reserveImage2={reserveImage2}
                reserveImage3={reserveImage3}
                reserveImage4={reserveImage4}
            />
            <CTA image={ctaImage} />
        </div>
    )
}

export default Reserve
