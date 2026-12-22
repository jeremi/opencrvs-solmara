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
import { execFileSync } from 'child_process'
import { readFileSync } from 'fs'
import { describe, expect, it } from 'vitest'

/**
 * Files that may name the country this configuration was forked from: history,
 * links to the original, and this test.
 */
const ALLOWED = [
  'CHANGELOG.md',
  'LICENSE',
  'README.md',
  '.github/workflows/on-pull-request.yaml',
  'src/no-farajaland.test.ts'
]

/** Names, places, people, codes and fees that belonged to Farajaland. */
const FORBIDDEN =
  /farajaland|['"\\]FAR\b|ibombo|chamakubi|sulaka|pualula|chuminga|\bilanga\b|\bisamba\b|\bisango\b|\bitambo\b|\birundu\b|\bfunabuli\b|\bklow\b|kalusha|mweene|j\.campbell|\bk\.bwalya\b|\+260|value: '\$\d|''USD''/

const isText = (file: string) => !/\.(png|pdf|xlsx|db|ico)$/.test(file)

describe('the country is Solmara everywhere', () => {
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], {
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024
  })
    .split('\n')
    .filter((file) => file && isText(file) && !ALLOWED.includes(file))

  it('finds the files to check', () => {
    expect(files).toContain('src/translations/client.csv')
    expect(files).toContain('infrastructure/metabase/metabase.init.db.sql')
  })

  it('leaves no name, place, person or code of the original country', () => {
    const left = files.flatMap((file) => {
      let text: string
      try {
        text = readFileSync(file, 'utf8')
      } catch {
        return [] // deleted in the working tree, not yet committed
      }
      return text
        .split('\n')
        .map((line, index) => ({ line, index }))
        .filter(({ line }) => new RegExp(FORBIDDEN, 'i').test(line))
        .map(({ line, index }) => {
          const at = line.search(new RegExp(FORBIDDEN, 'i'))
          return `${file}:${index + 1} ${line.slice(Math.max(0, at - 20), at + 40)}`
        })
    })

    expect(left).toEqual([])
  })
})
