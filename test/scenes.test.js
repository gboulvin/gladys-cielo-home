import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { Registry } from '../src/devices/index.js';
import { DEVICE_TYPE } from '../src/devices/climate.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { AC, fakeCielo } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const outputsOf = (key) =>
  manifest.scene_actions.find((a) => a.key === key).outputs.map((o) => o.key);

async function setup() {
  const cloud = fakeCielo();
  const registry = new Registry({ fetchImpl: cloud.fetchImpl });
  const config = normalizeConfig({ api_key: 'key' });
  registry.configure(config);
  const gladys = createFakeGladys();
  await registry.refresh(gladys);
  return { cloud, registry, gladys, config };
}

test('set_ac changes only the given fields and returns the declared outputs', async () => {
  const { cloud, registry, gladys, config } = await setup();
  const device = gladys.externalIds(DEVICE_TYPE, AC.mac_address).device;
  const out = await SCENE_ACTIONS.set_ac(gladys, {
    fields: { device, mode: 'heat', temperature: 21 },
    registry,
    config,
  });
  assert.deepEqual(out, { power: true, mode: 'heat', target_temperature: 21 });
  assert.deepEqual(Object.keys(out).sort(), outputsOf('set_ac').sort());
  assert.deepEqual(
    cloud.calls.filter((c) => c.path === '/action').map((c) => c.body.action_type),
    ['mode', 'set_point'],
  );
});

test('set_ac refuses an unknown device', async () => {
  const { registry, gladys, config } = await setup();
  await assert.rejects(
    SCENE_ACTIONS.set_ac(gladys, { fields: { device: 'nope' }, registry, config }),
  );
});

test('refresh_devices returns the declared outputs', async () => {
  const { registry, gladys, config } = await setup();
  const out = await SCENE_ACTIONS.refresh_devices(gladys, { fields: {}, registry, config });
  assert.deepEqual(out, { devices: 1 });
  assert.deepEqual(Object.keys(out), outputsOf('refresh_devices'));
});

test('trigger data only carries declared keys', async () => {
  const { registry, gladys, cloud } = await setup();
  cloud.live[0].current_state.mode = 'fan';
  await registry.refresh(gladys);
  const [{ key, data }] = gladys.fake.sceneEvents;
  const trigger = manifest.scene_triggers.find((t) => t.key === key);
  const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
  for (const k of Object.keys(data)) assert.ok(declared.includes(k), k);
  const modes = trigger.fields.find((f) => f.key === 'mode').options.map((o) => o.value);
  assert.ok(modes.includes(data.mode));
});
