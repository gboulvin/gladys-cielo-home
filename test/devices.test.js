import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { Registry, SCENE_TRIGGER_KEYS } from '../src/devices/index.js';
import { DEVICE_TYPE, FEATURE } from '../src/devices/climate.js';
import { normalizeConfig } from '../src/config.js';
import { AC, fakeCielo } from './helpers.js';

const config = normalizeConfig({ api_key: 'key' });

function setup(devices) {
  const cloud = fakeCielo(devices);
  const registry = new Registry({ fetchImpl: cloud.fetchImpl });
  registry.configure(config);
  return { cloud, registry, gladys: createFakeGladys() };
}

test('Gladys accepts the discovery payload', async () => {
  const { registry, gladys } = setup();
  await registry.discover(gladys);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
});

test('every feature carries the columns Gladys needs to create it', async () => {
  const { registry, gladys } = setup();
  await registry.refresh(gladys);
  for (const device of registry.buildDiscoveredDevices(gladys)) {
    for (const f of device.features) {
      assert.ok(f.name, `${f.external_id}: name`);
      assert.ok(Number.isFinite(f.min) && Number.isFinite(f.max) && f.min <= f.max);
      assert.equal(typeof f.read_only, 'boolean');
      assert.equal(typeof f.has_feedback, 'boolean');
    }
  }
});

test('the external id is built on the MAC address', async () => {
  const { registry, gladys } = setup();
  await registry.refresh(gladys);
  const [device] = registry.buildDiscoveredDevices(gladys);
  assert.equal(device.external_id, gladys.externalIds(DEVICE_TYPE, AC.mac_address).device);
});

test('a refresh publishes the states', async () => {
  const { registry, gladys } = setup();
  await registry.refresh(gladys);
  const ids = gladys.externalIds(DEVICE_TYPE, AC.mac_address);
  assert.equal(gladys.fake.lastState(ids.feature(FEATURE.TARGET)), 22);
  assert.equal(gladys.fake.lastState(ids.feature(FEATURE.TEMPERATURE)), 24.5);
  assert.equal(gladys.fake.lastState(ids.feature(FEATURE.POWER)), 1);
});

test('setValue routes power, mode, setpoint and fan to the cloud', async () => {
  const { registry, gladys, cloud } = setup();
  await registry.refresh(gladys);
  const ids = gladys.externalIds(DEVICE_TYPE, AC.mac_address);
  const device = { external_id: ids.device };
  const set = (key, value) =>
    registry.setValue(gladys, device, { external_id: ids.feature(key) }, value);
  await set(FEATURE.TARGET, 26);
  await set(FEATURE.MODE, 2);
  await set(FEATURE.FAN, 3);
  await set(FEATURE.POWER, 0);
  const actions = cloud.calls.filter((c) => c.path === '/action').map((c) => c.body.action_type);
  assert.deepEqual(actions, ['set_point', 'mode', 'fan_speed', 'power']);
  const state = cloud.live[0].current_state;
  assert.equal(state.set_point, 26);
  assert.equal(state.mode, 'heat');
  assert.equal(state.fan_speed, 'high');
  assert.equal(state.power, 'off');
  assert.equal(gladys.fake.lastState(ids.feature(FEATURE.POWER)), 0);
});

test('an unknown device or value is refused', async () => {
  const { registry, gladys } = setup();
  await registry.refresh(gladys);
  await assert.rejects(registry.setValue(gladys, { external_id: 'nope' }, {}, 1));
  const ids = gladys.externalIds(DEVICE_TYPE, AC.mac_address);
  await assert.rejects(
    registry.setValue(
      gladys,
      { external_id: ids.device },
      { external_id: ids.feature(FEATURE.MODE) },
      9,
    ),
  );
});

test('triggers fire on a mode change and a lost connection, not on the first read', async () => {
  const { registry, gladys, cloud } = setup();
  await registry.refresh(gladys);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  cloud.live[0].current_state.mode = 'heat';
  cloud.live[0].connection_status.is_alive = false;
  await registry.refresh(gladys);
  const keys = gladys.fake.sceneEvents.map((e) => e.key);
  assert.deepEqual(keys.sort(), ['connection_lost', 'mode_changed']);
  for (const key of keys) assert.ok(SCENE_TRIGGER_KEYS.includes(key));
});

test('a command we sent fires no trigger', async () => {
  const { registry, gladys } = setup();
  await registry.refresh(gladys);
  await registry.apply(gladys, AC.mac_address, { mode: 'heat' });
  await registry.refresh(gladys);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('poll reads the cloud only when the interval elapsed', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const { registry, gladys, cloud } = setup();
  assert.equal(await registry.poll(gladys, config), true);
  assert.equal(await registry.poll(gladys, config), false);
  t.mock.timers.tick(121_000);
  assert.equal(await registry.poll(gladys, config), true);
  assert.equal(cloud.calls.filter((c) => c.path.startsWith('/devices')).length, 2);
});

test('without an API key nothing is read', async () => {
  const registry = new Registry();
  registry.configure(normalizeConfig());
  assert.equal(await registry.poll(createFakeGladys(), normalizeConfig()), false);
  await assert.rejects(registry.refresh(createFakeGladys()));
});
