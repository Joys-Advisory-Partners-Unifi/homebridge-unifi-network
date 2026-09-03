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
import { UnifiVpnClient } from '../api/unifiTypes';

/**
 * VPN Client Accessory
 * Exposes a VPN client in the blocking list with a "VPN:" prefix
 * Switch ON = connected, Switch OFF = disconnected
 * Note: This is informational - VPN clients cannot be blocked like regular clients
 */
export class VpnClientAccessory {
  private service: Service;
  private isConnected = false;
  private readonly vpnUser: string;
  private displayName: string;
  private lastSeen: number = Date.now();

  constructor(
    private readonly platform: UnifiNetworkPlatform,
    private readonly accessory: PlatformAccessory,
    vpnClient: UnifiVpnClient,
  ) {
    this.vpnUser = vpnClient.user;
    this.displayName = `VPN: ${this.vpnUser}`;
    this.isConnected = vpnClient.up;

    // Set accessory information
    this.accessory.getService(this.platform.Service.AccessoryInformation)!
      .setCharacteristic(this.platform.Characteristic.Manufacturer, 'UniFi Network')
      .setCharacteristic(this.platform.Characteristic.Model, `VPN Client (${vpnClient.vpnType})`)
      .setCharacteristic(this.platform.Characteristic.SerialNumber, vpnClient.id.substring(0, 20));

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
   * Returns true if VPN client is connected
   */
  handleGet(): CharacteristicValue {
    return this.isConnected;
  }

  /**
   * Handle set request
   * Note: VPN clients cannot be disconnected via the standard API
   * This is informational only - attempting to turn off will log a message
   */
  async handleSet(value: CharacteristicValue): Promise<void> {
    const wantConnected = value as boolean;

    if (!wantConnected && this.isConnected) {
      // User wants to disconnect - this is not currently supported
      this.platform.log.warn(
        `Cannot disconnect VPN client "${this.vpnUser}" - VPN disconnect not supported via API. ` +
        `To disconnect, remove the VPN peer in UniFi settings.`,
      );
      // Revert the switch state after a short delay
      setTimeout(() => {
        this.service.updateCharacteristic(this.platform.Characteristic.On, this.isConnected);
      }, 500);
    } else if (wantConnected && !this.isConnected) {
      // User wants to connect - this doesn't make sense, they need to connect from their device
      this.platform.log.info(`VPN client "${this.vpnUser}" must connect from their device`);
      // Revert the switch state
      setTimeout(() => {
        this.service.updateCharacteristic(this.platform.Characteristic.On, this.isConnected);
      }, 500);
    }
  }

  /**
   * Update state from polling
   */
  updateState(vpnClient: UnifiVpnClient): void {
    const connected = vpnClient.up;
    this.lastSeen = Date.now();

    // Update display name if user changed
    if (this.vpnUser !== vpnClient.user) {
      this.displayName = `VPN: ${vpnClient.user}`;
      this.accessory.displayName = this.displayName;
      this.service.setCharacteristic(this.platform.Characteristic.Name, this.displayName);
    }

    // Update connected state
    if (this.isConnected !== connected) {
      this.isConnected = connected;
      this.platform.log.info(`VPN client ${this.vpnUser} ${connected ? 'connected' : 'disconnected'}`);
      this.service.updateCharacteristic(this.platform.Characteristic.On, this.isConnected);
    }
  }

  /**
   * Get VPN user name
   */
  getVpnUser(): string {
    return this.vpnUser;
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
}
