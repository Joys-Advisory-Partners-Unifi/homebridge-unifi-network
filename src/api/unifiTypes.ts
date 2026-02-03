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

/**
 * UniFi API type definitions
 */

export interface UnifiClient {
  _id: string;
  mac: string;
  ip?: string;
  hostname?: string;
  name?: string;
  oui?: string;
  is_wired: boolean;
  is_guest: boolean;
  blocked: boolean;
  essid?: string;
  ap_mac?: string;
  channel?: number;
  vlan?: number;
  uptime?: number;
  last_seen?: number;
  first_seen?: number;
  tx_bytes?: number;
  rx_bytes?: number;
  rssi?: number;
  signal?: number;
  wifi_experience?: number;
  dev_cat_name?: string;
  os_name?: string;
}

export interface UnifiDevice {
  _id: string;
  mac: string;
  ip: string;
  name?: string;
  model: string;
  model_name?: string;
  type: string;
  serial?: string;
  version: string;
  adopted: boolean;
  state: number;
  upgradable: boolean;
  upgrade_to_firmware?: string;
  locating: boolean;
  uptime?: number;
  last_seen?: number;
  num_sta?: number;
  'user-num_sta'?: number;
  'guest-num_sta'?: number;
  sys_stats?: {
    cpu?: number;
    mem?: number;
  };
  tx_bytes?: number;
  rx_bytes?: number;
  // AP specific
  channel?: number;
  radio?: string;
  tx_power?: number;
  // Switch specific
  port_table?: unknown[];
  has_poe?: boolean;
  // Gateway specific
  wan_ip?: string;
  'speedtest-status'?: {
    xput_download?: number;
    xput_upload?: number;
  };
}

export interface UnifiSiteHealth {
  subsystem: string;
  status: string;
  num_user?: number;
  num_guest?: number;
  num_ap?: number;
  wan_ip?: string;
  latency?: number;
  xput_down?: number;
  xput_up?: number;
}

export interface UnifiWlan {
  _id: string;
  name: string;
  enabled: boolean;
  security: string;
  is_guest: boolean;
  hide_ssid: boolean;
  x_passphrase?: string;
  networkconf_id?: string;
  vlan?: number;
  usergroup_id?: string;
}

export interface UnifiNetwork {
  _id: string;
  name: string;
  purpose: string;
  ip_subnet?: string;
  vlan?: number;
  vlan_enabled: boolean;
  dhcpd_enabled: boolean;
  dhcpd_start?: string;
  dhcpd_stop?: string;
  dhcpd_leasetime?: number;
  domain_name?: string;
  enabled: boolean;
}

export interface UnifiVpnClient {
  id: string;
  user: string;
  tunnelIp: string;
  remoteIp: string;
  vpnType: string;
  interface: string;
  up: boolean;
  uptime: number;
  lastSeen: number;
  rxBytes: number;
  txBytes: number;
  rxRate: number;
  txRate: number;
}

export interface UnifiApiResponse<T> {
  meta: {
    rc: string;
    msg?: string;
  };
  data: T[];
}

export enum DeviceType {
  AccessPoint = 'uap',
  Switch = 'usw',
  Gateway = 'ugw',
  UDM = 'udm',
  Camera = 'uvc',
}

export enum DeviceState {
  Connected = 1,
  Disconnected = 2,
  PendingAdoption = 0,
  Adopting = 4,
  Provisioning = 5,
  Upgrading = 6,
}
