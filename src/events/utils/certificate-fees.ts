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
  ConditionalType,
  FieldType,
  JSONSchema,
  TranslationConfig,
  event,
  not
} from '@opencrvs/toolkit/events'

/**
 * Civil Registration and Identity Act 2019, section 14: the first certificate
 * of each entry is free of charge and a further one costs 50 stelo. How late
 * the birth or death was declared makes no difference (section 9(4)).
 */
export const FURTHER_CERTIFICATE_FEE = 50

export const certificateAlreadyPrinted = event
  .hasAction(ActionType.PRINT_CERTIFICATE)
  .minCount(1)

const payment = (
  id: string,
  conditional: JSONSchema,
  service: TranslationConfig,
  fee: string | TranslationConfig
) => ({
  id: `collector.collect.payment.data.${id}`,
  type: FieldType.DATA,
  label: {
    defaultMessage: 'Payment details',
    description: 'Title for the data section',
    id: 'certificates.payment.label'
  },
  conditionals: [{ type: ConditionalType.SHOW, conditional }],
  configuration: {
    data: [
      {
        id: 'service',
        label: {
          defaultMessage: 'Service',
          description: 'Title for the data entry',
          id: 'certificates.payment.service.label'
        },
        value: service
      },
      {
        id: 'fee',
        label: {
          defaultMessage: 'Fee',
          description: 'Title for the data entry',
          id: 'certificates.payment.fee.label'
        },
        value: fee
      }
    ]
  }
})

export const certificatePaymentFields = [
  payment(
    'firstCertificate',
    not(certificateAlreadyPrinted),
    {
      defaultMessage: 'First certificate',
      description: 'Service shown for the first certificate of an entry',
      id: 'certificates.payment.service.first'
    },
    {
      defaultMessage: 'Free',
      description: 'Fee shown for the first certificate of an entry',
      id: 'certificates.payment.fee.free'
    }
  ),
  payment(
    'furtherCertificate',
    certificateAlreadyPrinted,
    {
      defaultMessage: 'Further certificate',
      description: 'Service shown for each certificate after the first',
      id: 'certificates.payment.service.further'
    },
    `St ${FURTHER_CERTIFICATE_FEE}`
  )
]
