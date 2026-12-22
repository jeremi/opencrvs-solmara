/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 *
 * OpenCRVS is also distributed under the terms of the Civil Registration
 * & Healthcare Disclaimer located at http://opencrvs.org/license.
 *
 * Copyright (C) The OpenCRVS Authors located at https://github.com/opencrvs/opencrvs-core/blob/master/AUTHORS.
 */
import { defineClientConfig } from '@opencrvs/toolkit/application-config'
import { env } from './environment'
import { COUNTRY_CODE } from '@countryconfig/country'

export default defineClientConfig({
  // Country code in uppercase ALPHA-3 format
  COUNTRY: COUNTRY_CODE,
  LANGUAGES: ['en', 'fr'],
  REGISTER_BACKGROUND: { backgroundColor: '36304E' },
  DASHBOARDS: [
    {
      id: 'events',
      title: {
        id: 'dashboard.eventsTitle',
        defaultMessage: 'Events Dashboard',
        description: 'Menu item for events dashboard'
      },
      url: `https://metabase.${env.DOMAIN}/public/dashboard/e19223c0-8b58-426a-8d64-e346fe1c2e86#bordered=false&titled=false&refresh=300`
    },
    {
      id: 'vital-statistics',
      title: {
        id: 'dashboard.vitalStatisticsTitle',
        defaultMessage: 'Vital Statistics Dashboard',
        description: 'Menu item for vital statistics dashboard'
      },
      url: `https://metabase.${env.DOMAIN}/public/dashboard/990ec6d7-83d8-4a0a-8cd6-6473b92ebe80#bordered=false&titled=false&refresh=300`
    },
    {
      id: 'performance',
      title: {
        id: 'dashboard.performanceTitle',
        defaultMessage: 'Performance Dashboard',
        description: 'Menu item for performance dashboard'
      },
      url: `https://metabase.${env.DOMAIN}/public/dashboard/13f76fd7-b98d-4161-83aa-5c7d9183a049#bordered=false&titled=false&refresh=300`
    },
    {
      id: 'leaderboards',
      title: {
        id: 'dashboard.leaderboardsTitle',
        defaultMessage: 'Leaderboards',
        description: 'Menu item for leaderboards dashboard'
      },
      url: `https://metabase.${env.DOMAIN}/public/dashboard/034d8aee-7968-49d5-a047-7cbf3d3e20e5#bordered=false&titled=false&refresh=300`
    }
  ],
  FEATURES: {}
})
