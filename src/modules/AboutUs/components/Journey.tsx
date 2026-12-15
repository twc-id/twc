import Container from '@components/Container'
import Image from 'next/image'
import { useTranslation } from 'next-i18next'
import React from 'react'

const Journey = ({ image, position }: { image?: string; position?: string }) => {
    const { t } = useTranslation('about')

    return (
        <section className='bg-grey-white relative z-10 pb-16 pt-14 xl:pb-[160px] xl:pt-[116px]'>
            <Container>
                <div className='flex flex-col items-end gap-14 xl:flex-row xl:gap-[133px]'>
                    <div className='relative h-[456px] w-full overflow-hidden xl:h-[960px] xl:w-[736px]'>
                        <Image
                            src={image || '/images/about-us/journey.webp'}
                            alt='Our Journey'
                            width={736}
                            height={960}
                            className='h-full w-full object-cover'
                            style={{ maxHeight: '960px', objectPosition: position }}
                        />
                    </div>
                    <div className='flex flex-col justify-center gap-6'>
                        <h2 className='xl:text-heading-2-desktop text-heading-2-mobile text-grey-black'>
                            {t('journey.title')}
                        </h2>
                        <p className='xl:text-paragraph-7-desktop text-paragraph-7-mobile text-grey-500 max-w-[411px]'>
                            {t('journey.description')}
                        </p>
                        <p className='xl:text-paragraph-7-desktop text-paragraph-7-mobile text-grey-500 max-w-[411px]'>
                            {t('journey.description_2')}
                        </p>
                    </div>
                </div>
            </Container>
        </section>
    )
}

export default Journey
