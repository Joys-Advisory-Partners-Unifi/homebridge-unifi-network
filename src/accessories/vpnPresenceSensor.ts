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

/**
 * VPN Presence Sensor Accessory
 * Exposes a VPN user's presence as an Occupancy Sensor
 * Similar to PresenceSensorAccessory but uses VPN user name instead of MAC
 */
export class VpnPresenceSensorAccessory {
  private service: Service;
  private isPresent = false;
  private awayTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly platform: UnifiNetworkPlatform,
    private readonly accessory: PlatformAccessory,
    private readonly vpnUser: string,
    private readonly displayName: string,
    private readonly awayDelay: number,
  ) {
    // Set accessory information
    this.accessory.getService(this.platform.Service.AccessoryInformation)!
      .setCharacteristic(this.platform.Characteristic.Manufacturer, 'UniFi Network')
      .setCharacteristic(this.platform.Characteristic.Model, 'VPN Presence Sensor')
      .setCharacteristic(this.platform.Characteristic.SerialNumber, `VPN-${vpnUser.replace(/[^a-zA-Z0-9]/g, '')}`);

    // Get or create the Occupancy Sensor service
    this.service = this.accessory.getService(this.platform.Service.OccupancySensor)
      || this.accessory.addService(this.platform.Service.OccupancySensor);

    this.service.setCharacteristic(this.platform.Characteristic.Name, displayName);

    // Register handlers
    this.service.getCharacteristic(this.platform.Characteristic.OccupancyDetected)
      .onGet(this.handleOccupancyGet.bind(this));

    this.platform.log.info(`VPN presence sensor initialized for ${displayName} (user: ${vpnUser})`);
  }

  /**
   * Handle requests to get the current occupancy state
   */
  handleOccupancyGet(): CharacteristicValue {
    return this.isPresent
      ? this.platform.Characteristic.OccupancyDetected.OCCUPANCY_DETECTED
      : this.platform.Characteristic.OccupancyDetected.OCCUPANCY_NOT_DETECTED;
  }

  /**
   * Update presence state from polling
   */
  updatePresence(connected: boolean): void {
    if (connected) {
      // VPN user is connected - mark as present

      // Clear any pending away timer
      if (this.awayTimer) {
        clearTimeout(this.awayTimer);
        this.awayTimer = null;
      }

      if (!this.isPresent) {
        this.isPresent = true;
        this.platform.log.info(`${this.displayName} connected via VPN (${this.vpnUser})`);
        this.service.updateCharacteristic(
          this.platform.Characteristic.OccupancyDetected,
          this.platform.Characteristic.OccupancyDetected.OCCUPANCY_DETECTED,
        );
      }
    } else {
      // VPN user disconnected - start away timer if not already running
      if (this.isPresent && !this.awayTimer) {
        this.platform.log.debug(`${this.displayName} VPN disconnected, starting away timer (${this.awayDelay}s)`);

        this.awayTimer = setTimeout(() => {
          this.isPresent = false;
          this.awayTimer = null;
          this.platform.log.info(`${this.displayName} VPN departed (${this.vpnUser})`);
          this.service.updateCharacteristic(
            this.platform.Characteristic.OccupancyDetected,
            this.platform.Characteristic.OccupancyDetected.OCCUPANCY_NOT_DETECTED,
          );
        }, this.awayDelay * 1000);
      }
    }
  }

  /**
   * Get current presence state
   */
  getIsPresent(): boolean {
    return this.isPresent;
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
}
