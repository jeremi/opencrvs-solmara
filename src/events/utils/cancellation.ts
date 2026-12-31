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
import { FieldType } from '@opencrvs/toolkit/events'

/**
 * Civil Registration and Identity Act 2019, section 28(4): the Registrar
 * General may cancel an entry only on one of these two grounds.
 */
export const cancellationGround = {
  id: 'ground',
  type: FieldType.SELECT,
  required: true,
  label: {
    defaultMessage: 'Ground',
    description: 'Label for the legal ground for cancelling a registration',
    id: 'cancellation.ground.label'
  },
  options: [
    {
      value: 'DID_NOT_TAKE_PLACE',
      label: {
        defaultMessage: 'The birth or death did not take place',
        description: 'Ground for cancelling a registration',
        id: 'cancellation.ground.didNotTakePlace'
      }
    },
    {
      value: 'ALREADY_REGISTERED',
      label: {
        defaultMessage: 'It was already registered',
        description: 'Ground for cancelling a registration',
        id: 'cancellation.ground.alreadyRegistered'
      }
    }
  ]
}
