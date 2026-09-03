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
import { UnifiDevice, DeviceState } from '../api/unifiTypes';

/**
 * Device Accessory
 * Exposes a UniFi network device (AP, Switch, Gateway) as HomeKit accessories
 */
export class DeviceAccessory {
  private statusService: Service;
  private locateService?: Service;
  private restartService?: Service;

  private isOnline = false;
  private isLocating = false;

  constructor(
    private readonly platform: UnifiNetworkPlatform,
    private readonly accessory: PlatformAccessory,
    private readonly device: UnifiDevice,
    enableLocate: boolean,
    enableRestart: boolean,
  ) {
    const displayName = device.name || device.model;

    // Set accessory information
    this.accessory.getService(this.platform.Service.AccessoryInformation)!
      .setCharacteristic(this.platform.Characteristic.Manufacturer, 'Ubiquiti')
      .setCharacteristic(this.platform.Characteristic.Model, device.model_name || device.model)
      .setCharacteristic(this.platform.Characteristic.SerialNumber, device.serial || device.mac.replace(/:/g, ''))
      .setCharacteristic(this.platform.Characteristic.FirmwareRevision, device.version);

    // Remove old Contact Sensor service if it exists (migration)
    const oldStatusService = this.accessory.getService(this.platform.Service.ContactSensor);
    if (oldStatusService) {
      this.accessory.removeService(oldStatusService);
    }

    // Status service - Occupancy Sensor (Online/Offline) - highlights tile when online
    this.statusService = this.accessory.getService(this.platform.Service.OccupancySensor)
      || this.accessory.addService(this.platform.Service.OccupancySensor, `${displayName} Status`);

    this.statusService.setCharacteristic(this.platform.Characteristic.Name, `${displayName} Status`);
    this.statusService.getCharacteristic(this.platform.Characteristic.OccupancyDetected)
      .onGet(this.handleStatusGet.bind(this));

    this.isOnline = device.state === DeviceState.Connected;
    this.statusService.updateCharacteristic(
      this.platform.Characteristic.OccupancyDetected,
      this.isOnline
        ? this.platform.Characteristic.OccupancyDetected.OCCUPANCY_DETECTED
        : this.platform.Characteristic.OccupancyDetected.OCCUPANCY_NOT_DETECTED,
    );

    // Locate service - Light Bulb (toggle locate/LED blink)
    if (enableLocate) {
      this.locateService = this.accessory.getService(this.platform.Service.Lightbulb)
        || this.accessory.addService(this.platform.Service.Lightbulb, `${displayName} Locate`);

      this.locateService.setCharacteristic(this.platform.Characteristic.Name, `${displayName} Locate`);
      this.locateService.getCharacteristic(this.platform.Characteristic.On)
        .onGet(this.handleLocateGet.bind(this))
        .onSet(this.handleLocateSet.bind(this));
    }

    // Restart service - Switch (momentary)
    if (enableRestart) {
      this.restartService = this.accessory.getService(this.platform.Service.Switch)
        || this.accessory.addService(this.platform.Service.Switch, `${displayName} Restart`);

      this.restartService.setCharacteristic(this.platform.Characteristic.Name, `${displayName} Restart`);
      this.restartService.getCharacteristic(this.platform.Characteristic.On)
        .onGet(() => false)
        .onSet(this.handleRestartSet.bind(this));
    }

    this.platform.log.info(`Device accessory initialized: ${displayName} (${device.mac})`);
  }

  /**
   * Handle status get (online/offline)
   */
  handleStatusGet(): CharacteristicValue {
    // Occupied = online, not occupied = offline
    return this.isOnline
      ? this.platform.Characteristic.OccupancyDetected.OCCUPANCY_DETECTED
      : this.platform.Characteristic.OccupancyDetected.OCCUPANCY_NOT_DETECTED;
  }

  /**
   * Handle locate get
   */
  handleLocateGet(): CharacteristicValue {
    return this.isLocating;
  }

  /**
   * Handle locate set
   */
  async handleLocateSet(value: CharacteristicValue): Promise<void> {
    const enabled = value as boolean;
    this.platform.log.info(`Setting locate ${enabled ? 'on' : 'off'} for ${this.device.name || this.device.mac}`);

    try {
      await this.platform.api.setDeviceLocate(this.device.mac, enabled);
      this.isLocating = enabled;
    } catch (error) {
      this.platform.log.error(`Failed to set locate for ${this.device.mac}: ${error}`);
      throw error;
    }
  }

  /**
   * Handle restart set
   */
  async handleRestartSet(value: CharacteristicValue): Promise<void> {
    if (value) {
      this.platform.log.info(`Restarting device: ${this.device.name || this.device.mac}`);

      try {
        await this.platform.api.restartDevice(this.device.mac);
      } catch (error) {
        this.platform.log.error(`Failed to restart ${this.device.mac}: ${error}`);
        throw error;
      }

      // Turn off the switch after a short delay (momentary switch behavior)
      setTimeout(() => {
        this.restartService?.updateCharacteristic(this.platform.Characteristic.On, false);
      }, 1000);
    }
  }

  /**
   * Update device state from polling
   */
  updateState(device: UnifiDevice): void {
    const wasOnline = this.isOnline;
    this.isOnline = device.state === DeviceState.Connected;

    if (wasOnline !== this.isOnline) {
      this.platform.log.info(`${device.name || device.mac} is now ${this.isOnline ? 'online' : 'offline'}`);
      this.statusService.updateCharacteristic(
        this.platform.Characteristic.OccupancyDetected,
        this.isOnline
          ? this.platform.Characteristic.OccupancyDetected.OCCUPANCY_DETECTED
          : this.platform.Characteristic.OccupancyDetected.OCCUPANCY_NOT_DETECTED,
      );
    }
  }

  /**
   * Get device MAC
   */
  getMac(): string {
    return this.device.mac;
  }

  /**
   * Get the platform accessory
   */
  getAccessory(): PlatformAccessory {
    return this.accessory;
  }
}
