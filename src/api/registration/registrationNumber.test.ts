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
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { ActionStatus, EventDocument } from '@opencrvs/toolkit/events'
import { BIRTH_REGISTRATION_NUMBER_PATTERN } from '../../country'

const office = { id: 'office', administrativeAreaId: 'area' }
vi.mock('@opencrvs/toolkit/api', () => ({
  createClient: () => ({
    locations: { list: { query: async () => [office] } },
    administrativeAreas: {
      list: { query: async () => [{ id: 'area', externalId: 'XS-0202' }] }
    }
  })
}))

// Stands for the database: hands out the next number of each series.
const issued: Record<string, number> = {}
vi.mock('../../analytics/postgres', () => ({
  getClient: () => {
    let series: string
    const query = {
      values: (row: { series: string }) => ((series = row.series), query),
      onConflict: () => query,
      returning: () => query,
      executeTakeFirstOrThrow: async () => ({
        last: (issued[series] = (issued[series] ?? 0) + 1)
      })
    }
    return { insertInto: () => query }
  }
}))

import {
  districtDigits,
  generateRegistrationNumber
} from './registrationNumber'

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

describe('registration number', () => {
  const event = (type: string) =>
    ({
      type,
      actions: [
        {
          type: 'REGISTER',
          status: ActionStatus.Requested,
          createdAtLocation: 'office'
        }
      ]
    }) as unknown as EventDocument
  const year = 2027

  // Already 2027 in Solmara, five hours ahead of UTC
  beforeAll(() => vi.useFakeTimers({ now: new Date('2026-12-31T20:00:00Z') }))
  afterAll(() => vi.useRealTimers())

  it('counts up within the event type, district and year', async () => {
    const first = await generateRegistrationNumber(event('birth'), 'token')
    const second = await generateRegistrationNumber(event('birth'), 'token')
    const death = await generateRegistrationNumber(event('death'), 'token')

    expect(first).toBe(`BR-XS-0202-${year}-000001`)
    expect(second).toBe(`BR-XS-0202-${year}-000002`)
    expect(death).toBe(`DR-XS-0202-${year}-000001`)
  })

  it('has the form that the "Search BRN" fields accept', async () => {
    const number = await generateRegistrationNumber(event('birth'), 'token')
    expect(number).toMatch(new RegExp(BIRTH_REGISTRATION_NUMBER_PATTERN))
    expect('P4JPMNEW3ZM3').not.toMatch(
      new RegExp(BIRTH_REGISTRATION_NUMBER_PATTERN)
    )
  })
})
