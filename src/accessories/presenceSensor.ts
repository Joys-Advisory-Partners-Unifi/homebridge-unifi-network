import {
  Service,
  PlatformAccessory,
  CharacteristicValue,
} from 'homebridge';
import { UnifiNetworkPlatform } from '../platform';

/**
 * Presence Sensor Accessory
 * Exposes a client's presence as an Occupancy Sensor
 */
export class PresenceSensorAccessory {
  private service: Service;
  private isPresent = false;
  private awayTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly platform: UnifiNetworkPlatform,
    private readonly accessory: PlatformAccessory,
    private readonly mac: string,
    private readonly displayName: string,
    private readonly awayDelay: number,
  ) {
    // Set accessory information
    this.accessory.getService(this.platform.Service.AccessoryInformation)!
      .setCharacteristic(this.platform.Characteristic.Manufacturer, 'UniFi Network')
      .setCharacteristic(this.platform.Characteristic.Model, 'Presence Sensor')
      .setCharacteristic(this.platform.Characteristic.SerialNumber, mac.replace(/:/g, ''));

    // Get or create the Occupancy Sensor service
    this.service = this.accessory.getService(this.platform.Service.OccupancySensor)
      || this.accessory.addService(this.platform.Service.OccupancySensor);

    this.service.setCharacteristic(this.platform.Characteristic.Name, displayName);

    // Register handlers
    this.service.getCharacteristic(this.platform.Characteristic.OccupancyDetected)
      .onGet(this.handleOccupancyGet.bind(this));

    this.platform.log.info(`Presence sensor initialized for ${displayName} (${mac})`);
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
      // Client is connected - mark as present

      // Clear any pending away timer
      if (this.awayTimer) {
        clearTimeout(this.awayTimer);
        this.awayTimer = null;
      }

      if (!this.isPresent) {
        this.isPresent = true;
        this.platform.log.info(`${this.displayName} arrived (${this.mac})`);
        this.service.updateCharacteristic(
          this.platform.Characteristic.OccupancyDetected,
          this.platform.Characteristic.OccupancyDetected.OCCUPANCY_DETECTED,
        );
      }
    } else {
      // Client disconnected - start away timer if not already running
      if (this.isPresent && !this.awayTimer) {
        this.platform.log.debug(`${this.displayName} disconnected, starting away timer (${this.awayDelay}s)`);

        this.awayTimer = setTimeout(() => {
          this.isPresent = false;
          this.awayTimer = null;
          this.platform.log.info(`${this.displayName} departed (${this.mac})`);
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
   * Get MAC address
   */
  getMac(): string {
    return this.mac;
  }
}
