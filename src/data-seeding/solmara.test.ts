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
import { readFileSync } from 'fs'
import { join } from 'path'
import { describe, expect, it } from 'vitest'
import {
  COUNTRY_CODE,
  NATIONAL_ID_PATTERN,
  PHONE_NUMBER_PATTERN
} from '../country'
import { roles } from './roles/roles'
import { NATIONAL_SYSTEM_ADMIN_USERNAME } from '../api/events/constants'
import { readCSVToJSON } from '../utils'

const SOURCE = join(__dirname)
const table = (path: string) =>
  readCSVToJSON<Array<Record<string, string>>>(join(SOURCE, path))
const duplicates = (values: string[]) =>
  values.filter((value, index) => values.indexOf(value) !== index)

describe('Solmara seed data', async () => {
  const areas = await table('locations/source/administrative-areas.csv')
  const locations = await table('locations/source/locations.csv')
  const statistics = await table('locations/source/statistics.csv')
  const users = await table('employees/source/default-employees.csv')

  const provinces = [...new Set(areas.map((a) => a.admin1Pcode))]
  const districts = [...new Set(areas.map((a) => a.admin2Pcode))]
  const communes = areas.map((a) => a.admin3Pcode)

  it('has the 4 provinces, 12 districts and 66 communes of the atlas', () => {
    expect([provinces.length, districts.length, communes.length]).toEqual([
      4, 12, 66
    ])
    expect(duplicates(communes)).toEqual([])
  })

  it('puts every area inside its parent', () => {
    for (const area of areas) {
      expect(area.admin0Pcode).toBe(COUNTRY_CODE)
      expect(area.admin2Pcode.startsWith(area.admin1Pcode)).toBe(true)
      expect(area.admin3Pcode.startsWith(area.admin2Pcode)).toBe(true)
    }
  })

  it('puts every office and health facility in a real area', () => {
    const parents = ['0', ...provinces, ...districts, ...communes].map(
      (code) => `Location/${code}`
    )
    for (const { partOf } of locations) {
      expect(parents).toContain(partOf)
    }
    expect(duplicates(locations.map(({ id }) => id))).toEqual([])
    expect(duplicates(locations.map(({ name }) => name))).toEqual([])
  })

  it('has a place to register in every district', () => {
    const offices = locations
      .filter(({ locationType }) => locationType === 'CRVS_OFFICE')
      .map(({ partOf }) => partOf.replace('Location/', ''))
    const unserved = districts.filter(
      (district) => !offices.some((area) => area.startsWith(district))
    )
    expect(unserved).toEqual([])
  })

  it('gives every user a real workplace and role', () => {
    const workplaces = locations.map(
      ({ id, locationType }) => `${locationType}_${id}`
    )
    const roleIds: string[] = roles.map(({ id }) => id)
    for (const user of users) {
      expect(workplaces).toContain(user.primaryOfficeId)
      expect(roleIds).toContain(user.role)
      expect(user.mobile).toMatch(new RegExp(PHONE_NUMBER_PATTERN))
      expect(user.email).toMatch(/\.solmara\.example$/)
    }
    expect(duplicates(users.map(({ username }) => username))).toEqual([])
    expect(duplicates(users.map(({ mobile }) => mobile))).toEqual([])
    expect(duplicates(users.map(({ email }) => email))).toEqual([])
  })

  it('has the administrator that sealing a record signs in as', () => {
    expect(
      users.find(({ username }) => username === NATIONAL_SYSTEM_ADMIN_USERNAME)
        ?.role
    ).toBe('NATIONAL_SYSTEM_ADMIN')
  })

  it('has statistics for all provinces and districts that add up', () => {
    expect(statistics.map(({ adminPcode }) => adminPcode).sort()).toEqual(
      [...provinces, ...districts].sort()
    )
    const years = Object.keys(statistics[0])
      .filter((key) => /^population_/.test(key))
      .map((key) => key.replace('population_', ''))
    expect(years).toHaveLength(20)

    for (const year of years) {
      for (const sex of ['male_population', 'female_population']) {
        const value = (code: string) =>
          Number(
            statistics.find((r) => r.adminPcode === code)?.[`${sex}_${year}`]
          )
        for (const province of provinces) {
          const sum = districts
            .filter((code) => code.startsWith(province))
            .reduce((total, code) => total + value(code), 0)
          expect(sum).toBe(value(province))
        }
      }
      for (const row of statistics) {
        expect(
          Number(row[`male_population_${year}`]) +
            Number(row[`female_population_${year}`])
        ).toBe(Number(row[`population_${year}`]))
      }
    }
    const national = provinces.reduce(
      (total, code) =>
        total +
        Number(statistics.find((r) => r.adminPcode === code)?.population_2026),
      0
    )
    expect(national).toBe(1318200)
  })

  it('names the provinces on the dashboard map as in the seed data', () => {
    const map = JSON.parse(
      readFileSync(join(SOURCE, '../api/dashboards/file/map.geojson'), 'utf8')
    )
    const names = map.features.map(
      (feature: { properties: { State: string } }) => feature.properties.State
    )
    expect(names.sort()).toEqual(
      [...new Set(areas.map((a) => a.admin1Name_en))].sort()
    )
  })
})

describe('Solmara numbers', () => {
  const phone = new RegExp(PHONE_NUMBER_PATTERN)
  const nationalId = new RegExp(NATIONAL_ID_PATTERN)

  it.each(['+28672041836', '+28680000001'])('accepts mobile %s', (value) => {
    expect(value).toMatch(phone)
  })
  it.each(['0911111111', '72041836', '+28622041836', '+286720418361', ''])(
    'rejects mobile "%s"',
    (value) => expect(value).not.toMatch(phone)
  )
  it.each(['4820175936', '7093518264'])('accepts ID card %s', (value) => {
    expect(value).toMatch(nationalId)
  })
  it.each(['482017593', '48201759361', 'NID-482017', '48201 75936'])(
    'rejects ID card %s',
    (value) => expect(value).not.toMatch(nationalId)
  )
})
