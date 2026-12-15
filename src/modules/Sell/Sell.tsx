import Seo from '@components/Seo'
import { useAssets } from '@hooks/useAsset'
import { useAssetImage } from '@hooks/useAssetImage'
import Benefit from '@modules/Sell/components/Benefit'
import Consign from '@modules/Sell/components/Consign'
import CTA from '@modules/Sell/components/CTA'
import Faq from '@modules/Sell/components/Faq'
import Hero from '@modules/Sell/components/Hero'
import HowToSell from '@modules/Sell/components/HowToSell'
import WhiteSpace from '@modules/Sell/components/WhiteSpace'
import { useTranslation } from 'next-i18next'
import React from 'react'

const Sell = () => {
    const { t } = useTranslation('sell')
    const { assets } = useAssets()
    const assetImage = useAssetImage(assets)

    const heroImage = assetImage('sell-1').url
    const howToSellImage1 = assetImage('sell-2').url
    const howToSellImage2 = assetImage('sell-3').url
    const howToSellImage3 = assetImage('sell-4').url
    const howToSellImage4 = assetImage('sell-5').url
    const sellPin = assetImage('sell-6').url
    const consignImage1 = assetImage('sell-7').url
    const consignImage2 = assetImage('sell-8').url
    const consignImage3 = assetImage('sell-9').url
    const consignImage4 = assetImage('sell-10').url
    const ctaImage = assetImage('sell-11').url

    return (
        <>
            <Seo title={t('title')} />
            <Hero image={heroImage} position={assetImage('sell-1').position} />
            <WhiteSpace />
            <Benefit />
            <HowToSell
                images={{
                    step1: howToSellImage1,
                    step2: howToSellImage2,
                    step3: howToSellImage3,
                    step4: howToSellImage4,
                    pin: sellPin
                }}
            />
            <Consign
                images={{
                    step1: consignImage1,
                    step2: consignImage2,
                    step3: consignImage3,
                    step4: consignImage4
                }}
            />
            <Faq />
            <CTA image={ctaImage} position={assetImage('sell-11').position} />
        </>
    )
}

export default Sell
