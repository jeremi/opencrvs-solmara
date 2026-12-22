import { countryLogo } from '@countryconfig/api/application/country-logo'
import { defineApplicationConfig } from '@opencrvs/toolkit/application-config'
import { COUNTRY_NAME, PHONE_NUMBER_PATTERN } from '@countryconfig/country'

export const applicationConfig = defineApplicationConfig({
  APPLICATION_NAME: `${COUNTRY_NAME} CRS`,
  COUNTRY_LOGO: countryLogo,
  SYSTEM_IANA_TIMEZONE: 'Etc/GMT-5', // UTC+05:00, written with the sign reversed. Default timezone for the country. Basis for date and time calculations during searches.
  CURRENCY: {
    languagesAndCountry: ['en-US'],
    isoCode: 'XSL'
  },
  ADMIN_STRUCTURE: [
    {
      id: 'province',
      label: {
        id: 'field.address.province.label',
        defaultMessage: 'Province',
        description: 'Label for province in address'
      }
    },
    {
      id: 'district',
      label: {
        id: 'field.address.district.label',
        defaultMessage: 'District',
        description: 'Label for district in address'
      }
    },
    {
      id: 'commune',
      label: {
        id: 'field.address.commune.label',
        defaultMessage: 'Commune',
        description: 'Label for commune in address'
      }
    }
  ],
  PHONE_NUMBER_PATTERN,
  USER_NOTIFICATION_DELIVERY_METHOD: 'sms', // or 'email', or '' ... You can use 'sms' for WhatsApp
  INFORMANT_NOTIFICATION_DELIVERY_METHOD: 'email', // or 'sms', or '' ... You can use 'sms' for WhatsApp
  SEARCH_DEFAULT_CRITERIA: 'TRACKING_ID'
  /*
   * SEARCH_DEFAULT_CRITERIA's value can be one of the following
   * | 'TRACKING_ID',
   * | 'REGISTRATION_NUMBER',
   * | 'NATIONAL_ID',
   * | 'NAME',
   * | 'PHONE_NUMBER',
   * | 'EMAIL'
   */
})
