import { birthEvent } from './birth'
import { deathEvent } from './death'
import { marriageEvent } from './marriage'

// Divorce, adoption and name change are configured in this folder but not
// offered: Solmara has no law for them yet.
export const eventConfigs = [birthEvent, deathEvent, marriageEvent]
