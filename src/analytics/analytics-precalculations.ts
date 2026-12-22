import { differenceInDays } from 'date-fns'
import { ActionDocument, AddressFieldValue } from '@opencrvs/toolkit/events'
import { COUNTRY_NAMES_BY_CODE } from './countries'
import { COUNTRY_NAME } from '@countryconfig/country'

function getCountryPlaceOfBirthResolved(
  declaration: ActionDocument['declaration']
) {
  const placeOfBirth =
    'child.birthLocation.privateHome' in declaration
      ? declaration['child.birthLocation.privateHome']
      : 'child.birthLocation.other' in declaration
        ? declaration['child.birthLocation.other']
        : null

  const maybeAddress = AddressFieldValue.safeParse(placeOfBirth)

  if (!maybeAddress.success) {
    return COUNTRY_NAME
  }

  const country = maybeAddress.data.country

  return COUNTRY_NAMES_BY_CODE[country] || COUNTRY_NAME
}

export function precalculateBirthEvent(
  action: ActionDocument,
  declaration: ActionDocument['declaration']
) {
  const createdAt = new Date(action.createdAt)
  const childDoB = declaration['child.dob']
  if (!childDoB) return action

  return {
    ...declaration,
    'child.age.days': differenceInDays(createdAt, new Date(childDoB as string)),
    'child.countryPlaceOfBirth': getCountryPlaceOfBirthResolved(declaration)
  }
}
