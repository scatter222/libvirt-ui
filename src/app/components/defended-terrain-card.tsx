import { Card } from '@/app/components/ui/card';
import { cn } from '@/app/lib/utils';
import type { DefendedTerrainConfig } from '@/app/types/defended-terrain';

import {
  Check, Globe, KeyRound, Loader2, Monitor, Network,
  Radar, ScrollText, Server, Terminal, Trash2, X
} from 'lucide-react';
import { useEffect, useState } from 'react';

interface DefendedTerrainCardProps {
  config: DefendedTerrainConfig;
  /** Called when the tick/apply button is pressed. Await-able so the card can show a spinner. */
  onApply?: (config: DefendedTerrainConfig) => Promise<void> | void;
  /** Called after the user confirms the X/delete button. */
  onDelete?: (config: DefendedTerrainConfig) => Promise<void> | void;
  /** Render without action buttons (e.g. live preview in the create dialog). */
  preview?: boolean;
  className?: string;
}

type ApplyState = 'draft' | 'applied' | 'failed';

function getApplyState (config: DefendedTerrainConfig): ApplyState {
  if (!config.isApplied) return 'draft';
  return config.success ? 'applied' : 'failed';
}

const applyStateStyles: Record<ApplyState, { bar: string; pill: string; label: string; button: string }> = {
  draft: {
    bar: 'bg-gradient-to-r from-primary to-blue-selected/60',
    pill: 'bg-dark-300/60 text-text-light/70 border-border-light/40',
    label: 'Not applied',
    button: 'border-border-light/50 text-text-light/70 hover:text-white hover:border-primary/60 hover:bg-primary/15'
  },
  applied: {
    bar: 'bg-gradient-to-r from-emerald-500 to-emerald-400',
    pill: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40',
    label: 'Applied',
    button: 'border-emerald-500/60 bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
  },
  failed: {
    bar: 'bg-gradient-to-r from-red-500 to-red-400',
    pill: 'bg-red-500/15 text-red-400 border-red-500/40',
    label: 'Apply failed',
    button: 'border-red-500/60 bg-red-500/20 text-red-400 hover:bg-red-500/30 shadow-[0_0_12px_rgba(239,68,68,0.25)]'
  }
};

export function DefendedTerrainCard ({ config, onApply, onDelete, preview = false, className }: DefendedTerrainCardProps) {
  const [applying, setApplying] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Auto-cancel the delete confirmation after a few seconds.
  useEffect(() => {
    if (!confirmDelete) return;
    const t = setTimeout(() => setConfirmDelete(false), 3000);
    return () => clearTimeout(t);
  }, [confirmDelete]);

  const state = getApplyState(config);
  const styles = applyStateStyles[state];

  const handleApply = async () => {
    if (!onApply || applying) return;
    setApplying(true);
    try {
      await onApply(config);
    } finally {
      setApplying(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    try {
      await onDelete(config);
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <Card className={cn('relative overflow-hidden glass-card glass-card-hover group gap-0 py-0', className)}>
      {/* Status accent bar */}
      <div className={cn('absolute top-0 left-0 right-0 h-0.5', styles.bar)} />

      {/* Header — name / description / apply + delete */}
      <div className='flex items-start gap-3 px-5 pt-5 pb-4 border-b border-border-light/30'>
        <div className='flex-1 min-w-0'>
          <h3 className='text-lg font-semibold text-white/95 tracking-tight truncate' title={config.name}>
            {config.name || <span className='text-text-light/40 italic font-normal'>Untitled config</span>}
          </h3>
          <p className='text-xs text-text-light/70 mt-1 line-clamp-2 min-h-[2lh]'>
            {config.description || <span className='text-text-light/40 italic'>No description</span>}
          </p>
          <span className={cn('inline-flex items-center gap-1.5 mt-2 text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full border', styles.pill)}>
            <span className={cn('w-1.5 h-1.5 rounded-full', state === 'applied' ? 'bg-emerald-400' : state === 'failed' ? 'bg-red-400' : 'bg-text-light/50')} />
            {applying ? 'Applying…' : styles.label}
          </span>
        </div>

        {!preview && (
          <div className='flex items-center gap-1.5 flex-shrink-0'>
            <button
              type='button'
              onClick={handleApply}
              disabled={applying || !onApply}
              title={state === 'failed' ? 'Apply failed — click to retry' : state === 'applied' ? 'Applied — click to re-apply' : 'Apply configuration'}
              className={cn(
                'w-10 h-10 rounded-lg border-2 flex items-center justify-center transition-all disabled:cursor-wait',
                styles.button
              )}
            >
              {applying
                ? <Loader2 className='w-5 h-5 animate-spin' />
                : <Check className='w-5 h-5' strokeWidth={3} />}
            </button>
            {onDelete && (
              <button
                type='button'
                onClick={handleDelete}
                disabled={deleting}
                title={confirmDelete ? 'Click again to delete' : 'Delete configuration'}
                className={cn(
                  'h-10 rounded-lg flex items-center justify-center transition-all text-xs font-medium',
                  confirmDelete
                    ? 'px-2.5 gap-1 bg-red-500/20 border border-red-500/60 text-red-400'
                    : 'w-8 text-red-400/60 hover:text-red-400 hover:bg-red-500/10'
                )}
              >
                {deleting
                  ? <Loader2 className='w-4 h-4 animate-spin' />
                  : confirmDelete
                    ? <><Trash2 className='w-3.5 h-3.5' />Delete?</>
                    : <X className='w-5 h-5' strokeWidth={2.5} />}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Topology graph */}
      <div className='px-5 pt-5 pb-5'>
        <TerrainTopology config={config} />
      </div>
    </Card>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Topology graph
// ─────────────────────────────────────────────────────────────────────────────

interface ServiceNode {
  key: string;
  label: string;
  caption: string;
  icon: React.ComponentType<{ className?: string }>;
  enabled: boolean;
  /** 'down' = pushed into the terrain, 'up' = collected from the terrain. */
  direction: 'down' | 'up';
}

function TerrainTopology ({ config }: { config: DefendedTerrainConfig }) {
  const services: ServiceNode[] = [
    { key: 'windef', label: 'WinDef', caption: 'Windows', icon: Monitor, enabled: config.enableWindef, direction: 'down' },
    { key: 'lindef', label: 'LinDef', caption: 'Linux', icon: Terminal, enabled: config.enableLindef, direction: 'down' },
    { key: 'velo', label: 'Velo', caption: 'Endpoint', icon: Radar, enabled: config.enableVelo, direction: 'up' },
    { key: 'splunk', label: 'Splunk', caption: 'Logs', icon: ScrollText, enabled: config.enableSplunk, direction: 'up' }
  ];

  const subnets = config.subnets.filter((s) => s.trim() !== '');
  const MAX_SUBNETS = 5;
  const shownSubnets = subnets.slice(0, MAX_SUBNETS);
  const hiddenCount = subnets.length - shownSubnets.length;

  return (
    <div className='flex flex-col items-stretch select-none'>
      {/* Services row */}
      <div className='grid grid-cols-4 gap-2'>
        {services.map((s) => <ServiceChip key={s.key} service={s} />)}
      </div>

      {/* Service → network connectors */}
      <div className='grid grid-cols-4 gap-2 h-9'>
        {services.map((s) => (
          <div key={s.key} className='flex justify-center'>
            <FlowConnector direction={s.direction} enabled={s.enabled} />
          </div>
        ))}
      </div>

      {/* Network interface */}
      <div className='relative rounded-xl border border-primary/50 bg-primary/10 px-4 py-3 shadow-[inset_0_0_20px_rgba(57,103,195,0.12)]'>
        <div className='flex items-center justify-between mb-1'>
          <span className='flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-primary/90 font-semibold'>
            <Network className='w-3 h-3' />
            Interface
          </span>
          <span
            className={cn(
              'flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded border',
              config.sensorAsaPassword
                ? 'text-emerald-400/90 border-emerald-500/30 bg-emerald-500/10'
                : 'text-amber-400/90 border-amber-500/30 bg-amber-500/10'
            )}
            title={config.sensorAsaPassword ? 'Sensor ASA password is set' : 'No sensor ASA password set'}
          >
            <KeyRound className='w-2.5 h-2.5' />
            ASA {config.sensorAsaPassword ? 'set' : 'unset'}
          </span>
        </div>
        <div className='flex items-baseline justify-center gap-2 font-mono text-sm'>
          <Value value={config.ipAddress} placeholder='ip address' className='text-white/95' />
          <span className='text-primary/70 text-base'>/</span>
          <Value value={config.subnet} placeholder='subnet' className='text-text-light/90' />
        </div>
      </div>

      {/* Next hop link */}
      <LinkSegment label='next hop' value={config.nexthop} height={40} />

      {/* Router */}
      <div className='flex justify-center'>
        <RouterGlyph />
      </div>

      <LinkSegment height={22} />

      {/* Routed subnets cloud */}
      <div className='relative mx-1'>
        <CloudShape />
        {/* Fixed height (fits MAX_SUBNETS + overflow line) so every card's graph lines up */}
        <div className='relative px-12 pt-10 pb-9 h-[196px] flex flex-col items-center justify-center'>
          <span className='text-[10px] uppercase tracking-wider text-text-light/60 font-semibold mb-1.5'>
            Subnets{subnets.length > 0 && <span className='text-text-light/40'> · {subnets.length}</span>}
          </span>
          {shownSubnets.length === 0
            ? <span className='text-xs text-text-light/40 italic'>No subnets routed</span>
            : (
              <ul className='space-y-0.5'>
                {shownSubnets.map((s, i) => (
                  <li key={`${s}-${i}`} className='flex items-center gap-2 font-mono text-xs text-white/85'>
                    <span className='w-2 h-px bg-primary/70' />
                    {s}
                  </li>
                ))}
                {hiddenCount > 0 && (
                  <li className='text-[11px] text-text-light/50 pl-4'>+{hiddenCount} more</li>
                )}
              </ul>
              )}
        </div>
      </div>

      <LinkSegment height={22} />

      {/* Domain / DNS */}
      <div className='rounded-xl border border-border-light/60 bg-dark-300/50 px-4 py-3'>
        <div className='flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-text-light/60 font-semibold mb-2'>
          <Globe className='w-3 h-3' />
          Domain
        </div>
        <dl className='grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs'>
          <dt className='text-text-light/60'>Name</dt>
          <dd className='font-mono text-white/90 truncate text-right'><Value value={config.domainName} placeholder='—' /></dd>
          <dt className='text-text-light/60 flex items-center gap-1'><Server className='w-3 h-3' />Server</dt>
          <dd className='font-mono text-white/90 truncate text-right'><Value value={config.domainServer} placeholder='—' /></dd>
          <dt className='text-text-light/60'>DNS</dt>
          <dd className='font-mono text-white/90 truncate text-right'><Value value={config.dnsServer} placeholder='—' /></dd>
        </dl>
      </div>
    </div>
  );
}

function Value ({ value, placeholder, className }: { value?: string; placeholder: string; className?: string }) {
  if (!value) return <span className='text-text-light/35 italic font-sans'>{placeholder}</span>;
  return <span className={className}>{value}</span>;
}

function ServiceChip ({ service }: { service: ServiceNode }) {
  const Icon = service.icon;
  return (
    <div
      title={`${service.label} — ${service.enabled ? 'enabled' : 'disabled'}`}
      className={cn(
        'relative rounded-lg border px-1.5 py-2 flex flex-col items-center gap-1 transition-colors',
        service.enabled
          ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.15)]'
          : 'border-red-500/50 bg-red-500/10 text-red-400/90'
      )}
    >
      <span className={cn('absolute top-1 right-1 w-1.5 h-1.5 rounded-full', service.enabled ? 'bg-emerald-400 animate-pulse' : 'bg-red-400')} />
      <Icon className='w-4 h-4' />
      <span className={cn('text-[11px] font-semibold leading-none', !service.enabled && 'line-through decoration-red-400/60')}>
        {service.label}
      </span>
      <span className='text-[9px] uppercase tracking-wide opacity-70 leading-none'>{service.caption}</span>
    </div>
  );
}

/**
 * Vertical arrow between a service and the interface. Down arrows push into the
 * terrain (Defender policies), up arrows pull out of it (Velociraptor, Splunk).
 * Enabled links are green with a moving dash; disabled are red, static and faded.
 */
function FlowConnector ({ direction, enabled }: { direction: 'down' | 'up'; enabled: boolean }) {
  const H = 36;
  const down = direction === 'down';
  // Path is drawn in the direction of flow so the dash animation moves the right way.
  const path = down ? `M6 0 L6 ${H - 7}` : `M6 ${H} L6 7`;
  const head = down ? `M1 ${H - 8} L6 ${H - 1} L11 ${H - 8} Z` : 'M1 8 L6 1 L11 8 Z';

  return (
    <svg width='12' height={H} viewBox={`0 0 12 ${H}`} className={enabled ? 'text-emerald-400' : 'text-red-400/70'} aria-hidden>
      <path
        d={path}
        stroke='currentColor'
        strokeWidth='2'
        fill='none'
        className={enabled ? 'dt-flow' : undefined}
        strokeDasharray={enabled ? undefined : '2 3'}
      />
      <path d={head} fill='currentColor' />
    </svg>
  );
}

function LinkSegment ({ label, value, height }: { label?: string; value?: string; height: number }) {
  return (
    <div className='relative flex justify-center' style={{ height }}>
      <div className='w-0.5 h-full bg-primary/60' />
      {label && (
        <div className='absolute left-1/2 top-1/2 -translate-y-1/2 ml-3 flex items-baseline gap-2 whitespace-nowrap'>
          <span className='text-[10px] uppercase tracking-wider text-text-light/60 font-semibold'>{label}</span>
          <Value value={value} placeholder='unset' className='font-mono text-xs text-white/90' />
        </div>
      )}
    </div>
  );
}

/** Classic router symbol: circle with a cross. */
function RouterGlyph () {
  return (
    <svg width='48' height='48' viewBox='0 0 48 48' className='text-primary' aria-label='Router'>
      <circle cx='24' cy='24' r='21' fill='rgb(57 103 195 / 0.15)' stroke='currentColor' strokeWidth='2' />
      <path d='M11 11 L37 37 M37 11 L11 37' stroke='currentColor' strokeWidth='2' strokeLinecap='round' opacity='0.9' />
      <circle cx='24' cy='24' r='21' fill='none' stroke='currentColor' strokeWidth='6' opacity='0.08' />
    </svg>
  );
}

/** Stretchable cloud outline that sits behind the subnet list. */
function CloudShape () {
  return (
    <svg
      className='absolute inset-0 w-full h-full text-primary/60 overflow-visible'
      viewBox='0 0 200 100'
      preserveAspectRatio='none'
      aria-hidden
    >
      <path
        // Symmetric outline whose centre bumps touch the exact top/bottom
        // midpoints, so the vertical link lines join the cloud.
        d='M100 0 C116 0 128 8 132 20 C150 8 178 16 176 40 C198 46 198 80 176 84 C170 98 140 100 128 92 C122 100 110 100 100 100 C90 100 78 100 72 92 C60 100 30 98 24 84 C2 80 2 46 24 40 C22 16 50 8 68 20 C72 8 84 0 100 0 Z'
        fill='rgb(57 103 195 / 0.08)'
        stroke='currentColor'
        strokeWidth='1.5'
        vectorEffect='non-scaling-stroke'
      />
    </svg>
  );
}
