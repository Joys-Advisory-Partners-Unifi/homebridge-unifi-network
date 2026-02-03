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
import { importClass, appendClasspath } from 'java-bridge';
import { Logger } from 'homebridge';
import * as path from 'path';

// Java class type definitions
interface JavaJsonObject {
  toStringSync(): string;
  hasSync(key: string): boolean;
  getSync(key: string): JavaJsonElement;
  getAsJsonArraySync(key: string): JavaJsonArray;
  getAsJsonObjectSync(key: string): JavaJsonObject;
}

interface JavaJsonElement {
  toStringSync(): string;
  isJsonArraySync(): boolean;
  isJsonObjectSync(): boolean;
  getAsStringSync(): string;
  getAsIntSync(): number;
  getAsBooleanSync(): boolean;
}

interface JavaJsonArray {
  sizeSync(): number;
  getSync(index: number): JavaJsonElement;
  toStringSync(): string;
}

interface JavaList<T> {
  sizeSync(): number;
  getSync(index: number): T;
  isEmptySync(): boolean;
}

interface JavaOptional<T> {
  isPresentSync(): boolean;
  getSync(): T;
  orElseSync(other: T): T;
}

// UniFiHomeKit Java class interfaces
interface JavaWanStatus {
  getDisplayNameSync(): string;
  nameSync(): string;
}

interface JavaSiteHealth {
  isWanOnlineSync(): boolean;
  isWlanHealthySync(): boolean;
  isLanHealthySync(): boolean;
  isVpnHealthySync(): boolean;
  getIspLatencySync(): number;
  getWanStatusSync(): JavaWanStatus;
  getTotalClientCountSync(): number;
}

interface JavaDevice {
  getMacSync(): string;
  getNameSync(): string;
  getModelSync(): string;
  getTypeSync(): JavaDeviceType;
  isOnlineSync(): boolean;
  getIpSync(): string;
  getFirmwareVersionSync(): string;
  hasUpgradeAvailableSync(): boolean;
  getUptimeSync(): number;
  restartSync(): boolean;
  upgradeSync(): boolean;
  setLocateSync(enabled: boolean): boolean;
  forceProvisionSync(): boolean;
}

interface JavaDeviceType {
  nameSync(): string;
}

interface JavaClient {
  getMacSync(): string;
  getNameSync(): string;
  getHostnameSync(): string;
  getIpSync(): string;
  isWiredSync(): boolean;
  isGuestSync(): boolean;
  isBlockedSync(): boolean;
  getSignalQualitySync(): number;
  getSignalStrengthSync(): number;
  getEssidSync(): string;
  getConnectedDeviceMacSync(): string;
  getLastSeenSync(): number;
  blockSync(): boolean;
  unblockSync(): boolean;
  kickSync(): boolean;
}

interface JavaWirelessNetwork {
  getIdSync(): string;
  getSsidSync(): string;
  isEnabledSync(): boolean;
  isGuestNetworkSync(): boolean;
  getSecuritySync(): string;
  setEnabledSync(enabled: boolean): void;
}

interface JavaVpnClient {
  getIdSync(): string;
  getUserSync(): string;
  getDisplayNameSync(): string;
  getSiteIdSync(): string;
  getNetworkIdSync(): string;
  getPeerIdSync(): string;
  getTunnelIpSync(): string;
  getRemoteIpSync(): string;
  getInterfaceSync(): string;
  getVpnTypeSync(): string;
  isWireGuardSync(): boolean;
  isUpSync(): boolean;
  isConnectedSync(): boolean;
  getUptimeSync(): number;
  getLastSeenSync(): number;
  getAssocTimeSync(): number;
  getRxBytesSync(): number;
  getTxBytesSync(): number;
  getRxRateSync(): number;
  getTxRateSync(): number;
}

interface JavaNetwork {
  getIdSync(): string;
  getNameSync(): string;
  getPurposeSync(): string;
  getVlanSync(): number;
  getSubnetSync(): string;
  isEnabledSync(): boolean;
}

interface JavaUnifiController {
  getHealthSync(): JavaSiteHealth;
  isInternetOnlineSync(): boolean;
  getInternetLatencySync(): number;
  getDevicesSync(): JavaList<JavaDevice>;
  getDeviceSync(mac: string): JavaOptional<JavaDevice>;
  getDeviceByNameSync(name: string): JavaOptional<JavaDevice>;
  getAccessPointsSync(): JavaList<JavaDevice>;
  getSwitchesSync(): JavaList<JavaDevice>;
  getGatewaysSync(): JavaList<JavaDevice>;
  getOfflineDevicesSync(): JavaList<JavaDevice>;
  getUpgradableDevicesSync(): JavaList<JavaDevice>;
  getActiveClientsSync(): JavaList<JavaClient>;
  getAllClientsSync(): JavaList<JavaClient>;
  isClientConnectedSync(mac: string): boolean;
  getActiveClientSync(mac: string): JavaOptional<JavaClient>;
  getClientSync(mac: string): JavaOptional<JavaClient>;
  getGuestClientsSync(): JavaList<JavaClient>;
  getBlockedClientsSync(): JavaList<JavaClient>;
  getNetworksSync(): JavaList<JavaNetwork>;
  getWirelessNetworksSync(): JavaList<JavaWirelessNetwork>;
  getWirelessNetworkSync(ssid: string): JavaOptional<JavaWirelessNetwork>;
  getVpnClientsSync(): JavaList<JavaVpnClient>;
  getConnectedVpnClientsSync(): JavaList<JavaVpnClient>;
  isVpnUserConnectedSync(userName: string): boolean;
  getVpnClientSync(userName: string): JavaOptional<JavaVpnClient>;
  getConnectedVpnClientCountSync(): number;
  getEventsSync(): JavaJsonArray;
  getAlarmsSync(): JavaJsonArray;
  archiveAllAlarmsSync(): boolean;
  getSysInfoSync(): JavaJsonObject;
  getOnlineDeviceCountSync(): number;
  getConnectedClientCountSync(): number;
}

// TypeScript model interfaces (converted from Java)
export interface SiteHealth {
  wanOnline: boolean;
  wlanOnline: boolean;
  lanOnline: boolean;
  vpnOnline: boolean;
  ispLatency: number;
  wanStatus: string;
}

export interface Device {
  mac: string;
  name: string;
  model: string;
  type: string;
  online: boolean;
  ipAddress: string;
  firmwareVersion: string;
  upgradeAvailable: boolean;
  uptime: number;
  restart: () => void;
  upgrade: () => void;
  setLocate: (enabled: boolean) => void;
  forceProvision: () => void;
}

export interface Client {
  mac: string;
  name: string;
  hostname: string;
  ipAddress: string;
  wired: boolean;
  wireless: boolean;
  guest: boolean;
  blocked: boolean;
  signal: number;
  rssi: number;
  ssid: string;
  apMac: string;
  lastSeen: number;
  block: () => void;
  unblock: () => void;
  kick: () => void;
}

export interface WirelessNetwork {
  id: string;
  ssid: string;
  enabled: boolean;
  guestNetwork: boolean;
  securityMode: string;
  setEnabled: (enabled: boolean) => void;
}

export interface Network {
  id: string;
  name: string;
  purpose: string;
  vlan: number;
  subnet: string;
  enabled: boolean;
}

export interface VpnClient {
  id: string;
  user: string;
  displayName: string;
  siteId: string;
  networkId: string;
  peerId: string;
  tunnelIp: string;
  remoteIp: string;
  interface: string;
  vpnType: string;
  isWireGuard: boolean;
  up: boolean;
  connected: boolean;
  uptime: number;
  lastSeen: number;
  assocTime: number;
  rxBytes: number;
  txBytes: number;
  rxRate: number;
  txRate: number;
}

export interface JavaBridgeConfig {
  host: string;
  apiKey: string;
  site: string;
}

/**
 * Java Bridge for UniFiHomeKit
 * Uses java-bridge to call the Java UnifiController directly
 */
export class UnifiJavaBridge {
  private controller: JavaUnifiController | null = null;
  private readonly log: Logger;
  private readonly config: JavaBridgeConfig;
  private initialized = false;

  constructor(config: JavaBridgeConfig, log: Logger) {
    this.config = config;
    this.log = log;
  }

  /**
   * Initialize the Java bridge and load the JARs
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    try {
      this.log.info('Initializing Java bridge...');

      // Get the lib directory path - go up from dist/api to project root, then to lib
      // __dirname in compiled JS will be: /path/to/project/dist/api
      const projectRoot = path.resolve(__dirname, '..', '..');
      const libDir = path.join(projectRoot, 'lib');

      this.log.debug(`Project root: ${projectRoot}`);
      this.log.debug(`Lib directory: ${libDir}`);

      // Build list of JAR files
      const jars = [
        'slf4j-api-2.0.17.jar',      // Load SLF4J first (logging dependency)
        'slf4j-simple-2.0.17.jar',
        'gson-2.11.0.jar',
        'JSONUtils-1.0.1.jar',
        'UnifiUtils-1.0.2.jar',
        'UniFiHomeKit-1.0.2.jar',
      ];

      // Add all JARs to classpath
      for (const jar of jars) {
        const jarPath = path.join(libDir, jar);
        this.log.debug(`Adding to classpath: ${jarPath}`);
        appendClasspath(jarPath);
      }

      // Import the UnifiController class
      this.log.debug('Importing UnifiController class...');
      const UnifiController = importClass('org.jfmt.unifihomekit.UnifiController');

      // Create controller instance
      this.log.debug('Creating UnifiController instance...');
      this.controller = new UnifiController(
        this.config.host,
        this.config.apiKey,
        this.config.site,
      ) as unknown as JavaUnifiController;

      this.initialized = true;
      this.log.info('Java bridge initialized successfully');
    } catch (error) {
      this.log.error('Failed to initialize Java bridge:', error);
      throw error;
    }
  }

  private ensureInitialized(): void {
    if (!this.controller) {
      throw new Error('Java bridge not initialized. Call initialize() first.');
    }
  }

  // ==========================================
  // Site Health
  // ==========================================

  getHealth(): SiteHealth {
    this.ensureInitialized();
    const health = this.controller!.getHealthSync();
    return {
      wanOnline: health.isWanOnlineSync(),
      wlanOnline: health.isWlanHealthySync(),
      lanOnline: health.isLanHealthySync(),
      vpnOnline: health.isVpnHealthySync(),
      ispLatency: health.getIspLatencySync(),
      wanStatus: health.getWanStatusSync().getDisplayNameSync(),
    };
  }

  isInternetOnline(): boolean {
    this.ensureInitialized();
    return this.controller!.isInternetOnlineSync();
  }

  getInternetLatency(): number {
    this.ensureInitialized();
    return this.controller!.getInternetLatencySync();
  }

  // ==========================================
  // Devices
  // ==========================================

  getDevices(): Device[] {
    this.ensureInitialized();
    return this.convertJavaList(this.controller!.getDevicesSync(), this.convertDevice.bind(this));
  }

  getDevice(mac: string): Device | undefined {
    this.ensureInitialized();
    const optional = this.controller!.getDeviceSync(mac);
    return optional.isPresentSync() ? this.convertDevice(optional.getSync()) : undefined;
  }

  getDeviceByName(name: string): Device | undefined {
    this.ensureInitialized();
    const optional = this.controller!.getDeviceByNameSync(name);
    return optional.isPresentSync() ? this.convertDevice(optional.getSync()) : undefined;
  }

  getAccessPoints(): Device[] {
    this.ensureInitialized();
    return this.convertJavaList(this.controller!.getAccessPointsSync(), this.convertDevice.bind(this));
  }

  getSwitches(): Device[] {
    this.ensureInitialized();
    return this.convertJavaList(this.controller!.getSwitchesSync(), this.convertDevice.bind(this));
  }

  getGateways(): Device[] {
    this.ensureInitialized();
    return this.convertJavaList(this.controller!.getGatewaysSync(), this.convertDevice.bind(this));
  }

  getOfflineDevices(): Device[] {
    this.ensureInitialized();
    return this.convertJavaList(this.controller!.getOfflineDevicesSync(), this.convertDevice.bind(this));
  }

  getUpgradableDevices(): Device[] {
    this.ensureInitialized();
    return this.convertJavaList(this.controller!.getUpgradableDevicesSync(), this.convertDevice.bind(this));
  }

  // ==========================================
  // Clients
  // ==========================================

  getActiveClients(): Client[] {
    this.ensureInitialized();
    return this.convertJavaList(this.controller!.getActiveClientsSync(), this.convertClient.bind(this));
  }

  getAllClients(): Client[] {
    this.ensureInitialized();
    return this.convertJavaList(this.controller!.getAllClientsSync(), this.convertClient.bind(this));
  }

  isClientConnected(mac: string): boolean {
    this.ensureInitialized();
    return this.controller!.isClientConnectedSync(mac);
  }

  getActiveClient(mac: string): Client | undefined {
    this.ensureInitialized();
    const optional = this.controller!.getActiveClientSync(mac);
    return optional.isPresentSync() ? this.convertClient(optional.getSync()) : undefined;
  }

  getClient(mac: string): Client | undefined {
    this.ensureInitialized();
    const optional = this.controller!.getClientSync(mac);
    return optional.isPresentSync() ? this.convertClient(optional.getSync()) : undefined;
  }

  getGuestClients(): Client[] {
    this.ensureInitialized();
    return this.convertJavaList(this.controller!.getGuestClientsSync(), this.convertClient.bind(this));
  }

  getBlockedClients(): Client[] {
    this.ensureInitialized();
    return this.convertJavaList(this.controller!.getBlockedClientsSync(), this.convertClient.bind(this));
  }

  // ==========================================
  // Networks
  // ==========================================

  getNetworks(): Network[] {
    this.ensureInitialized();
    return this.convertJavaList(this.controller!.getNetworksSync(), this.convertNetwork.bind(this));
  }

  getWirelessNetworks(): WirelessNetwork[] {
    this.ensureInitialized();
    return this.convertJavaList(this.controller!.getWirelessNetworksSync(), this.convertWirelessNetwork.bind(this));
  }

  getWirelessNetwork(ssid: string): WirelessNetwork | undefined {
    this.ensureInitialized();
    const optional = this.controller!.getWirelessNetworkSync(ssid);
    return optional.isPresentSync() ? this.convertWirelessNetwork(optional.getSync()) : undefined;
  }

  // ==========================================
  // VPN Clients
  // ==========================================

  getVpnClients(): VpnClient[] {
    this.ensureInitialized();
    return this.convertJavaList(this.controller!.getVpnClientsSync(), this.convertVpnClient.bind(this));
  }

  getConnectedVpnClients(): VpnClient[] {
    this.ensureInitialized();
    return this.convertJavaList(this.controller!.getConnectedVpnClientsSync(), this.convertVpnClient.bind(this));
  }

  isVpnUserConnected(userName: string): boolean {
    this.ensureInitialized();
    return this.controller!.isVpnUserConnectedSync(userName);
  }

  getVpnClient(userName: string): VpnClient | undefined {
    this.ensureInitialized();
    const optional = this.controller!.getVpnClientSync(userName);
    return optional.isPresentSync() ? this.convertVpnClient(optional.getSync()) : undefined;
  }

  getConnectedVpnClientCount(): number {
    this.ensureInitialized();
    return this.controller!.getConnectedVpnClientCountSync();
  }

  // ==========================================
  // Events & Alarms
  // ==========================================

  getEvents(): unknown[] {
    this.ensureInitialized();
    const jsonArray = this.controller!.getEventsSync();
    return JSON.parse(jsonArray.toStringSync());
  }

  getAlarms(): unknown[] {
    this.ensureInitialized();
    const jsonArray = this.controller!.getAlarmsSync();
    return JSON.parse(jsonArray.toStringSync());
  }

  archiveAllAlarms(): boolean {
    this.ensureInitialized();
    return this.controller!.archiveAllAlarmsSync();
  }

  // ==========================================
  // System Info
  // ==========================================

  getSysInfo(): Record<string, unknown> {
    this.ensureInitialized();
    const jsonObject = this.controller!.getSysInfoSync();
    return JSON.parse(jsonObject.toStringSync());
  }

  // ==========================================
  // Convenience Methods
  // ==========================================

  getOnlineDeviceCount(): number {
    this.ensureInitialized();
    return this.controller!.getOnlineDeviceCountSync();
  }

  getConnectedClientCount(): number {
    this.ensureInitialized();
    return this.controller!.getConnectedClientCountSync();
  }

  // ==========================================
  // Private Helpers
  // ==========================================

  private convertJavaList<T, R>(list: JavaList<T>, converter: (item: T) => R): R[] {
    const result: R[] = [];
    const size = list.sizeSync();
    for (let i = 0; i < size; i++) {
      result.push(converter(list.getSync(i)));
    }
    return result;
  }

  private convertDevice(javaDevice: JavaDevice): Device {
    return {
      mac: javaDevice.getMacSync(),
      name: javaDevice.getNameSync(),
      model: javaDevice.getModelSync(),
      type: javaDevice.getTypeSync().nameSync(),
      online: javaDevice.isOnlineSync(),
      ipAddress: javaDevice.getIpSync() || '',
      firmwareVersion: javaDevice.getFirmwareVersionSync() || '',
      upgradeAvailable: javaDevice.hasUpgradeAvailableSync(),
      uptime: Number(javaDevice.getUptimeSync()),
      restart: () => javaDevice.restartSync(),
      upgrade: () => javaDevice.upgradeSync(),
      setLocate: (enabled: boolean) => javaDevice.setLocateSync(enabled),
      forceProvision: () => javaDevice.forceProvisionSync(),
    };
  }

  private convertClient(javaClient: JavaClient): Client {
    const isWired = javaClient.isWiredSync();
    return {
      mac: javaClient.getMacSync(),
      name: javaClient.getNameSync() || '',
      hostname: javaClient.getHostnameSync() || '',
      ipAddress: javaClient.getIpSync() || '',
      wired: isWired,
      wireless: !isWired,
      guest: javaClient.isGuestSync(),
      blocked: javaClient.isBlockedSync(),
      signal: javaClient.getSignalQualitySync(),
      rssi: javaClient.getSignalStrengthSync(),
      ssid: javaClient.getEssidSync() || '',
      apMac: javaClient.getConnectedDeviceMacSync() || '',
      lastSeen: Number(javaClient.getLastSeenSync()),
      block: () => javaClient.blockSync(),
      unblock: () => javaClient.unblockSync(),
      kick: () => javaClient.kickSync(),
    };
  }

  private convertWirelessNetwork(javaWlan: JavaWirelessNetwork): WirelessNetwork {
    return {
      id: javaWlan.getIdSync(),
      ssid: javaWlan.getSsidSync(),
      enabled: javaWlan.isEnabledSync(),
      guestNetwork: javaWlan.isGuestNetworkSync(),
      securityMode: javaWlan.getSecuritySync(),
      setEnabled: (enabled: boolean) => javaWlan.setEnabledSync(enabled),
    };
  }

  private convertNetwork(javaNetwork: JavaNetwork): Network {
    return {
      id: javaNetwork.getIdSync(),
      name: javaNetwork.getNameSync(),
      purpose: javaNetwork.getPurposeSync(),
      vlan: javaNetwork.getVlanSync(),
      subnet: javaNetwork.getSubnetSync(),
      enabled: javaNetwork.isEnabledSync(),
    };
  }

  private convertVpnClient(javaVpnClient: JavaVpnClient): VpnClient {
    return {
      id: javaVpnClient.getIdSync(),
      user: javaVpnClient.getUserSync() || '',
      displayName: javaVpnClient.getDisplayNameSync() || '',
      siteId: javaVpnClient.getSiteIdSync() || '',
      networkId: javaVpnClient.getNetworkIdSync() || '',
      peerId: javaVpnClient.getPeerIdSync() || '',
      tunnelIp: javaVpnClient.getTunnelIpSync() || '',
      remoteIp: javaVpnClient.getRemoteIpSync() || '',
      interface: javaVpnClient.getInterfaceSync() || '',
      vpnType: javaVpnClient.getVpnTypeSync() || '',
      isWireGuard: javaVpnClient.isWireGuardSync(),
      up: javaVpnClient.isUpSync(),
      connected: javaVpnClient.isConnectedSync(),
      uptime: Number(javaVpnClient.getUptimeSync()),
      lastSeen: Number(javaVpnClient.getLastSeenSync()),
      assocTime: Number(javaVpnClient.getAssocTimeSync()),
      rxBytes: Number(javaVpnClient.getRxBytesSync()),
      txBytes: Number(javaVpnClient.getTxBytesSync()),
      rxRate: Number(javaVpnClient.getRxRateSync()),
      txRate: Number(javaVpnClient.getTxRateSync()),
    };
  }
}
