/*
 * Copyright 2026 Roger Joys
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import { Logger } from 'homebridge';
import { UnifiJavaBridge, Client, Device, WirelessNetwork, SiteHealth, JavaBridgeConfig, VpnClient } from './javaBridge';
import {
  UnifiClient,
  UnifiDevice,
  UnifiSiteHealth,
  UnifiWlan,
  UnifiVpnClient,
  DeviceState,
} from './unifiTypes';

/**
 * Adapter that wraps UnifiJavaBridge to provide the same interface as UnifiApi
 * This allows existing accessories to work without modification
 */
export class UnifiApiAdapter {
  private readonly bridge: UnifiJavaBridge;
  private readonly log: Logger;

  // Store Java objects for control operations (e.g., setWlanEnabled needs the Java object's method)
  private wlanObjects: Map<string, WirelessNetwork> = new Map();
  private deviceObjects: Map<string, Device> = new Map();
  private clientObjects: Map<string, Client> = new Map();

  constructor(config: JavaBridgeConfig, log: Logger) {
    this.bridge = new UnifiJavaBridge(config, log);
    this.log = log;
  }

  /**
   * Initialize the Java bridge
   */
  async initialize(): Promise<void> {
    await this.bridge.initialize();
  }

  // ==========================================
  // Site Health
  // ==========================================

  async getHealth(): Promise<UnifiSiteHealth[]> {
    this.log.debug('Fetching site health via Java bridge');
    const health: SiteHealth = this.bridge.getHealth();
    return this.convertSiteHealth(health);
  }

  async isWanOnline(): Promise<boolean> {
    return this.bridge.isInternetOnline();
  }

  // ==========================================
  // Clients
  // ==========================================

  async getActiveClients(): Promise<UnifiClient[]> {
    this.log.debug('Fetching active clients via Java bridge');
    const clients = this.bridge.getActiveClients();

    // Update client cache
    for (const client of clients) {
      this.clientObjects.set(client.mac.toLowerCase(), client);
    }

    return clients.map((client) => this.convertClient(client));
  }

  async getAllClients(): Promise<UnifiClient[]> {
    this.log.debug('Fetching all clients via Java bridge');
    const clients = this.bridge.getAllClients();

    // Clear and rebuild client cache
    this.clientObjects.clear();
    for (const client of clients) {
      this.clientObjects.set(client.mac.toLowerCase(), client);
    }

    return clients.map((client) => this.convertClient(client));
  }

  async blockClient(mac: string): Promise<void> {
    const client = this.clientObjects.get(mac.toLowerCase());
    if (client) {
      this.log.debug(`Calling block() on client: ${mac}`);
      client.block();
    } else {
      this.log.error(`Client not found in cache: ${mac}`);
    }
  }

  async unblockClient(mac: string): Promise<void> {
    const client = this.clientObjects.get(mac.toLowerCase());
    if (client) {
      this.log.debug(`Calling unblock() on client: ${mac}`);
      client.unblock();
    } else {
      this.log.error(`Client not found in cache: ${mac}`);
    }
  }

  async setClientBlocked(mac: string, blocked: boolean): Promise<void> {
    if (blocked) {
      await this.blockClient(mac);
    } else {
      await this.unblockClient(mac);
    }
  }

  async getBlockedClients(): Promise<UnifiClient[]> {
    this.log.debug('Fetching blocked clients via Java bridge');
    const clients = this.bridge.getBlockedClients();

    // Update client cache
    for (const client of clients) {
      this.clientObjects.set(client.mac.toLowerCase(), client);
    }

    return clients.map((client) => this.convertClient(client));
  }

  // ==========================================
  // Devices
  // ==========================================

  async getDevices(): Promise<UnifiDevice[]> {
    this.log.debug('Fetching devices via Java bridge');
    const devices = this.bridge.getDevices();

    // Clear and rebuild device cache
    this.deviceObjects.clear();
    const result: UnifiDevice[] = [];

    for (const device of devices) {
      // Store Java object for control operations
      this.deviceObjects.set(device.mac.toLowerCase(), device);
      result.push(this.convertDevice(device));
    }

    return result;
  }

  async restartDevice(mac: string): Promise<void> {
    this.log.info(`Restarting device: ${mac}`);
    const device = this.deviceObjects.get(mac.toLowerCase());
    if (device) {
      device.restart();
    } else {
      // Try to fetch the device directly
      const fetchedDevice = this.bridge.getDevice(mac);
      if (fetchedDevice) {
        fetchedDevice.restart();
      } else {
        this.log.error(`Device not found: ${mac}`);
      }
    }
  }

  async setDeviceLocate(mac: string, enabled: boolean): Promise<void> {
    this.log.info(`${enabled ? 'Enabling' : 'Disabling'} locate for device: ${mac}`);
    const device = this.deviceObjects.get(mac.toLowerCase());
    if (device) {
      device.setLocate(enabled);
    } else {
      // Try to fetch the device directly
      const fetchedDevice = this.bridge.getDevice(mac);
      if (fetchedDevice) {
        fetchedDevice.setLocate(enabled);
      } else {
        this.log.error(`Device not found: ${mac}`);
      }
    }
  }

  // ==========================================
  // Wireless Networks
  // ==========================================

  async getWlans(): Promise<UnifiWlan[]> {
    this.log.debug('Fetching wireless networks via Java bridge');
    const wlans = this.bridge.getWirelessNetworks();

    // Clear and rebuild WLAN cache
    this.wlanObjects.clear();
    const result: UnifiWlan[] = [];

    for (const wlan of wlans) {
      // Store Java object for control operations
      this.wlanObjects.set(wlan.id, wlan);
      result.push(this.convertWlan(wlan));
    }

    return result;
  }

  async setWlanEnabled(wlanId: string, enabled: boolean): Promise<void> {
    const wlan = this.wlanObjects.get(wlanId);
    if (wlan) {
      this.log.debug(`Calling setEnabled(${enabled}) on WLAN ID: ${wlanId}`);
      wlan.setEnabled(enabled);
    } else {
      this.log.error(`WLAN not found in cache: ${wlanId}`);
    }
  }

  // ==========================================
  // VPN Clients
  // ==========================================

  async getVpnClients(): Promise<UnifiVpnClient[]> {
    this.log.debug('Fetching VPN clients via Java bridge');
    const clients = this.bridge.getVpnClients();
    return clients.map((client) => this.convertVpnClient(client));
  }

  async getConnectedVpnClients(): Promise<UnifiVpnClient[]> {
    this.log.debug('Fetching connected VPN clients via Java bridge');
    const clients = this.bridge.getConnectedVpnClients();
    return clients.map((client) => this.convertVpnClient(client));
  }

  async isVpnUserConnected(userName: string): Promise<boolean> {
    return this.bridge.isVpnUserConnected(userName);
  }

  async getConnectedVpnClientCount(): Promise<number> {
    return this.bridge.getConnectedVpnClientCount();
  }

  // ==========================================
  // Type Converters
  // ==========================================

  private convertSiteHealth(health: SiteHealth): UnifiSiteHealth[] {
    // Convert single SiteHealth object to array of subsystems
    const subsystems: UnifiSiteHealth[] = [];

    // WAN subsystem
    subsystems.push({
      subsystem: 'wan',
      status: health.wanOnline ? 'ok' : 'offline',
      latency: health.ispLatency,
    });

    // WLAN subsystem
    subsystems.push({
      subsystem: 'wlan',
      status: health.wlanOnline ? 'ok' : 'offline',
    });

    // LAN subsystem
    subsystems.push({
      subsystem: 'lan',
      status: health.lanOnline ? 'ok' : 'offline',
    });

    // VPN subsystem
    subsystems.push({
      subsystem: 'vpn',
      status: health.vpnOnline ? 'ok' : 'offline',
    });

    return subsystems;
  }

  private convertClient(client: Client): UnifiClient {
    return {
      _id: client.mac, // Use MAC as ID since Java bridge doesn't expose _id
      mac: client.mac,
      ip: client.ipAddress || undefined,
      hostname: client.hostname || undefined,
      name: client.name || undefined,
      is_wired: client.wired,
      is_guest: client.guest,
      blocked: client.blocked,
      essid: client.ssid || undefined,
      ap_mac: client.apMac || undefined,
      rssi: client.rssi,
      signal: client.signal,
      last_seen: client.lastSeen,
    };
  }

  private convertDevice(device: Device): UnifiDevice {
    return {
      _id: device.mac, // Use MAC as ID since Java bridge doesn't expose _id
      mac: device.mac,
      ip: device.ipAddress || '',
      name: device.name || undefined,
      model: device.model,
      type: this.convertDeviceType(device.type),
      version: device.firmwareVersion || '',
      adopted: true, // Assume adopted if returned by API
      state: device.online ? DeviceState.Connected : DeviceState.Disconnected,
      upgradable: device.upgradeAvailable,
      locating: false, // Java bridge doesn't expose this
      uptime: device.uptime,
    };
  }

  private convertDeviceType(javaType: string): string {
    // Map Java DeviceType enum names to UniFi type prefixes
    switch (javaType) {
      case 'GATEWAY':
        return 'ugw';
      case 'ACCESS_POINT':
        return 'uap';
      case 'SWITCH':
        return 'usw';
      default:
        return javaType.toLowerCase();
    }
  }

  private convertWlan(wlan: WirelessNetwork): UnifiWlan {
    return {
      _id: wlan.id,
      name: wlan.ssid,
      enabled: wlan.enabled,
      security: wlan.securityMode,
      is_guest: wlan.guestNetwork,
      hide_ssid: false, // Java bridge doesn't expose this
    };
  }

  private convertVpnClient(client: VpnClient): UnifiVpnClient {
    return {
      id: client.id,
      user: client.user,
      tunnelIp: client.tunnelIp,
      remoteIp: client.remoteIp,
      vpnType: client.vpnType,
      interface: client.interface,
      up: client.up,
      uptime: client.uptime,
      lastSeen: client.lastSeen,
      rxBytes: client.rxBytes,
      txBytes: client.txBytes,
      rxRate: client.rxRate,
      txRate: client.txRate,
    };
  }
}
