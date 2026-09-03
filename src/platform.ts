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
import {
  API,
  DynamicPlatformPlugin,
  Logger,
  PlatformAccessory,
  PlatformConfig,
  Service,
  Characteristic,
} from 'homebridge';

import { PLATFORM_NAME, PLUGIN_NAME, UnifiNetworkPlatformConfig, DEFAULT_CONFIG } from './settings';
import { UnifiApiAdapter } from './api/unifiApiAdapter';
import { DeviceType } from './api/unifiTypes';
import { PresenceSensorAccessory } from './accessories/presenceSensor';
import { DeviceAccessory } from './accessories/deviceAccessory';
import { WanStatusAccessory } from './accessories/wanStatusAccessory';
import { WlanSwitchAccessory } from './accessories/wlanSwitchAccessory';
import { AnyoneHomeSensorAccessory } from './accessories/anyoneHomeSensor';
import { ClientCountAccessory } from './accessories/clientCountAccessory';
import { ClientBlockAccessory } from './accessories/clientBlockAccessory';
import { VpnPresenceSensorAccessory } from './accessories/vpnPresenceSensor';
import { VpnClientCountAccessory } from './accessories/vpnClientCountAccessory';
import { VpnClientAccessory } from './accessories/vpnClientAccessory';

/**
 * UniFi Network Platform
 * Main plugin class that manages all accessories
 */
export class UnifiNetworkPlatform implements DynamicPlatformPlugin {
  public readonly Service: typeof Service;
  public readonly Characteristic: typeof Characteristic;
  public api!: UnifiApiAdapter;

  // Cached accessories
  private readonly accessories: PlatformAccessory[] = [];

  // Accessory handlers
  private presenceSensors: PresenceSensorAccessory[] = [];
  private deviceAccessories: DeviceAccessory[] = [];
  private wlanSwitches: WlanSwitchAccessory[] = [];
  private clientBlockAccessories: ClientBlockAccessory[] = [];
  private wanStatusAccessory?: WanStatusAccessory;
  private anyoneHomeAccessory?: AnyoneHomeSensorAccessory;
  private clientCountAccessory?: ClientCountAccessory;
  private vpnPresenceSensors: VpnPresenceSensorAccessory[] = [];
  private vpnClientCountAccessory?: VpnClientCountAccessory;
  private vpnClientAccessories: VpnClientAccessory[] = [];

  // Configuration
  private readonly config: UnifiNetworkPlatformConfig;

  // Polling timer
  private pollingTimer?: NodeJS.Timeout;

  constructor(
    public readonly log: Logger,
    config: PlatformConfig,
    public readonly homebridgeApi: API,
  ) {
    // Initialize HAP types
    this.Service = this.homebridgeApi.hap.Service;
    this.Characteristic = this.homebridgeApi.hap.Characteristic;

    // Merge config with defaults
    this.config = this.mergeConfig(config as unknown as Partial<UnifiNetworkPlatformConfig>);

    this.log.debug('Finished initializing platform:', this.config.name);

    // Validate configuration
    if (!this.config.controller.host || !this.config.controller.apiKey) {
      this.log.error('Missing required configuration: controller.host and controller.apiKey');
      return;
    }

    // Initialize API adapter (wraps Java bridge)
    this.api = new UnifiApiAdapter(
      {
        host: this.config.controller.host,
        apiKey: this.config.controller.apiKey,
        site: this.config.controller.site,
      },
      this.log,
    );

    // Register for the didFinishLaunching event
    this.homebridgeApi.on('didFinishLaunching', () => {
      this.log.debug('Executed didFinishLaunching callback');
      this.discoverDevices();
    });

    // Handle shutdown
    this.homebridgeApi.on('shutdown', () => {
      if (this.pollingTimer) {
        clearInterval(this.pollingTimer);
      }
    });
  }

  /**
   * Merge user config with defaults
   */
  private mergeConfig(userConfig: Partial<UnifiNetworkPlatformConfig>): UnifiNetworkPlatformConfig {
    return {
      name: userConfig.name ?? DEFAULT_CONFIG.name!,
      controller: { ...DEFAULT_CONFIG.controller!, ...userConfig.controller },
      presence: { ...DEFAULT_CONFIG.presence!, ...userConfig.presence },
      devices: { ...DEFAULT_CONFIG.devices!, ...userConfig.devices },
      network: { ...DEFAULT_CONFIG.network!, ...userConfig.network },
      wlan: { ...DEFAULT_CONFIG.wlan!, ...userConfig.wlan },
      clientBlocking: { ...DEFAULT_CONFIG.clientBlocking!, ...userConfig.clientBlocking },
      vpn: { ...DEFAULT_CONFIG.vpn!, ...userConfig.vpn },
      debug: userConfig.debug ?? DEFAULT_CONFIG.debug!,
    };
  }

  /**
   * Called when homebridge restores cached accessories
   */
  configureAccessory(accessory: PlatformAccessory): void {
    this.log.info('Loading accessory from cache:', accessory.displayName);
    this.accessories.push(accessory);
  }

  // Track discovered accessory UUIDs for cleanup
  private discoveredUUIDs: Set<string> = new Set();

  /**
   * Discover and register accessories
   */
  async discoverDevices(): Promise<void> {
    try {
      this.log.info('Discovering UniFi devices...');

      // Clear discovered UUIDs for this run
      this.discoveredUUIDs.clear();

      // Initialize Java bridge
      await this.api.initialize();

      // Test API connection
      await this.api.getHealth();
      this.log.info('Successfully connected to UniFi Controller');

      // Discover presence sensors
      if (this.config.presence.enabled && this.config.presence.clients.length > 0) {
        await this.discoverPresenceSensors();
      }

      // Discover network devices
      if (this.config.devices.enabled) {
        await this.discoverNetworkDevices();
      }

      // Setup WAN status sensor
      if (this.config.network.wanStatus) {
        this.setupWanStatusSensor();
      }

      // Setup client count sensor
      if (this.config.network.clientCount) {
        this.setupClientCountSensor();
      }

      // Discover WLANs
      if (this.config.wlan.enabled) {
        await this.discoverWlans();
      }

      // Setup Anyone Home sensor
      if (this.config.presence.enabled && this.config.presence.anyoneHome && this.presenceSensors.length > 0) {
        this.setupAnyoneHomeSensor();
      }

      // Discover clients for blocking
      if (this.config.clientBlocking.enabled) {
        await this.discoverClientsForBlocking();
      }

      // Discover VPN presence sensors
      if (this.config.vpn.enabled && this.config.vpn.presenceDetection && this.config.vpn.users.length > 0) {
        await this.discoverVpnPresence();
      }

      // Setup VPN client count sensor
      if (this.config.vpn.enabled && this.config.vpn.vpnClientCount) {
        this.setupVpnClientCountSensor();
      }

      // Discover VPN clients for blocking list (if both VPN and client blocking enabled)
      if (this.config.vpn.enabled && this.config.clientBlocking.enabled) {
        await this.discoverVpnClientsForBlocking();
      }

      // Clean up orphaned accessories
      this.cleanupOrphanedAccessories();

      // Start polling
      this.startPolling();

      this.log.info('Discovery complete');
    } catch (error) {
      this.log.error('Failed to discover devices:', error);
    }
  }

  /**
   * Clean up accessories that are no longer discovered
   */
  private cleanupOrphanedAccessories(): void {
    const orphaned = this.accessories.filter((a) => !this.discoveredUUIDs.has(a.UUID));

    if (orphaned.length === 0) return;

    // Guard: if more than half the cached accessories would be removed, the API likely
    // returned incomplete data (controller still starting up after VM restart/firmware upgrade).
    // Skip cleanup to avoid wiping all devices and causing new AIDs on next poll.
    if (orphaned.length > this.accessories.length / 2) {
      this.log.warn(
        `Skipping orphaned accessory cleanup — ${orphaned.length} of ${this.accessories.length} ` +
          'cached accessories would be removed, suggesting incomplete API data. ' +
          'Will retry on next poll cycle.',
      );
      return;
    }

    if (orphaned.length > 0) {
      this.log.info(`Removing ${orphaned.length} orphaned accessory(s)`);
      for (const accessory of orphaned) {
        this.log.info('Removing orphaned accessory:', accessory.displayName);

        // Remove from the accessories cache array
        const index = this.accessories.indexOf(accessory);
        if (index > -1) {
          this.accessories.splice(index, 1);
        }

        // Remove from handler arrays based on UUID prefix
        if (accessory.UUID.includes('client-block-')) {
          this.clientBlockAccessories = this.clientBlockAccessories.filter(
            (a) => a.getAccessory().UUID !== accessory.UUID,
          );
        } else if (accessory.UUID.includes('presence-')) {
          this.presenceSensors = this.presenceSensors.filter(
            (a) => a.getAccessory().UUID !== accessory.UUID,
          );
        } else if (accessory.UUID.includes('device-')) {
          this.deviceAccessories = this.deviceAccessories.filter(
            (a) => a.getAccessory().UUID !== accessory.UUID,
          );
        } else if (accessory.UUID.includes('wlan-')) {
          this.wlanSwitches = this.wlanSwitches.filter(
            (a) => a.getAccessory().UUID !== accessory.UUID,
          );
        } else if (accessory.UUID.includes('vpn-presence-')) {
          this.vpnPresenceSensors = this.vpnPresenceSensors.filter(
            (a) => a.getAccessory().UUID !== accessory.UUID,
          );
        } else if (accessory.UUID.includes('vpn-client-')) {
          this.vpnClientAccessories = this.vpnClientAccessories.filter(
            (a) => a.getAccessory().UUID !== accessory.UUID,
          );
        }
      }
      this.homebridgeApi.unregisterPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, orphaned);
    }
  }

  /**
   * Discover presence sensors
   */
  private async discoverPresenceSensors(): Promise<void> {
    this.log.info(`Setting up ${this.config.presence.clients.length} presence sensor(s)`);

    for (const client of this.config.presence.clients) {
      const uuid = this.homebridgeApi.hap.uuid.generate(`presence-${client.mac}`);
      this.discoveredUUIDs.add(uuid);
      const existingAccessory = this.accessories.find((a) => a.UUID === uuid);

      if (existingAccessory) {
        this.log.info('Restoring presence sensor from cache:', client.name);
        const sensor = new PresenceSensorAccessory(
          this,
          existingAccessory,
          client.mac,
          client.name,
          this.config.presence.awayDelay,
        );
        this.presenceSensors.push(sensor);
      } else {
        this.log.info('Adding new presence sensor:', client.name);
        const accessory = new this.homebridgeApi.platformAccessory(client.name, uuid);
        const sensor = new PresenceSensorAccessory(
          this,
          accessory,
          client.mac,
          client.name,
          this.config.presence.awayDelay,
        );
        this.presenceSensors.push(sensor);
        this.homebridgeApi.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
      }
    }
  }

  /**
   * Discover network devices
   */
  private async discoverNetworkDevices(): Promise<void> {
    const devices = await this.api.getDevices();
    this.log.info(`Found ${devices.length} network device(s)`);

    for (const device of devices) {
      // Filter by device type
      const isAP = device.type.startsWith(DeviceType.AccessPoint);
      const isSwitch = device.type.startsWith(DeviceType.Switch);
      const isGateway = device.type.startsWith(DeviceType.Gateway) || device.type.startsWith(DeviceType.UDM);

      const shouldAdd =
        (isAP && this.config.devices.accessPoints) ||
        (isSwitch && this.config.devices.switches) ||
        (isGateway && this.config.devices.gateways);

      if (!shouldAdd) {
        continue;
      }

      const displayName = device.name || device.model;
      const uuid = this.homebridgeApi.hap.uuid.generate(`device-${device.mac}`);
      this.discoveredUUIDs.add(uuid);
      const existingAccessory = this.accessories.find((a) => a.UUID === uuid);

      if (existingAccessory) {
        this.log.info('Restoring device from cache:', displayName);
        const accessory = new DeviceAccessory(
          this,
          existingAccessory,
          device,
          this.config.devices.locateSwitch,
          this.config.devices.restartSwitch,
        );
        this.deviceAccessories.push(accessory);
      } else {
        this.log.info('Adding new device:', displayName);
        const accessory = new this.homebridgeApi.platformAccessory(displayName, uuid);
        const deviceAccessory = new DeviceAccessory(
          this,
          accessory,
          device,
          this.config.devices.locateSwitch,
          this.config.devices.restartSwitch,
        );
        this.deviceAccessories.push(deviceAccessory);
        this.homebridgeApi.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
      }
    }
  }

  /**
   * Setup WAN status sensor
   */
  private setupWanStatusSensor(): void {
    const uuid = this.homebridgeApi.hap.uuid.generate('wan-status');
    this.discoveredUUIDs.add(uuid);
    const existingAccessory = this.accessories.find((a) => a.UUID === uuid);

    if (existingAccessory) {
      this.log.info('Restoring WAN status sensor from cache');
      this.wanStatusAccessory = new WanStatusAccessory(this, existingAccessory);
    } else {
      this.log.info('Adding WAN status sensor');
      const accessory = new this.homebridgeApi.platformAccessory('Internet', uuid);
      this.wanStatusAccessory = new WanStatusAccessory(this, accessory);
      this.homebridgeApi.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
    }
  }

  /**
   * Setup client count sensor
   */
  private setupClientCountSensor(): void {
    const uuid = this.homebridgeApi.hap.uuid.generate('client-count');
    this.discoveredUUIDs.add(uuid);
    const existingAccessory = this.accessories.find((a) => a.UUID === uuid);

    if (existingAccessory) {
      this.log.info('Restoring client count sensor from cache');
      this.clientCountAccessory = new ClientCountAccessory(this, existingAccessory);
    } else {
      this.log.info('Adding client count sensor');
      const accessory = new this.homebridgeApi.platformAccessory('Connected Clients', uuid);
      this.clientCountAccessory = new ClientCountAccessory(this, accessory);
      this.homebridgeApi.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
    }
  }

  /**
   * Discover WLANs
   */
  private async discoverWlans(): Promise<void> {
    const wlans = await this.api.getWlans();
    this.log.info(`Found ${wlans.length} wireless network(s)`);

    for (const wlan of wlans) {
      // Filter by network name if specified
      if (this.config.wlan.networks.length > 0 &&
          !this.config.wlan.networks.includes(wlan.name)) {
        continue;
      }

      const uuid = this.homebridgeApi.hap.uuid.generate(`wlan-${wlan._id}`);
      this.discoveredUUIDs.add(uuid);
      const existingAccessory = this.accessories.find((a) => a.UUID === uuid);

      if (existingAccessory) {
        this.log.info('Restoring WLAN switch from cache:', wlan.name);
        // Update displayName in case it changed
        existingAccessory.displayName = wlan.name;
        const wlanSwitch = new WlanSwitchAccessory(this, existingAccessory, wlan);
        this.wlanSwitches.push(wlanSwitch);
      } else {
        this.log.info('Adding WLAN switch:', wlan.name);
        const accessory = new this.homebridgeApi.platformAccessory(wlan.name, uuid);
        const wlanSwitch = new WlanSwitchAccessory(this, accessory, wlan);
        this.wlanSwitches.push(wlanSwitch);
        this.homebridgeApi.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
      }
    }
  }

  /**
   * Discover clients for blocking
   */
  private async discoverClientsForBlocking(): Promise<void> {
    // Fetch both active and blocked clients
    const activeClients = await this.api.getActiveClients();
    const blockedClients = await this.api.getBlockedClients();

    // Merge clients, using MAC as key to avoid duplicates
    const clientMap = new Map(activeClients.map((c) => [c.mac.toLowerCase(), c]));
    for (const client of blockedClients) {
      if (!clientMap.has(client.mac.toLowerCase())) {
        clientMap.set(client.mac.toLowerCase(), client);
      }
    }
    const clients = Array.from(clientMap.values());

    this.log.info(`Found ${activeClients.length} active and ${blockedClients.length} blocked client(s) for blocking`);

    for (const client of clients) {
      const displayName = client.name || client.hostname || client.mac;
      const uuid = this.homebridgeApi.hap.uuid.generate(`client-block-${client.mac}`);
      this.discoveredUUIDs.add(uuid);
      const existingAccessory = this.accessories.find((a) => a.UUID === uuid);

      if (existingAccessory) {
        this.log.debug('Restoring client block switch from cache:', displayName);
        existingAccessory.displayName = `Block: ${displayName}`;
        const clientAccessory = new ClientBlockAccessory(this, existingAccessory, client);
        this.clientBlockAccessories.push(clientAccessory);
      } else {
        this.log.info('Adding client block switch:', displayName);
        const accessory = new this.homebridgeApi.platformAccessory(`Block: ${displayName}`, uuid);
        const clientAccessory = new ClientBlockAccessory(this, accessory, client);
        this.clientBlockAccessories.push(clientAccessory);
        this.homebridgeApi.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
      }
    }

    // At startup, clean up cached client block accessories that are no longer known to
    // the controller. We identify them by their "Block: " display name prefix.
    // Guard: only run cleanup if the API returned enough clients to be trustworthy,
    // protecting against empty responses during controller restarts or firmware upgrades.
    const MIN_CLIENTS_FOR_CLEANUP = 3;
    if (clientMap.size >= MIN_CLIENTS_FOR_CLEANUP) {
      const currentClientUUIDs = new Set(this.clientBlockAccessories.map((ca) => ca.getAccessory().UUID));
      const staleAccessories = this.accessories.filter(
        (a) => a.displayName.startsWith('Block: ') && !currentClientUUIDs.has(a.UUID),
      );

      if (staleAccessories.length > 0) {
        this.log.info(`Removing ${staleAccessories.length} stale client block accessory(s) from startup cleanup`);
        for (const stale of staleAccessories) {
          this.log.info('Removing stale client:', stale.displayName);
          const idx = this.accessories.indexOf(stale);
          if (idx > -1) {
            this.accessories.splice(idx, 1);
          }
        }
        this.homebridgeApi.unregisterPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, staleAccessories);
      }
    } else {
      this.log.warn(
        `Skipping stale client cleanup — API only returned ${clientMap.size} client(s), ` +
        `which is below the minimum threshold of ${MIN_CLIENTS_FOR_CLEANUP}. ` +
        'This may indicate a controller connectivity issue.',
      );
    }
  }

  /**
   * Setup Anyone Home sensor
   */
  private setupAnyoneHomeSensor(): void {
    const uuid = this.homebridgeApi.hap.uuid.generate('anyone-home');
    this.discoveredUUIDs.add(uuid);
    const existingAccessory = this.accessories.find((a) => a.UUID === uuid);

    if (existingAccessory) {
      this.log.info('Restoring Anyone Home sensor from cache');
      this.anyoneHomeAccessory = new AnyoneHomeSensorAccessory(this, existingAccessory);
    } else {
      this.log.info('Adding Anyone Home sensor');
      const accessory = new this.homebridgeApi.platformAccessory('Anyone Home', uuid);
      this.anyoneHomeAccessory = new AnyoneHomeSensorAccessory(this, accessory);
      this.homebridgeApi.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
    }
  }

  /**
   * Discover VPN presence sensors
   */
  private async discoverVpnPresence(): Promise<void> {
    this.log.info(`Setting up ${this.config.vpn.users.length} VPN presence sensor(s)`);

    for (const vpnUser of this.config.vpn.users) {
      // Sanitize VPN user name for UUID
      const sanitizedUser = vpnUser.user.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
      const uuid = this.homebridgeApi.hap.uuid.generate(`vpn-presence-${sanitizedUser}`);
      this.discoveredUUIDs.add(uuid);
      const existingAccessory = this.accessories.find((a) => a.UUID === uuid);

      if (existingAccessory) {
        this.log.info('Restoring VPN presence sensor from cache:', vpnUser.name);
        const sensor = new VpnPresenceSensorAccessory(
          this,
          existingAccessory,
          vpnUser.user,
          vpnUser.name,
          this.config.presence.awayDelay,
        );
        this.vpnPresenceSensors.push(sensor);
      } else {
        this.log.info('Adding new VPN presence sensor:', vpnUser.name);
        const accessory = new this.homebridgeApi.platformAccessory(vpnUser.name, uuid);
        const sensor = new VpnPresenceSensorAccessory(
          this,
          accessory,
          vpnUser.user,
          vpnUser.name,
          this.config.presence.awayDelay,
        );
        this.vpnPresenceSensors.push(sensor);
        this.homebridgeApi.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
      }
    }
  }

  /**
   * Setup VPN client count sensor
   */
  private setupVpnClientCountSensor(): void {
    const uuid = this.homebridgeApi.hap.uuid.generate('vpn-client-count');
    this.discoveredUUIDs.add(uuid);
    const existingAccessory = this.accessories.find((a) => a.UUID === uuid);

    if (existingAccessory) {
      this.log.info('Restoring VPN client count sensor from cache');
      this.vpnClientCountAccessory = new VpnClientCountAccessory(this, existingAccessory);
    } else {
      this.log.info('Adding VPN client count sensor');
      const accessory = new this.homebridgeApi.platformAccessory('VPN Clients', uuid);
      this.vpnClientCountAccessory = new VpnClientCountAccessory(this, accessory);
      this.homebridgeApi.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
    }
  }

  /**
   * Discover VPN clients for blocking list
   */
  private async discoverVpnClientsForBlocking(): Promise<void> {
    this.log.info('Discovering VPN clients for blocking list...');
    try {
      const vpnClients = await this.api.getVpnClients();
      this.log.info(`Found ${vpnClients.length} VPN client(s) for blocking list`);

    for (const vpnClient of vpnClients) {
      // Sanitize VPN user name for UUID
      const sanitizedUser = vpnClient.user.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
      const uuid = this.homebridgeApi.hap.uuid.generate(`vpn-client-${sanitizedUser}`);
      this.discoveredUUIDs.add(uuid);
      const existingAccessory = this.accessories.find((a) => a.UUID === uuid);

      if (existingAccessory) {
        this.log.debug('Restoring VPN client from cache:', vpnClient.user);
        existingAccessory.displayName = `VPN: ${vpnClient.user}`;
        const vpnAccessory = new VpnClientAccessory(this, existingAccessory, vpnClient);
        this.vpnClientAccessories.push(vpnAccessory);
      } else {
        this.log.info('Adding VPN client:', vpnClient.user);
        const accessory = new this.homebridgeApi.platformAccessory(`VPN: ${vpnClient.user}`, uuid);
        const vpnAccessory = new VpnClientAccessory(this, accessory, vpnClient);
        this.vpnClientAccessories.push(vpnAccessory);
        this.homebridgeApi.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
      }
    }
    } catch (error) {
      this.log.error('Failed to discover VPN clients for blocking:', error);
    }
  }

  /**
   * Start polling for updates
   */
  private startPolling(): void {
    const interval = this.config.presence.pollingInterval * 1000;
    this.log.info(`Starting polling every ${this.config.presence.pollingInterval} seconds`);

    this.pollingTimer = setInterval(async () => {
      await this.poll();
    }, interval);

    // Run initial poll
    this.poll();
  }

  /**
   * Poll for updates
   */
  private async poll(): Promise<void> {
    try {
      // Poll presence
      if (this.presenceSensors.length > 0) {
        const clients = await this.api.getActiveClients();
        const connectedMacs = new Set(clients.map((c) => c.mac.toLowerCase()));

        for (const sensor of this.presenceSensors) {
          const connected = connectedMacs.has(sensor.getMac().toLowerCase());
          sensor.updatePresence(connected);
        }

        // Update Anyone Home sensor
        if (this.anyoneHomeAccessory) {
          this.anyoneHomeAccessory.updateState(this.presenceSensors);
        }
      }

      // Poll devices
      if (this.config.devices.enabled && (this.config.devices.accessPoints || this.config.devices.switches || this.config.devices.gateways)) {
        const devices = await this.api.getDevices();
        this.log.debug(`Poll: got ${devices.length} device(s) from API`);
        const deviceMap = new Map(devices.map((d) => [d.mac.toLowerCase(), d]));

        // Update existing accessories
        for (const accessory of this.deviceAccessories) {
          const device = deviceMap.get(accessory.getMac().toLowerCase());
          if (device) {
            accessory.updateState(device);
          }
        }

        // Add devices that were missed during startup (e.g. controller slow to respond)
        for (const [, device] of deviceMap) {
          const isAP = device.type.startsWith(DeviceType.AccessPoint);
          const isSwitch = device.type.startsWith(DeviceType.Switch);
          const isGateway = device.type.startsWith(DeviceType.Gateway) || device.type.startsWith(DeviceType.UDM);
          const shouldAdd =
            (isAP && this.config.devices.accessPoints) ||
            (isSwitch && this.config.devices.switches) ||
            (isGateway && this.config.devices.gateways);
          if (!shouldAdd) continue;

          const existing = this.deviceAccessories.find((a) => a.getMac().toLowerCase() === device.mac.toLowerCase());
          if (!existing) {
            const displayName = device.name || device.model;
            const uuid = this.homebridgeApi.hap.uuid.generate(`device-${device.mac}`);
            this.log.info('Adding new device (late discovery):', displayName);
            const accessory = new this.homebridgeApi.platformAccessory(displayName, uuid);
            const deviceAccessory = new DeviceAccessory(this, accessory, device, this.config.devices.locateSwitch, this.config.devices.restartSwitch);
            this.deviceAccessories.push(deviceAccessory);
            this.homebridgeApi.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
          }
        }
      }

      // Poll WAN status
      if (this.wanStatusAccessory) {
        const online = await this.api.isWanOnline();
        this.wanStatusAccessory.updateState(online);
      }

      // Poll client count
      if (this.clientCountAccessory) {
        const clients = await this.api.getActiveClients();
        this.clientCountAccessory.updateCount(clients.length);
      }

      // Poll WLANs
      if (this.config.wlan.enabled) {
        const wlans = await this.api.getWlans();
        const wlanMap = new Map(wlans.map((w) => [w._id, w]));

        // Update existing accessories
        for (const wlanSwitch of this.wlanSwitches) {
          const wlan = wlanMap.get(wlanSwitch.getWlanId());
          if (wlan) {
            wlanSwitch.updateState(wlan);
          }
        }

        // Add WLANs that were missed during startup (e.g. controller slow to respond)
        for (const [, wlan] of wlanMap) {
          if (this.config.wlan.networks.length > 0 && !this.config.wlan.networks.includes(wlan.name)) continue;

          const existing = this.wlanSwitches.find((w) => w.getWlanId() === wlan._id);
          if (!existing) {
            const uuid = this.homebridgeApi.hap.uuid.generate(`wlan-${wlan._id}`);
            this.log.info('Adding WLAN switch (late discovery):', wlan.name);
            const accessory = new this.homebridgeApi.platformAccessory(wlan.name, uuid);
            const wlanSwitch = new WlanSwitchAccessory(this, accessory, wlan);
            this.wlanSwitches.push(wlanSwitch);
            this.homebridgeApi.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
          }
        }
      }

      // Poll client blocking
      if (this.config.clientBlocking.enabled) {
        // Fetch both active and blocked clients
        const activeClients = await this.api.getActiveClients();
        const blockedClients = await this.api.getBlockedClients();

        // Merge clients, using MAC as key to avoid duplicates
        const clientMap = new Map(activeClients.map((c) => [c.mac.toLowerCase(), c]));
        for (const client of blockedClients) {
          if (!clientMap.has(client.mac.toLowerCase())) {
            clientMap.set(client.mac.toLowerCase(), client);
          }
        }

        // Update existing accessories
        for (const clientAccessory of this.clientBlockAccessories) {
          const client = clientMap.get(clientAccessory.getMac().toLowerCase());
          if (client) {
            clientAccessory.updateState(client);
          }
        }

        // Add new clients that weren't previously discovered
        for (const [, client] of clientMap) {
          const existingAccessory = this.clientBlockAccessories.find(
            (a) => a.getMac().toLowerCase() === client.mac.toLowerCase(),
          );
          if (!existingAccessory) {
            const displayName = client.name || client.hostname || client.mac;
            const uuid = this.homebridgeApi.hap.uuid.generate(`client-block-${client.mac}`);
            this.log.info('Adding new client block switch:', displayName);
            const accessory = new this.homebridgeApi.platformAccessory(`Block: ${displayName}`, uuid);
            const clientAccessory = new ClientBlockAccessory(this, accessory, client);
            this.clientBlockAccessories.push(clientAccessory);
            this.homebridgeApi.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
          }
        }

      }

      // Poll VPN presence and VPN clients
      if (this.vpnPresenceSensors.length > 0 || this.vpnClientCountAccessory || this.vpnClientAccessories.length > 0) {
        const vpnClients = await this.api.getVpnClients();
        const connectedVpnUsers = new Set(
          vpnClients.filter((c) => c.up).map((c) => c.user.toLowerCase()),
        );

        // Update VPN presence sensors
        for (const sensor of this.vpnPresenceSensors) {
          const connected = connectedVpnUsers.has(sensor.getVpnUser().toLowerCase());
          sensor.updatePresence(connected);
        }

        // Update VPN client count
        if (this.vpnClientCountAccessory) {
          const connectedCount = vpnClients.filter((c) => c.up).length;
          this.vpnClientCountAccessory.updateCount(connectedCount);
        }

        // Update VPN client accessories (blocking list)
        if (this.vpnClientAccessories.length > 0) {
          const vpnClientMap = new Map(vpnClients.map((c) => [c.user.toLowerCase(), c]));

          // Update existing accessories
          for (const vpnAccessory of this.vpnClientAccessories) {
            const vpnClient = vpnClientMap.get(vpnAccessory.getVpnUser().toLowerCase());
            if (vpnClient) {
              vpnAccessory.updateState(vpnClient);
            }
          }

          // Add new VPN clients that weren't previously discovered
          for (const [, vpnClient] of vpnClientMap) {
            const existingAccessory = this.vpnClientAccessories.find(
              (a) => a.getVpnUser().toLowerCase() === vpnClient.user.toLowerCase(),
            );
            if (!existingAccessory) {
              const sanitizedUser = vpnClient.user.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
              const uuid = this.homebridgeApi.hap.uuid.generate(`vpn-client-${sanitizedUser}`);
              this.log.info('Adding new VPN client:', vpnClient.user);
              const accessory = new this.homebridgeApi.platformAccessory(`VPN: ${vpnClient.user}`, uuid);
              const vpnAccessory = new VpnClientAccessory(this, accessory, vpnClient);
              this.vpnClientAccessories.push(vpnAccessory);
              this.homebridgeApi.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
            }
          }

        }
      }
    } catch (error) {
      this.log.error('Polling error:', error);
    }
  }
}
