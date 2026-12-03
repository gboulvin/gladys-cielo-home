# Cielo Home

Cielo Home (Breez) air conditioners: mode, setpoint, fan and temperature, through the Cielo cloud.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Cielo Home** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Generate an API key in the [Cielo web portal](https://home.cielowigle.com): open the menu, then the **Home Assistant** section, and copy the key (a key works once; a new one requires revoking the old one). Paste it in the **API key** field of the integration, then save. **Refresh interval** sets how often the cloud is read (60 s minimum, 120 s by default). The **Test the connection** button checks the key.

## Usage

Run a scan: each Cielo device (Breez Max, Breez Edge Pro, thermostats) shows up with power, mode, target temperature, fan speed, temperature and humidity. Manual changes made in the Cielo app or with the remote are picked up at the next refresh. The integration only uses the Cielo cloud.

## Scenes and dashboards

**Triggers:** _Mode changed_ and _Device offline_, with a device filter.

**Actions:** _Control an air conditioner_ (power, mode, setpoint, fan: empty fields stay unchanged) and _Refresh the air conditioners_.

**Widget:** _Air conditioners_ shows temperature, setpoint and mode of each unit, with a power button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-cielo-home/issues).
