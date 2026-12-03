# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.0] - 2026-12-03

### Added

- Cielo Home cloud integration: air conditioners and thermostats of a Cielo account (power, mode, target temperature, fan speed, temperature, humidity), refreshed at a configurable interval.
- Scene triggers `mode_changed` and `connection_lost`, scene actions `set_ac` and `refresh_devices`, and the `ac_status` dashboard widget.
- Configuration: API key (secret), refresh interval, and a "Test the connection" action.
- Manifest texts and documentation in English, French, German and Spanish; cover image.

### Removed

- The template's demo devices, weather provider, scenes and widget.

[Unreleased]: https://github.com/gboulvin/gladys-cielo-home/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/gboulvin/gladys-cielo-home/releases/tag/v1.1.0
