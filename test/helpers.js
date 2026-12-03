// Shared fixtures: a fake Cielo cloud answering through an injected fetch.
export const AC = {
  mac_address: 'AA11BB22CC33',
  device_name: 'Living room',
  device_type: 'AC',
  temperature_unit: 'C',
  connection_status: { is_alive: true },
  sensor_readings: { temperature: 24.5, humidity: 48 },
  current_state: { power: 'on', mode: 'cool', set_point: '22', fan_speed: 'auto', preset: 0 },
  supported_features: { modes: { cool: {}, heat: {}, fan: {}, auto: {} } },
};

export function fakeCielo(devices = [AC]) {
  const calls = [];
  const live = structuredClone(devices);
  const fetchImpl = async (url, options) => {
    const path = new URL(url).pathname.replace('/openapi/v1', '');
    calls.push({ path, method: options.method, body: options.body && JSON.parse(options.body) });
    const json = (data, status = 200) => ({ ok: status < 400, status, json: async () => data });
    if (path === '/authenticate') return json({ data: { access_token: 'tok' } });
    if (path.startsWith('/devices')) return json({ data: { devices: live } });
    if (path === '/action') {
      const { mac_address: mac, actions } = JSON.parse(options.body);
      live.find((d) => d.mac_address === mac).current_state = actions;
      return json({ data: actions });
    }
    return json({}, 404);
  };
  return { fetchImpl, calls, live };
}
