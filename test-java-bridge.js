/**
 * Test script for the Java Bridge integration
 * Run with: node test-java-bridge.js
 */

const path = require('path');

// Mock logger for testing
const log = {
  info: (...args) => console.log('[INFO]', ...args),
  debug: (...args) => console.log('[DEBUG]', ...args),
  warn: (...args) => console.warn('[WARN]', ...args),
  error: (...args) => console.error('[ERROR]', ...args),
};

// Configuration - UPDATE THESE VALUES
const config = {
  host: 'https://jfhr-gateway.jfmt-pdx.net',  // Your UniFi controller URL
  apiKey: '7oChhXYFRxCLAZae6R8uIY1FLQH6b3GN',        // Your API key
  site: 'default',               // Your site name
};

async function main() {
  console.log('='.repeat(50));
  console.log('Java Bridge Test');
  console.log('='.repeat(50));

  try {
    // Import the compiled bridge
    const { UnifiJavaBridge } = require('./dist/api/javaBridge');

    console.log('\n1. Creating Java Bridge...');
    const bridge = new UnifiJavaBridge(config, log);

    console.log('\n2. Initializing (loading JARs)...');
    await bridge.initialize();
    console.log('   Initialization successful!');

    console.log('\n3. Testing API calls...');

    // Test: Get Health
    console.log('\n   [Health Check]');
    const health = bridge.getHealth();
    console.log('   - WAN Online:', health.wanOnline);
    console.log('   - WLAN Online:', health.wlanOnline);
    console.log('   - LAN Online:', health.lanOnline);
    console.log('   - ISP Latency:', health.ispLatency, 'ms');

    // Test: Get Devices
    console.log('\n   [Devices]');
    const devices = bridge.getDevices();
    console.log('   - Total devices:', devices.length);
    devices.slice(0, 5).forEach(d => {
      console.log(`     - ${d.name} (${d.model}) - ${d.online ? 'Online' : 'Offline'}`);
    });
    if (devices.length > 5) {
      console.log(`     ... and ${devices.length - 5} more`);
    }

    // Test: Get Active Clients
    console.log('\n   [Active Clients]');
    const clients = bridge.getActiveClients();
    console.log('   - Connected clients:', clients.length);
    clients.slice(0, 5).forEach(c => {
      const name = c.name || c.hostname || c.mac;
      console.log(`     - ${name} (${c.ipAddress}) - ${c.wireless ? 'WiFi' : 'Wired'}`);
    });
    if (clients.length > 5) {
      console.log(`     ... and ${clients.length - 5} more`);
    }

    // Test: Get Wireless Networks
    console.log('\n   [Wireless Networks]');
    const wlans = bridge.getWirelessNetworks();
    console.log('   - Total SSIDs:', wlans.length);
    wlans.forEach(w => {
      console.log(`     - ${w.ssid} - ${w.enabled ? 'Enabled' : 'Disabled'}`);
    });

    console.log('\n' + '='.repeat(50));
    console.log('All tests passed! Java Bridge is working.');
    console.log('='.repeat(50));

  } catch (error) {
    console.error('\n[ERROR] Test failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

main();
