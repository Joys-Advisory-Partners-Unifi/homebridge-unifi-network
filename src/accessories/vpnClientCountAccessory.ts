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
 * VPN Client Count Accessory
 * Exposes the number of connected VPN clients as a Light Sensor (lux = client count)
 */
export class VpnClientCountAccessory {
  private service: Service;
  private clientCount = 0;

  constructor(
    private readonly platform: UnifiNetworkPlatform,
    private readonly accessory: PlatformAccessory,
  ) {
    // Set accessory information
    this.accessory.getService(this.platform.Service.AccessoryInformation)!
      .setCharacteristic(this.platform.Characteristic.Manufacturer, 'UniFi Network')
      .setCharacteristic(this.platform.Characteristic.Model, 'VPN Client Count')
      .setCharacteristic(this.platform.Characteristic.SerialNumber, 'VPN-CLIENT-COUNT-01');

    // Get or create the Light Sensor service
    this.service = this.accessory.getService(this.platform.Service.LightSensor)
      || this.accessory.addService(this.platform.Service.LightSensor);

    this.service.setCharacteristic(this.platform.Characteristic.Name, 'VPN Clients');

    // Register handlers
    this.service.getCharacteristic(this.platform.Characteristic.CurrentAmbientLightLevel)
      .onGet(this.handleGet.bind(this));

    this.platform.log.info('VPN client count sensor initialized');
  }

  /**
   * Handle requests to get the current VPN client count
   */
  handleGet(): CharacteristicValue {
    // Light level must be >= 0.0001 lux per HomeKit spec
    return Math.max(0.0001, this.clientCount);
  }

  /**
   * Update VPN client count from polling
   */
  updateCount(count: number): void {
    if (this.clientCount !== count) {
      this.clientCount = count;
      this.platform.log.debug(`Connected VPN clients: ${count}`);
      this.service.updateCharacteristic(
        this.platform.Characteristic.CurrentAmbientLightLevel,
        Math.max(0.0001, count),
      );
    }
  }
}
