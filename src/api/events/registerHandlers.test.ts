import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  number: vi.fn(),
  register: vi.fn(),
  dissolve: vi.fn(),
  token: vi.fn()
}))
vi.mock('../registration/registrationNumber', () => ({
  generateRegistrationNumber: mocks.number
}))
vi.mock('@opencrvs/mosip/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  createMosipInteropClient: () => ({ register: mocks.register })
}))
vi.mock('@opencrvs/toolkit/api', () => ({
  createClient: () => ({
    event: { actions: { custom: { request: { mutate: mocks.dissolve } } } }
  })
}))
vi.mock('@opencrvs/toolkit/events', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  aggregateActionDeclarations: (event: { declaration: object }) =>
    event.declaration
}))
vi.mock('../core-api-token', () => ({ getCoreApiToken: mocks.token }))

import {
  onAdoptionRegisterHandler,
  onAnyActionHandler,
  onDivorceRegisterHandler
} from './handler'
import { onMosipBirthRegisterHandler } from '../registration'

const request = (declaration: object) =>
  ({
    payload: { id: 'event-id', trackingId: 'ABC123', actions: [], declaration }
  }) as any
const h = {
  response: (body?: object) => ({
    code: (status: number) => ({ status, body })
  })
} as any

beforeEach(() => {
  Object.values(mocks).forEach((mock) => mock.mockReset())
  mocks.number.mockResolvedValue('BR-XS-0202-2026-000001')
  mocks.token.mockResolvedValue('token')
})

describe('an action that needs nothing from core', () => {
  it('is accepted when only the message to the informant fails', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    mocks.token.mockRejectedValue(new Error('auth is down'))
    const response: any = await onAnyActionHandler(
      {
        payload: {
          type: 'birth',
          actions: [{ type: 'ARCHIVE', status: 'Requested' }],
          declaration: {}
        }
      } as any,
      h
    )
    expect(response.status).toBe(200)
    expect(String(log.mock.calls[0][0])).toContain('auth is down')
    log.mockRestore()
  })
})

describe('birth registration through MOSIP', () => {
  const birth = request({
    'informant.relation': 'MOTHER',
    'child.name': { firstname: 'Nela', surname: 'Corgan' },
    'child.dob': new Date().toISOString().slice(0, 10),
    'child.gender': 'female',
    'mother.verified': 'authenticated',
    'mother.nid': '4821907365'
  })

  it('sends the event id that mosip-api needs to confirm later', async () => {
    const response: any = await onMosipBirthRegisterHandler(birth, h)
    expect(response.status).toBe(202)
    expect(mocks.register.mock.calls[0][0]).toMatchObject({
      eventId: 'event-id',
      trackingId: 'ABC123'
    })
  })

  it('answers with a reason when mosip-api fails', async () => {
    mocks.register.mockRejectedValue(new Error('down'))
    const response: any = await onMosipBirthRegisterHandler(birth, h)
    expect(response.status).toBe(400)
  })
})

describe('divorce registration', () => {
  const divorce = request({
    'divorce.marriageRegistrationNumber': {
      data: { firstResult: { id: 'marriage-id' } }
    },
    'court.orderNumber': 41,
    'documents.courtOrder': { path: 'events/event-id/order.pdf' }
  })

  it('leaves the marriage alone when no number can be issued', async () => {
    mocks.number.mockRejectedValue(new Error('database is down'))
    await expect(onDivorceRegisterHandler(divorce, h)).rejects.toThrow('down')
    expect(mocks.dissolve).not.toHaveBeenCalled()
  })

  it('dissolves the marriage once the number is issued', async () => {
    const response: any = await onDivorceRegisterHandler(divorce, h)
    expect(mocks.dissolve).toHaveBeenCalledOnce()
    expect(response.status).toBe(200)
  })

  // Core refuses a file that is stored under another record
  it('names the court order by its number, not by the file', async () => {
    await onDivorceRegisterHandler(divorce, h)
    expect(mocks.dissolve.mock.calls[0][0].annotation).toEqual({
      reason: 'DIVORCE',
      courtOrderReference: '41'
    })
  })
})

describe('adoption registration', () => {
  it('leaves the birth record open when no number can be issued', async () => {
    const adoption = request({
      'adoptee.brn': { data: { firstResult: { id: 'birth-id' } } },
      'adoption.courtOrderNumber': 'CO-42',
      'documents.courtOrder': { path: 'events/event-id/order.pdf' }
    })
    mocks.number.mockRejectedValue(new Error('database is down'))
    await expect(onAdoptionRegisterHandler(adoption, h)).rejects.toThrow('down')
    expect(mocks.dissolve).not.toHaveBeenCalled()

    mocks.number.mockResolvedValue('AR-XS-0202-2026-000001')
    await onAdoptionRegisterHandler(adoption, h)
    expect(mocks.dissolve).toHaveBeenCalledOnce()
    expect(mocks.dissolve.mock.calls[0][0].annotation).toEqual({
      reason: 'ADOPTION',
      courtOrderReference: 'CO-42'
    })
  })
})
