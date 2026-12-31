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
import { describe, expect, test, vi } from 'vitest'
import {
  ActionType,
  getDeclarationFields,
  resolveEventConfig
} from '@opencrvs/toolkit/events'

vi.hoisted(() => {
  process.env.NO_MOSIP = 'true'
})

import { birthEvent } from '../../events/birth'
import { deathEvent } from '../../events/death'
import {
  mayApproveCorrection,
  needsProvincialRegistrar
} from './correction-approval'
import {
  onBirthCorrectionActionHandler,
  onDeathCorrectionActionHandler
} from './handler'

/** The Civil Registration and Identity Act 2019 of Solmara, section 28(10) to (12). */

const name = (firstname: string) => ({ firstname, surname: 'Orellen' })
const before = {
  'child.dob': '2026-03-12',
  'child.name': name('Nela'),
  'child.weightAtBirth': 3.1,
  'mother.name': name('Sela'),
  'eventDetails.date': '2026-04-28',
  'deceased.name': name('Rami')
}
const material = { 'reason.option': 'MATERIAL_ERROR' }
const copying = {
  'reason.option': 'CLERICAL_ERROR',
  'reason.document': 'Notice of birth of 12 March 2026'
}
const local = { createdBy: 'local', createdByRole: 'LOCAL_REGISTRAR' }
const provincial = { createdBy: 'prov', createdByRole: 'PROVINCIAL_REGISTRAR' }
const national = { createdBy: 'rg', createdByRole: 'NATIONAL_REGISTRAR' }

function correction(
  changed: object,
  annotation: object,
  approver: object,
  requester: object = local
) {
  const action = (id: string, type: string, status: string, more: object) => ({
    id,
    type,
    status,
    transactionId: id,
    createdAt: '2026-06-01T08:00:00.000Z',
    createdByUserType: 'user',
    declaration: {},
    annotation: {},
    ...more
  })
  return {
    id: 'event',
    type: 'birth',
    trackingId: 'ABC123',
    createdAt: '2026-06-01T08:00:00.000Z',
    updatedAt: '2026-06-01T08:00:00.000Z',
    actions: [
      action('d', ActionType.DECLARE, 'Accepted', {
        ...local,
        declaration: before
      }),
      action('r', ActionType.REGISTER, 'Accepted', local),
      // OpenCRVS keeps what was asked in the first entry. The accepted one is empty.
      action('p', ActionType.REQUEST_CORRECTION, 'Requested', {
        ...requester,
        declaration: changed,
        annotation
      }),
      action('q', ActionType.REQUEST_CORRECTION, 'Accepted', {
        ...requester,
        originalActionId: 'p'
      }),
      action('a', ActionType.APPROVE_CORRECTION, 'Requested', {
        ...approver,
        requestId: 'q'
      })
    ]
  } as never
}

const moved = { 'child.dob': '2025-03-12' }

describe('section 28(10): a second person approves a change of date, parent or identity', () => {
  test.each([
    ['the day of a birth', { 'child.dob': '2025-03-12' }],
    ['the child', { 'child.name': name('Another') }],
    ['a parent', { 'mother.name': name('Another') }],
    ['a parent who was missing', { 'father.name': name('Teren') }],
    ['the day of a death', { 'eventDetails.date': '2026-04-02' }],
    ['the person who died', { 'deceased.name': name('Another') }]
  ])('%s', (_, changed) => {
    expect(mayApproveCorrection(correction(changed, material, local))).toBe(
      false
    )
    expect(
      mayApproveCorrection(correction(changed, material, provincial))
    ).toBe(true)
  })

  test('not the Provincial Registrar who asked for it', () => {
    expect(
      mayApproveCorrection(correction(moved, material, provincial, provincial))
    ).toBe(false)
  })

  test('not another office, even the Registrar General', () => {
    expect(mayApproveCorrection(correction(moved, material, national))).toBe(
      false
    )
  })

  test('a registrar alone corrects anything else', () => {
    expect(
      mayApproveCorrection(
        correction({ 'child.weightAtBirth': 3.4 }, material, local)
      )
    ).toBe(true)
  })

  test('a value sent again without a change does not count', () => {
    expect(
      mayApproveCorrection(
        correction(
          { 'child.dob': '2026-03-12', 'child.weightAtBirth': 3.4 },
          material,
          local
        )
      )
    ).toBe(true)
  })

  test('an approval of a request that is not there is refused', () => {
    const event = correction(moved, material, provincial) as unknown as {
      actions: { id: string }[]
    }
    event.actions = event.actions.filter(({ id }) => !['p', 'q'].includes(id))
    expect(mayApproveCorrection(event as never)).toBe(false)
  })
})

describe('section 28(12): a mistake in spelling or copying', () => {
  test('is corrected by one registrar who names the document', () => {
    expect(mayApproveCorrection(correction(moved, copying, local))).toBe(true)
  })
  test.each([undefined, '', '  '])('needs the document: %j', (document) => {
    expect(
      mayApproveCorrection(
        correction(moved, { ...copying, 'reason.document': document }, local)
      )
    ).toBe(false)
  })
  test('naming a document does not help another reason', () => {
    expect(
      mayApproveCorrection(
        correction(moved, { ...copying, ...material }, local)
      )
    ).toBe(false)
  })
})

describe('the handlers that OpenCRVS asks', () => {
  const h = {
    response: () => ({ code: (status: number) => status })
  } as never
  test.each([
    ['birth', onBirthCorrectionActionHandler],
    ['death', onDeathCorrectionActionHandler]
  ])('%s: 400 keeps the request waiting, 200 corrects', async (_, handler) => {
    const ask = (approver: object) =>
      handler({ payload: correction(moved, material, approver) } as never, h)
    expect(await ask(local)).toBe(400)
    expect(await ask(provincial)).toBe(200)
  })
})

describe('the forms', () => {
  const forms = [birthEvent, deathEvent].map((versions) =>
    resolveEventConfig(versions)
  )

  test('every protected field exists', () => {
    const ids = forms.flatMap((form) =>
      getDeclarationFields(form).map(({ id }) => id)
    )
    const unknown = needsProvincialRegistrar.filter((id) => !ids.includes(id))
    expect(unknown).toEqual([])
  })

  test.each(forms.map((form) => [form.id, form] as const))(
    '%s: asks for the document, and whether others were heard',
    (_, form) => {
      const request = form.actions.find(
        ({ type }) => type === ActionType.REQUEST_CORRECTION
      ) as {
        correctionForm: {
          pages: { fields: { id: string; required?: unknown }[] }[]
        }
      }
      const fields = request.correctionForm.pages.flatMap((p) => p.fields)
      for (const id of ['reason.document', 'reason.heard'])
        expect(fields.find((f) => f.id === id)?.required).toBe(true)
    }
  )
})
