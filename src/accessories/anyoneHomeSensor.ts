import {
  Service,
  PlatformAccessory,
  CharacteristicValue,
} from 'homebridge';
import { UnifiNetworkPlatform } from '../platform';
import { PresenceSensorAccessory } from './presenceSensor';

/**
 * Anyone Home Sensor Accessory
 * Shows occupied when any tracked client is present
 */
export class AnyoneHomeSensorAccessory {
  private service: Service;
  private isOccupied = false;

  constructor(
    private readonly platform: UnifiNetworkPlatform,
    private readonly accessory: PlatformAccessory,
  ) {
    // Set accessory information
    this.accessory.getService(this.platform.Service.AccessoryInformation)!
      .setCharacteristic(this.platform.Characteristic.Manufacturer, 'UniFi Network')
      .setCharacteristic(this.platform.Characteristic.Model, 'Anyone Home Sensor')
      .setCharacteristic(this.platform.Characteristic.SerialNumber, 'ANYONE-HOME-01');

    // Get or create the Occupancy Sensor service
    this.service = this.accessory.getService(this.platform.Service.OccupancySensor)
      || this.accessory.addService(this.platform.Service.OccupancySensor);

    this.service.setCharacteristic(this.platform.Characteristic.Name, 'Anyone Home');

    // Register handlers
    this.service.getCharacteristic(this.platform.Characteristic.OccupancyDetected)
      .onGet(this.handleGet.bind(this));

    this.platform.log.info('Anyone Home sensor initialized');
  }

  /**
   * Handle get request
   */
  handleGet(): CharacteristicValue {
    return this.isOccupied
      ? this.platform.Characteristic.OccupancyDetected.OCCUPANCY_DETECTED
      : this.platform.Characteristic.OccupancyDetected.OCCUPANCY_NOT_DETECTED;
  }

  /**
   * Update state based on presence sensors
   */
  updateState(presenceSensors: PresenceSensorAccessory[]): void {
    const anyoneHome = presenceSensors.some((sensor) => sensor.getIsPresent());

    if (this.isOccupied !== anyoneHome) {
      this.isOccupied = anyoneHome;
      this.platform.log.info(`Anyone Home: ${anyoneHome ? 'Yes' : 'No'}`);
      this.service.updateCharacteristic(
        this.platform.Characteristic.OccupancyDetected,
        anyoneHome
          ? this.platform.Characteristic.OccupancyDetected.OCCUPANCY_DETECTED
          : this.platform.Characteristic.OccupancyDetected.OCCUPANCY_NOT_DETECTED,
      );
    }
  }
}
