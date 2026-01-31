import {
  Service,
  PlatformAccessory,
  CharacteristicValue,
} from 'homebridge';
import { UnifiNetworkPlatform } from '../platform';
import { UnifiClient } from '../api/unifiTypes';

/**
 * Client Block Accessory
 * Exposes a network client as a switch to block/unblock it
 * Switch ON = blocked, Switch OFF = allowed
 */
export class ClientBlockAccessory {
  private service: Service;
  private isBlocked = false;
  private readonly mac: string;
  private displayName: string;
  private lastSeen: number = Date.now();

  constructor(
    private readonly platform: UnifiNetworkPlatform,
    private readonly accessory: PlatformAccessory,
    client: UnifiClient,
  ) {
    this.mac = client.mac;
    this.displayName = this.getClientDisplayName(client);
    this.isBlocked = client.blocked ?? false;

    // Set accessory information
    this.accessory.getService(this.platform.Service.AccessoryInformation)!
      .setCharacteristic(this.platform.Characteristic.Manufacturer, 'UniFi Network')
      .setCharacteristic(this.platform.Characteristic.Model, 'Network Client')
      .setCharacteristic(this.platform.Characteristic.SerialNumber, client.mac);

    // Get or create the Switch service
    this.service = this.accessory.getService(this.platform.Service.Switch)
      || this.accessory.addService(this.platform.Service.Switch);

    this.service.setCharacteristic(this.platform.Characteristic.Name, this.displayName);

    // Register handlers
    this.service.getCharacteristic(this.platform.Characteristic.On)
      .onGet(this.handleGet.bind(this))
      .onSet(this.handleSet.bind(this));
  }

  /**
   * Get a display name for the client
   */
  private getClientDisplayName(client: UnifiClient): string {
    // Prefer name, then hostname, then MAC
    if (client.name && client.name.length > 0) {
      return `Block: ${client.name}`;
    }
    if (client.hostname && client.hostname.length > 0) {
      return `Block: ${client.hostname}`;
    }
    return `Block: ${client.mac}`;
  }

  /**
   * Handle get request
   * Returns true if client is blocked
   */
  handleGet(): CharacteristicValue {
    return this.isBlocked;
  }

  /**
   * Handle set request
   * true = block the client, false = unblock
   */
  async handleSet(value: CharacteristicValue): Promise<void> {
    const blocked = value as boolean;
    this.platform.log.info(`${blocked ? 'Blocking' : 'Unblocking'} client: ${this.displayName}`);

    try {
      await this.platform.api.setClientBlocked(this.mac, blocked);
      this.isBlocked = blocked;
    } catch (error) {
      this.platform.log.error(`Failed to ${blocked ? 'block' : 'unblock'} client: ${error}`);
      throw error;
    }
  }

  /**
   * Update state from polling
   */
  updateState(client: UnifiClient): void {
    const blocked = client.blocked ?? false;
    this.lastSeen = Date.now();

    // Update display name if it changed
    const newDisplayName = this.getClientDisplayName(client);
    if (this.displayName !== newDisplayName) {
      this.displayName = newDisplayName;
      this.accessory.displayName = newDisplayName;
      this.service.setCharacteristic(this.platform.Characteristic.Name, newDisplayName);
    }

    // Update blocked state
    if (this.isBlocked !== blocked) {
      this.isBlocked = blocked;
      this.service.updateCharacteristic(this.platform.Characteristic.On, this.isBlocked);
    }
  }

  /**
   * Get client MAC address
   */
  getMac(): string {
    return this.mac;
  }

  /**
   * Get last seen timestamp
   */
  getLastSeen(): number {
    return this.lastSeen;
  }

  /**
   * Check if this client should be considered stale
   */
  isStale(maxAgeMs: number): boolean {
    return Date.now() - this.lastSeen > maxAgeMs;
  }
}
