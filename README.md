# homebridge-unifi-network

A Homebridge plugin for UniFi Network integration - presence detection, device status monitoring, and network control.

## Features

- **Presence Detection** - Track when devices connect/disconnect from your network (Occupancy Sensors)
- **Anyone Home Sensor** - Combined sensor that shows occupied when any tracked device is present
- **Device Monitoring** - Monitor Access Points, Switches, and Gateways (Contact Sensors for online/offline)
- **Device Locate** - Blink device LEDs via HomeKit (Light Bulb accessory)
- **Device Restart** - Restart devices via HomeKit (Switch accessory)
- **WAN Status** - Monitor internet connectivity (Contact Sensor)
- **WLAN Control** - Enable/disable wireless networks (Switch accessory)

## Installation

### Via Homebridge UI

1. Search for `homebridge-unifi-network` in the Homebridge UI
2. Click Install
3. Configure the plugin via the UI

### Via npm

```bash
npm install -g homebridge-unifi-network
```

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

## HomeKit Accessory Types

| Feature | Accessory Type | States |
|---------|---------------|--------|
| Presence Detection | Occupancy Sensor | Occupied / Not Occupied |
| Anyone Home | Occupancy Sensor | Occupied / Not Occupied |
| Device Status | Occupancy Sensor | Occupied (Online) / Not Occupied (Offline) |
| Device Locate | Light Bulb | On (Blinking) / Off |
| Device Restart | Switch | Momentary |
| WAN Status | Occupancy Sensor | Occupied (Online) / Not Occupied (Offline) |
| WLAN Control | Switch | On (Enabled) / Off (Disabled) |

> **Note:** Device Status and WAN Status use Occupancy Sensors so that the tile highlights when online, providing a consistent visual experience with presence sensors.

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

- [UnifiUtils](../UnifiUtils) - Java UniFi API wrapper
- [UniFiHomeKit](../UniFiHomeKit) - Java HomeKit-friendly wrapper

## License

This project is licensed under the Apache License 2.0 - see the [LICENSE](LICENSE) file for details.

## Contributing

Contributions are welcome! Please follow these guidelines:

1. **Fork the repository** and create your branch from `main`
2. **Follow the existing code style** and conventions
3. **Test your changes** thoroughly with your Homebridge setup
4. **Update documentation** if you're changing functionality
5. **Submit a pull request** with a clear description of your changes

### Reporting Issues

- Use GitHub Issues to report bugs or request features
- Include relevant details: Node.js version, Homebridge version, UniFi Controller version
- Provide configuration (redact sensitive info) and error logs when possible
