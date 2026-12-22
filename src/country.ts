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

/** Fictional code from the range that ISO 3166 leaves for private use. */
export const COUNTRY_CODE = 'XSM'
export const COUNTRY_NAME = 'Solmara'

/** Mobile numbers in the international form used for storage and sign-in. */
export const PHONE_NUMBER_PATTERN = '^\\+286[78][0-9]{7}$'

/** The number printed on the national ID card. */
export const NATIONAL_ID_PATTERN = '^[0-9]{10}$'

/** Birth registration number, such as `BR-XS-0202-2026-000668`. */
export const BIRTH_REGISTRATION_NUMBER_PATTERN =
  '^BR-XS-[0-9]{4}-[0-9]{4}-[0-9]{6}$'
