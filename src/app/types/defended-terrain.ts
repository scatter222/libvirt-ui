/**
 * Defended Terrain (D+T) configuration — the data model handed to
 * <DefendedTerrainCard /> for rendering.
 */
export interface DefendedTerrainConfig {
  id?: string;
  name: string;
  description: string;
  sensorAsaPassword: string;
  ipAddress: string;
  subnet: string;
  domainName: string;
  domainServer: string;
  dnsServer: string;
  nexthop: string;
  subnets: string[];
  isApplied: boolean;
  success: boolean;
  enableVelo: boolean;
  enableWindef: boolean;
  enableLindef: boolean;
  enableSplunk: boolean;
}

/** Shape of a config before it has been stored/applied. */
export type NewDefendedTerrainConfig = Omit<DefendedTerrainConfig, 'id' | 'isApplied' | 'success'>;

export const emptyDefendedTerrainConfig = (): NewDefendedTerrainConfig => ({
  name: '',
  description: '',
  sensorAsaPassword: '',
  ipAddress: '',
  subnet: '',
  domainName: '',
  domainServer: '',
  dnsServer: '',
  nexthop: '',
  subnets: [''],
  enableVelo: true,
  enableWindef: true,
  enableLindef: true,
  enableSplunk: true
});
