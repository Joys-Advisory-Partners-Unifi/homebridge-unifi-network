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
import axios, { AxiosInstance, AxiosError } from 'axios';
import https from 'https';
import {
  UnifiClient,
  UnifiDevice,
  UnifiSiteHealth,
  UnifiWlan,
  UnifiNetwork,
  UnifiApiResponse,
} from './unifiTypes';
import { Logger } from 'homebridge';

export interface UnifiApiConfig {
  host: string;
  apiKey: string;
  site: string;
  verifySSL: boolean;
}

/**
 * UniFi Controller API wrapper
 * Mirrors the functionality of the Java UnifiUtils library
 */
export class UnifiApi {
  private readonly client: AxiosInstance;
  private readonly site: string;
  private readonly log: Logger;

  constructor(config: UnifiApiConfig, log: Logger) {
    this.site = config.site;
    this.log = log;

    // Create axios instance with common configuration
    this.client = axios.create({
      baseURL: `${config.host}/proxy/network`,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-API-KEY': config.apiKey,
      },
      httpsAgent: new https.Agent({
        rejectUnauthorized: config.verifySSL,
      }),
      timeout: 10000,
    });

    // Add response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error.response) {
          this.log.error(`API Error: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
        } else if (error.request) {
          this.log.error(`API Error: No response received - ${error.message}`);
        } else {
          this.log.error(`API Error: ${error.message}`);
        }
        throw error;
      },
    );
  }

  // ==========================================
  // Site Health
  // ==========================================

  async getHealth(): Promise<UnifiSiteHealth[]> {
    this.log.debug('Fetching site health');
    const response = await this.client.get<UnifiApiResponse<UnifiSiteHealth>>(
      `/api/s/${this.site}/stat/health`,
    );
    return response.data.data;
  }

  async isWanOnline(): Promise<boolean> {
    const health = await this.getHealth();
    const wan = health.find((h) => h.subsystem === 'wan');
    return wan?.status === 'ok';
  }

  async getWanLatency(): Promise<number> {
    const health = await this.getHealth();
    const wan = health.find((h) => h.subsystem === 'wan');
    return wan?.latency ?? -1;
  }

  // ==========================================
  // Clients (Presence Detection)
  // ==========================================

  async getActiveClients(): Promise<UnifiClient[]> {
    this.log.debug('Fetching active clients');
    const response = await this.client.get<UnifiApiResponse<UnifiClient>>(
      `/api/s/${this.site}/stat/sta`,
    );
    return response.data.data;
  }

  async getAllClients(): Promise<UnifiClient[]> {
    this.log.debug('Fetching all known clients');
    const response = await this.client.get<UnifiApiResponse<UnifiClient>>(
      `/api/s/${this.site}/rest/user`,
    );
    return response.data.data;
  }

  async isClientConnected(mac: string): Promise<boolean> {
    const clients = await this.getActiveClients();
    return clients.some((c) => c.mac.toLowerCase() === mac.toLowerCase());
  }

  async getClient(mac: string): Promise<UnifiClient | undefined> {
    const clients = await this.getActiveClients();
    return clients.find((c) => c.mac.toLowerCase() === mac.toLowerCase());
  }

  async blockClient(mac: string): Promise<void> {
    this.log.info(`Blocking client: ${mac}`);
    await this.client.post(`/api/s/${this.site}/cmd/stamgr`, {
      cmd: 'block-sta',
      mac: mac.toLowerCase(),
    });
  }

  async unblockClient(mac: string): Promise<void> {
    this.log.info(`Unblocking client: ${mac}`);
    await this.client.post(`/api/s/${this.site}/cmd/stamgr`, {
      cmd: 'unblock-sta',
      mac: mac.toLowerCase(),
    });
  }

  async kickClient(mac: string): Promise<void> {
    this.log.info(`Kicking client: ${mac}`);
    await this.client.post(`/api/s/${this.site}/cmd/stamgr`, {
      cmd: 'kick-sta',
      mac: mac.toLowerCase(),
    });
  }

  // ==========================================
  // Devices
  // ==========================================

  async getDevices(): Promise<UnifiDevice[]> {
    this.log.debug('Fetching devices');
    const response = await this.client.get<UnifiApiResponse<UnifiDevice>>(
      `/api/s/${this.site}/stat/device`,
    );
    return response.data.data;
  }

  async getDevice(mac: string): Promise<UnifiDevice | undefined> {
    const devices = await this.getDevices();
    return devices.find((d) => d.mac.toLowerCase() === mac.toLowerCase());
  }

  async restartDevice(mac: string): Promise<void> {
    this.log.info(`Restarting device: ${mac}`);
    await this.client.post(`/api/s/${this.site}/cmd/devmgr`, {
      cmd: 'restart',
      mac: mac.toLowerCase(),
    });
  }

  async setDeviceLocate(mac: string, enabled: boolean): Promise<void> {
    this.log.info(`${enabled ? 'Enabling' : 'Disabling'} locate for device: ${mac}`);
    await this.client.post(`/api/s/${this.site}/cmd/devmgr`, {
      cmd: enabled ? 'set-locate' : 'unset-locate',
      mac: mac.toLowerCase(),
    });
  }

  async upgradeDevice(mac: string): Promise<void> {
    this.log.info(`Upgrading device: ${mac}`);
    await this.client.post(`/api/s/${this.site}/cmd/devmgr`, {
      cmd: 'upgrade',
      mac: mac.toLowerCase(),
    });
  }

  async adoptDevice(mac: string): Promise<void> {
    this.log.info(`Adopting device: ${mac}`);
    await this.client.post(`/api/s/${this.site}/cmd/devmgr`, {
      cmd: 'adopt',
      mac: mac.toLowerCase(),
    });
  }

  async forceProvisionDevice(mac: string): Promise<void> {
    this.log.info(`Force provisioning device: ${mac}`);
    await this.client.post(`/api/s/${this.site}/cmd/devmgr`, {
      cmd: 'force-provision',
      mac: mac.toLowerCase(),
    });
  }

  async powerCyclePort(mac: string, portIndex: number): Promise<void> {
    this.log.info(`Power cycling port ${portIndex} on device: ${mac}`);
    await this.client.post(`/api/s/${this.site}/cmd/devmgr`, {
      cmd: 'power-cycle',
      mac: mac.toLowerCase(),
      port_idx: portIndex,
    });
  }

  // ==========================================
  // Wireless Networks
  // ==========================================

  async getWlans(): Promise<UnifiWlan[]> {
    this.log.debug('Fetching wireless networks');
    const response = await this.client.get<UnifiApiResponse<UnifiWlan>>(
      `/api/s/${this.site}/rest/wlanconf`,
    );
    return response.data.data;
  }

  async setWlanEnabled(wlanId: string, enabled: boolean): Promise<void> {
    this.log.info(`${enabled ? 'Enabling' : 'Disabling'} WLAN: ${wlanId}`);
    await this.client.put(`/api/s/${this.site}/rest/wlanconf/${wlanId}`, {
      enabled,
    });
  }

  // ==========================================
  // Networks
  // ==========================================

  async getNetworks(): Promise<UnifiNetwork[]> {
    this.log.debug('Fetching networks');
    const response = await this.client.get<UnifiApiResponse<UnifiNetwork>>(
      `/api/s/${this.site}/rest/networkconf`,
    );
    return response.data.data;
  }

  // ==========================================
  // System Info
  // ==========================================

  async getSysInfo(): Promise<Record<string, unknown>> {
    this.log.debug('Fetching system info');
    const response = await this.client.get<UnifiApiResponse<Record<string, unknown>>>(
      `/api/s/${this.site}/stat/sysinfo`,
    );
    return response.data.data[0] ?? {};
  }

  // ==========================================
  // Events & Alarms
  // ==========================================

  async getEvents(limit = 100): Promise<unknown[]> {
    this.log.debug('Fetching events');
    const response = await this.client.get<UnifiApiResponse<unknown>>(
      `/api/s/${this.site}/stat/event`,
      { params: { _limit: limit } },
    );
    return response.data.data;
  }

  async getAlarms(): Promise<unknown[]> {
    this.log.debug('Fetching alarms');
    const response = await this.client.get<UnifiApiResponse<unknown>>(
      `/api/s/${this.site}/stat/alarm`,
    );
    return response.data.data;
  }

  async archiveAllAlarms(): Promise<void> {
    this.log.info('Archiving all alarms');
    await this.client.post(`/api/s/${this.site}/cmd/evtmgt`, {
      cmd: 'archive-all-alarms',
    });
  }
}
