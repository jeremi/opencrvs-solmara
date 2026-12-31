# OpenCRVS country configuration for Solmara

This repository configures [OpenCRVS](https://www.opencrvs.org), the open source system for civil registration, for Solmara. Solmara is a fictional country made for demos. Its people, places, offices and records are all invented.

It is a fork of [opencrvs/opencrvs-farajaland](https://github.com/opencrvs/opencrvs-farajaland), the configuration that OpenCRVS maintains. The forms and features are the same. The country is different: names, places, staff, statistics, phone numbers, currency, time zone, certificates, emblem and dashboards.

## Where the data comes from

Places, offices, health facilities, population and staff come from the public [Solmara atlas](https://github.com/dpgcollaborative/solmara-atlas). The same country is used by other demos, so a birth in one system and a health visit in another can happen in the same town.

`yarn build:solmara` reads one fixed commit of the atlas and writes these files:

| File | Content |
| --- | --- |
| `src/data-seeding/locations/source/administrative-areas.csv` | Provinces, districts and communes |
| `src/data-seeding/locations/source/locations.csv` | Registration offices and health facilities |
| `src/data-seeding/locations/source/statistics.csv` | Population and birth rates by year |
| `src/data-seeding/employees/source/default-employees.csv` | Demo staff |
| `src/api/dashboards/file/map.geojson` | Provinces for the dashboard map |

Do not edit them by hand. To use newer atlas data, change `ATLAS_COMMIT` in `src/data-seeding/solmara.ts`, run the command again and commit the result.

The country code, name and number formats are in `src/country.ts`. `XSM` comes from the range that ISO 3166 leaves for private use, so it will never belong to a real country.

## Run it

1. Set up [OpenCRVS Core](https://github.com/opencrvs/opencrvs-core) by following the [installation guide](https://documentation.opencrvs.org).
2. In this repository run `yarn install`, then `yarn dev`.
3. Seed an empty database from the core repository. Seeding reads the files above.
4. Open `http://localhost:3020` and sign in.

| Person | Role | Username |
| --- | --- | --- |
| Savenna Corvalen | Hospital registration clerk, Marindi District Hospital | `s.corvalen` |
| Orlan Aldaven | Registrar, Marindi | `o.aldaven` |
| Rosvela Dalmarin | Registrar General | `r.dalmarin` |
| Elvaro Mork | National system administrator | `e.mork` |

Every demo account has the password `test`. Never use these accounts on a server that holds real records.

OpenCRVS Core knows real countries and Farajaland. Until it accepts other fictional codes, Solmara is missing from the country lists in address and nationality fields, and password reset by phone does not send a code. Both are fixed on the branch [feat/configured-fictional-country](https://github.com/jeremi/opencrvs-core/tree/feat/configured-fictional-country) of our fork of OpenCRVS Core. Build the client and login packages from that branch.

## Registration numbers

A registration number looks like `BR-XS-0202-2026-004173`: the type of event, the country, the district of the office, the year and a sequence. The last number of each series is stored in the table `analytics.registration_series`. It cannot be worked out again, so include it in backups.

## The law behind it

Births and deaths follow Solmara's Civil Registration and Identity Act 2019. The Act is invented, like the country.

| Section | Rule | Where it is set |
|---|---|---|
| 7 | Declare a birth within 90 days | `src/events/utils/constants.ts` |
| 8 | Without medical evidence, name two witnesses before the birth is registered | `src/events/birth/evidence.ts` |
| 9 | After one year: two proofs and the approval of the Provincial Registrar | `src/events/birth/evidence.ts`, `src/events/birth/index.ts` |
| 12 | Declare a death within 14 days | `src/events/utils/constants.ts` |
| 14 | The first certificate is free, a further one costs St 50 | `src/events/utils/certificate-fees.ts` |
| 28 | Corrections are free. Only the Registrar General cancels or restores an entry | `src/events/utils/cancellation.ts`, `src/data-seeding/roles/roles.ts` |
| 28(10) to (12) | A change to a date, a parent or an identity waits for a Provincial Registrar who did not ask for it. A registrar alone may correct a mistake in spelling or copying by naming the document that shows it | `src/api/events/correction-approval.ts`, `src/events/utils/correction-reason.ts` |

`src/events/registration-act.test.ts` and `src/api/events/correction-approval.test.ts` check these rules. The dashboards repeat the limits and fees in `infrastructure/metabase/metabase.init.db.sql`.

Not covered yet:

- Outlying places have longer to declare a birth or a death. The system does not know which places are outlying, so it counts 90 and 14 days everywhere. Nobody is refused for being late.
- Solmara has no law on marriage. Marriages keep the settings of the original configuration.
- Solmara has no law on divorce, adoption or change of name. These events are in `src/events` but are not offered.
- The form asks whether the other people named in an entry could respond to a correction, and the Provincial Registrar sees the answer. The system does not check it, and does not count the Provincial Registrar's 10 days.
- The Act says nothing about sealing a record.

## Checks

```
yarn test
yarn test:compilation
yarn lint
```

The tests also check that every office, facility and staff member points at a real place, and that names and places from Farajaland do not come back.

## Use it for your own country

Start from [opencrvs/opencrvs-countryconfig](https://github.com/opencrvs/opencrvs-countryconfig) and the [OpenCRVS documentation](https://documentation.opencrvs.org), not from this demo. Dashboards are described in [ANALYTICS.md](./ANALYTICS.md) and confirmation of actions in [action-confirmation.md](./src/api/action-confirmation.md).

## Licence

Mozilla Public License 2.0 with the [OpenCRVS healthcare disclaimer](http://opencrvs.org/license), as in the original. The Solmara atlas data is credited to the [Solmara atlas](https://github.com/dpgcollaborative/solmara-atlas) and used under the licence given there.
