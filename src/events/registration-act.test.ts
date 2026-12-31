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
import { readFileSync } from 'fs'
import { join } from 'path'
import { describe, expect, test } from 'vitest'
import {
  ActionType,
  ActionUpdate,
  EventConfig,
  EventDocument,
  areCertificateConditionsMet,
  createPrng,
  generateEventDocument,
  getCurrentEventState,
  isActionEnabled,
  isActionVisible,
  isFieldVisible,
  resolveEventConfig
} from '@opencrvs/toolkit/events'
import { eventConfigs } from '.'
import { birthEvent as birthVersions } from './birth'
import { deathEvent as deathVersions } from './death'
import { DEATH_DECLARATION_FORM } from './death/forms/declaration'
import { roles } from '../data-seeding/roles/roles'
import {
  ICertificateConfigData,
  certificateHandler
} from '../api/certificates/handler'
import { COUNTRY_CODE } from '../country'

/** The Civil Registration and Identity Act 2019 of Solmara, as this configuration applies it. */

const birthEvent = resolveEventConfig(birthVersions)
const deathEvent = resolveEventConfig(deathVersions)

const certificates = (await certificateHandler(
  { params: {} } as never,
  {} as never
)) as ICertificateConfigData[]

const user = { sub: 'user-id', scope: [], userType: 'user' as const }
const people = { user, leafAdminStructureLocationIds: [] }

function record(
  configuration: EventConfig,
  types: ActionType[],
  declaration: ActionUpdate = {},
  declaredOn = '2026-06-01'
): EventDocument {
  const event = generateEventDocument({
    configuration,
    rng: createPrng(7),
    actions: types.map((type) => ({
      type,
      ...(type === ActionType.DECLARE && { declarationOverrides: declaration })
    }))
  })
  return {
    ...event,
    actions: event.actions.map((action) => ({
      ...action,
      createdAt: `${declaredOn}T08:00:00.000Z`
    }))
  } as EventDocument
}

const declared = [ActionType.CREATE, ActionType.DECLARE]
const registered = [...declared, ActionType.REGISTER]
const printed = [...registered, ActionType.PRINT_CERTIFICATE]

const flags = (event: EventDocument, config: EventConfig): string[] =>
  getCurrentEventState(event, config).flags

function customAction(config: EventConfig, type: string) {
  const action = config.actions.find(
    (a) => a.type === ActionType.CUSTOM && a.customActionType === type
  )
  if (!action || action.type !== ActionType.CUSTOM) {
    throw new Error(`No action ${type}`)
  }
  return action
}

/** The fees an officer sees on the payment page. */
function feesShown(config: EventConfig, event: EventDocument) {
  const print = config.actions.find(
    (a) => a.type === ActionType.PRINT_CERTIFICATE
  )
  if (print?.type !== ActionType.PRINT_CERTIFICATE) {
    throw new Error('No print action')
  }
  const page = print.printForm.pages.find(
    ({ id }) => id === 'collector.collect.payment'
  )
  const form = {
    declaration: getCurrentEventState(event, config).declaration,
    annotation: {}
  }
  return page!.fields
    .filter(({ id }) => id.startsWith('collector.collect.payment.data'))
    .filter((field) =>
      isFieldVisible(field, form, {
        eventDocument: event,
        eventConfig: config,
        ...people
      })
    )
    .map((field) => {
      const { data } = (field as { configuration: { data: any[] } })
        .configuration
      const { value } = data.find(({ id }) => id === 'fee')
      return typeof value === 'string' ? value : value.defaultMessage
    })
}

describe.each([
  { name: 'birth', config: birthEvent, date: 'child.dob' },
  { name: 'death', config: deathEvent, date: 'eventDetails.date' }
])('section 14: a $name certificate', ({ name, config, date }) => {
  test.each(['2026-05-30', '2026-02-01', '1986-02-01'])(
    'is free the first time and 50 stelo after that, for an event on %s',
    (day) => {
      const at = { [date]: day }
      expect(feesShown(config, record(config, registered, at))).toEqual([
        'Free'
      ])
      expect(feesShown(config, record(config, printed, at))).toEqual(['St 50'])
    }
  )

  test('is offered as a first certificate once, then as a further copy', () => {
    const offered = (types: ActionType[]) => {
      const event = record(config, types)
      for (const action of event.actions) {
        if (action.type === ActionType.PRINT_CERTIFICATE) {
          Object.assign(action, {
            content: { templateId: `v2.${name}-certificate` }
          })
        }
      }
      return certificates
        .filter((c) => c.event === name && c.isV2Template)
        .filter((c) =>
          areCertificateConditionsMet(
            (c.conditionals ?? []) as never,
            { declaration: {} },
            { eventDocument: event, eventConfig: config }
          )
        )
        .map(({ fee }) => fee.onTime)
    }
    expect(offered(registered)).toEqual([0])
    expect(offered(printed)).toEqual([50])
  })

  test('has one price, however late the event was declared', () => {
    for (const { fee, event } of certificates) {
      if (event === name) {
        expect(new Set(Object.values(fee)).size).toBe(1)
      }
    }
  })
})

describe('section 9: a birth declared more than one year after it occurred', () => {
  const flag = 'approval-required-for-late-registration'
  const born = (dob: string) =>
    flags(record(birthEvent, declared, { 'child.dob': dob }), birthEvent)

  test('needs the approval, counted to the day of the declaration', () => {
    expect(born('2025-05-31')).toContain(flag)
    expect(born('2025-06-01')).not.toContain(flag)
    expect(born('2026-05-01')).not.toContain(flag)
  })

  test('is approved only with two proofs', () => {
    const { form } = customAction(birthEvent, 'APPROVE_DECLARATION')
    expect(form.filter((f) => f.required).map(({ id }) => id)).toEqual([
      'firstProof',
      'secondProof'
    ])
  })

  test('is approved by the Provincial Registrar', () => {
    expect(JSON.stringify(role('PROVINCIAL_REGISTRAR'))).toContain(
      'APPROVE_DECLARATION'
    )
  })
})

describe('section 8: evidence of a birth', () => {
  const flag = 'evidence-of-birth-required'
  const witness = { firstname: 'Orla', surname: 'Venn' }
  const file = {
    path: '/ocrvs/proof.png',
    originalFilename: 'proof.png',
    type: 'image/png'
  }
  const home = {
    'child.dob': '2026-05-01',
    'child.placeOfBirth': 'PRIVATE_HOME',
    'documents.proofOfBirth': undefined,
    'documents.firstWitness': undefined,
    'documents.secondWitness': undefined
  }
  const event = (extra: object) =>
    record(birthEvent, declared, { ...home, ...extra } as ActionUpdate)

  const canRegister = (e: EventDocument) =>
    isActionEnabled(
      birthEvent.actions.find((a) => a.type === ActionType.REGISTER)!,
      { declaration: {} },
      { eventDocument: e, eventConfig: birthEvent, user }
    )

  test('a birth at home with no medical evidence needs two witnesses', () => {
    expect(flags(event({}), birthEvent)).toContain(flag)
    expect(
      flags(event({ 'documents.firstWitness': witness }), birthEvent)
    ).toContain(flag)
    expect(canRegister(event({}))).toBe(false)
  })

  test('two witnesses are enough', () => {
    const both = event({
      'documents.firstWitness': witness,
      'documents.secondWitness': { firstname: 'Tavi', surname: 'Sorrel' }
    })
    expect(flags(both, birthEvent)).not.toContain(flag)
  })

  test('medical evidence is enough', () => {
    expect(
      flags(event({ 'documents.proofOfBirth': file }), birthEvent)
    ).not.toContain(flag)
    expect(
      flags(event({ 'child.placeOfBirth': 'HEALTH_FACILITY' }), birthEvent)
    ).not.toContain(flag)
  })

  test('the rule does not apply to a birth abroad (section 11)', () => {
    const elsewhere = (country: string) =>
      flags(
        event({
          'child.placeOfBirth': 'OTHER',
          'child.birthLocation.other': {
            country,
            addressType: country === COUNTRY_CODE ? 'DOMESTIC' : 'INTERNATIONAL'
          }
        }),
        birthEvent
      )
    expect(elsewhere('FRA')).not.toContain(flag)
    expect(elsewhere(COUNTRY_CODE)).toContain(flag)
  })
})

describe('section 12: a death declared after 14 days', () => {
  const reason = DEATH_DECLARATION_FORM.pages
    .flatMap((page) => page.fields)
    .find(({ id }) => id === 'eventDetails.reasonForLateRegistration')!

  const asked = (died: string) => {
    const eventDocument = record(deathEvent, declared, {
      'eventDetails.date': died
    })
    return isFieldVisible(
      reason,
      { declaration: { 'eventDetails.date': died } },
      { eventDocument, eventConfig: deathEvent, ...people }
    )
  }

  test('asks why, but does not insist: an outlying place has longer', () => {
    expect(asked('2026-05-17')).toBe(true)
    expect(asked('2026-05-18')).toBe(false)
    expect(reason.required).toBeFalsy()
  })
})

const role = (id: string) => roles.find((r) => r.id === id)!

describe('section 28: correction and cancellation', () => {
  test.each([birthEvent, deathEvent])(
    'no fee is asked for a correction ($id)',
    (config) => {
      const correction = config.actions.find(
        (a) => a.type === ActionType.REQUEST_CORRECTION
      )
      expect(JSON.stringify(correction)).not.toMatch(/fees/i)
    }
  )

  test.each([birthEvent, deathEvent])(
    'an entry is cancelled only on a ground in the Act ($id)',
    (config) => {
      const ground = customAction(config, 'REVOKE_REGISTRATION').form.find(
        ({ id }) => id === 'ground'
      ) as { required?: boolean; options: { value: string }[] }
      expect(ground.required).toBe(true)
      expect(ground.options.map(({ value }) => value)).toEqual([
        'DID_NOT_TAKE_PLACE',
        'ALREADY_REGISTERED'
      ])
    }
  )

  test('only the Registrar General cancels or restores an entry', () => {
    for (const action of [
      'REVOKE_REGISTRATION',
      'REINSTATE_REVOKE_REGISTRATION'
    ]) {
      const allowed = roles.filter((r) =>
        r.scopes.some((s) => decodeURIComponent(String(s)).includes(action))
      )
      expect(allowed.map(({ id }) => id)).toEqual(['NATIONAL_REGISTRAR'])
    }
  })

  test.each([birthEvent, deathEvent])(
    'no certificate or correction once an entry is cancelled ($id)',
    (config) => {
      const event = record(config, registered)
      const cancelled = {
        ...event,
        actions: [
          ...event.actions,
          {
            ...event.actions[event.actions.length - 1],
            id: '6f9b9f5e-0b7a-4a70-9d8a-0d9d8f6f0c11',
            originalActionId: undefined,
            type: ActionType.CUSTOM,
            customActionType: 'REVOKE_REGISTRATION',
            declaration: {},
            annotation: {
              ground: 'DID_NOT_TAKE_PLACE',
              reason: 'Entered twice'
            }
          }
        ]
      } as unknown as EventDocument
      const visible = (e: EventDocument, type: ActionType) =>
        isActionVisible(
          config.actions.find((a) => a.type === type)!,
          { declaration: {} },
          { eventDocument: e, eventConfig: config, user }
        )
      for (const type of [
        ActionType.PRINT_CERTIFICATE,
        ActionType.REQUEST_CORRECTION
      ]) {
        expect(visible(event, type)).toBe(true)
        expect(visible(cancelled, type)).toBe(false)
      }
    }
  )
})

test('only events that Solmara has a law for are offered', () => {
  expect(eventConfigs.map(({ id }) => id)).toEqual([
    'birth',
    'death',
    'marriage'
  ])
  const events = certificates.map(({ event }) => event as string)
  expect(events).not.toContain('divorce')
})

test('the dashboards use the same limits and fees', () => {
  const sql = readFileSync(
    join(__dirname, '../../infrastructure/metabase/metabase.init.db.sql'),
    'utf8'
  )
  for (const [event, template, fee] of [
    ['birth', 'v2.birth-certificate', 0],
    ['birth', 'v2.birth-certified-certificate', 50],
    ['death', 'v2.death-certificate', 0],
    ['death', 'v2.death-certified-certificate', 50]
  ]) {
    const rows = [
      ...sql.matchAll(
        new RegExp(
          `\\(''${event}'', ''${template}'', ''[^']+'', ([0-9, ]+)\\)`,
          'g'
        )
      )
    ]
    expect(rows.length).toBeGreaterThan(0)
    for (const [, fees] of rows) {
      expect(fees).toBe(`${fee}, ${fee}, ${fee}`)
    }
  }
  const limits = (name: string, table: string) => [
    ...sql.matchAll(
      new RegExp(`(\\d+) +AS on_time_(?:max_)?days[^\\\\]*\\(${name}\\)`, 'g')
    ),
    ...sql.matchAll(new RegExp(`\\(''${table}'', (\\d+), 365\\)`, 'g'))
  ]
  for (const [name, table, expected] of [
    ['BIRTH_REGISTRATION_TARGET_DAYS', "birth'', ''child.dob", '90'],
    ['DEATH_REGISTRATION_TARGET_DAYS', "death'', ''eventDetails.date", '14']
  ]) {
    const found = limits(name, table).map(([, days]) => days)
    expect(found.length).toBeGreaterThan(5)
    expect(new Set(found)).toEqual(new Set([expected]))
  }
  expect(sql).not.toMatch(/On time \(Within 30 days|45 days in Solmara/)
})
