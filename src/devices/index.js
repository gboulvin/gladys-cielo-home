// -----------------------------------------------------------------------------
// Device registry. Cielo devices come from the cloud account, so the list is
// dynamic: the registry keeps the last known state of each one, publishes it,
// routes the commands, and fires the scene triggers when something changes.
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES, createLogger } from '@gladysassistant/integration-sdk';
import { CieloClient, CieloError, applyState } from '../cielo.js';
import { DEVICE_TYPE, FEATURE, buildDevice, fanName, modeName, statesOf } from './climate.js';

const logger = createLogger({ name: 'devices' });

export const TRIGGERS = { MODE_CHANGED: 'mode_changed', CONNECTION_LOST: 'connection_lost' };
export const SCENE_TRIGGER_KEYS = Object.values(TRIGGERS);

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 120 s interval does not slip to 180 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

export class Registry {
  constructor({ fetchImpl } = {}) {
    this.fetchImpl = fetchImpl;
    this.client = null;
    this.apiKey = null;
    this.devices = new Map(); // mac -> normalized device
    this.lastRefresh = null;
    this.pending = null;
  }

  /** (Re)build the client when the API key changed. */
  configure(config) {
    if (config.api_key !== this.apiKey) {
      this.apiKey = config.api_key;
      this.client = config.api_key
        ? new CieloClient(config.api_key, { fetchImpl: this.fetchImpl })
        : null;
      this.devices.clear();
      this.lastRefresh = null;
    }
  }

  list() {
    return [...this.devices.values()];
  }

  macOf(gladys, externalId) {
    return this.list().find((d) => gladys.externalIds(DEVICE_TYPE, d.mac).device === externalId)
      ?.mac;
  }

  externalId(gladys, cielo) {
    return gladys.externalIds(DEVICE_TYPE, cielo.mac).device;
  }

  buildDiscoveredDevices(gladys) {
    return this.list().map((cielo) => buildDevice(gladys, cielo));
  }

  /**
   * Read the cloud, publish the changed states and fire the triggers. Calls
   * made while a read is running share it.
   */
  refresh(gladys) {
    if (!this.client) {
      return Promise.reject(new CieloError('No API key configured'));
    }
    this.pending ??= this.#read(gladys).finally(() => {
      this.pending = null;
    });
    return this.pending;
  }

  async #read(gladys) {
    const fresh = await this.client.getDevices();
    const events = [];
    for (const cielo of fresh) {
      const before = this.devices.get(cielo.mac);
      if (before) {
        if (before.online && !cielo.online) {
          events.push([
            TRIGGERS.CONNECTION_LOST,
            { device: this.externalId(gladys, cielo), device_name: cielo.name },
          ]);
        }
        if (before.mode !== cielo.mode && cielo.mode) {
          events.push([
            TRIGGERS.MODE_CHANGED,
            { device: this.externalId(gladys, cielo), device_name: cielo.name, mode: cielo.mode },
          ]);
        }
      }
      this.devices.set(cielo.mac, cielo);
    }
    this.lastRefresh = Date.now();
    await gladys.publishChangedStates(
      fresh.flatMap((cielo) => statesOf(gladys, cielo)),
      { heartbeat: 30 * 60 * 1000 },
    );
    for (const [key, data] of events) {
      await gladys
        .publishSceneEvent(key, data)
        .catch((err) => logger.warn(`Trigger ${key}: ${err.message}`));
    }
    return fresh;
  }

  /** Publish the discovery payload of the account's devices. */
  async discover(gladys) {
    await this.refresh(gladys);
    await gladys.publishDiscoveredDevices(this.buildDiscoveredDevices(gladys));
  }

  /** `onPoll`: read the cloud at the interval the user chose. */
  async poll(gladys, config) {
    if (!this.client) {
      return false;
    }
    if (
      this.lastRefresh !== null &&
      Date.now() - this.lastRefresh < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await this.refresh(gladys);
    return true;
  }

  /**
   * Change settings of one device. `changes` holds any of `on`, `mode`,
   * `setPoint`, `fan`. Updates the known state WITHOUT firing triggers: a
   * trigger fired by a received command could loop through a scene.
   */
  async apply(gladys, mac, changes) {
    if (!this.client) {
      throw new CieloError('No API key configured');
    }
    let cielo = this.devices.get(mac);
    if (!cielo) {
      throw new Error('Unknown Cielo device');
    }
    const send = async (actionType, value) => {
      const state = await this.client.setState(cielo, actionType, value);
      cielo = applyState(cielo, state);
    };
    if (changes.mode !== undefined) {
      await send('mode', changes.mode);
    }
    if (changes.on !== undefined) {
      if (cielo.thermostat) {
        if (!changes.on) {
          await send('mode', 'off');
        } else if (!cielo.on) {
          await send('mode', cielo.modes.find((m) => m !== 'off') ?? 'auto');
        }
      } else {
        await send('power', changes.on ? 'on' : 'off');
      }
    }
    if (changes.setPoint !== undefined) {
      await send('set_point', changes.setPoint);
    }
    if (changes.fan !== undefined) {
      await send('fan_speed', changes.fan);
    }
    this.devices.set(mac, cielo);
    await gladys.publishStates(statesOf(gladys, cielo));
    return cielo;
  }

  /** `onSetValue`: translate a Gladys feature value into a Cielo command. */
  async setValue(gladys, device, feature, value) {
    const mac = this.macOf(gladys, device.external_id);
    if (!mac) {
      throw new Error(`No command handler for ${device.external_id}`);
    }
    const ids = gladys.externalIds(DEVICE_TYPE, mac);
    const changes = {};
    if (feature.external_id === ids.feature(FEATURE.POWER)) {
      changes.on = value === 1;
    } else if (feature.external_id === ids.feature(FEATURE.MODE)) {
      changes.mode = modeName(value);
    } else if (feature.external_id === ids.feature(FEATURE.TARGET)) {
      changes.setPoint = value;
    } else if (feature.external_id === ids.feature(FEATURE.FAN)) {
      changes.fan = fanName(value);
    }
    if (Object.values(changes).some((v) => v === undefined) || Object.keys(changes).length === 0) {
      throw new Error(`Unsupported value ${value} for ${feature.external_id}`);
    }
    await this.apply(gladys, mac, changes);
  }
}
