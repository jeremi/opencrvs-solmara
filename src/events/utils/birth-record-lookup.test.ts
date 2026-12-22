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
import { describe, expect, test } from 'vitest'
import {
  FieldConfig,
  isFieldEnabled,
  isFieldVisible
} from '@opencrvs/toolkit/events'
import { adoptionDetails } from '../adoption/forms/pages/adoptionDetails'
import { subject } from '../name-change/forms/pages/subject'
import { COUNTRY_CODE } from '../../country'

/**
 * The SEARCH field value as the client stores it after a successful lookup.
 * A sealed birth record is still found by its registration number, but search
 * results never carry its secured declaration fields.
 */
function lookupResult(declaration: Record<string, unknown>) {
  return {
    loading: false,
    error: null,
    data: {
      input: 'ABCDEF123456',
      total: 1,
      firstResult: {
        id: 'birth-record-id',
        type: 'birth',
        flags: Object.keys(declaration).length ? [] : ['sealed'],
        legalStatuses: { REGISTERED: { registrationNumber: 'ABCDEF123456' } },
        declaration
      }
    }
  }
}

const unsealedDeclaration = {
  'child.name': { firstname: 'Jane', surname: 'Doe' },
  'child.dob': '2015-02-03',
  'child.nid': '1234567890'
}

/**
 * The client stores the found record's declaration with Formik-compatible
 * keys (`child.name` -> `child____name`), and conditionals see it that way.
 */
const formikCompatible = (declaration: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(declaration).map(([key, value]) => [
      key.replaceAll('.', '____'),
      value
    ])
  )

const declarationShapes = [
  { shape: 'as stored by the client', toStored: formikCompatible },
  {
    shape: 'with dotted keys',
    toStored: (declaration: Record<string, unknown>) => declaration
  }
]

const cases = [
  {
    form: 'adoption',
    fields: adoptionDetails.fields,
    searchFieldId: 'adoptee.brnSearch',
    noticeId: 'adoptee.protectedNotice',
    prefilledIds: ['adoptee.name', 'adoptee.dob'],
    baseValues: {}
  },
  {
    form: 'name change',
    fields: subject.fields,
    searchFieldId: 'subject.brnSearch',
    noticeId: 'subject.protectedNotice',
    prefilledIds: ['subject.nameAtBirth', 'subject.dob', 'subject.nid'],
    baseValues: {
      'subject.nationality': COUNTRY_CODE,
      'subject.idType': 'NATIONAL_ID'
    }
  }
]

/** The lookups read only the form, so no event is needed. */
const noEvent = {
  eventDocument: null,
  user: { sub: 'user-id', scope: [], userType: 'user' as const },
  leafAdminStructureLocationIds: []
}

function getField(fields: FieldConfig[], id: string) {
  const found = fields.find((f) => f.id === id)
  if (!found) {
    throw new Error(`Field ${id} not found`)
  }
  return found
}

describe.each(cases)(
  '$form birth registration number lookup',
  ({ fields, searchFieldId, noticeId, prefilledIds, baseValues }) => {
    test.each(declarationShapes)(
      'locks pre-filled fields when the birth record provided them ($shape)',
      ({ toStored }) => {
        const form = {
          ...baseValues,
          [searchFieldId]: lookupResult(toStored(unsealedDeclaration))
        }

        for (const id of prefilledIds) {
          expect(
            isFieldEnabled(
              getField(fields, id),
              { declaration: form as never },
              noEvent
            )
          ).toBe(false)
        }
        expect(
          isFieldVisible(
            getField(fields, noticeId),
            { declaration: form as never },
            noEvent
          )
        ).toBe(false)
      }
    )

    test('keeps fields editable and explains why when the birth record is sealed', () => {
      const form = { ...baseValues, [searchFieldId]: lookupResult({}) }

      for (const id of prefilledIds) {
        expect(
          isFieldEnabled(
            getField(fields, id),
            { declaration: form as never },
            noEvent
          )
        ).toBe(true)
      }
      expect(
        isFieldVisible(
          getField(fields, noticeId),
          { declaration: form as never },
          noEvent
        )
      ).toBe(true)
    })

    test('keeps fields editable and hides the notice before any lookup', () => {
      const form = { ...baseValues }

      for (const id of prefilledIds) {
        expect(
          isFieldEnabled(
            getField(fields, id),
            { declaration: form as never },
            noEvent
          )
        ).toBe(true)
      }
      expect(
        isFieldVisible(
          getField(fields, noticeId),
          { declaration: form as never },
          noEvent
        )
      ).toBe(false)
    })
  }
)
