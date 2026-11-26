import { DefendedTerrainCard } from '@/app/components/defended-terrain-card';
import { DefendedTerrainCreateDialog } from '@/app/components/defended-terrain-create-dialog';
import { Button } from '@/app/components/ui/button';
import { defendedTerrainApi } from '@/app/lib/defended-terrain-api';
import type { DefendedTerrainConfig, NewDefendedTerrainConfig } from '@/app/types/defended-terrain';

import { AlertTriangle, Plus, RefreshCw, ShieldHalf } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

// Shown only when the Defended Terrain API can't be reached, so the layout can
// still be reviewed. Remove once the server endpoints are always available.
const DEMO_CONFIGS: DefendedTerrainConfig[] = [
  {
    id: 'demo-1',
    name: 'Enclave Alpha',
    description: 'Primary blue-team enclave covering the finance and HR segments.',
    sensorAsaPassword: 'set',
    ipAddress: '10.20.0.10',
    subnet: '255.255.255.0',
    nexthop: '10.20.0.1',
    subnets: ['10.21.0.0/24', '10.22.0.0/24', '10.23.0.0/24', '10.24.0.0/24'],
    domainName: 'alpha.corp.local',
    domainServer: 'dc01.alpha.corp.local',
    dnsServer: '10.21.0.5',
    isApplied: true,
    success: true,
    enableVelo: true,
    enableWindef: true,
    enableLindef: false,
    enableSplunk: true
  },
  {
    id: 'demo-2',
    name: 'DMZ Sensor',
    description: 'Perimeter sensor for the public-facing services.',
    sensorAsaPassword: '',
    ipAddress: '172.16.5.2',
    subnet: '/28',
    nexthop: '172.16.5.1',
    subnets: ['172.16.10.0/24'],
    domainName: 'dmz.local',
    domainServer: 'dc-dmz.dmz.local',
    dnsServer: '172.16.10.53',
    isApplied: true,
    success: false,
    enableVelo: false,
    enableWindef: true,
    enableLindef: true,
    enableSplunk: false
  },
  {
    id: 'demo-3',
    name: 'Lab Range',
    description: 'Training range — not yet pushed.',
    sensorAsaPassword: 'set',
    ipAddress: '192.168.50.10',
    subnet: '255.255.255.0',
    nexthop: '192.168.50.1',
    subnets: ['192.168.51.0/24', '192.168.52.0/24', '192.168.53.0/24', '192.168.54.0/24', '192.168.55.0/24', '192.168.56.0/24'],
    domainName: 'range.lab',
    domainServer: 'dc.range.lab',
    dnsServer: '192.168.51.2',
    isApplied: false,
    success: false,
    enableVelo: true,
    enableWindef: true,
    enableLindef: true,
    enableSplunk: true
  }
];

export function DefendedTerrainDashboard () {
  const [configs, setConfigs] = useState<DefendedTerrainConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const list = await defendedTerrainApi.list();
      setConfigs(Array.isArray(list) ? list : []);
      setDemoMode(false);
      setLoadError(null);
    } catch (error) {
      console.error('Failed to load defended terrain configs:', error);
      setLoadError(error instanceof Error ? error.message : String(error));
      setDemoMode(true);
      setConfigs((prev) => (prev.length ? prev : DEMO_CONFIGS));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateConfig = (id: string | undefined, patch: Partial<DefendedTerrainConfig>) =>
    setConfigs((list) => list.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  const handleCreate = async (config: NewDefendedTerrainConfig) => {
    if (demoMode) {
      setConfigs((list) => [{ ...config, id: `demo-${Date.now()}`, isApplied: false, success: false }, ...list]);
      return;
    }
    const created = await defendedTerrainApi.create(config);
    setConfigs((list) => [{ ...config, isApplied: false, success: false, ...created }, ...list]);
  };

  const handleApply = async (config: DefendedTerrainConfig) => {
    let success = false;
    if (demoMode) {
      await new Promise((r) => setTimeout(r, 1200));
      success = true;
    } else {
      try {
        success = await defendedTerrainApi.apply(config);
      } catch (error) {
        console.error('Failed to apply defended terrain config:', error);
        success = false;
      }
    }
    updateConfig(config.id, { isApplied: true, success });
  };

  const handleDelete = async (config: DefendedTerrainConfig) => {
    if (!demoMode) {
      try {
        await defendedTerrainApi.delete(config);
      } catch (error) {
        console.error('Failed to delete defended terrain config:', error);
        return;
      }
    }
    setConfigs((list) => list.filter((c) => c.id !== config.id));
  };

  const appliedCount = configs.filter((c) => c.isApplied && c.success).length;
  const failedCount = configs.filter((c) => c.isApplied && !c.success).length;

  if (loading) {
    return (
      <div className='flex items-center justify-center h-full bg-dark-100'>
        <div className='text-center space-y-6 animate-fade-in'>
          <div className='relative'>
            <div className='absolute -inset-8 bg-primary/20 rounded-full blur-3xl animate-pulse' />
            <ShieldHalf className='w-16 h-16 text-primary mx-auto animate-float relative' />
          </div>
          <p className='text-text-light/80 text-lg'>Loading defended terrain...</p>
        </div>
      </div>
    );
  }

  return (
    <div className='h-full overflow-auto bg-dark-100 relative'>
      <div className='noise-overlay' />
      <div className='radial-blue-gradient' />

      <div className='relative z-10 p-8'>
        <div className='max-w-7xl mx-auto'>
          {/* Header */}
          <div className='mb-8 animate-fade-in flex items-start justify-between gap-4'>
            <div>
              <h1 className='text-3xl font-bold tracking-tight text-white/95 bg-gradient-to-r from-white to-text-light bg-clip-text text-transparent'>
                Defended Terrain
              </h1>
              <p className='text-sm text-text-light/70 mt-2'>
                {configs.length} {configs.length === 1 ? 'config' : 'configs'}
                {' · '}<span className='text-emerald-400/90'>{appliedCount} applied</span>
                {failedCount > 0 && <>{' · '}<span className='text-red-400/90'>{failedCount} failed</span></>}
              </p>
            </div>
            <div className='flex items-center gap-2'>
              <Button
                variant='outline'
                size='sm'
                onClick={load}
                disabled={refreshing}
                className='gap-2 border-border-light/50 hover:bg-dark-300/50 hover:border-primary/50'
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button
                size='sm'
                onClick={() => setCreateOpen(true)}
                className='gap-2 bg-primary hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/20'
              >
                <Plus className='w-4 h-4' />
                Create Config
              </Button>
            </div>
          </div>

          {demoMode && (
            <div className='mb-6 flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-300/90'>
              <AlertTriangle className='w-4 h-4 flex-shrink-0 mt-0.5' />
              <div>
                <span className='font-semibold'>Defended Terrain API unavailable — showing demo data.</span>
                {loadError && <span className='block text-amber-300/60 mt-0.5 font-mono'>{loadError}</span>}
              </div>
            </div>
          )}

          {configs.length === 0
            ? (
              <div className='flex flex-col items-center justify-center py-24 px-8 glass-card rounded-xl animate-slide-up'>
                <ShieldHalf className='w-20 h-20 text-primary/60 mb-6' />
                <h2 className='text-2xl font-semibold mb-3 text-white/90'>No configs yet</h2>
                <p className='text-sm text-text-light/60 text-center max-w-md mb-6'>
                  Create a defended terrain config to describe an interface, its routed subnets,
                  domain and which defensive services to deploy.
                </p>
                <Button onClick={() => setCreateOpen(true)} className='gap-2 bg-primary hover:bg-primary/90'>
                  <Plus className='w-4 h-4' /> Create Config
                </Button>
              </div>
              )
            : (
              <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 animate-slide-up'>
                {configs.map((config, i) => (
                  <DefendedTerrainCard
                    key={config.id ?? `cfg-${i}`}
                    config={config}
                    onApply={handleApply}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
              )}

          {/* Legend */}
          {configs.length > 0 && (
            <div className='mt-8 p-4 glass-card rounded-lg flex flex-wrap items-center justify-end gap-6 text-xs text-text-light/70'>
              <span className='flex items-center gap-2'><span className='w-2 h-2 rounded-full bg-emerald-400' />Service enabled</span>
              <span className='flex items-center gap-2'><span className='w-2 h-2 rounded-full bg-red-400' />Service disabled</span>
              <span className='flex items-center gap-2'>↓ pushed to terrain</span>
              <span className='flex items-center gap-2'>↑ collected from terrain</span>
            </div>
          )}
        </div>
      </div>

      <DefendedTerrainCreateDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreate}
      />
    </div>
  );
}
