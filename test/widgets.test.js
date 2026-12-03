import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { Registry } from '../src/devices/index.js';
import { DEVICE_TYPE } from '../src/devices/climate.js';
import { AC_STATUS_WIDGET, WIDGETS } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { AC, fakeCielo } from './helpers.js';

const widget = WIDGETS[AC_STATUS_WIDGET];

async function setup(connected = true) {
  const cloud = fakeCielo();
  const registry = new Registry({ fetchImpl: cloud.fetchImpl });
  const config = normalizeConfig({ api_key: 'key' });
  registry.configure(config);
  const gladys = createFakeGladys();
  if (connected) await registry.refresh(gladys);
  return { cloud, registry, gladys, config };
}

const get = ({ gladys, registry, config }) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', registry, config });

test('the widget content is valid, with and without devices', async () => {
  assert.deepEqual(validateWidgetContent(await get(await setup())), []);
  assert.deepEqual(validateWidgetContent(await get(await setup(false))), []);
});

test('the widget shows an offline device', async () => {
  const ctx = await setup();
  ctx.cloud.live[0].connection_status.is_alive = false;
  await ctx.registry.refresh(ctx.gladys);
  const content = await get(ctx);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components.find((c) => c.type === 'status').items[0].value.en, 'Offline');
});

test('the toggle button turns the air conditioner off, then on', async () => {
  const ctx = await setup();
  const device = ctx.gladys.externalIds(DEVICE_TYPE, AC.mac_address).device;
  const act = () =>
    widget.action(ctx.gladys, {
      actionKey: 'toggle',
      params: { device },
      registry: ctx.registry,
      config: ctx.config,
    });
  assert.equal((await act()).en, 'Turned off.');
  assert.equal(ctx.cloud.live[0].current_state.power, 'off');
  assert.equal((await act()).en, 'Turned on.');
  await assert.rejects(
    widget.action(ctx.gladys, { actionKey: 'nope', params: {}, registry: ctx.registry }),
  );
});
