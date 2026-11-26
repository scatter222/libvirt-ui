import type { DefendedTerrainConfig, NewDefendedTerrainConfig } from '@/app/types/defended-terrain';

/**
 * IPC channels for the Defended Terrain API. Rename these to match the
 * main-process handlers that talk to the server. Each handler is expected to
 * return the same `{ success, data?, error? }` envelope used in apiIPC.ts.
 */
export const DT_CHANNELS = {
  list: 'defended-terrain:list',
  create: 'defended-terrain:create',
  apply: 'defended-terrain:apply',
  delete: 'defended-terrain:delete'
} as const;

interface IpcResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

async function call<T> (channel: string, ...args: unknown[]): Promise<T> {
  const result = await electron.ipcRenderer.invoke(channel, ...args) as IpcResult<T>;
  if (!result?.success) {
    throw new Error(result?.error || `Request to ${channel} failed`);
  }
  return result.data as T;
}

export const defendedTerrainApi = {
  list: () => call<DefendedTerrainConfig[]>(DT_CHANNELS.list),

  /** Store a new config on the server; returns the stored config (with id). */
  create: (config: NewDefendedTerrainConfig) => call<DefendedTerrainConfig>(DT_CHANNELS.create, config),

  /** Apply a config; resolves with whether the server reports success. */
  apply: async (config: DefendedTerrainConfig): Promise<boolean> => {
    const data = await call<{ success?: boolean } | boolean>(DT_CHANNELS.apply, config);
    return typeof data === 'boolean' ? data : data?.success !== false;
  },

  delete: (config: DefendedTerrainConfig) => call<unknown>(DT_CHANNELS.delete, config.id)
};
