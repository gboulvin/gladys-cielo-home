import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CieloClient, CieloError, parseDevice } from '../src/cielo.js';
import { AC, fakeCielo } from './helpers.js';

test('parseDevice normalizes a Cielo device', () => {
  const d = parseDevice(AC);
  assert.equal(d.mac, 'AA11BB22CC33');
  assert.equal(d.on, true);
  assert.equal(d.mode, 'cool');
  assert.equal(d.setPoint, 22);
  assert.equal(d.temperature, 24.5);
  assert.deepEqual(d.modes, ['cool', 'heat', 'fan', 'auto']);
  assert.equal(parseDevice({ device_name: 'no mac' }), null);
});

test('getDevices logs in once and lists the devices', async () => {
  const { fetchImpl, calls } = fakeCielo();
  const client = new CieloClient('key', { fetchImpl });
  assert.equal((await client.getDevices()).length, 1);
  await client.getDevices();
  assert.equal(calls.filter((c) => c.path === '/authenticate').length, 1);
});

test('setState sends the full state with the changed key', async () => {
  const { fetchImpl, calls } = fakeCielo();
  const client = new CieloClient('key', { fetchImpl });
  const [device] = await client.getDevices();
  const state = await client.setState(device, 'set_point', 25);
  const call = calls.at(-1);
  assert.equal(call.body.action_type, 'set_point');
  assert.equal(call.body.actions.mode, 'cool');
  assert.equal(state.set_point, 25);
});

test('a refused key is an authentication error', async () => {
  const fetchImpl = async () => ({ ok: false, status: 401, json: async () => ({}) });
  await assert.rejects(new CieloClient('bad', { fetchImpl }).getDevices(), (err) => {
    assert.ok(err instanceof CieloError && err.auth);
    return true;
  });
});
