import Seo from '@components/Seo'
import { useAssets } from '@hooks/useAsset'
import { useAssetImage } from '@hooks/useAssetImage'
import { useComponentVisibility } from '@hooks/useComponentVisibility'
import CTA from '@modules/AboutUs/components/CTA'
import Hero from '@modules/AboutUs/components/Hero'
import Journey from '@modules/AboutUs/components/Journey'
import Location from '@modules/AboutUs/components/Location'
import Service from '@modules/AboutUs/components/Service'
import WhiteSpace from '@modules/AboutUs/components/WhiteSpace'
import { useTranslation } from 'next-i18next'
import React from 'react'

const About = () => {
    const { t } = useTranslation('about')
    const { assets } = useAssets()
    const assetImage = useAssetImage(assets)
    const { data: visibility } = useComponentVisibility()

    const heroBanner = assetImage('about-us-hero').url
    const whiteSpaceImage = assetImage('about-us-1').url
    const journeyImage = assetImage('about-us-2').url
    const serviceImage = assetImage('about-us-3').url
    const cta = assetImage('about-us-4').url

    const showTemukanKami = visibility?.about_temukan_kami ?? false

    return (
        <>
            <Seo title={t('title')} />
            <Hero image={heroBanner} position={assetImage('about-us-hero').position} />
            <WhiteSpace image={whiteSpaceImage} position={assetImage('about-us-1').position} />
            <Journey image={journeyImage} position={assetImage('about-us-2').position} />
            <Service image={serviceImage} />
            {showTemukanKami && <Location />}
            <CTA image={cta} position={assetImage('about-us-4').position} showTemukanKami={showTemukanKami} />
        </>
    )
}

export default About
