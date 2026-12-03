// -----------------------------------------------------------------------------
// Client of the Cielo Home cloud API (the one the Home Assistant integration
// uses): the user's API key, generated in the Cielo web portal, is exchanged
// for an access token, then sent on every call. The `fetch` implementation is
// injectable so that the tests never touch the network.
// -----------------------------------------------------------------------------

export const BASE_URL = 'https://api.smartcielo.com/openapi/v1';
const REQUEST_TIMEOUT_MS = 20_000;

export class CieloError extends Error {
  constructor(message, { auth = false } = {}) {
    super(message);
    this.name = 'CieloError';
    this.auth = auth;
  }
}

/**
 * Normalize one device of the `/devices` payload. Returns null when the entry
 * has no MAC address (nothing stable to key it on).
 */
export function parseDevice(raw) {
  if (!raw || typeof raw.mac_address !== 'string' || raw.mac_address === '') {
    return null;
  }
  const state = raw.current_state ?? {};
  const readings = raw.sensor_readings ?? {};
  const power = String(state.power ?? '').toLowerCase();
  const mode = String(state.mode ?? '').toLowerCase();
  const unit = String(raw.temperature_unit ?? 'C')
    .toUpperCase()
    .startsWith('F')
    ? 'F'
    : 'C';
  const modes = Object.keys(raw.supported_features?.modes ?? {});
  const num = (value) =>
    value === null || value === undefined || value === '' ? null : Number(value);
  return {
    mac: raw.mac_address,
    name: raw.device_name || raw.mac_address,
    online: raw.connection_status?.is_alive !== false,
    on: power !== 'off' && mode !== 'off',
    mode,
    modes,
    setPoint: num(state.set_point),
    fan: String(state.fan_speed ?? '').toLowerCase(),
    temperature: num(readings.temperature),
    humidity: num(readings.humidity),
    unit,
    thermostat: raw.device_type === 'Thermostat',
    // The API expects the full state back with the changed key.
    state: { ...state },
  };
}

/** Fold a state returned by the API (after a command) into a normalized device. */
export function applyState(device, state) {
  const power = String(state.power ?? '').toLowerCase();
  const mode = String(state.mode ?? device.mode).toLowerCase();
  const setPoint = state.set_point === undefined ? device.setPoint : Number(state.set_point);
  return {
    ...device,
    on: power !== 'off' && mode !== 'off',
    mode,
    setPoint: Number.isFinite(setPoint) ? setPoint : device.setPoint,
    fan: String(state.fan_speed ?? device.fan).toLowerCase(),
    state: { ...device.state, ...state },
  };
}

export class CieloClient {
  constructor(apiKey, { fetchImpl = globalThis.fetch } = {}) {
    this.apiKey = apiKey;
    this.fetch = fetchImpl;
    this.token = null;
  }

  async #request(path, { method = 'GET', body, auth = true } = {}) {
    const headers = { 'x-api-key': this.apiKey, 'content-type': 'application/json' };
    if (auth) {
      headers.Authorization = this.token ?? '';
    }
    let res;
    try {
      res = await this.fetch(`${BASE_URL}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      throw new CieloError(`Cielo API unreachable: ${err.message}`);
    }
    if (res.status === 401 || res.status === 403) {
      throw new CieloError(`Authentication refused (HTTP ${res.status})`, { auth: true });
    }
    if (!res.ok) {
      throw new CieloError(`Cielo API error (HTTP ${res.status})`);
    }
    return res.json();
  }

  async login() {
    const result = await this.#request('/authenticate', { method: 'POST', auth: false });
    const token = result?.data?.access_token;
    if (!token) {
      throw new CieloError('Invalid authentication response', { auth: true });
    }
    this.token = token;
  }

  // Re-login once when the token expired.
  async #authed(path, options) {
    if (!this.token) {
      await this.login();
    }
    try {
      return await this.#request(path, options);
    } catch (err) {
      if (!err.auth) {
        throw err;
      }
      await this.login();
      return this.#request(path, options);
    }
  }

  /** Every device of the account, normalized. */
  async getDevices() {
    const response = await this.#authed('/devices/?cached_appliance_ids=[]');
    const payload = response?.data ?? {};
    const groups = Array.isArray(payload) ? [payload] : Object.values(payload);
    const list = groups.flatMap((group) =>
      Array.isArray(group) ? group : Object.values(group ?? {}).flat(),
    );
    return list.map(parseDevice).filter(Boolean);
  }

  /**
   * Change ONE setting (`power`, `mode`, `set_point`, `fan_speed`), sending the
   * known state with it as the API requires. Resolves the new normalized state.
   */
  async setState(device, actionType, value) {
    const actions = { ...device.state, [actionType]: value };
    const response = await this.#authed('/action', {
      method: 'POST',
      body: { mac_address: device.mac, action_type: actionType, actions },
    });
    return response?.data ?? actions;
  }
}
