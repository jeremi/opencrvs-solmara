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
  field,
  FieldType,
  not,
  or
} from '@opencrvs/toolkit/events'

/** Civil Registration and Identity Act 2019, section 28(12). */
export const correctionDocument = {
  id: 'reason.document',
  type: FieldType.TEXT,
  required: true,
  label: {
    defaultMessage: 'Which document that you already hold shows the mistake?',
    description: 'Label for the document that shows a copying mistake',
    id: 'correction.reason.document.label'
  },
  conditionals: [
    {
      type: ConditionalType.SHOW,
      conditional: field('reason.option').isEqualTo('CLERICAL_ERROR')
    }
  ]
}

/** Section 28(10)(b): the Provincial Registrar sees the answer. */
export const othersHeard = {
  id: 'reason.heard',
  type: FieldType.SELECT,
  required: true,
  label: {
    defaultMessage:
      'Have the other people named in the entry been able to respond?',
    description: 'Label for whether the others named in the entry were heard',
    id: 'correction.reason.heard.label'
  },
  helperText: {
    defaultMessage:
      'A change to a date, a parent or a person’s identity needs this, and then goes to a Provincial Registrar for approval.',
    description: 'Explains which corrections a second person must approve',
    id: 'correction.reason.heard.helperText'
  },
  options: [
    {
      value: 'YES',
      label: {
        defaultMessage: 'Yes',
        description: 'The others named in the entry could respond',
        id: 'correction.reason.heard.yes'
      }
    },
    {
      value: 'NOT_FOUND',
      label: {
        defaultMessage: 'Someone could not be found',
        description: 'Someone named in the entry could not be found',
        id: 'correction.reason.heard.notFound'
      }
    },
    {
      value: 'NOT_NEEDED',
      label: {
        defaultMessage: 'Not needed for this change',
        description: 'The correction does not need others to be heard',
        id: 'correction.reason.heard.notNeeded'
      }
    }
  ],
  conditionals: [
    {
      type: ConditionalType.SHOW,
      conditional: not(
        or(
          field('reason.option').isEqualTo('CLERICAL_ERROR'),
          field('reason.option').isFalsy()
        )
      )
    }
  ]
}
