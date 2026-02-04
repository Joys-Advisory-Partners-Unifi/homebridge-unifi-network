# homebridge-unifi-network

A Homebridge plugin for UniFi Network integration - presence detection, device status monitoring, and network control.

## Features

- **Presence Detection** - Track when devices connect/disconnect from your network (Occupancy Sensors)
- **Anyone Home Sensor** - Combined sensor that shows occupied when any tracked device is present
- **Device Monitoring** - Monitor Access Points, Switches, and Gateways (Contact Sensors for online/offline)
- **Device Locate** - Blink device LEDs via HomeKit (Light Bulb accessory)
- **Device Restart** - Restart devices via HomeKit (Switch accessory)
- **WAN Status** - Monitor internet connectivity (Contact Sensor)
- **Client Count** - Number of connected clients (Light Sensor, lux = count)
- **WLAN Control** - Enable/disable wireless networks (Switch accessory)
- **Client Blocking** - Block/unblock network clients (Switch accessory with "Block:" prefix)
- **VPN Presence Detection** - Track VPN users (WireGuard, L2TP, etc.) via Occupancy Sensors
- **VPN Client Count** - Number of connected VPN clients (Light Sensor)
- **VPN Client Status** - View VPN connection status (Switch with "VPN:" prefix, informational only)

## Prerequisites

Before installing this plugin, ensure you have:

### UniFi Controller
- A UniFi Console or Controller running Network application 7.x or later
  - UniFi Dream Machine (UDM)
  - UniFi Dream Machine Pro (UDM Pro)
  - UniFi Cloud Gateway (UCG Max, UCG Ultra)
  - UniFi Cloud Key (Gen2+)
  - Self-hosted UniFi Network Application

### API Key
You'll need an API key from your UniFi Controller (see [Getting an API Key](#getting-an-api-key) below)

### Java Runtime
This plugin uses a Java bridge for API communication. Java 11 or later must be installed:

```bash
# Check if Java is installed
java -version

# Install on Debian/Ubuntu (including Raspberry Pi)
sudo apt update && sudo apt install openjdk-11-jre-headless

# Install on macOS (via Homebrew)
brew install openjdk@11
```

### Homebridge
If you don't already have Homebridge installed:

1. Install Node.js 18.x, 20.x, or 22.x
2. Install Homebridge: `npm install -g homebridge`
3. Install Homebridge UI: `npm install -g homebridge-config-ui-x`
4. Start Homebridge: `homebridge` or via systemd service

See the [Homebridge Wiki](https://github.com/homebridge/homebridge/wiki) for detailed installation instructions for your platform.

## Installation

### Via Homebridge UI

1. Search for `homebridge-unifi-network` in the Homebridge UI
2. Click Install
3. Configure the plugin via the UI

### Via npm

```bash
npm install -g homebridge-unifi-network
```

## Post-Installation

After installing and configuring the plugin:

### Adding to Apple HomeKit

1. Open the **Home** app on your iPhone/iPad
2. Tap **+** → **Add Accessory**
3. Tap **More options...** at the bottom
4. Select your Homebridge bridge
5. Enter the PIN code from your Homebridge config (default: `031-45-154`)
6. Assign accessories to rooms

### Adding to Home Assistant

1. Go to **Settings** → **Devices & Services**
2. Click **+ Add Integration**
3. Search for **HomeKit Controller**
4. Follow the prompts to pair with your Homebridge instance
5. Enter the PIN code when prompted

> **Tip:** If you enable Client Blocking, consider running this plugin on a [child bridge](https://github.com/homebridge/homebridge/wiki/Child-Bridges) to keep the large number of accessories separate from your main bridge.

### Verifying Setup

Once paired, you should see your configured accessories:
- Occupancy sensors for presence detection
- Device status indicators
- WAN status sensor
- Any WLAN switches, client blocking switches, or VPN accessories you enabled

## Configuration

### Getting an API Key

1. Log into your UniFi Controller
2. Go to **Settings** → **System** → **Advanced**
3. Enable **Local API Access**
4. Create a new API Key

### Example Configuration

```json
{
  "platforms": [
    {
      "platform": "UniFiNetwork",
      "name": "UniFi Network",
      "controller": {
        "host": "https://192.168.1.1",
        "apiKey": "your-api-key-here",
        "site": "default",
        "verifySSL": false
      },
      "presence": {
        "enabled": true,
        "pollingInterval": 10,
        "awayDelay": 60,
        "clients": [
          { "mac": "aa:bb:cc:dd:ee:ff", "name": "John's iPhone" },
          { "mac": "11:22:33:44:55:66", "name": "Jane's iPhone" }
        ],
        "anyoneHome": true
      },
      "devices": {
        "enabled": true,
        "accessPoints": true,
        "switches": false,
        "gateways": true,
        "locateSwitch": true,
        "restartSwitch": false
      },
      "network": {
        "wanStatus": true,
        "clientCount": false
      },
      "wlan": {
        "enabled": false,
        "networks": ["Guest WiFi"]
      },
      "clientBlocking": {
        "enabled": false,
        "staleClientHours": 24
      },
      "vpn": {
        "enabled": false,
        "presenceDetection": true,
        "vpnClientCount": false,
        "users": [
          { "user": "Johns MacBook Pro", "name": "John (VPN)" }
        ]
      },
      "debug": false
    }
  ]
}
```

## Configuration Options

### Controller Settings

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `host` | string | required | UniFi Controller URL (include `https://`) |
| `apiKey` | string | required | API Key from UniFi Controller |
| `site` | string | `"default"` | Site name |
| `verifySSL` | boolean | `false` | Verify SSL certificate (disable for self-signed) |

### Presence Detection

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `enabled` | boolean | `true` | Enable presence detection |
| `pollingInterval` | number | `10` | Polling interval in seconds (5-300) |
| `awayDelay` | number | `60` | Seconds after disconnect before marking as away |
| `clients` | array | `[]` | List of clients to track |
| `anyoneHome` | boolean | `true` | Create combined "Anyone Home" sensor |

### Device Monitoring

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `enabled` | boolean | `true` | Enable device monitoring |
| `accessPoints` | boolean | `true` | Expose Access Points |
| `switches` | boolean | `false` | Expose Switches |
| `gateways` | boolean | `true` | Expose Gateways/UDM |
| `locateSwitch` | boolean | `true` | Add locate toggle (blink LED) |
| `restartSwitch` | boolean | `false` | Add restart switch |

### Network Status

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `wanStatus` | boolean | `true` | WAN status contact sensor |
| `clientCount` | boolean | `false` | Client count sensor |

### WLAN Control

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `enabled` | boolean | `false` | Enable WLAN control |
| `networks` | array | `[]` | SSIDs to expose (empty = all) |

### Client Blocking

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `enabled` | boolean | `false` | Enable client blocking switches |
| `staleClientHours` | number | `24` | Remove clients not seen for this many hours (1-168) |

> **Note:** Enabling client blocking creates a switch for every network client. Consider using a [child bridge](https://github.com/homebridge/homebridge/wiki/Child-Bridges) to keep these separate.

### VPN

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `enabled` | boolean | `false` | Enable VPN client monitoring |
| `presenceDetection` | boolean | `true` | Track VPN users for presence (requires `users` list) |
| `vpnClientCount` | boolean | `false` | Create VPN client count sensor |
| `users` | array | `[]` | VPN users to track for presence detection |

VPN user object:
| Field | Type | Description |
|-------|------|-------------|
| `user` | string | VPN user name as shown in UniFi (e.g., "Johns MacBook Pro") |
| `name` | string | Display name in HomeKit (e.g., "John (VPN)") |

## HomeKit Accessory Types

| Feature | Accessory Type | States |
|---------|---------------|--------|
| Presence Detection | Occupancy Sensor | Occupied / Not Occupied |
| Anyone Home | Occupancy Sensor | Occupied / Not Occupied |
| Device Status | Occupancy Sensor | Occupied (Online) / Not Occupied (Offline) |
| Device Locate | Light Bulb | On (Blinking) / Off |
| Device Restart | Switch | Momentary |
| WAN Status | Occupancy Sensor | Occupied (Online) / Not Occupied (Offline) |
| Client Count | Light Sensor | Lux value = client count |
| WLAN Control | Switch | On (Enabled) / Off (Disabled) |
| Client Blocking | Switch | On (Blocked) / Off (Allowed) |
| VPN Presence | Occupancy Sensor | Occupied (Connected) / Not Occupied |
| VPN Client Count | Light Sensor | Lux value = VPN client count |
| VPN Client Status | Switch | On (Connected) / Off (Disconnected) - Read-only |

> **Note:** Device Status and WAN Status use Occupancy Sensors so that the tile highlights when online, providing a consistent visual experience with presence sensors.
>
> **Note:** VPN Client Status switches are informational only. VPN clients cannot be disconnected via the UniFi API - the switch reflects connection status but cannot control it.

## Finding MAC Addresses

You can find client MAC addresses in your UniFi Controller:

1. Go to **Clients**
2. Click on a client
3. The MAC address is shown in the details panel

Or via the command line:
```bash
# On macOS/Linux
arp -a

# On iOS
Settings → Wi-Fi → (i) next to your network
```

## Troubleshooting

### Connection Issues

- Ensure your UniFi Controller is accessible from the Homebridge host
- Check that the API Key is correct
- For self-signed certificates, set `verifySSL` to `false`

### Presence Detection Issues

- The `awayDelay` setting helps with WiFi handoffs between APs
- Increase polling interval if you have many tracked clients
- Ensure MAC addresses are in the correct format (`aa:bb:cc:dd:ee:ff`)

### Debug Logging

Enable debug logging in the config:
```json
{
  "debug": true
}
```

Or start Homebridge with debug:
```bash
homebridge -D
```

## Development

```bash
# Clone repository
git clone https://github.com/yourusername/homebridge-unifi-network.git
cd homebridge-unifi-network

# Install dependencies
npm install

# Build
npm run build

# Link for development
npm link

# Watch mode (rebuilds on changes)
npm run watch
```

## Related Projects

- [UnifiUtils](https://github.com/Joys-Advisory-Partners-Unifi/UnifiUtils) - Java UniFi API wrapper
- [UniFiHomeKit](https://github.com/Joys-Advisory-Partners-Unifi/UniFiHomeKit) - Java HomeKit-friendly wrapper
- [JSONUtils](https://github.com/Joys-Advisory-Partners-Unifi/JSONUtils) - JSON utility library

## License

This project is licensed under the Apache License 2.0 - see the [LICENSE](LICENSE) file for details.

## Contributing

Contributions are welcome! Please follow these guidelines:

1. **Fork the repository** and create your branch from `master`
2. **Follow the existing code style** and conventions
3. **Test your changes** thoroughly with your Homebridge setup
4. **Update documentation** if you're changing functionality
5. **Submit a pull request** with a clear description of your changes

### Reporting Issues

- Use GitHub Issues to report bugs or request features
- Include relevant details: Node.js version, Homebridge version, UniFi Controller version
- Provide configuration (redact sensitive info) and error logs when possible
