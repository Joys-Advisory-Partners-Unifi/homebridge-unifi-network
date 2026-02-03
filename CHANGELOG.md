# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - Unreleased

### Added
- Client blocking feature with dynamic client switches (Block: prefix)
- Stale client filtering by last_seen timestamp
- VPN client support via `/stat/remoteuservpn` endpoint (WireGuard, L2TP, etc.)
- VPN client types and adapter methods for presence detection and status monitoring
- VPN presence sensors for tracking VPN users (identified by user name)
- VPN client count sensor showing connected VPN clients
- VPN clients in blocking list with "VPN:" prefix (connection status, informational only)
- Apache 2.0 LICENSE file

### Changed
- Switched from HTTP-based UnifiApi to Java bridge (UnifiApiAdapter)
- Use getActiveClients instead of getAllClients for blocking

### Fixed
- Orphaned accessories not properly unregistered from Home Assistant
- Duplicate logging for client block/unblock operations
- BigInt conversion for lastSeen from Java long
- Include clients with no last_seen timestamp (likely active)

## [1.0.0] - 2026-01-15

### Added
- Initial release
- Presence detection via occupancy sensors
- Network device monitoring (APs, switches, gateways)
- WAN status sensor
- Client count sensor
- WLAN enable/disable switches
- Anyone Home sensor
- Device locate and restart controls
- Configurable polling interval and away delay
