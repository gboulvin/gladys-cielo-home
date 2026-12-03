// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and keyed alike.
// Never fire a scene event as a consequence of a received action.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { MODES, FANS } from './devices/climate.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Change settings of an air conditioner; every field but the device is optional.
  async set_ac(gladys, { fields, registry }) {
    logger.info(`Scene action set_ac <- ${fields.device}`);
    const mac = registry.macOf(gladys, fields.device);
    if (!mac) {
      throw new Error('Unknown device');
    }
    const changes = {};
    if (fields.power === 'on' || fields.power === 'off') {
      changes.on = fields.power === 'on';
    }
    if (fields.mode in MODES) {
      changes.mode = fields.mode;
    }
    if (fields.fan in FANS) {
      changes.fan = fields.fan;
    }
    if (
      fields.temperature !== undefined &&
      fields.temperature !== null &&
      fields.temperature !== ''
    ) {
      changes.setPoint = Number(fields.temperature);
    }
    const cielo = await registry.apply(gladys, mac, changes);
    return { power: cielo.on, mode: cielo.mode, target_temperature: cielo.setPoint ?? 0 };
  },

  // Read the cloud now instead of waiting for the next poll.
  async refresh_devices(gladys, { registry }) {
    const devices = await registry.refresh(gladys);
    return { devices: devices.length };
  },
};
