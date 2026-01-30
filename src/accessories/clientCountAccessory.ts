import {
  Service,
  PlatformAccessory,
  CharacteristicValue,
} from 'homebridge';
import { UnifiNetworkPlatform } from '../platform';

/**
 * Client Count Accessory
 * Exposes the number of connected clients as a Light Sensor (lux = client count)
 */
export class ClientCountAccessory {
  private service: Service;
  private clientCount = 0;

  constructor(
    private readonly platform: UnifiNetworkPlatform,
    private readonly accessory: PlatformAccessory,
  ) {
    // Set accessory information
    this.accessory.getService(this.platform.Service.AccessoryInformation)!
      .setCharacteristic(this.platform.Characteristic.Manufacturer, 'UniFi Network')
      .setCharacteristic(this.platform.Characteristic.Model, 'Client Count')
      .setCharacteristic(this.platform.Characteristic.SerialNumber, 'CLIENT-COUNT-01');

    // Get or create the Light Sensor service
    this.service = this.accessory.getService(this.platform.Service.LightSensor)
      || this.accessory.addService(this.platform.Service.LightSensor);

    this.service.setCharacteristic(this.platform.Characteristic.Name, 'Connected Clients');

    // Register handlers
    this.service.getCharacteristic(this.platform.Characteristic.CurrentAmbientLightLevel)
      .onGet(this.handleGet.bind(this));

    this.platform.log.info('Client count sensor initialized');
  }

  /**
   * Handle requests to get the current client count
   */
  handleGet(): CharacteristicValue {
    // Light level must be >= 0.0001 lux per HomeKit spec
    return Math.max(0.0001, this.clientCount);
  }

  /**
   * Update client count from polling
   */
  updateCount(count: number): void {
    if (this.clientCount !== count) {
      this.clientCount = count;
      this.platform.log.debug(`Connected clients: ${count}`);
      this.service.updateCharacteristic(
        this.platform.Characteristic.CurrentAmbientLightLevel,
        Math.max(0.0001, count),
      );
    }
  }
}
