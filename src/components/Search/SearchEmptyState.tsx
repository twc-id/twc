import UnstyledLink from '@components/links/UnstyledLink'
import { WooCommerce } from '@lib/api'
import classNames from '@lib/classnames'
import { GA_EVENTS } from '@lib/constants/analyticsEvents'
import { trackEvent } from '@lib/ga'
import { useQuery } from '@tanstack/react-query'
import { formatRupiah } from '@utils/currency'
import { sanitizeHtml } from '@utils/html'
import { getProductStatusLine } from '@utils/product'
import { getWhatsAppLinkFromTemplate, WHATSAPP_DISPLAY_NUMBER } from '@utils/whatsapp'
import Image from 'next/image'
import { Trans, useTranslation } from 'next-i18next'
import React from 'react'

/** Tag used for curated "suggestion" watches (same as the header default suggestions). */
const RECOMMENDATION_TAG_ID = 54
const WATCHES_CATEGORY_ID = 15

interface SearchEmptyStateProps {
    query: string
    /**
     * Products to recommend (e.g. fuzzy "did you mean" matches). When empty,
     * curated suggestions are fetched instead. Only the first 4 (one row) are shown.
     */
    products?: any[]
    /** Where it is rendered, for analytics */
    location: 'Search' | 'Our Collections'
    /** Called when a product/link is clicked (e.g. to close the search overlay) */
    onNavigate?: () => void
    className?: string
}

const SearchEmptyState: React.FC<SearchEmptyStateProps> = ({ query, products, location, onNavigate, className }) => {
    const { t } = useTranslation('common')

    const hasProvidedProducts = Array.isArray(products) && products.length > 0

    const { data: fetched = [], isLoading: isFetching } = useQuery<any[]>({
        queryKey: ['search-recommendations'],
        queryFn: async () => {
            const res = await WooCommerce.get(
                `products?tag=${RECOMMENDATION_TAG_ID}&category=${WATCHES_CATEGORY_ID}&per_page=4`
            )
            return res.data || []
        },
        staleTime: 10 * 60 * 1000,
        enabled: !hasProvidedProducts
    })

    const recommendations = hasProvidedProducts ? (products as any[]) : fetched
    const isLoading = !hasProvidedProducts && isFetching

    const getReference = (product: any) =>
        (product?.meta_data || []).find((meta: any) => meta.key === 'reference')?.value || ''

    return (
        <div className={classNames('flex flex-col gap-8 xl:gap-10', className)}>
            <div className='flex flex-col items-center gap-3 text-center'>
                <p className='xl:text-paragraph-6-desktop text-paragraph-6-mobile text-grey-200'>
                    {t('search.not_found', { query })}
                </p>
                <p className='xl:text-paragraph-7-desktop text-paragraph-7-mobile text-grey-black dark:text-grey-white max-w-[560px]'>
                    <Trans
                        i18nKey='common:search.specific_cta'
                        values={{ phone: WHATSAPP_DISPLAY_NUMBER }}
                        components={{
                            wa: (
                                <a
                                    href={getWhatsAppLinkFromTemplate('searchNotFound', query)}
                                    target='_blank'
                                    rel='noopener noreferrer'
                                    className='whitespace-nowrap font-semibold underline underline-offset-2'
                                    onClick={() =>
                                        trackEvent(GA_EVENTS.CONTACT_WA, {
                                            'Button Title': query,
                                            'Button Location': location,
                                            'Button Page': 'Search not found'
                                        })
                                    }
                                />
                            )
                        }}
                    />
                </p>
            </div>

            <div className='flex flex-col gap-4'>
                <h4 className='xl:text-paragraph-6-desktop text-paragraph-6-mobile text-grey-200'>
                    {t('search.recommendation')}
                </h4>
                {/* Single row: 4 items on desktop, 2x2 on mobile */}
                <div className='grid grid-cols-2 gap-2 md:grid-cols-4 xl:gap-6'>
                    {isLoading
                        ? Array.from({ length: 4 }).map((_, idx) => (
                              <div key={`rec-skeleton-${idx}`} className='flex flex-col items-center gap-2'>
                                  <div className='bg-grey-100 aspect-square w-full animate-pulse' />
                                  <div className='bg-grey-100 h-3 w-24 animate-pulse rounded' />
                                  <div className='bg-grey-100 h-4 w-32 animate-pulse rounded' />
                              </div>
                          ))
                        : recommendations.slice(0, 4).map((product: any) => {
                              const reference = getReference(product)
                              const statusLine = getProductStatusLine(product)
                              return (
                                  <UnstyledLink
                                      key={product.id}
                                      href={`/collections/${product.slug}`}
                                      className='relative flex flex-col items-center gap-1 text-center xl:gap-3'
                                      onClick={() => {
                                          trackEvent(GA_EVENTS.INTEREST_WATCH_DETAILS, {
                                              'Button Title': product.name,
                                              'Button Location': `${location} recommendation`,
                                              'Button Page': 'Search not found'
                                          })
                                          onNavigate?.()
                                      }}
                                  >
                                      <div className='relative aspect-square w-full overflow-hidden'>
                                          <Image
                                              src={
                                                  product.images?.[0]?.src ||
                                                  'https://placehold.co/309x309/png?text=TWC'
                                              }
                                              alt={product.name}
                                              fill
                                              sizes='(min-width: 768px) 25vw, 50vw'
                                              className='object-contain'
                                          />
                                      </div>
                                      {product.stock_status === 'onbackorder' && (
                                          <div className='bg-grey-black absolute left-2 top-2 px-3 pb-1'>
                                              <span className='text-grey-white xl:text-paragraph-12-desktop text-paragraph-12-mobile !leading-none'>
                                                  Reservable
                                              </span>
                                          </div>
                                      )}
                                      <div className='flex flex-col gap-1'>
                                          <p
                                              className='xl:text-paragraph-9-desktop text-paragraph-9-mobile text-grey-200 uppercase'
                                              dangerouslySetInnerHTML={{
                                                  __html: sanitizeHtml(
                                                      `${product?.brands?.[0]?.name || ''}${
                                                          reference ? ` • ${reference}` : ''
                                                      }`
                                                  )
                                              }}
                                          />
                                          <h4
                                              className='xl:text-subheading-5-desktop text-subheading-5-mobile text-grey-black dark:text-grey-white'
                                              dangerouslySetInnerHTML={{ __html: sanitizeHtml(product.name) }}
                                          />
                                          {statusLine && (
                                              <p className='xl:text-paragraph-10-desktop text-paragraph-10-mobile text-grey-500'>
                                                  {statusLine}
                                              </p>
                                          )}
                                          {product.stock_status === 'instock' && product.price !== '' && (
                                              <p className='xl:text-paragraph-5-desktop text-paragraph-5-mobile text-accent-price-dark'>
                                                  {formatRupiah(product.price)}
                                              </p>
                                          )}
                                      </div>
                                  </UnstyledLink>
                              )
                          })}
                </div>
            </div>
        </div>
    )
}

export default SearchEmptyState
