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
  aggregateActionDeclarations,
  EventDocument,
  getCompleteActionAnnotation,
  getCompleteActionDeclaration,
  getPendingAction
} from '@opencrvs/toolkit/events'
import { isEqual } from 'lodash'

/**
 * Civil Registration and Identity Act 2019, section 28(10): the day of a birth
 * or death, a parent, and the identity of the person who was born or died.
 */
export const needsProvincialRegistrar = [
  ...['child', 'deceased', 'mother', 'father'].flatMap((person) =>
    ['name', 'dob', 'nid', 'passport'].map((field) => `${person}.${field}`)
  ),
  'child.gender',
  'deceased.gender',
  'mother.detailsNotAvailable',
  'father.detailsNotAvailable',
  'deceased.brn',
  'eventDetails.date'
].filter((field) => field !== 'child.passport')

/** Section 28(12): the registrar says which document shows the mistake. */
const isShownByDocument = (annotation: Record<string, unknown> = {}) =>
  annotation['reason.option'] === 'CLERICAL_ERROR' &&
  String(annotation['reason.document'] ?? '').trim() !== ''

/**
 * Whether the person approving a correction may do so alone. If not, OpenCRVS
 * keeps the request waiting for a Provincial Registrar who did not make it.
 */
export function mayApproveCorrection(event: EventDocument) {
  const approval = getPendingAction(event.actions)
  if (approval.type !== ActionType.APPROVE_CORRECTION) return false

  const request = event.actions.find(({ id }) => id === approval.requestId)
  if (request?.type !== ActionType.REQUEST_CORRECTION) return false
  if (request.status !== 'Accepted') return false

  const current = aggregateActionDeclarations(event) as Record<string, unknown>
  const proposed: Record<string, unknown> = getCompleteActionDeclaration(
    {},
    event,
    request
  )
  const annotation = getCompleteActionAnnotation(event, request)
  const isProtected = needsProvincialRegistrar.some(
    (field) => field in proposed && !isEqual(proposed[field], current[field])
  )
  if (!isProtected || isShownByDocument(annotation)) return true

  return (
    approval.createdByRole === 'PROVINCIAL_REGISTRAR' &&
    approval.createdBy !== request.createdBy
  )
}
