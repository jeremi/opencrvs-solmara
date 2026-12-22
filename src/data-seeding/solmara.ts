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

/**
 * Builds the seed files for places, statistics, staff and the dashboard map
 * from one fixed commit of the public Solmara atlas. Run `yarn build:solmara`
 * after changing the commit, and commit the result.
 */
import { promises as fs } from 'fs'
import { dirname, join } from 'path'
import csv2json from 'csv2json'
import { stringify } from 'csv-stringify/sync'
import { Readable } from 'stream'
import { COUNTRY_CODE, COUNTRY_NAME } from '../country'

export const ATLAS_COMMIT = 'd1e27cbf00cb0bb0bf52add222533db818c34581'
const ATLAS_URL = `https://raw.githubusercontent.com/dpgcollaborative/solmara-atlas/${ATLAS_COMMIT}/data`

type Row = Record<string, string>
type Atlas = {
  areas: Row[]
  places: Row[]
  services: Row[]
  offices: Row[]
  staff: Row[]
  population: Row[]
  provinces: { features: Array<{ properties: Row; geometry: unknown }> }
}

/** Offices that serve the public across their whole district. */
const PERMANENT_OFFICES = ['cr-office', 'civil-registration-office']

const ROLES: Record<string, string> = {
  'Registrar General': 'NATIONAL_REGISTRAR',
  'Operations manager': 'PERFORMANCE_MANAGER',
  'National system administrator': 'NATIONAL_SYSTEM_ADMIN',
  'Provincial registrar': 'PROVINCIAL_REGISTRAR',
  'System administrator': 'LOCAL_SYSTEM_ADMIN',
  Registrar: 'LOCAL_REGISTRAR',
  'Registration officer': 'REGISTRATION_AGENT',
  'Community registration worker': 'COMMUNITY_LEADER',
  'Embassy official': 'EMBASSY_OFFICIAL',
  'Health records administrator': 'HEALTH_ADMINISTRATOR',
  'Hospital registration clerk': 'HOSPITAL_CLERK',
  Midwife: 'HOSPITAL_CLERK'
}

function find(rows: Row[], key: string, value: string): Row {
  const row = rows.find((r) => r[key] === value)
  if (!row) {
    throw new Error(`The atlas has no row with ${key} "${value}"`)
  }
  return row
}

function administrativeAreas({ areas }: Atlas) {
  return areas
    .filter((area) => area.adm_level === '3')
    .map((area) => ({
      admin3Name_en: area.adm3_name,
      admin3Name_alias: area.adm3_name,
      admin3Pcode: area.adm3_pcode,
      admin2Name_en: area.adm2_name,
      admin2Name_alias: area.adm2_name,
      admin2Pcode: area.adm2_pcode,
      admin1Name_en: area.adm1_name,
      admin1Name_alias: area.adm1_name,
      admin1Pcode: area.adm1_pcode,
      admin0Name_en: COUNTRY_NAME,
      admin0Name_alias: COUNTRY_NAME,
      admin0Pcode: COUNTRY_CODE
    }))
}

function locations({ services, offices, places }: Atlas) {
  const communeOf = (settlementId: string) =>
    find(places, 'place_id', settlementId).commune_code

  const mapped = services
    .filter(
      ({ operator, category }) => operator === 'CRPD' || category === 'health'
    )
    .map((site) => ({
      id: site.id,
      name: site.name,
      partOf: `Location/${
        PERMANENT_OFFICES.includes(site.kind)
          ? site.districtCode
          : communeOf(site.settlementId)
      }`,
      locationType:
        site.category === 'health' ? 'HEALTH_FACILITY' : 'CRVS_OFFICE'
    }))

  const others = offices.map((office) => ({
    id: office.id,
    name: office.name,
    partOf: `Location/${
      office.responsibleArea === 'XS' ? '0' : office.responsibleArea
    }`,
    locationType: 'CRVS_OFFICE'
  }))

  return [...others, ...mapped]
}

function statistics({ areas, population }: Atlas) {
  return areas
    .filter(({ adm_level }) => adm_level === '1' || adm_level === '2')
    .map((area) => {
      const years = population.filter((r) => r.areaCode === area.admin_code)
      return Object.assign(
        {
          adminPcode: area.admin_code,
          name: area.adm_level === '1' ? area.adm1_name : area.adm2_name
        },
        ...years.map((r) => ({
          [`male_population_${r.year}`]: r.male,
          [`female_population_${r.year}`]: r.female,
          [`population_${r.year}`]: r.residents,
          [`crude_birth_rate_${r.year}`]: r.birthsPer1000
        }))
      )
    })
}

function employees({ staff }: Atlas) {
  return staff.map((person) => {
    const role = ROLES[person.role]
    if (!role) {
      throw new Error(`No OpenCRVS role for "${person.role}" (${person.id})`)
    }
    const username = `${person.givenName[0]}.${person.familyName}`.toLowerCase()
    const place = person.siteId.startsWith('H')
      ? 'HEALTH_FACILITY'
      : 'CRVS_OFFICE'
    return {
      primaryOfficeId: `${place}_${person.siteId}`,
      givenNames: person.givenName,
      familyName: person.familyName,
      role,
      mobile: `+286720${person.id.replace('STF-', '').padStart(5, '0')}`,
      username,
      email: `${username}@${
        person.officeCode === 'MOH' ? 'health' : 'crpd'
      }.solmara.example`,
      password: 'test'
    }
  })
}

/** The dashboards join the map on a property called `State`. */
function map({ provinces }: Atlas) {
  return {
    type: 'FeatureCollection',
    features: provinces.features.map(({ properties, geometry }) => ({
      type: 'Feature',
      properties: { State: properties.adm1_name },
      geometry
    }))
  }
}

/** File contents by path, relative to `src`. */
export function buildFiles(atlas: Atlas): Record<string, string> {
  const csv = (rows: object[]) => stringify(rows, { header: true })
  return {
    'data-seeding/locations/source/administrative-areas.csv': csv(
      administrativeAreas(atlas)
    ),
    'data-seeding/locations/source/locations.csv': csv(locations(atlas)),
    'data-seeding/locations/source/statistics.csv': csv(statistics(atlas)),
    'data-seeding/employees/source/default-employees.csv': csv(
      employees(atlas)
    ),
    'api/dashboards/file/map.geojson': JSON.stringify(map(atlas)) + '\n'
  }
}

async function download(path: string) {
  const response = await fetch(`${ATLAS_URL}/${path}`)
  if (!response.ok) {
    throw new Error(`${response.status} for ${response.url}`)
  }
  return response.text()
}

async function table(path: string): Promise<Row[]> {
  const text = await download(path)
  return new Promise((resolve, reject) => {
    const chunks: string[] = []
    Readable.from([text])
      .pipe(csv2json())
      .on('data', (chunk: string) => chunks.push(chunk))
      .on('error', reject)
      .on('end', () => resolve(JSON.parse(chunks.join(''))))
  })
}

async function main() {
  const [areas, places, services, offices, staff, population, provinces] =
    await Promise.all([
      table('administrative/solmara-administrative-areas.csv'),
      table('administrative/solmara-gazetteer.csv'),
      table('country/services.csv'),
      table('country/registration-offices.csv'),
      table('country/registration-staff.csv'),
      table('country/population-by-year.csv'),
      download('administrative/solmara-adm1.geojson').then(JSON.parse)
    ])
  const files = buildFiles({
    areas,
    places,
    services,
    offices,
    staff,
    population,
    provinces
  })
  for (const [path, contents] of Object.entries(files)) {
    const target = join(__dirname, '..', path)
    await fs.mkdir(dirname(target), { recursive: true })
    await fs.writeFile(target, contents)
  }
}

if (require.main === module) {
  main().catch((error) => {
    // eslint-disable-next-line no-console
    console.error(error)
    process.exit(1)
  })
}
