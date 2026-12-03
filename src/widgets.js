// -----------------------------------------------------------------------------
// Dashboard widget: one tile row per air conditioner, with a power button.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { DEVICE_TYPE, FEATURE } from './devices/climate.js';

const logger = createLogger({ name: 'widgets' });

export const AC_STATUS_WIDGET = 'ac_status';

const MODE_LABELS = {
  auto: { en: 'Auto', fr: 'Auto', de: 'Auto', es: 'Auto' },
  cool: { en: 'Cool', fr: 'Froid', de: 'Kühlen', es: 'Frío' },
  heat: { en: 'Heat', fr: 'Chaud', de: 'Heizen', es: 'Calor' },
  dry: { en: 'Dry', fr: 'Sec', de: 'Trocknen', es: 'Seco' },
  fan: { en: 'Fan', fr: 'Ventilation', de: 'Lüfter', es: 'Ventilador' },
  off: { en: 'Off', fr: 'Arrêt', de: 'Aus', es: 'Apagado' },
};
const OFFLINE = { en: 'Offline', fr: 'Hors ligne', de: 'Offline', es: 'Sin conexión' };

export const WIDGETS = {
  [AC_STATUS_WIDGET]: {
    async get(gladys, { registry }) {
      logger.debug(`onWidgetGet <- ${AC_STATUS_WIDGET}`);
      const devices = registry.list().slice(0, 4);
      if (devices.length === 0) {
        return {
          ttl_seconds: 300,
          components: [
            {
              type: 'text',
              text: {
                en: 'No air conditioner yet.',
                fr: 'Aucun climatiseur pour le moment.',
                de: 'Noch keine Klimaanlage.',
                es: 'Aún no hay aire acondicionado.',
              },
            },
          ],
        };
      }
      const components = [];
      for (const cielo of devices) {
        const ids = gladys.externalIds(DEVICE_TYPE, cielo.mac);
        components.push(
          { type: 'text', text: cielo.name.slice(0, 40), variant: 'heading' },
          {
            type: 'value',
            label: { en: 'Temperature', fr: 'Température', de: 'Temperatur', es: 'Temperatura' },
            icon: 'thermometer',
            device_feature: ids.feature(FEATURE.TEMPERATURE),
          },
          {
            type: 'value',
            label: { en: 'Setpoint', fr: 'Consigne', de: 'Sollwert', es: 'Consigna' },
            icon: 'target',
            device_feature: ids.feature(FEATURE.TARGET),
          },
          {
            type: 'status',
            items: [
              {
                label: { en: 'Mode', fr: 'Mode', de: 'Modus', es: 'Modo' },
                icon: 'wind',
                value: !cielo.online
                  ? OFFLINE
                  : cielo.on
                    ? (MODE_LABELS[cielo.mode] ?? cielo.mode)
                    : MODE_LABELS.off,
                color: !cielo.online
                  ? WIDGET_COLORS.DANGER
                  : cielo.on
                    ? WIDGET_COLORS.SUCCESS
                    : WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          {
            type: 'button',
            label: cielo.on
              ? { en: 'Turn off', fr: 'Éteindre', de: 'Ausschalten', es: 'Apagar' }
              : { en: 'Turn on', fr: 'Allumer', de: 'Einschalten', es: 'Encender' },
            icon: 'power',
            style: 'secondary',
            action: { key: 'toggle', params: { device: ids.device } },
          },
        );
      }
      return { ttl_seconds: 120, components };
    },

    async action(gladys, { actionKey, params, registry }) {
      logger.info(`onWidgetAction <- ${AC_STATUS_WIDGET}.${actionKey}`);
      if (actionKey !== 'toggle') {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      const mac = registry.macOf(gladys, params.device);
      const cielo = mac && registry.devices.get(mac);
      if (!cielo) {
        throw new Error('Unknown device');
      }
      await registry.apply(gladys, mac, { on: !cielo.on });
      return cielo.on
        ? { en: 'Turned off.', fr: 'Éteint.', de: 'Ausgeschaltet.', es: 'Apagado.' }
        : { en: 'Turned on.', fr: 'Allumé.', de: 'Eingeschaltet.', es: 'Encendido.' };
    },
  },
};

export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
