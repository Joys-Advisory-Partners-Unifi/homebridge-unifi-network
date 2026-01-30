import {
  Service,
  PlatformAccessory,
  CharacteristicValue,
} from 'homebridge';
import { UnifiNetworkPlatform } from '../platform';

/**
 * WAN Status Accessory
 * Exposes internet connectivity as an Occupancy Sensor (highlights tile when online)
 */
export class WanStatusAccessory {
  private service: Service;
  private isOnline = false;

  constructor(
    private readonly platform: UnifiNetworkPlatform,
    private readonly accessory: PlatformAccessory,
  ) {
    // Set accessory information
    this.accessory.getService(this.platform.Service.AccessoryInformation)!
      .setCharacteristic(this.platform.Characteristic.Manufacturer, 'UniFi Network')
      .setCharacteristic(this.platform.Characteristic.Model, 'WAN Status')
      .setCharacteristic(this.platform.Characteristic.SerialNumber, 'WAN-STATUS-01');

    // Remove old Contact Sensor service if it exists (migration)
    const oldService = this.accessory.getService(this.platform.Service.ContactSensor);
    if (oldService) {
      this.accessory.removeService(oldService);
    }

    // Get or create the Occupancy Sensor service
    this.service = this.accessory.getService(this.platform.Service.OccupancySensor)
      || this.accessory.addService(this.platform.Service.OccupancySensor);

    this.service.setCharacteristic(this.platform.Characteristic.Name, 'Internet');

    // Register handlers
    this.service.getCharacteristic(this.platform.Characteristic.OccupancyDetected)
      .onGet(this.handleGet.bind(this));

    this.platform.log.info('WAN status sensor initialized');
  }

  /**
   * Handle requests to get the current state
   */
  handleGet(): CharacteristicValue {
    // Occupied = online, not occupied = offline
    return this.isOnline
      ? this.platform.Characteristic.OccupancyDetected.OCCUPANCY_DETECTED
      : this.platform.Characteristic.OccupancyDetected.OCCUPANCY_NOT_DETECTED;
  }

  /**
   * Update state from polling
   */
  updateState(online: boolean): void {
    if (this.isOnline !== online) {
      this.isOnline = online;
      this.platform.log.info(`Internet is ${online ? 'online' : 'offline'}`);
      this.service.updateCharacteristic(
        this.platform.Characteristic.OccupancyDetected,
        online
          ? this.platform.Characteristic.OccupancyDetected.OCCUPANCY_DETECTED
          : this.platform.Characteristic.OccupancyDetected.OCCUPANCY_NOT_DETECTED,
      );
    }
  }
}
