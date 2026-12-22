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
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('node-fetch', () => ({ default: vi.fn() }))

import fetch from 'node-fetch'
import { sendSMS } from './sms-service'

describe('sending SMS in development', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('prints the message and does not call the SMS provider', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    const print = vi.spyOn(console, 'log').mockImplementation(() => {})

    await sendSMS(
      'authenticationCodeNotification',
      { code: '000000' },
      '+28672041836',
      'en'
    )

    expect(print).toHaveBeenCalledWith(expect.stringContaining('000000'))
    expect(fetch).not.toHaveBeenCalled()
  })
})
