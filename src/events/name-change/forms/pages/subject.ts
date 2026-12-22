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

import {
  ConditionalType,
  defineConditional,
  defineFormPage,
  field,
  FieldType,
  never,
  PageTypes,
  TranslationConfig
} from '@opencrvs/toolkit/events'
import {
  fullNameConfig,
  passportValidator
} from '@countryconfig/events/birth/validators'
import {
  birthRecordValue,
  createSelectOptions,
  enableUnlessProvidedByBirthRecord,
  protectedBirthRecordNotice
} from '@countryconfig/events/utils'
import {
  BIRTH_REGISTRATION_NUMBER_PATTERN,
  COUNTRY_CODE
} from '@countryconfig/country'

const IdType = {
  NATIONAL_ID: 'NATIONAL_ID',
  PASSPORT: 'PASSPORT',
  NONE: 'NONE'
} as const

const idTypeMessageDescriptors = {
  NATIONAL_ID: {
    defaultMessage: 'National ID',
    description: 'Option for form field: Form of ID',
    id: 'form.field.label.iDTypeNationalID'
  },
  PASSPORT: {
    defaultMessage: 'Passport',
    description: 'Option for form field: Form of ID',
    id: 'form.field.label.iDTypePassport'
  },
  NONE: {
    defaultMessage: 'No ID',
    description: 'Option for form field: Form of ID',
    id: 'form.field.label.iDTypeNone'
  }
} satisfies Record<keyof typeof IdType, TranslationConfig>

const idTypeOptions = createSelectOptions(IdType, idTypeMessageDescriptors)

// The National ID held on the birth record found by the BRN lookup, if any.
// Birth records usually carry no NID, so this is often empty even after a
// successful lookup.
const nidFromBirthRecord = birthRecordValue('subject.brnSearch', 'child.nid')

export { IdType as SubjectIdType }

export const subject = defineFormPage({
  id: 'subject',
  type: PageTypes.enum.FORM,
  title: {
    defaultMessage: "Event subject's details",
    description: 'Form section title for the event subject details',
    id: 'form.section.subject.title'
  },
  fields: [
    {
      id: 'subject.nationality',
      type: FieldType.COUNTRY,
      required: true,
      label: {
        defaultMessage: 'Nationality',
        description: 'This is the label for the field',
        id: 'event.name-change.action.declare.form.section.subject.field.nationality.label'
      },
      defaultValue: COUNTRY_CODE
    },
    {
      id: 'subject.brnSearch',
      type: FieldType.SEARCH,
      label: {
        defaultMessage: "Search subject's birth registration no.",
        description: 'Search BRN',
        id: 'form.field.label.subject.brnSearch'
      },
      configuration: {
        query: {
          type: 'and',
          clauses: [
            {
              'legalStatuses.REGISTERED.registrationNumber': {
                term: '{term}',
                type: 'exact'
              }
            },
            {
              eventType: 'birth'
            }
          ]
        },
        limit: 10,
        offset: 0,
        validation: {
          validator: defineConditional({
            type: 'string',
            pattern: BIRTH_REGISTRATION_NUMBER_PATTERN,
            description: 'Must be a birth registration number'
          }),
          message: {
            defaultMessage:
              'Must be a birth registration number such as BR-XS-0202-2026-000668',
            description: 'Error message for invalid value',
            id: 'form.field.error.subject.brnSearch.invalid'
          }
        },
        indicators: {
          ok: {
            defaultMessage: 'Birth record found',
            description: 'OK indicator text',
            id: 'form.field.indicator.subject.brnSearch.found'
          },
          clearModal: {
            title: {
              defaultMessage: 'Clear birth registration no.?',
              description: 'Title for the clear confirmation modal',
              id: 'form.field.clearModal.subject.brnSearch.title'
            },
            description: {
              defaultMessage:
                'This will remove the auto-populated details from the birth record.',
              description: 'Description for the clear confirmation modal',
              id: 'form.field.clearModal.subject.brnSearch.description'
            }
          }
        }
      },
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: field('subject.nationality').isEqualTo(COUNTRY_CODE)
        },
        {
          type: ConditionalType.DISPLAY_ON_REVIEW,
          conditional: never()
        }
      ],
      parent: [field('subject.nationality')]
    },
    protectedBirthRecordNotice('subject.brnSearch', 'subject.protectedNotice'),
    {
      id: 'subject.brn',
      type: FieldType.TEXT,
      parent: field('subject.brnSearch'),
      value: field('subject.brnSearch').getByPath(['data', 'input']),
      label: {
        defaultMessage: 'Birth registration number',
        description: 'Birth registration number of the subject',
        id: 'event.name-change.form.subject.brn.label'
      },
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: field('subject.nationality').isEqualTo(COUNTRY_CODE)
        },
        {
          type: ConditionalType.ENABLE,
          conditional: field('subject.brnSearch')
            .getByPath(['data', 'input'])
            .isFalsy()
        }
      ]
    },
    {
      id: 'subject.idType',
      type: FieldType.SELECT,
      required: true,
      label: {
        defaultMessage: 'Form of ID',
        description: 'This is the label for the field',
        id: 'event.name-change.action.declare.form.section.subject.field.idType.label'
      },
      options: idTypeOptions,
      parent: field('subject.nationality')
    },
    {
      id: 'subject.nid',
      type: FieldType.ID,
      required: true,
      label: {
        defaultMessage: 'National ID no.',
        description: 'This is the label for the field',
        id: 'event.name-change.action.declare.form.section.subject.field.nid.label'
      },
      // Pre-filled from the birth record when it has an NID. Only locked when
      // the lookup actually provided one - otherwise the field must stay
      // editable, or the required NID could never be entered and Register
      // stays disabled (opencrvs-core#14449, #14450).
      value: nidFromBirthRecord,
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: field('subject.idType').isEqualTo(IdType.NATIONAL_ID)
        },
        enableUnlessProvidedByBirthRecord('subject.brnSearch', 'child.nid')
      ],
      parent: [field('subject.idType'), field('subject.brnSearch')]
    },
    {
      id: 'subject.passport',
      type: FieldType.TEXT,
      required: true,
      label: {
        defaultMessage: 'Passport no.',
        description: 'This is the label for the field',
        id: 'event.name-change.action.declare.form.section.subject.field.passport.label'
      },
      validation: [passportValidator('subject.passport')],
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: field('subject.idType').isEqualTo(IdType.PASSPORT)
        }
      ],
      parent: field('subject.idType')
    },
    {
      id: 'subject.nameAtBirth',
      type: FieldType.NAME,
      required: true,
      configuration: fullNameConfig,
      hideLabel: true,
      label: {
        defaultMessage: "Subject's name at birth",
        description: 'This is the label for the field',
        id: 'event.name-change.action.declare.form.section.subject.field.nameAtBirth.label'
      },
      parent: field('subject.brnSearch'),
      value: birthRecordValue('subject.brnSearch', 'child.name'),
      conditionals: [
        enableUnlessProvidedByBirthRecord('subject.brnSearch', 'child.name')
      ]
    },
    {
      id: 'subject.dob',
      type: FieldType.DATE,
      required: true,
      label: {
        defaultMessage: 'Date of birth',
        description: 'This is the label for the field',
        id: 'event.name-change.action.declare.form.section.subject.field.dob.label'
      },
      validation: [
        {
          message: {
            defaultMessage: 'Must be a valid Birthdate',
            description: 'This is the error message for invalid date',
            id: 'event.name-change.action.declare.form.section.subject.field.dob.error'
          },
          validator: field('subject.dob').isBefore().now()
        }
      ],
      parent: field('subject.brnSearch'),
      value: birthRecordValue('subject.brnSearch', 'child.dob'),
      conditionals: [
        enableUnlessProvidedByBirthRecord('subject.brnSearch', 'child.dob')
      ]
    }
  ]
})
