// -----------------------------------------------------------------------------
// Device type: Cielo air conditioner / thermostat.
// One Gladys device per Cielo device, keyed on its MAC address (stable).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'climate';

export const FEATURE = {
  POWER: 'power',
  MODE: 'mode',
  TARGET: 'target-temperature',
  FAN: 'fan-speed',
  TEMPERATURE: 'temperature',
  HUMIDITY: 'humidity',
};

// Gladys air-conditioning mode values <-> Cielo mode names.
export const MODES = { auto: 0, cool: 1, heat: 2, dry: 3, fan: 4 };
const MODE_NAMES = Object.fromEntries(Object.entries(MODES).map(([name, value]) => [value, name]));
// Gladys fan-speed values <-> Cielo fan levels.
export const FANS = { auto: 0, low: 1, medium: 2, high: 3 };
const FAN_NAMES = Object.fromEntries(Object.entries(FANS).map(([name, value]) => [value, name]));

export const modeName = (value) => MODE_NAMES[value];
export const fanName = (value) => FAN_NAMES[value];

export function buildDevice(gladys, cielo) {
  const ids = gladys.externalIds(DEVICE_TYPE, cielo.mac);
  const fahrenheit = cielo.unit === 'F';
  const unit = fahrenheit ? DEVICE_FEATURE_UNITS.FAHRENHEIT : DEVICE_FEATURE_UNITS.CELSIUS;
  const [min, max] = fahrenheit ? [60, 90] : [16, 30];
  const control = (name, key, category, type, range, extra = {}) => ({
    name,
    external_id: ids.feature(key),
    category,
    type,
    min: range[0],
    max: range[1],
    read_only: false,
    has_feedback: true,
    keep_history: true,
    ...extra,
  });
  const AC = DEVICE_FEATURE_CATEGORIES.AIR_CONDITIONING;
  const AC_TYPES = DEVICE_FEATURE_TYPES.AIR_CONDITIONING;
  return {
    name: cielo.name,
    external_id: ids.device,
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      control('Power', FEATURE.POWER, AC, AC_TYPES.BINARY, [0, 1]),
      control('Mode', FEATURE.MODE, AC, AC_TYPES.MODE, [0, 4]),
      control('Target temperature', FEATURE.TARGET, AC, AC_TYPES.TARGET_TEMPERATURE, [min, max], {
        unit,
      }),
      control('Fan speed', FEATURE.FAN, AC, AC_TYPES.FAN_SPEED, [0, 3]),
      {
        name: 'Temperature',
        external_id: ids.feature(FEATURE.TEMPERATURE),
        category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
        unit,
        min: fahrenheit ? 14 : -10,
        max: fahrenheit ? 122 : 50,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'Humidity',
        external_id: ids.feature(FEATURE.HUMIDITY),
        category: DEVICE_FEATURE_CATEGORIES.HUMIDITY_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.PERCENT,
        min: 0,
        max: 100,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
    ],
  };
}

/** The states Gladys should hold for a normalized Cielo device. */
export function statesOf(gladys, cielo) {
  const ids = gladys.externalIds(DEVICE_TYPE, cielo.mac);
  const states = [
    [FEATURE.POWER, cielo.on ? 1 : 0],
    [FEATURE.MODE, MODES[cielo.mode]],
    [FEATURE.TARGET, cielo.setPoint],
    [FEATURE.FAN, FANS[cielo.fan]],
    [FEATURE.TEMPERATURE, cielo.temperature],
    [FEATURE.HUMIDITY, cielo.humidity],
  ];
  // A value the cloud did not give (or a mode Gladys has no value for) is skipped.
  return states
    .filter(([, state]) => state !== undefined && state !== null && !Number.isNaN(state))
    .map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state }));
}
