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
  private clientName: string;  // Name without "Block:" prefix for logging
  private displayName: string; // Full display name with "Block:" prefix
  private lastSeen: number = Date.now();

  constructor(
    private readonly platform: UnifiNetworkPlatform,
    private readonly accessory: PlatformAccessory,
    client: UnifiClient,
  ) {
    this.mac = client.mac;
    this.clientName = client.name || client.hostname || client.mac;
    this.displayName = `Block: ${this.clientName}`;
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
    this.platform.log.info(`${blocked ? 'Blocking' : 'Unblocking'} client: ${this.clientName}`);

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

    // Update client name if it changed
    const newClientName = client.name || client.hostname || client.mac;
    if (this.clientName !== newClientName) {
      this.clientName = newClientName;
      this.displayName = `Block: ${this.clientName}`;
      this.accessory.displayName = this.displayName;
      this.service.setCharacteristic(this.platform.Characteristic.Name, this.displayName);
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
   * Get the platform accessory
   */
  getAccessory(): PlatformAccessory {
    return this.accessory;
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
