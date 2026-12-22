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
import { describe, expect, it, vi } from 'vitest'

const constants = {
  COUNTRY_CONFIG_CLIENT_ID: '3c726498-2b2f-47ae-8e53-f6e406a0de13',
  MOSIP_INTEGRATION_CLIENT_ID: '23953953-51aa-42ca-b443-2426a7d21c61'
}

async function declaredWith(values: object) {
  vi.resetModules()
  vi.doMock('../../constants', () => ({ ...constants, ...values }))
  const { declaredIntegrationsHandler } = await import('./declared')
  return declaredIntegrationsHandler()
}

describe('integrations declared to core', () => {
  it('has the client that country config calls core with, and MOSIP', async () => {
    const declared = await declaredWith({ NO_MOSIP: false })
    expect(declared.map(({ name }) => name)).toEqual([
      'Country config',
      'MOSIP'
    ])
    // Reads offices, and closes the older record after an adoption or a divorce
    expect(declared[0].scopes.join(' ')).toMatch(
      /organisation\.read-locations.*record\.search.*SEAL.*DISSOLVE_MARRIAGE/
    )
  })

  it('leaves MOSIP out when it does not run, or has no client id', async () => {
    for (const values of [
      { NO_MOSIP: true },
      { NO_MOSIP: false, MOSIP_INTEGRATION_CLIENT_ID: '' }
    ]) {
      const declared = await declaredWith(values)
      expect(declared.map(({ name }) => name)).toEqual(['Country config'])
    }
  })

  it('sends no secret', async () => {
    const declared = await declaredWith({ NO_MOSIP: false })
    expect(Object.keys(declared[0]).sort()).toEqual([
      'clientId',
      'name',
      'scopes'
    ])
  })
})
