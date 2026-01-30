import {
  Service,
  PlatformAccessory,
  CharacteristicValue,
} from 'homebridge';
import { UnifiNetworkPlatform } from '../platform';
import { UnifiWlan } from '../api/unifiTypes';

/**
 * WLAN Switch Accessory
 * Exposes a wireless network as a switch to enable/disable it
 */
export class WlanSwitchAccessory {
  private service: Service;
  private isEnabled = false;
  private wlanId: string;

  constructor(
    private readonly platform: UnifiNetworkPlatform,
    private readonly accessory: PlatformAccessory,
    wlan: UnifiWlan,
  ) {
    this.wlanId = wlan._id;

    // Set accessory information
    this.accessory.getService(this.platform.Service.AccessoryInformation)!
      .setCharacteristic(this.platform.Characteristic.Manufacturer, 'UniFi Network')
      .setCharacteristic(this.platform.Characteristic.Model, 'Wireless Network')
      .setCharacteristic(this.platform.Characteristic.SerialNumber, wlan._id);

    // Get or create the Switch service
    this.service = this.accessory.getService(this.platform.Service.Switch)
      || this.accessory.addService(this.platform.Service.Switch);

    this.service.setCharacteristic(this.platform.Characteristic.Name, wlan.name);

    // Register handlers
    this.service.getCharacteristic(this.platform.Characteristic.On)
      .onGet(this.handleGet.bind(this))
      .onSet(this.handleSet.bind(this));

    this.isEnabled = wlan.enabled ?? false;
    this.platform.log.info(`WLAN switch initialized for ${wlan.name}`);
  }

  /**
   * Handle get request
   */
  handleGet(): CharacteristicValue {
    return this.isEnabled;
  }

  /**
   * Handle set request
   */
  async handleSet(value: CharacteristicValue): Promise<void> {
    const enabled = value as boolean;
    this.platform.log.info(`${enabled ? 'Enabling' : 'Disabling'} WLAN: ${this.accessory.displayName}`);

    try {
      await this.platform.api.setWlanEnabled(this.wlanId, enabled);
      this.isEnabled = enabled;
    } catch (error) {
      this.platform.log.error(`Failed to ${enabled ? 'enable' : 'disable'} WLAN: ${error}`);
      throw error;
    }
  }

  /**
   * Update state from polling
   */
  updateState(wlan: UnifiWlan): void {
    const enabled = wlan.enabled ?? false;
    if (this.isEnabled !== enabled) {
      this.isEnabled = enabled;
      this.service.updateCharacteristic(this.platform.Characteristic.On, this.isEnabled);
    }
  }

  /**
   * Get WLAN ID
   */
  getWlanId(): string {
    return this.wlanId;
  }
}
