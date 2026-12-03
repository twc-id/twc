import Icons from '@components/Icon'
import UnstyledLink from '@components/links/UnstyledLink'
import classNames from '@lib/classnames'
import { GA_EVENTS } from '@lib/constants/analyticsEvents'
import { trackEvent } from '@lib/ga'
import { WATCH_SERVICES_HREF } from '@utils/search'
import { useTranslation } from 'next-i18next'
import React from 'react'

interface ServiceSuggestionProps {
    query: string
    location: 'Search' | 'Our Collections'
    onNavigate?: () => void
    className?: string
}

/** Shortcut banner to Watch Services, shown when the search keyword looks like a service request. */
const ServiceSuggestion: React.FC<ServiceSuggestionProps> = ({ query, location, onNavigate, className }) => {
    const { t } = useTranslation('common')

    return (
        <UnstyledLink
            href={WATCH_SERVICES_HREF}
            onClick={() => {
                trackEvent(GA_EVENTS.FILTER_SELECTED, {
                    'Button Title': `Watch Services (${query})`,
                    'Button Location': location,
                    'Button Page': 'Search'
                })
                onNavigate?.()
            }}
            className={classNames(
                'border-grey-black dark:border-grey-white group flex w-full items-center justify-between gap-4 border px-5 py-4 transition-opacity hover:opacity-80',
                className
            )}
        >
            <div className='flex flex-col gap-1 text-left'>
                <span className='xl:text-subheading-5-desktop text-subheading-5-mobile text-grey-black dark:text-grey-white'>
                    {t('search.service_title')}
                </span>
                <span className='xl:text-paragraph-8-desktop text-paragraph-8-mobile text-grey-500'>
                    {t('search.service_description')}
                </span>
            </div>
            <span className='xl:text-button-3-desktop text-button-3-mobile text-grey-black dark:text-grey-white flex shrink-0 items-center gap-1 uppercase'>
                <span className='hidden sm:inline'>{t('search.service_cta')}</span>
                <Icons icon='ChevronRight' width={16} height={16} />
            </span>
        </UnstyledLink>
    )
}

export default ServiceSuggestion
