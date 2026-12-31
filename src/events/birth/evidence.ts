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
  ActionType,
  and,
  event,
  field,
  not,
  or
} from '@opencrvs/toolkit/events'
import { COUNTRY_CODE } from '@countryconfig/country'
import { BIRTH_LATE_REGISTRATION_TARGET_DAYS } from '@countryconfig/events/utils'
import { PlaceOfBirth } from './place-of-birth'

/**
 * Civil Registration and Identity Act 2019, section 9(2): a birth declared
 * more than one year after it occurred needs two independent proofs and the
 * approval of the Provincial Registrar. The time runs to the first
 * declaration, or to today while there is none.
 */
export const declaredMoreThanAYearLate = field('child.dob')
  .isBefore()
  .days(BIRTH_LATE_REGISTRATION_TARGET_DAYS)
  .beforeAction(event.firstAction(ActionType.DECLARE))

/**
 * Section 8(2): without medical evidence the registrar must hear two
 * witnesses. A health facility sends its own notice (section 6), and the rule
 * does not apply to a birth abroad (section 11(4)).
 */
export const witnessesNeeded = and(
  field('documents.proofOfBirth').isFalsy(),
  or(
    field('child.placeOfBirth').isEqualTo(PlaceOfBirth.PRIVATE_HOME),
    and(
      field('child.placeOfBirth').isEqualTo(PlaceOfBirth.OTHER),
      field('child.birthLocation.other').get('country').isEqualTo(COUNTRY_CODE)
    )
  )
)

export const evidenceOfBirthMissing = and(
  witnessesNeeded,
  not(
    and(
      not(field('documents.firstWitness').isFalsy()),
      not(field('documents.secondWitness').isFalsy())
    )
  )
)
