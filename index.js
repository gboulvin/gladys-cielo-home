// -----------------------------------------------------------------------------
// Entry point of the Cielo Home integration: SDK wiring only. The logic lives
// in src/ (cloud client, device registry, scenes, widgets). Handlers are
// registered BEFORE connect().
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { Registry } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const registry = new Registry();
let config = normalizeConfig();

const NO_KEY = {
  en: 'Enter the Cielo API key in the configuration.',
  fr: "Saisissez la clé d'API Cielo dans la configuration.",
  de: 'Geben Sie den Cielo-API-Schlüssel in der Konfiguration ein.',
  es: 'Introduzca la clave de API de Cielo en la configuración.',
};
const SIGN_IN_FAILED = {
  en: 'Cielo refused the API key or is unreachable.',
  fr: "Cielo a refusé la clé d'API ou est injoignable.",
  de: 'Cielo hat den API-Schlüssel abgelehnt oder ist nicht erreichbar.',
  es: 'Cielo rechazó la clave de API o no está disponible.',
};

// Read the cloud, publish the devices, and report the connection status.
async function sync() {
  registry.configure(config);
  if (!config.api_key) {
    await gladys.setConnectionStatus(false, NO_KEY);
    return;
  }
  try {
    await registry.discover(gladys);
    await gladys.setConnectionStatus(true);
    refreshWidgets(gladys);
  } catch (err) {
    // Never log the key: the error message carries none.
    logger.error(`Cielo sync failed: ${err.message}`);
    await gladys.setConnectionStatus(false, SIGN_IN_FAILED);
  }
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  registry.configure(config);
  await registry.discover(gladys);
});

gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  await registry.setValue(gladys, device, feature, value);
});

gladys.onPoll(async () => {
  try {
    await registry.poll(gladys, config);
  } catch (err) {
    logger.warn(`Poll failed: ${err.message}`);
    throw err;
  }
});

gladys.onAction('test_connection', async () => {
  registry.configure(config);
  const devices = await registry.refresh(gladys);
  return {
    en: `Connected: ${devices.length} device(s) found.`,
    fr: `Connecté : ${devices.length} appareil(s) trouvé(s).`,
    de: `Verbunden: ${devices.length} Gerät(e) gefunden.`,
    es: `Conectado: ${devices.length} dispositivo(s) encontrado(s).`,
  };
});

for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, (fields) => handler(gladys, { fields, registry, config }));
}

for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, (request) => widget.get(gladys, { ...request, registry, config }));
  gladys.onWidgetAction(key, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, registry, config }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await sync();
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await sync();
  } catch (err) {
    logger.error(`Post-connection initialization failed: ${err.message}`);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Cielo Home integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
