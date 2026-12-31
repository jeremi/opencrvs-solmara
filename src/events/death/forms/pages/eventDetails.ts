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
  event,
  ActionType,
  AddressType,
  and,
  ConditionalType,
  defineFormPage,
  field,
  FieldType,
  not,
  or,
  PageTypes,
  SelectOption,
  TranslationConfig,
  user
} from '@opencrvs/toolkit/events'
import {
  defaultStreetAddressConfiguration,
  getNestedFieldValidators,
  DEATH_REGISTRATION_TARGET_DAYS,
  createSelectOptions
} from '@countryconfig/events/utils'
import { COUNTRY_CODE } from '@countryconfig/country'

const MannerDeathType = {
  MANNER_NATURAL: 'MANNER_NATURAL',
  MANNER_ACCIDENT: 'MANNER_ACCIDENT',
  MANNER_SUICIDE: 'MANNER_SUICIDE',
  MANNER_HOMICIDE: 'MANNER_HOMICIDE',
  MANNER_UNDETERMINED: 'MANNER_UNDETERMINED'
} as const

const mannerDeathMessageDescriptors = {
  MANNER_NATURAL: {
    defaultMessage: 'Natural causes',
    description: 'Option for form field: Manner of death',
    id: 'form.field.label.mannerOfDeathNatural'
  },
  MANNER_ACCIDENT: {
    defaultMessage: 'Accident',
    description: 'Option for form field: Manner of death',
    id: 'form.field.label.mannerOfDeathAccident'
  },
  MANNER_SUICIDE: {
    defaultMessage: 'Suicide',
    description: 'Option for form field: Manner of death',
    id: 'form.field.label.mannerOfDeathSuicide'
  },
  MANNER_HOMICIDE: {
    defaultMessage: 'Homicide',
    description: 'Option for form field: Manner of death',
    id: 'form.field.label.mannerOfDeathHomicide'
  },
  MANNER_UNDETERMINED: {
    defaultMessage: 'Manner undetermined',
    description: 'Option for form field: Manner of death',
    id: 'form.field.label.mannerOfDeathUndetermined'
  }
} satisfies Record<keyof typeof MannerDeathType, TranslationConfig>

const mannerDeathTypeOptions = createSelectOptions(
  MannerDeathType,
  mannerDeathMessageDescriptors
)

export const PlaceOfDeath = {
  HEALTH_FACILITY: 'HEALTH_FACILITY',
  RESIDENTIAL_ADDRESS: 'RESIDENTIAL_ADDRESS',
  OTHER: 'OTHER'
} as const

const placeOfDeathMessageDescriptors = {
  HEALTH_FACILITY: {
    defaultMessage: 'Health Institution',
    description: 'Select item for Health Institution',
    id: 'form.field.label.healthInstitution'
  },
  RESIDENTIAL_ADDRESS: {
    defaultMessage: "Deceased's usual place of residence",
    description:
      'Option for place of occurrence of death same as deceased primary address',
    id: 'form.field.label.placeOfDeathSameAsPrimary'
  },
  OTHER: {
    defaultMessage: 'Other',
    description: 'Select item for Other location',
    id: 'form.field.label.otherInstitution'
  }
} satisfies Record<keyof typeof PlaceOfDeath, TranslationConfig>

const placeOfDeathOptions = [
  {
    value: PlaceOfDeath.HEALTH_FACILITY,
    label: placeOfDeathMessageDescriptors.HEALTH_FACILITY,
    conditionals: [
      {
        type: ConditionalType.SHOW,
        conditional: and(
          not(user.hasRole('EMBASSY_OFFICIAL')),
          not(user.hasRole('COMMUNITY_LEADER'))
        )
      }
    ]
  },
  {
    value: PlaceOfDeath.RESIDENTIAL_ADDRESS,
    label: placeOfDeathMessageDescriptors.RESIDENTIAL_ADDRESS,
    conditionals: [
      {
        type: ConditionalType.SHOW,
        conditional: not(user.hasRole('HOSPITAL_CLERK'))
      }
    ]
  },
  {
    value: PlaceOfDeath.OTHER,
    label: placeOfDeathMessageDescriptors.OTHER,
    conditionals: [
      {
        type: ConditionalType.SHOW,
        conditional: not(user.hasRole('HOSPITAL_CLERK'))
      }
    ]
  }
] satisfies SelectOption[]

export const eventDetails = defineFormPage({
  id: 'eventDetails',
  type: PageTypes.enum.FORM,
  title: {
    defaultMessage: 'Event details',
    description: 'Form section title for event details',
    id: 'form.death.eventDetails.title'
  },
  fields: [
    {
      id: 'eventDetails.date',
      type: FieldType.DATE,
      required: true,
      secured: true,
      analytics: true,
      validation: [
        {
          message: {
            defaultMessage: 'Must be a valid date',
            description: 'This is the error message for invalid date',
            id: 'event.death.action.declare.form.section.event.field.date.error'
          },
          validator: field('eventDetails.date').isBefore().now()
        },
        {
          message: {
            defaultMessage:
              "Date of death must be after the deceased's birth date",
            description:
              'This is the error message for date of death before date of birth',
            id: 'event.death.action.declare.form.section.event.field.date.error.beforeBirth'
          },
          validator: or(
            field('eventDetails.date').isAfter().date(field('deceased.dob')),
            field('deceased.dobUnknown').isEqualTo(true)
          )
        }
      ],
      label: {
        defaultMessage: 'Date of death',
        description: 'This is the label for the field',
        id: 'event.death.action.declare.form.section.event.field.date.label'
      }
    },
    {
      // Optional: section 12(2) gives an outlying place until the next visit.
      id: 'eventDetails.reasonForLateRegistration',
      type: FieldType.TEXT,
      required: false,
      label: {
        defaultMessage: 'Reason for late registration',
        description: 'This is the label for the field',
        id: 'event.death.action.declare.form.section.event.field.reason.label'
      },
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: field('eventDetails.date')
            .isBefore()
            .days(DEATH_REGISTRATION_TARGET_DAYS)
            .beforeAction(event.firstAction(ActionType.DECLARE))
        }
      ]
    },
    {
      id: 'eventDetails.placeOfDeath',
      type: FieldType.SELECT,
      required: true,
      secured: true,
      analytics: true,
      label: {
        defaultMessage: 'Place of death',
        description: 'This is the label for the field',
        id: 'event.death.action.declare.form.section.deceased.field.placeOfDeath.label'
      },
      options: placeOfDeathOptions
    },
    {
      id: 'eventDetails.deathLocation',
      type: FieldType.LOCATION,
      required: true,
      secured: true,
      analytics: true,
      label: {
        defaultMessage: 'Health Institution',
        description: 'This is the label for the field',
        id: 'event.death.action.declare.form.section.deceased.field.deathLocation.label'
      },
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: field('eventDetails.placeOfDeath').isEqualTo(
            PlaceOfDeath.HEALTH_FACILITY
          )
        }
      ],
      configuration: {
        locationTypes: ['HEALTH_FACILITY'],
        allowedLocations: user.jurisdiction(
          user.scope('record.create').attribute('placeOfEvent')
        )
      }
    },
    {
      id: 'eventDetails.deathLocationResidential',
      type: FieldType.ADDRESS,
      required: true,
      hideLabel: true,
      secured: true,
      analytics: true,
      label: {
        defaultMessage: 'Death location address',
        description: 'This is the label for the field',
        id: 'event.death.action.declare.form.section.deceased.field.deathLocationResidential.label'
      },
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: field('eventDetails.placeOfDeath').isEqualTo(
            PlaceOfDeath.RESIDENTIAL_ADDRESS
          )
        }
      ],
      validation: [
        {
          message: {
            defaultMessage: 'Invalid input',
            description: 'Error message when generic field is invalid',
            id: 'error.invalidInput'
          },
          validator: field(
            'eventDetails.deathLocationResidential'
          ).isValidAdministrativeLeafLevel()
        },
        ...getNestedFieldValidators(
          'eventDetails.deathLocationResidential',
          defaultStreetAddressConfiguration
        )
      ],
      defaultValue: {
        country: COUNTRY_CODE,
        addressType: AddressType.DOMESTIC,
        administrativeArea: user('administrativeAreaId')
      },
      configuration: {
        streetAddressForm: defaultStreetAddressConfiguration,
        allowedLocations: user.jurisdiction(
          user.scope('record.create').attribute('placeOfEvent')
        )
      }
    },
    {
      id: 'eventDetails.deathLocationOther',
      type: FieldType.ADDRESS,
      required: true,
      hideLabel: true,
      secured: true,
      analytics: true,
      label: {
        defaultMessage: 'Death location address',
        description: 'This is the label for the field',
        id: 'event.death.action.declare.form.section.deceased.field.deathLocationOther.label'
      },
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: field('eventDetails.placeOfDeath').isEqualTo(
            PlaceOfDeath.OTHER
          )
        }
      ],
      validation: [
        {
          message: {
            defaultMessage: 'Invalid input',
            description: 'Error message when generic field is invalid',
            id: 'error.invalidInput'
          },
          validator: field(
            'eventDetails.deathLocationOther'
          ).isValidAdministrativeLeafLevel()
        },
        ...getNestedFieldValidators(
          'eventDetails.deathLocationOther',
          defaultStreetAddressConfiguration
        )
      ],
      defaultValue: {
        country: COUNTRY_CODE,
        addressType: AddressType.DOMESTIC,
        administrativeArea: user('administrativeAreaId')
      },
      configuration: {
        streetAddressForm: defaultStreetAddressConfiguration,
        allowedLocations: user.jurisdiction(
          user.scope('record.create').attribute('placeOfEvent')
        )
      }
    },
    {
      id: 'eventDetails.deathLocationId',
      type: FieldType.ALPHA_HIDDEN,
      required: false,
      label: {
        defaultMessage: 'Health Institution',
        description: 'This is the label for the field',
        id: 'event.birth.action.declare.form.section.child.field.birthLocation.label'
      },
      parent: [
        field('eventDetails.placeOfDeath'),
        field('eventDetails.deathLocation'),
        field('eventDetails.deathLocationOther'),
        field('eventDetails.deathLocationResidential')
      ],
      value: [
        field('eventDetails.deathLocation'),
        field('eventDetails.deathLocationOther').get('administrativeArea'),
        field('eventDetails.deathLocationResidential').get('administrativeArea')
      ]
    },
    {
      id: 'eventDetails.mannerOfDeath',
      type: FieldType.SELECT,
      required: false,
      analytics: true,
      label: {
        defaultMessage: 'Manner of death',
        description: 'This is the label for the field',
        id: 'event.death.action.declare.form.section.event.field.manner.label'
      },
      options: mannerDeathTypeOptions
    },
    {
      id: 'eventDetails.causeOfDeathEstablished',
      type: FieldType.CHECKBOX,
      label: {
        defaultMessage: 'Cause of death has been established',
        description: 'This is the label for the field',
        id: 'event.death.action.declare.form.section.event.field.causeOfDeath.label'
      }
    }
  ]
})
