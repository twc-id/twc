/* eslint-disable no-console */
import Seo from '@components/Seo'
import { useAssets } from '@hooks/useAsset'
import { useAssetImage } from '@hooks/useAssetImage'
import { useComponentVisibility } from '@hooks/useComponentVisibility'
import React from 'react'

import Commitment from './components/Commitment'
import CTA from './components/CTA'
import Hero from './components/Hero'
import Highlight from './components/Highlight'
import Journey from './components/Journey'
import Review from './components/Review'
import SellReserve from './components/SellReserve'
import SocialMedia from './components/SocialMedia'
import TimePieceService from './components/TimePieceService'

const Home = () => {
    const { assets } = useAssets()
    const assetImage = useAssetImage(assets)
    const { data: visibility } = useComponentVisibility()

    const commitmentImage = assetImage('home-1').url
    const journeyImage = assetImage('home-2').url
    const ctaImage = assetImage('home-3').url
    const sellImage = assetImage('home-4').url
    const reviewImage = assetImage('home-5').url

    const service1Image = assetImage('home-service-6').url
    const service2Image = assetImage('home-service-7').url
    const service3Image = assetImage('home-service-8').url

    const showTestimonial = visibility?.homepage_testimonial ?? false
    const showNewInInstagram = visibility?.homepage_new_in_instagram ?? false

    return (
        <>
            <Seo />
            <Hero />
            <Commitment image={commitmentImage} position={assetImage('home-1').position} />
            <Highlight />
            <SellReserve sell={sellImage} reserve={reviewImage} />
            <TimePieceService service1={service1Image} service2={service2Image} service3={service3Image} />
            <Journey image={journeyImage} position={assetImage('home-2').position} />
            {showTestimonial && <Review />}
            {showNewInInstagram && <SocialMedia />}

            <CTA image={ctaImage} position={assetImage('home-3').position} showNewInInstagram={showNewInInstagram} />
        </>
    )
}

export default Home
