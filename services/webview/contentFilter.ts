import { requireNativeModule } from 'expo';
import { cosmeticRules, networkRules, type FilterMode } from '@/features/adblock/rules';

const native = requireNativeModule<{
  load(id: string): Promise<boolean>;
  compile(id: string, rules: string): Promise<void>;
  activate(ids: string[]): Promise<void>;
  attach(): void;
  prune(keep: string[]): Promise<void>;
}>('ContentFilter');

/** FNV-1a. Names a compiled list by its content, so any change to the rules recompiles it. */
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16);
}

async function ensureCompiled(kind: string, rules: object[]): Promise<string[]> {
  if (rules.length === 0) return [];
  const json = JSON.stringify(rules);
  const id = `${kind}-${json.length}-${hash(json)}`;
  if (!(await native.load(id))) await native.compile(id, json);
  return [id];
}

export async function applyFilter(mode: FilterMode, allowlist: readonly string[]): Promise<void> {
  const ids = (
    await Promise.all([
      ensureCompiled('network', networkRules(mode, allowlist)),
      ensureCompiled('cosmetic', cosmeticRules(mode, allowlist)),
    ])
  ).flat();
  await native.activate(ids);
  // Keep the cached lists while filtering is off, so turning it on again is instant.
  if (ids.length > 0) await native.prune(ids);
}

/** Puts the active rules on the web view. Call before allowing a navigation. */
export const attachFilter = () => native.attach();
