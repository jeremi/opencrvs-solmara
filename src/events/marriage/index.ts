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
  ConditionalType,
  defineConfig,
  field,
  FieldType,
  flag,
  InherentFlags,
  never,
  not,
  or,
  status,
  user
} from '@opencrvs/toolkit/events'
import {
  MARRIAGE_DECLARATION_FORM,
  MARRIAGE_DECLARATION_REVIEW
} from './forms/declaration'
import { advancedSearchMarriage } from './advancedSearch'
import { MARRIAGE_CERTIFICATE_COLLECTOR_FORM } from './forms/printForm'
import { CORRECTION_FORM } from './forms/correctionForm'
import { dedupConfig } from './dedupConfig'
import { Event, nameOrPlaceholder } from '@countryconfig/events/utils'

export const marriageEvent = defineConfig({
  id: Event.Marriage,
  label: {
    defaultMessage: 'Marriage',
    description: 'This is what this event is referred as in the system',
    id: 'event.marriage.label'
  },
  dateOfEvent: field('marriageDetails.dateOfMarriage'),
  placeOfEvent: field('marriageDetails.placeOfMarriage'),
  title: {
    defaultMessage: `${nameOrPlaceholder('groom.name')} AND ${nameOrPlaceholder('bride.name')}`,
    description: 'This is the title of the summary',
    id: 'event.marriage.title'
  },
  fallbackTitle: {
    id: 'event.marriage.fallbackTitle',
    defaultMessage: 'No name provided',
    description:
      'This is a fallback title if actual title resolves to empty string'
  },
  flags: [
    {
      id: 'approval-required-for-late-registration',
      label: {
        id: 'event.marriage.flag.approval-required-for-late-registration',
        defaultMessage: 'Approval required for late registration',
        description: 'Flag label for approval required for late registration'
      },
      requiresAction: true
    },
    {
      id: 'escalated-to-provincial-registrar',
      label: {
        id: 'event.marriage.flag.escalated-to-provincial-registrar',
        defaultMessage: 'Escalated to Provincial Registrar',
        description: 'Flag label for escalated to provincial registrar'
      },
      requiresAction: true
    },
    {
      id: 'escalated-to-registrar-general',
      label: {
        id: 'event.marriage.flag.escalated-to-registrar-general',
        defaultMessage: 'Escalated to Registrar General',
        description: 'Flag label for escalated to registrar general'
      },
      requiresAction: true
    },
    {
      id: 'validated',
      label: {
        id: 'event.marriage.flag.validated',
        defaultMessage: 'Validated',
        description: 'Flag label for validated'
      },
      requiresAction: true
    },
    {
      id: 'pending-first-certificate-issuance',
      label: {
        id: 'event.marriage.flag.pending-first-certificate-issuance',
        defaultMessage: 'Pending first certificate issuance',
        description: 'Flag label for first certificate issuance'
      },
      requiresAction: true
    },
    {
      id: 'certified-copy-printed-in-advance-of-issuance',
      label: {
        id: 'event.marriage.flag.certified-copy-printed-in-advance-of-issuance',
        defaultMessage: 'Certified copy printed in advance of issuance',
        description:
          'Flag label for certified copy printed in advance of issuance'
      },
      requiresAction: true
    },
    {
      id: 'revoked',
      label: {
        id: 'event.marriage.flag.revoked',
        defaultMessage: 'Revoked',
        description: 'Flag label for revoked'
      },
      requiresAction: true
    },
    {
      id: 'vc-issued',
      label: {
        defaultMessage: 'Verifiable Credential issued',
        description: 'Flag label for verifiable credential issued',
        id: 'event.marriage.flag.vc-issued'
      },
      requiresAction: false
    },
    {
      id: 'dissolved',
      label: {
        defaultMessage: 'Dissolved',
        description: 'Flag label for dissolved',
        id: 'event.marriage.flag.dissolved'
      },
      requiresAction: false
    }
  ],
  summary: {
    fields: [
      {
        fieldId: 'marriageDetails.placeOfMarriage',
        label: {
          defaultMessage: 'Place of marriage',
          description: 'Label for place of marriage in summary',
          id: 'event.marriage.summary.placeOfMarriage.label'
        },
        conditionals: [
          {
            type: ConditionalType.SHOW,
            conditional: not(flag('dissolved'))
          }
        ]
      },
      {
        fieldId: 'marriageDetails.dateOfMarriage',
        label: {
          defaultMessage: 'Date of marriage',
          description: 'Label for date of marriage in summary',
          id: 'event.marriage.summary.dateOfMarriage.label'
        },
        conditionals: [
          {
            type: ConditionalType.SHOW,
            conditional: not(flag('dissolved'))
          }
        ]
      },
      // Render the 'fallback value' when selection has not been made.
      // This hides the default values of the field when no selection has been made. (e.g. when address is prefilled with user's details, we don't want to show the address before selecting the option)
      {
        id: 'informant.contact',
        emptyValueMessage: {
          defaultMessage: 'No contact details provided',
          description: 'This is shown when there is no informant information',
          id: 'event.marriage.summary.informant.contact.empty'
        },
        label: {
          defaultMessage: 'Contact',
          description: 'This is the label for the informant information',
          id: 'event.marriage.summary.informant.contact.label'
        },
        value: {
          defaultMessage: '{informant.phoneNo} {informant.email}',
          description: 'This is the contact value of the informant',
          id: 'event.marriage.summary.informant.contact.value'
        },
        conditionals: [
          {
            type: ConditionalType.SHOW,
            conditional: not(flag('dissolved'))
          }
        ]
      }
    ]
  },
  actionOrder: [
    ActionType.ASSIGN,
    ActionType.REGISTER,
    ActionType.DECLARE,
    ActionType.EDIT,
    'VALIDATE_DECLARATION',
    'APPROVE_DECLARATION',
    ActionType.MARK_AS_DUPLICATE,
    'ESCALATE',
    'PROVINCIAL_REGISTER_FEEDBACK',
    'REGISTRAR_GENERAL_FEEDBACK',
    ActionType.REJECT,
    ActionType.ARCHIVE,
    ActionType.DELETE,
    ActionType.PRINT_CERTIFICATE,
    'ISSUE_CERTIFIED_COPY',
    ActionType.REQUEST_CORRECTION,
    'REVOKE_REGISTRATION',
    'REINSTATE_REVOKE_REGISTRATION',
    ActionType.UNASSIGN,
    'DISSOLVE_MARRIAGE'
  ],
  actions: [
    {
      type: ActionType.READ,
      label: {
        defaultMessage: 'Read',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.marriage.action.Read.label'
      },
      review: MARRIAGE_DECLARATION_REVIEW
    },
    {
      type: ActionType.DECLARE,
      label: {
        defaultMessage: 'Declare',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.marriage.action.declare.label'
      },
      declaration: MARRIAGE_DECLARATION_FORM,
      review: MARRIAGE_DECLARATION_REVIEW,
      deduplication: {
        id: 'marriage-deduplication',
        label: {
          defaultMessage: 'Detect duplicate',
          description:
            'This is shown as the action name anywhere the user can trigger the action from',
          id: 'event.marriage.action.detect-duplicate.label'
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
        }
      ],
      dialogCopy: {
        id: 'event.marriage.action.declare.declare.copy',
        defaultMessage:
          'You are about to formally declare this marriage event. Once declared, the record will enter the verification and approval process.',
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
      flags: [
        { id: 'validated', operation: 'remove' },
        { id: 'escalated-to-provincial-registrar', operation: 'remove' },
        { id: 'escalated-to-registrar-general', operation: 'remove' }
      ],
      dialogCopy: {
        notify: {
          id: 'event.marriage.action.edit.notify.copy',
          defaultMessage:
            'Are you sure you want to notify this event with these edits?',
          description: 'Confirmation text for the notify with edits action'
        },
        declare: {
          id: 'event.marriage.action.edit.declare.copy',
          defaultMessage:
            'Are you sure you want to edit this declaration? By confirming you are redeclaring this event and override past changes.',
          description: 'Confirmation text for the declare with edits action'
        },
        register: {
          id: 'event.marriage.action.edit.register.copy',
          defaultMessage:
            'You are about to register this marriage event with your edits. Please ensure all details are correct before proceeding.<br></br><br></br><strong>WARNING!</strong>: By continuing, you confirm that you have reviewed the record alongside supporting documentation. The record will proceed to be <strong>legally registered</strong> via the outbox. Further amends after registration can only be made via a legal correction process.',
          description: 'Confirmation text for the register with edits action'
        }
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
        id: 'event.marriage.custom.action.validate-declaration.label'
      },
      dialogCopy: {
        defaultMessage:
          'Validating this declaration confirms it meets all requirements and is eligible for registration.',
        description:
          'This is the supporting copy for the Validate declaration -action',
        id: 'event.marriage.custom.action.validate-declaration.supportingCopy'
      },
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: and(status('DECLARED'), not(flag('validated')))
        },
        {
          type: ConditionalType.ENABLE,
          conditional: not(flag(InherentFlags.POTENTIAL_DUPLICATE))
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
            id: 'event.marriage.custom.action.validate-declaration.field.comments.label'
          }
        }
      ],
      auditHistoryLabel: {
        defaultMessage: 'Validated',
        description:
          'The label to show in audit history for the validate action',
        id: 'event.marriage.custom.action.validate-declaration.audit-history-label'
      }
    },
    {
      type: ActionType.CUSTOM,
      customActionType: 'APPROVE_DECLARATION',
      icon: 'Stamp',
      label: {
        defaultMessage: 'Approve',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.marriage.action.approve.label'
      },
      form: [
        {
          id: 'notes',
          type: 'TEXTAREA',
          label: {
            defaultMessage: 'Comments',
            description: 'This is the label for the field for a custom action',
            id: 'event.marriage.custom.action.approve.field.notes.label'
          }
        }
      ],
      flags: [
        { id: InherentFlags.REJECTED, operation: 'remove' },
        { id: 'approval-required-for-late-registration', operation: 'remove' }
      ],
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: flag('approval-required-for-late-registration')
        },
        {
          type: ConditionalType.ENABLE,
          conditional: not(flag(InherentFlags.POTENTIAL_DUPLICATE))
        }
      ],
      auditHistoryLabel: {
        defaultMessage: 'Approved',
        description:
          'The label to show in audit history for the approve action',
        id: 'event.marriage.action.approve.audit-history-label'
      },
      dialogCopy: {
        defaultMessage:
          'Approving this declaration confirms it as legally accepted and eligible for registration.',
        description: 'This is the confirmation text for the approve action',
        id: 'event.marriage.action.approve.confirmationText'
      }
    },
    {
      type: ActionType.CUSTOM,
      customActionType: 'ISSUE_CERTIFIED_COPY',
      icon: 'Handshake',
      label: {
        defaultMessage: 'Issue certified copy',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.marriage.action.issue-certified-copy.label'
      },
      dialogCopy: {
        defaultMessage:
          'Issuing a certified copy confirms that an official document is being released.',
        description:
          'This is the confirmation text for the issue certified copy action',
        id: 'event.marriage.action.issue-certified-copy.supportingCopy'
      },
      form: [
        {
          id: 'collector',
          type: FieldType.SELECT,
          label: {
            defaultMessage: 'Collector',
            description: 'Label for collector field',
            id: 'event.marriage.custom.action.approve.field.collector.label'
          },
          required: true,
          options: [
            {
              label: {
                defaultMessage: 'Bride',
                id: 'form.field.label.app.whoContDet.bride',
                description: 'Label for bride'
              },
              value: 'BRIDE'
            },
            {
              label: {
                defaultMessage: 'Groom',
                id: 'form.field.label.informantRelation.groom',
                description: 'Label for groom'
              },
              value: 'GROOM'
            },
            {
              label: {
                defaultMessage: 'Someone else',
                id: 'form.field.label.collector.others',
                description: 'Label for someone else'
              },
              value: 'SOMEONE_ELSE'
            }
          ]
        }
      ],
      flags: [
        { id: 'pending-first-certificate-issuance', operation: 'remove' },
        {
          id: 'certified-copy-printed-in-advance-of-issuance',
          operation: 'remove'
        }
      ],
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: and(
            flag('certified-copy-printed-in-advance-of-issuance'),
            status('REGISTERED'),
            not(flag('revoked'))
          )
        }
      ],
      auditHistoryLabel: {
        defaultMessage: 'Issued',
        description: 'The label to show in audit history for the issued action',
        id: 'event.marriage.action.issued.audit-history-label'
      }
    },
    {
      type: ActionType.CUSTOM,
      customActionType: 'ESCALATE',
      icon: 'FileArrowUp',
      label: {
        defaultMessage: 'Escalate',
        description:
          'This is shown when the escalate action can be triggered from the action from',
        id: 'event.marriage.action.escalate.label'
      },
      dialogCopy: {
        defaultMessage:
          'Escalating this declaration will forward it to the chosen authority for further review and decision.',
        description: 'This is the confirmation text for the escalate action',
        id: 'event.marriage.action.escalate.supportingCopy'
      },
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: and(
            not(
              or(
                flag('escalated-to-provincial-registrar'),
                flag('escalated-to-registrar-general')
              )
            ),
            not(status('CREATED'))
          )
        }
      ],
      form: [
        {
          id: 'escalate-to',
          type: FieldType.SELECT,
          required: true,
          label: {
            defaultMessage: 'Escalate to',
            description: 'This is the label for escalate to field',
            id: 'event.marriage.custom.action.escalate.field.escalate-to.label'
          },
          options: [
            {
              label: {
                id: 'event.marriage.custom.action.escalate.field.escalate-to.option.officer-in-charge.label',
                defaultMessage: 'My state provincial registrar',
                description:
                  'Option label for provincial registrar in escalate to field'
              },
              value: 'PROVINCIAL_REGISTRAR'
            },
            {
              label: {
                id: 'event.marriage.custom.action.escalate.field.escalate-to.option.registrar-general.label',
                defaultMessage: 'Registrar General',
                description:
                  'Option label for registrar general in escalate to field'
              },
              value: 'REGISTRAR_GENERAL'
            }
          ]
        },
        {
          id: 'reason',
          type: FieldType.TEXTAREA,
          required: true,
          label: {
            defaultMessage: 'Reason',
            description: 'This is the label for reason field',
            id: 'form.field.label.reasonNotApplying'
          }
        }
      ],
      flags: [
        {
          id: 'escalated-to-provincial-registrar',
          operation: 'add',
          conditional: field('escalate-to').isEqualTo('PROVINCIAL_REGISTRAR')
        },
        {
          id: 'escalated-to-registrar-general',
          operation: 'add',
          conditional: field('escalate-to').isEqualTo('REGISTRAR_GENERAL')
        }
      ],
      auditHistoryLabel: {
        defaultMessage: 'Escalated',
        description:
          'The label to show in audit history for the escalate action',
        id: 'event.marriage.action.escalate.audit-history-label'
      }
    },
    {
      type: ActionType.CUSTOM,
      customActionType: 'PROVINCIAL_REGISTER_FEEDBACK',
      icon: 'ChatText',
      dialogCopy: {
        defaultMessage:
          'Your feedback will be recorded and shared with relevant officers to guide further action on this declaration.',
        description:
          'This is the confirmation text for the provincial registrar feedback action',
        id: 'event.marriage.action.provincial-registrar-feedback.supportingCopy'
      },
      label: {
        defaultMessage: 'Provincial registrar feedback',
        description:
          'This is shown when the provincial registrar feedback can be triggered from the action from',
        id: 'event.marriage.action.provincial-registrar-feedback.label'
      },
      form: [
        {
          id: 'notes',
          type: 'TEXTAREA',
          required: true,
          label: {
            defaultMessage: 'Comments',
            description: 'This is the label for the field for a custom action',
            id: 'event.marriage.custom.action.approve.field.notes.label'
          }
        }
      ],
      flags: [
        {
          id: 'escalated-to-provincial-registrar',
          operation: 'remove'
        }
      ],
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: flag('escalated-to-provincial-registrar')
        }
      ],
      auditHistoryLabel: {
        defaultMessage: 'Escalation feedback',
        description:
          'The label to show in audit history for the registrar feedback sent action',
        id: 'event.marriage.action.registrar-feedback.audit-history-label'
      }
    },
    {
      type: ActionType.CUSTOM,
      customActionType: 'REGISTRAR_GENERAL_FEEDBACK',
      icon: 'ChatText',
      label: {
        defaultMessage: 'Registrar general feedback',
        description:
          'This is shown when the registrar general feedback can be triggered from the action from',
        id: 'event.marriage.action.registrar-general-feedback.label'
      },
      dialogCopy: {
        defaultMessage:
          'Your feedback will be officially recorded and may influence the final decision on the declaration.',
        description:
          'This is the confirmation text for the registrar general feedback action',
        id: 'event.marriage.action.registrar-general-feedback.supportingCopy'
      },
      form: [
        {
          id: 'notes',
          type: 'TEXTAREA',
          required: true,
          label: {
            defaultMessage: 'Comments',
            description: 'This is the label for the field for a custom action',
            id: 'event.marriage.custom.action.approve.field.notes.label'
          }
        }
      ],
      flags: [
        {
          id: 'escalated-to-registrar-general',
          operation: 'remove'
        }
      ],
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: flag('escalated-to-registrar-general')
        }
      ],
      auditHistoryLabel: {
        defaultMessage: 'Escalation feedback',
        description:
          'The label to show in audit history for the registrar feedback sent action',
        id: 'event.marriage.action.registrar-feedback.audit-history-label'
      }
    },
    {
      type: ActionType.CUSTOM,
      customActionType: 'REVOKE_REGISTRATION',
      label: {
        defaultMessage: 'Revoke registration',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.marriage.action.revoke-registration.label'
      },
      icon: 'Briefcase',
      dialogCopy: {
        defaultMessage:
          'Revoking this registration will invalidate the record and prevent its use for official purposes. This action should only be taken under lawful authority.',
        description:
          'This is the confirmation text for the revoke registration action',
        id: 'event.marriage.action.revoke-registration.supportingCopy'
      },
      auditHistoryLabel: {
        defaultMessage: 'Revoked',
        description:
          'The label to show in audit history for the revoke registration action',
        id: 'event.marriage.action.revoke-registration.audit-history-label'
      },
      flags: [
        { id: 'revoked', operation: 'add' },
        { id: 'pending-first-certificate-issuance', operation: 'remove' },
        { id: 'escalated-to-registrar-general', operation: 'remove' },
        { id: 'escalated-to-provincial-registrar', operation: 'remove' },
        {
          id: 'certified-copy-printed-in-advance-of-issuance',
          operation: 'remove'
        }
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
        {
          id: 'reason',
          type: 'TEXTAREA',
          required: true,
          label: {
            defaultMessage: 'Reason',
            description:
              'This is the label for the reason field for revoke registration action',
            id: 'event.marriage.custom.action.revoke-registration.field.reason.label'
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
        id: 'event.marriage.action.revoke-registration.label'
      },
      icon: 'ArchiveTray',
      dialogCopy: {
        defaultMessage:
          'This will restore a previously revoked registration to active status.',
        description:
          'This is the confirmation text for the reinstate revoke registration action',
        id: 'event.marriage.action.revoke-registration.supportingCopy'
      },
      auditHistoryLabel: {
        defaultMessage: 'Registration reinstated',
        description:
          'The label to show in audit history for the reinstate registration action',
        id: 'event.marriage.action.reinstate-registration.audit-history-label'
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
            id: 'event.marriage.custom.action.revoke-registration.field.reason.label'
          }
        }
      ]
    },
    {
      type: ActionType.REJECT,
      label: {
        defaultMessage: 'Reject',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.marriage.action.reject.label'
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
        id: 'event.marriage.action.register.label'
      },
      dialogCopy: {
        id: 'event.marriage.action.register.supportingCopy',
        description: 'Confirmation text for the register action',
        defaultMessage:
          "Registering this marriage event will create an official civil registration record. Please ensure all details are correct before proceeding.<br></br><br></br><strong>WARNING!</strong>: By clicking 'Register', you confirm that you have reviewed the record alongside supporting documentation in the Record tab. The record will proceed to be <strong>legally registered</strong> via the outbox. Further amends after registration can only be made via a legal correction process."
      },
      flags: [
        { id: 'validated', operation: 'remove' },
        { id: 'pending-first-certificate-issuance', operation: 'add' }
      ],
      conditionals: [
        {
          type: ConditionalType.ENABLE,
          conditional: and(
            flag('validated'),
            not(flag('approval-required-for-late-registration')),
            not(flag('escalated-to-provincial-registrar')),
            not(flag('escalated-to-registrar-general'))
          )
        }
      ],
      deduplication: {
        id: 'marriage-deduplication',
        label: {
          defaultMessage: 'Detect duplicate',
          description:
            'This is shown as the action name anywhere the user can trigger the action from',
          id: 'event.marriage.action.detect-duplicate.label'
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
        id: 'event.marriage.action.collect-certificate.label'
      },
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: not(
            or(
              flag('revoked'),
              flag('certified-copy-printed-in-advance-of-issuance'),
              flag('dissolved')
            )
          )
        }
      ],
      flags: [
        {
          id: 'certified-copy-printed-in-advance-of-issuance',
          operation: 'add',
          conditional: field('collector.requesterId').isEqualTo(
            'PRINT_IN_ADVANCE'
          )
        },
        { id: 'pending-first-certificate-issuance', operation: 'remove' }
      ],
      printForm: MARRIAGE_CERTIFICATE_COLLECTOR_FORM
    },
    {
      type: ActionType.REQUEST_CORRECTION,
      label: {
        id: 'event.marriage.action.declare.form.review.title',
        defaultMessage: `Marriage declaration for ${nameOrPlaceholder('groom.name')} and ${nameOrPlaceholder('bride.name')}`,
        description: 'Title of the form to show in review page'
      },
      conditionals: [{ type: ConditionalType.SHOW, conditional: never() }],
      correctionForm: CORRECTION_FORM
    },
    {
      type: ActionType.ARCHIVE,
      label: {
        defaultMessage: 'Archive',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.marriage.action.archive.label'
      },
      dialogCopy: {
        id: 'recordAudit.archive.confirmation.body',
        defaultMessage:
          'Archiving will remove this declaration from active processing while retaining it for record purposes. Archived declarations cannot be modified unless reinstated.',
        description: 'Confirmation body for archiving a declaration'
      },
      flags: [{ id: InherentFlags.REJECTED, operation: 'remove' }]
    },
    // CUSTOM DISSOLVE MARRIAGE ACTION USED WHEN DECLARING A DIVORCE
    {
      type: ActionType.CUSTOM,
      customActionType: 'DISSOLVE_MARRIAGE',
      icon: 'LinkBreak',
      label: {
        defaultMessage: 'Dissolve Marriage',
        description:
          'This is shown as the action name anywhere the user can trigger the action from',
        id: 'event.marriage.custom.action.dissolve.label'
      },
      form: [
        {
          id: 'courtOrderReference',
          type: FieldType.TEXT,
          required: false,
          label: {
            defaultMessage: 'Court order reference',
            description:
              'This is the label for the court order reference field',
            id: 'event.marriage.custom.action.dissolve.field.courtOrderReference.label'
          }
        }
      ],
      conditionals: [
        {
          type: ConditionalType.SHOW,
          conditional: and(status('REGISTERED'), not(flag('dissolved')))
        }
      ],
      flags: [{ id: 'dissolved', operation: 'add' }],
      auditHistoryLabel: {
        defaultMessage: 'Dissolved',
        description:
          'The label to show in audit history for the dissolve action',
        id: 'event.marriage.custom.action.dissolve.audit-history-label'
      }
    }
  ],
  advancedSearch: advancedSearchMarriage
})
