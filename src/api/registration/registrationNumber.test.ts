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
import { describe, expect, it } from 'vitest'
import { districtDigits } from './registrationNumber'

describe('district part of a registration number', () => {
  it.each([
    ['XS-0202', '0202'], // district office
    ['XS-020205', '0202'], // outreach point in a commune
    ['XS-02', '0200'], // provincial office
    [undefined, '0000'], // headquarters, embassy
    [null, '0000']
  ])('for area %s is %s', (area, digits) => {
    expect(districtDigits(area)).toBe(digits)
  })
})
