import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'

// Core's requests carry no token; country config uses its own system client.
vi.mock('../core-api-token', () => ({
  getCoreApiToken: vi.fn().mockResolvedValue('mock-token')
}))

vi.mock(import('./constant'), async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    INFOBIP_API_KEY: 'mock_api_key',
    INFOBIP_GATEWAY_ENDPOINT: 'https://gateway.infobip.com',
    INFOBIP_SENDER_ID: 'mock_sender'
  }
})

vi.mock(import('../application/application-config'), async (importOriginal) => {
  const actual = await importOriginal()
  return {
    applicationConfig: {
      ...actual.applicationConfig,
      INFORMANT_NOTIFICATION_DELIVERY_METHOD: 'sms'
    }
  }
})

vi.mock('node-fetch', () => {
  return {
    default: vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({}),
      text: async () => 'mock-public-key'
    })
  }
})

vi.mock('@opencrvs/toolkit/api', () => ({
  createClient: vi.fn(() => ({
    locations: {
      list: {
        query: vi.fn().mockResolvedValue([
          {
            id: '9e069dda-0d83-4f67-a4f2-9adbf5658e2e',
            name: 'Windmill village registrar office'
          }
        ])
      }
    }
  }))
}))

vi.mock('../registration/registrationNumber', () => ({
  generateRegistrationNumber: vi.fn(async () => 'BR-XS-0202-2026-000001')
}))

import fetch from 'node-fetch'
import { informantNotificationTestData } from './testData'
import { createServer } from '../../index'
import { coreKey } from '../../tests/core-request'

describe('User notification - sms', () => {
  let server: any

  beforeEach(async () => {
    ;(fetch as any).mockClear()
    // Serve the test key as auth's key list before the server starts.
    vi.spyOn(global, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(coreKey.jwks))
    )
    server = await createServer()
  })

  afterEach(() => {
    vi.mocked(global.fetch).mockRestore()
  })

  informantNotificationTestData.forEach(
    ({ eventType, actionType, eventDocument }) =>
      it(`${eventType} - ${actionType}`, async () => {
        await server.server.inject(
          coreKey.request(
            'POST',
            `/trigger/events/${eventType}/actions/${actionType}`,
            eventDocument
          )
        )
        expect((fetch as any).mock.calls[1][1].body).toMatchSnapshot()
      })
  )
})
