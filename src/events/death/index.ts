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
  defineConfig,
  field,
  or,
  user,
  and,
  status,
  not,
  flag,
  InherentFlags
} from '@opencrvs/toolkit/events'
import {
  DEATH_DECLARATION_REVIEW,
  DEATH_DECLARATION_FORM
} from './forms/declaration'

import { DEATH_CERTIFICATE_COLLECTOR_FORM } from './forms/printForm'
import { advancedSearchDeath } from './advancedSearch'
import { PlaceOfDeath } from './forms/pages/eventDetails'
import { DEATH_CORRECTION_FORM } from './forms/correctionForm'
import { dedupConfig } from './dedupConfig'
import { Event, nameOrPlaceholder } from '@countryconfig/events/utils'
import { cancellationGround } from '@countryconfig/events/utils/cancellation'

export const deathEvent = defineConfig({
  id: Event.Death,
  label: {
    defaultMessage: 'Death',
    description: 'This is what this event is referred as in the system',
    id: 'event.death.label'
  },
  dateOfEvent: field('eventDetails.date'),
  placeOfEvent: field('eventDetails.deathLocationId'),
  title: {
    defaultMessage: `${nameOrPlaceholder('deceased.name')}`,
    description: 'This is the title of the summary',
    id: 'event.death.title'
  },
  fallbackTitle: {
    id: 'event.death.fallbackTitle',
    defaultMessage: 'No name provided',
    description:
      'This is a fallback title if actual title resolves to empty string'
  },
  summary: {
    fields: [
      {
        fieldId: 'eventDetails.date',
        emptyValueMessage: {
          defaultMessage: 'No date of death',
          description:
            'This is shown when there is no date of death information',
          id: 'event.death.summary.eventDetails.date.empty'
        }
      },
      {
        fieldId: 'eventDetails.placeOfDeath',
        emptyValueMessage: {
          defaultMessage: 'No place of death',
          description:
            'This is shown when there is no place of death information',
          id: 'event.death.summary.eventDetails.placeOfDeath.empty'
        },
        label: {
          defaultMessage: 'Place of death',
          description: 'Label for place of death',
          id: 'event.death.summary.eventDetails.placeOfDeath.label'
        },
        conditionals: [
          {
            type: ConditionalType.SHOW,
            conditional: field('eventDetails.placeOfDeath').isFalsy()
          }
        ]
      },
      {
        fieldId: 'eventDetails.deathLocation',
        emptyValueMessage: {
          defaultMessage: 'No place of death',
          description:
            'This is shown when there is no death location information',
          id: 'event.death.summary.eventDetails.deathLocation.empty'
        },
        label: {
          defaultMessage: 'Place of death',
          description: 'Label for place of death',
          id: 'event.death.summary.eventDetails.deathLocation.label'
        },
        conditionals: [
          {
            type: ConditionalType.SHOW,
            conditional: field('eventDetails.placeOfDeath').isEqualTo(
              PlaceOfDeath.HEALTH_FACILITY
            )
          }
        ]
      },
      {
        fieldId: 'eventDetails.deathLocationResidential',
        emptyValueMessage: {
          defaultMessage: 'No place of death',
          description:
            'This is shown when there is no death location information',
          id: 'event.death.summary.eventDetails.placeOfDeath.empty'
        },
        label: {
          defaultMessage: 'Place of death',
          description: 'Label for place of death',
          id: 'event.death.summary.eventDetails.placeOfDeath.label'
        },
        conditionals: [
          {
            type: ConditionalType.SHOW,
            conditional: field('eventDetails.placeOfDeath').isEqualTo(
              PlaceOfDeath.RESIDENTIAL_ADDRESS
            )
          }
        ]
      },
      {
        fieldId: 'eventDetails.deathLocationOther',
        emptyValueMessage: {
          defaultMessage: 'No place of death',
          description:
            'This is shown when there is no death location information',
          id: 'event.death.summary.eventDetails.placeOfDeath.empty'
        },
        label: {
          defaultMessage: 'Place of death',
          description: 'Label for place of death',
          id: 'event.death.summary.eventDetails.placeOfDeath.label'
        },
        conditionals: [
          {
            type: ConditionalType.SHOW,
            conditional: field('eventDetails.placeOfDeath').isEqualTo(
              PlaceOfDeath.OTHER
            )
          }
        ]
      },
      {
        id: 'informant.contact',
        emptyValueMessage: {
          defaultMessage: 'No contact details provided',
          description: 'This is shown when there is no informant information',
          id: 'event.death.summary.informant.contact.empty'
        },
        label: {
          defaultMessage: 'Contact',
          description: 'This is the label for the informant information',
          id: 'event.death.summary.informant.contact.label'
        },
        value: {
          defaultMessage: '{informant.phoneNo} {informant.email}',
          description: 'This is the contact value of the informant',
          id: 'event.death.summary.informant.contact.value'
        }
      }
    ]
  },
  flags: [
    {
      id: 'validated',
      label: {
        id: 'event.birth.flag.validated',
        defaultMessage: 'Validated',
        description: 'Flag label for validated'
      },
      requiresAction: true
    },
    {
      id: 'pending-first-certificate-issuance',
      label: {
        id: 'event.birth.flag.pending-first-certificate-issuance',
        defaultMessage: 'Pending first certificate issuance',
        description: 'Flag label for first certificate issuance'
      },
      requiresAction: true
    },
    {
      id: 'attestation-required',
      label: {
        id: 'event.death.flag.attestation-required',
        defaultMessage: 'Attestation required',
        description: 'Flag label for attestation required'
      },
      requiresAction: true
    },
    {
      id: 'revoked',
      label: {
        id: 'event.birth.flag.revoked',
        defaultMessage: 'Revoked',
        description: 'Flag label for revoked'
      },
      requiresAction: true
    }
  ],
  actionOrder: [
    ActionType.ASSIGN,
    ActionType.REGISTER,
    ActionType.DECLARE,
    ActionType.EDIT,
    'ATTEST',
    'VALIDATE_DECLARATION',
    ActionType.MARK_AS_DUPLICATE,
    ActionType.REJECT,
    ActionType.ARCHIVE,
    ActionType.DELETE,
    ActionType.PRINT_CERTIFICATE,
    ActionType.REQUEST_CORRECTION,
    'REVOKE_REGISTRATION',
    'REINSTATE_REVOKE_REGISTRATION',
    ActionType.UNASSIGN
  ],
  actions: [
    {
      type: ActionType.READ,
      label: {
        defaultMessage: 'Read',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.death.action.Read.label'
      },
      review: DEATH_DECLARATION_REVIEW
    },
    {
      type: ActionType.DECLARE,
      label: {
        defaultMessage: 'Declare',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.death.action.declare.label'
      },
      declaration: DEATH_DECLARATION_FORM,
      review: DEATH_DECLARATION_REVIEW,
      deduplication: {
        id: 'death-deduplication',
        label: {
          defaultMessage: 'Detect duplicate',
          description:
            'This is shown as the action name anywhere the user can trigger the action from',
          id: 'event.death.action.detect-duplicate.label'
        },
        query: dedupConfig
      },
      flags: [
        {
          id: 'validated',
          operation: 'add',
          conditional: or(
            user.hasRole('REGISTRATION_AGENT'),
            user.hasRole('LOCAL_REGISTRAR'),
            user.hasRole('EMBASSY_OFFICIAL')
          )
        },
        {
          id: 'attestation-required',
          operation: 'add',
          conditional: user.hasRole('HOSPITAL_CLERK')
        }
      ],
      dialogCopy: {
        id: 'event.death.action.declare.declare.copy',
        defaultMessage:
          'You are about to formally declare this death event. Once declared, the record will enter the verification and approval process.',
        description: 'Confirmation text for the declare action'
      }
    },
    {
      type: ActionType.EDIT,
      label: {
        defaultMessage: 'Edit',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'actions.edit'
      },
      flags: [{ id: 'validated', operation: 'remove' }],
      conditionals: [
        {
          type: ConditionalType.ENABLE,
          conditional: not(flag('attestation-required'))
        }
      ],
      dialogCopy: {
        notify: {
          id: 'event.death.action.edit.notify.copy',
          defaultMessage:
            'Are you sure you want to notify this event with these edits?',
          description: 'Confirmation text for the notify with edits action'
        },
        declare: {
          id: 'event.death.action.edit.declare.copy',
          defaultMessage:
            'Are you sure you want to edit this declaration? By confirming you are redeclaring this event and override past changes.',
          description: 'Confirmation text for the declare with edits action'
        },
        register: {
          id: 'event.death.action.edit.register.copy',
          defaultMessage:
            'You are about to register this death event with your edits. Please ensure all details are correct before proceeding.<br></br><br></br><strong>WARNING!</strong>: By continuing, you confirm that you have reviewed the record alongside supporting documentation. The record will proceed to be <strong>legally registered</strong> via the outbox. Further amends after registration can only be made via a legal correction process.',
          description: 'Confirmation text for the register with edits action'
        }
      }
    },
    {
      type: ActionType.CUSTOM,
      customActionType: 'ATTEST',
      icon: 'Stamp',
      label: {
        defaultMessage: 'Attest',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.death.custom.action.attest.label'
      },
      dialogCopy: {
        defaultMessage:
          'Attesting this declaration confirms it has been reviewed and clears the attestation requirement.',
        description: 'Supporting copy for the Attest action',
        id: 'event.death.custom.action.attest.supportingCopy'
      },
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: flag('attestation-required')
        }
      ],
      flags: [{ id: 'attestation-required', operation: 'remove' }],
      form: [
        {
          id: 'comments',
          type: 'TEXTAREA',
          label: {
            defaultMessage: 'Comments',
            description:
              'This is the label for the comments field for the attest action',
            id: 'event.death.custom.action.attest.field.comments.label'
          }
        }
      ],
      auditHistoryLabel: {
        defaultMessage: 'Attested',
        description: 'Audit history label for the attest action',
        id: 'event.death.custom.action.attest.audit-history-label'
      }
    },
    {
      type: ActionType.CUSTOM,
      customActionType: 'VALIDATE_DECLARATION',
      icon: 'Stamp',
      label: {
        defaultMessage: 'Validate',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.death.custom.action.validate-declaration.label'
      },
      dialogCopy: {
        defaultMessage:
          'Approving this declaration confirms it as legally accepted and eligible for registration.',
        description:
          'This is the supporting copy for the Validate declaration -action',
        id: 'event.death.custom.action.validate-declaration.supportingCopy'
      },
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: and(status('DECLARED'), not(flag('validated')))
        },
        {
          type: ConditionalType.ENABLE,
          conditional: and(
            not(flag(InherentFlags.POTENTIAL_DUPLICATE)),
            not(flag('attestation-required'))
          )
        }
      ],
      flags: [
        { id: 'validated', operation: 'add' },
        { id: InherentFlags.REJECTED, operation: 'remove' }
      ],
      form: [
        {
          id: 'comments',
          type: 'TEXTAREA',
          label: {
            defaultMessage: 'Comments',
            description:
              'This is the label for the comments field for the validate declaration action',
            id: 'event.death.custom.action.validate-declaration.field.comments.label'
          }
        }
      ],
      auditHistoryLabel: {
        defaultMessage: 'Validated',
        description:
          'The label to show in audit history for the validate action',
        id: 'event.death.custom.action.validate-declaration.audit-history-label'
      }
    },
    {
      type: ActionType.REJECT,
      label: {
        defaultMessage: 'Reject',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.death.action.reject.label'
      },
      dialogCopy: {
        id: 'rejectModal.description',
        defaultMessage:
          'Rejecting this declaration will return it to the submitter for updates. Please ensure a valid reason for rejection has been recorded.',
        description: 'The description for reject modal'
      },
      flags: [{ id: 'validated', operation: 'remove' }]
    },
    {
      type: ActionType.REGISTER,
      label: {
        defaultMessage: 'Register',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.death.action.register.label'
      },
      dialogCopy: {
        id: 'event.death.action.register.supportingCopy',
        description: 'Confirmation text for the register action',
        defaultMessage:
          "Registering this death event will create an official civil registration record. Please ensure all details are correct before proceeding.<br></br><br></br><strong>WARNING!</strong>: By clicking 'Register', you confirm that you have reviewed the record alongside supporting documentation in the Record tab. The record will proceed to be <strong>legally registered</strong> via the outbox. Further amends after registration can only be made via a legal correction process."
      },
      flags: [
        { id: 'validated', operation: 'remove' },
        { id: 'pending-first-certificate-issuance', operation: 'add' }
      ],
      conditionals: [
        {
          type: ConditionalType.ENABLE,
          conditional: flag('validated')
        }
      ],
      deduplication: {
        id: 'death-deduplication',
        label: {
          defaultMessage: 'Detect duplicate',
          description:
            'This is shown as the action name anywhere the user can trigger the action from',
          id: 'event.death.action.detect-duplicate.label'
        },
        query: dedupConfig
      }
    },
    {
      type: ActionType.PRINT_CERTIFICATE,
      label: {
        defaultMessage: 'Print',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.death.action.collect-certificate.label'
      },
      flags: [
        { id: 'pending-first-certificate-issuance', operation: 'remove' }
      ],
      conditionals: [
        { type: ConditionalType.SHOW, conditional: not(flag('revoked')) }
      ],
      printForm: DEATH_CERTIFICATE_COLLECTOR_FORM
    },
    {
      type: ActionType.CUSTOM,
      customActionType: 'REVOKE_REGISTRATION',
      label: {
        defaultMessage: 'Revoke registration',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.birth.action.revoke-registration.label'
      },
      icon: 'Briefcase',
      dialogCopy: {
        defaultMessage:
          'Revoking this registration will invalidate the record and prevent its use for official purposes. This action should only be taken under lawful authority.',
        description:
          'This is the confirmation text for the revoke registration action',
        id: 'event.birth.action.revoke-registration.supportingCopy'
      },
      auditHistoryLabel: {
        defaultMessage: 'Revoked',
        description:
          'The label to show in audit history for the revoke registration action',
        id: 'event.birth.action.revoke-registration.audit-history-label'
      },
      flags: [
        { id: 'revoked', operation: 'add' },
        { id: 'pending-first-certificate-issuance', operation: 'remove' }
      ],
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: and(
            status('REGISTERED'),
            not(flag(InherentFlags.CORRECTION_REQUESTED)),
            not(flag('revoked'))
          )
        }
      ],
      form: [
        cancellationGround,
        {
          id: 'reason',
          type: 'TEXTAREA',
          required: true,
          label: {
            defaultMessage: 'Reason',
            description:
              'This is the label for the reason field for revoke registration action',
            id: 'event.birth.custom.action.revoke-registration.field.reason.label'
          }
        }
      ]
    },
    {
      type: ActionType.CUSTOM,
      customActionType: 'REINSTATE_REVOKE_REGISTRATION',
      label: {
        defaultMessage: 'Reinstate registration',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.birth.action.revoke-registration.label'
      },
      icon: 'ArchiveTray',
      dialogCopy: {
        defaultMessage:
          'This will restore a previously revoked registration to active status.',
        description:
          'This is the confirmation text for the reinstate revoke registration action',
        id: 'event.birth.action.revoke-registration.supportingCopy'
      },
      auditHistoryLabel: {
        defaultMessage: 'Registration reinstated',
        description:
          'The label to show in audit history for the reinstate registration action',
        id: 'event.birth.action.reinstate-registration.audit-history-label'
      },
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: flag('revoked')
        }
      ],
      flags: [{ id: 'revoked', operation: 'remove' }],
      form: [
        {
          id: 'reason',
          type: 'TEXTAREA',
          required: true,
          label: {
            defaultMessage: 'Reason',
            description:
              'This is the label for the reason field for revoke registration action',
            id: 'event.birth.custom.action.revoke-registration.field.reason.label'
          }
        }
      ]
    },
    {
      type: ActionType.REQUEST_CORRECTION,
      label: {
        defaultMessage:
          'Correct record for {deceased.name.firstname} {deceased.name.surname}',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.death.action.request-correction.label'
      },
      conditionals: [
        { type: ConditionalType.SHOW, conditional: not(flag('revoked')) }
      ],
      correctionForm: DEATH_CORRECTION_FORM
    },
    {
      type: ActionType.ARCHIVE,
      label: {
        defaultMessage: 'Archive',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.death.action.archive.label'
      },
      dialogCopy: {
        id: 'recordAudit.archive.confirmation.body',
        defaultMessage:
          'This will remove the declaration from the workqueue and change the status to Archive. To revert this change you will need to search for the declaration.',
        description: 'Confirmation body for archiving a declaration'
      }
    }
  ],
  advancedSearch: advancedSearchDeath
})
