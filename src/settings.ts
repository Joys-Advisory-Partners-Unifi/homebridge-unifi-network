/**
 * Plugin settings and configuration types
 */

export const PLATFORM_NAME = 'UniFiNetwork';
export const PLUGIN_NAME = 'homebridge-unifi-network';

export interface TrackedClient {
  mac: string;
  name: string;
}

export interface ControllerConfig {
  host: string;
  apiKey: string;
  site: string;
  verifySSL: boolean;
}

export interface PresenceConfig {
  enabled: boolean;
  pollingInterval: number;
  awayDelay: number;
  clients: TrackedClient[];
  anyoneHome: boolean;
}

export interface DevicesConfig {
  enabled: boolean;
  accessPoints: boolean;
  switches: boolean;
  gateways: boolean;
  locateSwitch: boolean;
  restartSwitch: boolean;
}

export interface NetworkConfig {
  wanStatus: boolean;
  clientCount: boolean;
}

export interface WlanConfig {
  enabled: boolean;
  networks: string[];
}

export interface ClientBlockingConfig {
  enabled: boolean;
  staleClientHours: number; // Remove client switches not seen for this many hours
}

export interface ChildBridgeConfig {
  username: string;
  port: number;
}

export interface UnifiNetworkPlatformConfig {
  name: string;
  controller: ControllerConfig;
  presence: PresenceConfig;
  devices: DevicesConfig;
  network: NetworkConfig;
  wlan: WlanConfig;
  clientBlocking: ClientBlockingConfig;
  _bridge?: ChildBridgeConfig; // Homebridge child bridge config
  debug: boolean;
}

/**
 * Default configuration
 */
export const DEFAULT_CONFIG: Partial<UnifiNetworkPlatformConfig> = {
  name: 'UniFi Network',
  controller: {
    host: '',
    apiKey: '',
    site: 'default',
    verifySSL: false,
  },
  presence: {
    enabled: true,
    pollingInterval: 10,
    awayDelay: 60,
    clients: [],
    anyoneHome: true,
  },
  devices: {
    enabled: true,
    accessPoints: true,
    switches: false,
    gateways: true,
    locateSwitch: true,
    restartSwitch: false,
  },
  network: {
    wanStatus: true,
    clientCount: false,
  },
  wlan: {
    enabled: false,
    networks: [],
  },
  clientBlocking: {
    enabled: false,
    staleClientHours: 24,
  },
  debug: false,
};
