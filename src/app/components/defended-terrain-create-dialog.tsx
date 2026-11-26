import { DefendedTerrainCard } from '@/app/components/defended-terrain-card';
import { Button } from '@/app/components/ui/button';
import { cn } from '@/app/lib/utils';
import {
  type NewDefendedTerrainConfig,
  emptyDefendedTerrainConfig
} from '@/app/types/defended-terrain';

import { AlertTriangle, Eye, EyeOff, Loader2, Plus, Save, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface DefendedTerrainCreateDialogProps {
  open: boolean;
  onClose: () => void;
  /** Persist the config. Throw to keep the dialog open and show the error. */
  onCreate: (config: NewDefendedTerrainConfig) => Promise<void>;
}

const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const CIDR = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}\/([0-9]|[12]\d|3[0-2])$/;
const MASK_OR_PREFIX = /^(\/?([0-9]|[12]\d|3[0-2])|(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3})$/;

type FieldErrors = Partial<Record<keyof NewDefendedTerrainConfig | `subnets.${number}`, string>>;

function validate (c: NewDefendedTerrainConfig): FieldErrors {
  const e: FieldErrors = {};
  if (!c.name.trim()) e.name = 'Name is required';
  if (!IPV4.test(c.ipAddress.trim())) e.ipAddress = 'Enter a valid IPv4 address';
  if (!MASK_OR_PREFIX.test(c.subnet.trim())) e.subnet = 'Mask (255.255.255.0) or prefix (/24)';
  if (c.nexthop && !IPV4.test(c.nexthop.trim())) e.nexthop = 'Enter a valid IPv4 address';
  if (c.dnsServer && !IPV4.test(c.dnsServer.trim())) e.dnsServer = 'Enter a valid IPv4 address';
  c.subnets.forEach((s, i) => {
    if (s.trim() && !CIDR.test(s.trim())) e[`subnets.${i}`] = 'Use CIDR, e.g. 10.1.0.0/24';
  });
  return e;
}

const inputClass = 'w-full px-3 py-2 bg-dark-300/50 border border-border-light/40 rounded-md text-sm text-white placeholder:text-text-light/40 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all';

export function DefendedTerrainCreateDialog ({ open, onClose, onCreate }: DefendedTerrainCreateDialogProps) {
  const [form, setForm] = useState<NewDefendedTerrainConfig>(emptyDefendedTerrainConfig);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(emptyDefendedTerrainConfig());
      setTouched(false);
      setError(null);
      setShowPassword(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (ev: KeyboardEvent) => { if (ev.key === 'Escape' && !saving) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, saving, onClose]);

  const errors = useMemo(() => validate(form), [form]);
  const hasErrors = Object.keys(errors).length > 0;

  if (!open) return null;

  const set = <K extends keyof NewDefendedTerrainConfig>(key: K, value: NewDefendedTerrainConfig[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const setSubnet = (i: number, value: string) =>
    setForm((f) => ({ ...f, subnets: f.subnets.map((s, idx) => (idx === i ? value : s)) }));

  const addSubnet = () => setForm((f) => ({ ...f, subnets: [...f.subnets, ''] }));

  const removeSubnet = (i: number) =>
    setForm((f) => ({ ...f, subnets: f.subnets.length > 1 ? f.subnets.filter((_, idx) => idx !== i) : [''] }));

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setTouched(true);
    if (hasErrors) return;
    setSaving(true);
    setError(null);
    try {
      await onCreate({
        ...form,
        name: form.name.trim(),
        description: form.description.trim(),
        subnets: form.subnets.map((s) => s.trim()).filter(Boolean)
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const err = (key: keyof FieldErrors) => (touched ? errors[key] : undefined);

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4'>
      <form
        onSubmit={handleSubmit}
        className='glass-card bg-dark-200/95 rounded-xl w-full max-w-6xl max-h-[92vh] flex flex-col border border-border-light/30'
      >
        {/* Header */}
        <div className='flex items-center justify-between p-5 border-b border-border-light/20'>
          <div>
            <h2 className='text-xl font-bold text-white/95'>Create Defended Terrain Config</h2>
            <p className='text-xs text-text-light/60 mt-0.5'>
              The config is stored on the server. Apply it from its card when ready.
            </p>
          </div>
          <button
            type='button'
            onClick={onClose}
            disabled={saving}
            className='text-text-light/60 hover:text-white p-1.5 rounded-md hover:bg-dark-300/50 transition-colors'
          >
            <X className='w-5 h-5' />
          </button>
        </div>

        {/* Body: form | live preview */}
        <div className='flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-[1fr_380px]'>
          <div className='overflow-auto p-5 space-y-6'>
            <Section title='General'>
              <Field label='Name' error={err('name')} required>
                <input className={inputClass} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder='e.g. Blue Team Enclave A' autoFocus />
              </Field>
              <Field label='Description' className='col-span-2'>
                <textarea className={cn(inputClass, 'resize-none')} rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder='What this terrain protects' />
              </Field>
            </Section>

            <Section title='Interface'>
              <Field label='IP address' error={err('ipAddress')} required>
                <input className={cn(inputClass, 'font-mono')} value={form.ipAddress} onChange={(e) => set('ipAddress', e.target.value)} placeholder='10.0.0.10' />
              </Field>
              <Field label='Subnet' error={err('subnet')} required>
                <input className={cn(inputClass, 'font-mono')} value={form.subnet} onChange={(e) => set('subnet', e.target.value)} placeholder='255.255.255.0' />
              </Field>
              <Field label='Next hop' error={err('nexthop')}>
                <input className={cn(inputClass, 'font-mono')} value={form.nexthop} onChange={(e) => set('nexthop', e.target.value)} placeholder='10.0.0.1' />
              </Field>
              <Field label='Sensor ASA password'>
                <div className='relative'>
                  <input
                    className={cn(inputClass, 'pr-9')}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete='new-password'
                    value={form.sensorAsaPassword}
                    onChange={(e) => set('sensorAsaPassword', e.target.value)}
                  />
                  <button type='button' onClick={() => setShowPassword((v) => !v)} className='absolute right-2 top-1/2 -translate-y-1/2 text-text-light/50 hover:text-white'>
                    {showPassword ? <EyeOff className='w-4 h-4' /> : <Eye className='w-4 h-4' />}
                  </button>
                </div>
              </Field>
            </Section>

            <Section title='Routed subnets' description='Networks reachable behind the next hop'>
              <div className='col-span-2 space-y-2'>
                {form.subnets.map((s, i) => (
                  <div key={i}>
                    <div className='flex items-center gap-2'>
                      <input
                        className={cn(inputClass, 'font-mono', err(`subnets.${i}`) && 'border-red-500/60')}
                        value={s}
                        onChange={(e) => setSubnet(i, e.target.value)}
                        placeholder='10.1.0.0/24'
                      />
                      <button
                        type='button'
                        onClick={() => removeSubnet(i)}
                        className='p-2 rounded-md text-text-light/50 hover:text-red-400 hover:bg-red-500/10 transition-colors'
                        title='Remove subnet'
                      >
                        <X className='w-4 h-4' />
                      </button>
                    </div>
                    {err(`subnets.${i}`) && <p className='text-[11px] text-red-400 mt-1'>{err(`subnets.${i}`)}</p>}
                  </div>
                ))}
                <Button type='button' variant='outline' size='sm' onClick={addSubnet} className='border-dashed border-border-light/50 text-text-light/80 hover:text-white'>
                  <Plus className='w-3.5 h-3.5' /> Add subnet
                </Button>
              </div>
            </Section>

            <Section title='Domain'>
              <Field label='Domain name'>
                <input className={cn(inputClass, 'font-mono')} value={form.domainName} onChange={(e) => set('domainName', e.target.value)} placeholder='corp.local' />
              </Field>
              <Field label='Domain server'>
                <input className={cn(inputClass, 'font-mono')} value={form.domainServer} onChange={(e) => set('domainServer', e.target.value)} placeholder='dc01.corp.local' />
              </Field>
              <Field label='DNS server' error={err('dnsServer')}>
                <input className={cn(inputClass, 'font-mono')} value={form.dnsServer} onChange={(e) => set('dnsServer', e.target.value)} placeholder='10.1.0.5' />
              </Field>
            </Section>

            <Section title='Services'>
              <div className='col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-2'>
                <ServiceToggle label='WinDef' caption='Windows Defender' checked={form.enableWindef} onChange={(v) => set('enableWindef', v)} />
                <ServiceToggle label='LinDef' caption='Linux Defender' checked={form.enableLindef} onChange={(v) => set('enableLindef', v)} />
                <ServiceToggle label='Velo' caption='Velociraptor' checked={form.enableVelo} onChange={(v) => set('enableVelo', v)} />
                <ServiceToggle label='Splunk' caption='Log forwarding' checked={form.enableSplunk} onChange={(v) => set('enableSplunk', v)} />
              </div>
            </Section>
          </div>

          {/* Live preview */}
          <div className='hidden lg:block overflow-auto border-l border-border-light/20 bg-dark-100/40 p-5'>
            <p className='text-[10px] uppercase tracking-wider text-text-light/50 font-semibold mb-3'>Live preview</p>
            <DefendedTerrainCard preview config={{ ...form, isApplied: false, success: false }} />
          </div>
        </div>

        {/* Footer */}
        <div className='flex items-center justify-between gap-3 p-4 border-t border-border-light/20'>
          <div className='text-xs min-h-[1rem]'>
            {error && (
              <span className='flex items-center gap-1.5 text-red-400'>
                <AlertTriangle className='w-3.5 h-3.5' /> {error}
              </span>
            )}
            {!error && touched && hasErrors && (
              <span className='text-amber-400'>Fix the highlighted fields to continue.</span>
            )}
          </div>
          <div className='flex items-center gap-2'>
            <Button type='button' variant='outline' onClick={onClose} disabled={saving} className='border-border-light/50'>
              Cancel
            </Button>
            <Button type='submit' disabled={saving} className='bg-primary hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/20'>
              {saving ? <Loader2 className='w-4 h-4 animate-spin' /> : <Save className='w-4 h-4' />}
              Create config
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

function Section ({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className='mb-3'>
        <h3 className='text-sm font-semibold text-white/90'>{title}</h3>
        {description && <p className='text-[11px] text-text-light/50'>{description}</p>}
      </div>
      <div className='grid grid-cols-2 gap-3'>{children}</div>
    </section>
  );
}

function Field ({ label, error, required, className, children }: {
  label: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={cn('block', className, error && '[&_input]:border-red-500/60')}>
      <span className='block text-xs text-text-light/70 mb-1'>
        {label}{required && <span className='text-red-400/80 ml-0.5'>*</span>}
      </span>
      {children}
      {error && <span className='block text-[11px] text-red-400 mt-1'>{error}</span>}
    </label>
  );
}

function ServiceToggle ({ label, caption, checked, onChange }: {
  label: string;
  caption: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type='button'
      role='switch'
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        'text-left rounded-lg border px-3 py-2 transition-all',
        checked
          ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-400'
          : 'border-red-500/50 bg-red-500/10 text-red-400/90'
      )}
    >
      <div className='flex items-center justify-between'>
        <span className='text-sm font-semibold'>{label}</span>
        <span className={cn('relative w-7 h-4 rounded-full transition-colors', checked ? 'bg-emerald-500/60' : 'bg-red-500/40')}>
          <span className={cn('absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all', checked ? 'left-3.5' : 'left-0.5')} />
        </span>
      </div>
      <span className='block text-[10px] uppercase tracking-wide opacity-70 mt-0.5'>{caption}</span>
    </button>
  );
}
