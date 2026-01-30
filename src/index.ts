import { API } from 'homebridge';
import { PLATFORM_NAME } from './settings';
import { UnifiNetworkPlatform } from './platform';

/**
 * Register the platform with Homebridge
 */
export = (api: API): void => {
  api.registerPlatform(PLATFORM_NAME, UnifiNetworkPlatform);
};
