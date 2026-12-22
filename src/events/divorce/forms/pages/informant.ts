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
  defineFormPage,
  FieldType,
  never,
  or,
  TranslationConfig,
  field,
  user
} from '@opencrvs/toolkit/events'
import { not } from '@opencrvs/toolkit/conditionals'
import { createSelectOptions, emptyMessage } from '@countryconfig/events/utils'
import { PHONE_NUMBER_PATTERN } from '@countryconfig/country'

export const InformantType = {
  HUSBAND: 'HUSBAND',
  WIFE: 'WIFE'
} as const
export type InformantTypeKey = keyof typeof InformantType

const informantMessageDescriptors = {
  HUSBAND: {
    defaultMessage: 'Husband',
    description: 'Label for option Husband',
    id: 'form.field.label.informantRelation.husband'
  },
  WIFE: {
    defaultMessage: 'Wife',
    description: 'Label for option Wife',
    id: 'form.field.label.informantRelation.wife'
  }
} satisfies Record<keyof typeof InformantType, TranslationConfig>

const divorceInformantTypeOptions = createSelectOptions(
  InformantType,
  informantMessageDescriptors
)

export const idReaderHelperText = {
  id: 'event.divorce.id-reader.helper-text',
  defaultMessage: "Authentication isn't required to register.",
  description: 'Helper text'
}

export const informant = defineFormPage({
  id: 'informant',
  title: {
    defaultMessage: "Informant's details",
    description: 'Form section title for informants details',
    id: 'form.section.informant.title'
  },
  fields: [
    {
      id: 'informant.relation',
      type: FieldType.SELECT,
      analytics: true,
      required: true,
      label: {
        defaultMessage: 'Informant type',
        description: 'This is the label for the field',
        id: 'event.divorce.action.declare.form.section.informant.field.relation.label'
      },
      options: divorceInformantTypeOptions,
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: not(user.hasRole('HOSPITAL_CLERK'))
        }
      ]
    },
    {
      id: 'informant.contactPoint.divider',
      type: FieldType.DIVIDER,
      label: emptyMessage
    },
    {
      id: 'informant.contactPointHelper',
      type: FieldType.HEADING,
      label: {
        defaultMessage: 'Point of contact',
        description: 'This is the label for the field',
        id: 'event.divorce.action.declare.form.section.informant.field.contactPointHelper.label'
      },
      configuration: {
        styles: { fontVariant: 'h3' }
      },
      conditionals: [
        {
          type: ConditionalType.DISPLAY_ON_REVIEW,
          conditional: never()
        }
      ]
    },
    {
      id: 'informant.phoneNo',
      type: FieldType.PHONE,
      required: false,
      secured: true,
      label: {
        defaultMessage: 'Phone number',
        description: 'This is the label for the field',
        id: 'event.divorce.action.declare.form.section.informant.field.phoneNo.label'
      },
      validation: [
        {
          message: {
            defaultMessage: 'Must be a mobile number such as +28672041836',
            description:
              'The error message that appears when a phone number is not a Solmara mobile number',
            id: 'event.divorce.action.declare.form.section.informant.field.phoneNo.error'
          },
          validator: or(
            field('informant.phoneNo').matches(PHONE_NUMBER_PATTERN),
            field('informant.phoneNo').isFalsy()
          )
        }
      ]
    },
    {
      id: 'informant.email',
      type: FieldType.EMAIL,
      required: true,
      secured: true,
      label: {
        defaultMessage: 'Email',
        description: 'This is the label for the field',
        id: 'event.divorce.action.declare.form.section.informant.field.email.label'
      },
      configuration: {
        maxLength: 255
      }
    }
  ]
})
