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
import { createClient } from '@opencrvs/toolkit/api'
import { EventDocument, getPendingAction } from '@opencrvs/toolkit/events'
import { DateTime } from 'luxon'
import { applicationConfig } from '@countryconfig/api/application/application-config'
import { getClient } from '@countryconfig/analytics/postgres'
import { GATEWAY_URL } from '@countryconfig/constants'
import { Event } from '@countryconfig/events/utils/types'

const PREFIXES: Record<string, string> = {
  [Event.Birth]: 'BR',
  [Event.Death]: 'DR',
  [Event.Marriage]: 'MR',
  [Event.Divorce]: 'VR',
  [Event.Adoption]: 'AR',
  [Event.NameChange]: 'NR'
}

/**
 * District part of the number. Provincial offices, the headquarters and the
 * embassy desk serve no single district, so the missing digits are zeros.
 */
export function districtDigits(areaCode?: string | null) {
  return (areaCode ?? '').replace(/\D/g, '').slice(0, 4).padEnd(4, '0')
}

/** Code of the area that the registering office serves, such as `XS-0202`. */
async function getOfficeAreaCode(officeId: string, token: string) {
  const url = new URL('events', GATEWAY_URL).toString()
  const client = createClient(url, `Bearer ${token}`)
  const offices = await client.locations.list.query()
  const areaId = offices.find(({ id }) => id === officeId)?.administrativeAreaId

  if (!areaId) {
    return undefined
  }

  const [area] = await client.administrativeAreas.list.query({ ids: [areaId] })
  return area?.externalId
}

/**
 * Takes the next number in a series. One database statement does the reading
 * and the writing, so two registrations at the same time get two numbers and a
 * restart continues where it stopped. A failed registration leaves a gap.
 */
async function nextInSeries(series: string): Promise<number> {
  const { last } = await getClient()
    .insertInto('registration_series')
    .values({ series, last: 1 })
    .onConflict((conflict) =>
      conflict
        .column('series')
        .doUpdateSet((eb) => ({ last: eb('registration_series.last', '+', 1) }))
    )
    .returning('last')
    .executeTakeFirstOrThrow()

  return last
}

/**
 * Generates the registration number: event type, country, district and year of
 * registration, then a sequence for that district and year.
 *
 * @returns {string} Registration number for the event, such as BR-XS-0202-2026-004173.
 */
export async function generateRegistrationNumber(
  event: EventDocument,
  token: string
): Promise<string> {
  const { createdAtLocation } = getPendingAction(event.actions)
  const areaCode =
    createdAtLocation && (await getOfficeAreaCode(createdAtLocation, token))
  const year = DateTime.now().setZone(
    applicationConfig.SYSTEM_IANA_TIMEZONE
  ).year
  const series = `${PREFIXES[event.type] ?? 'ER'}-XS-${districtDigits(areaCode)}-${year}`
  const sequence = await nextInSeries(series)

  return `${series}-${String(sequence).padStart(6, '0')}`
}
