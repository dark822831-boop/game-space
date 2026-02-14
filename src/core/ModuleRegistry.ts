import React from 'react';
import { ModuleErrorBoundary } from './errorBoundary/ModuleErrorBoundary';
import type { ModuleManifest, ModuleManifestInput, SlotName, SlotPropsMap } from './types';

type ModuleInjectedProps<S extends SlotName> = {
  slot?: S;
  instanceId?: string;
};

type ModuleComponent<S extends SlotName> = React.ComponentType<SlotPropsMap[S] & ModuleInjectedProps<S>>;

type Loader<S extends SlotName> = () => Promise<{ default: ModuleComponent<S> }>;

type RegistryEntry<S extends SlotName> = {
  Component: ModuleComponent<S>;
  manifest: ModuleManifest & { slot: S };
  registryId: string;
};

const components = new Map<string, React.ComponentType<any>>();
const metadata = new Map<string, ModuleManifest>();
const slotCache = new Map<SlotName, RegistryEntry<any>[]>();
const registryIds = new Map<string, string>();
const registrationCounters = new Map<string, number>();

export function registerModule<S extends SlotName>(
  name: string,
  loader: Loader<S>,
  manifest: ModuleManifestInput & { slot: S }
) {
  if (components.has(name) || metadata.has(name)) {
    console.warn(`[ModuleRegistry] Module "${name}" is already registered`);
    return;
  }

  const effectiveManifest: ModuleManifest = {
    ...(manifest as ModuleManifestInput),
    name,
  };

  const LazyComponent = React.lazy(loader);

  const Wrapped: React.FC<any> = (props) => {
    return React.createElement(
      ModuleErrorBoundary,
      { moduleName: name },
      React.createElement(
        React.Suspense,
        { fallback: null },
        React.createElement(LazyComponent, props)
      )
    );
  };

  const counter = registrationCounters.get(name) ?? 0;
  registrationCounters.set(name, counter + 1);
  const registryId = counter === 0 ? name : `${name}#${counter}`;

  components.set(name, Wrapped);
  metadata.set(name, effectiveManifest);
  registryIds.set(name, registryId);

  slotCache.clear();
}

function areDependenciesSatisfied(manifest: ModuleManifest, available: Set<string>) {
  const deps = manifest.dependencies ?? [];
  return deps.every((d) => available.has(d));
}

function orderByDependencies(entries: RegistryEntry<any>[]) {
  const byName = new Map<string, RegistryEntry<any>>();
  entries.forEach((e) => byName.set(e.manifest.name, e));

  const visiting = new Set<string>();
  const visited = new Set<string>();
  const out: RegistryEntry<any>[] = [];

  const visit = (name: string) => {
    if (visited.has(name)) return;
    if (visiting.has(name)) {
      console.warn(`[ModuleRegistry] Cyclic dependency detected at "${name}"`);
      return;
    }

    const entry = byName.get(name);
    if (!entry) return;

    visiting.add(name);
    const deps = entry.manifest.dependencies ?? [];
    deps.forEach((d) => {
      if (byName.has(d)) visit(d);
    });
    visiting.delete(name);

    visited.add(name);
    out.push(entry);
  };

  entries.forEach((e) => visit(e.manifest.name));
  return out;
}

export function getModulesBySlot<S extends SlotName>(slot: S): RegistryEntry<S>[] {
  const cached = slotCache.get(slot);
  if (cached) return cached as RegistryEntry<S>[];

  const entries: RegistryEntry<any>[] = [];
  const available = new Set(metadata.keys());

  metadata.forEach((manifest, name) => {
    if (manifest.slot !== slot) return;
    if (!areDependenciesSatisfied(manifest, available)) return;
    const Component = components.get(name);
    if (!Component) return;

    const registryId = registryIds.get(name) ?? name;
    entries.push({ Component, manifest: manifest as ModuleManifest & { slot: S }, registryId });
  });

  entries.sort((a, b) => (b.manifest.priority ?? 0) - (a.manifest.priority ?? 0));
  const ordered = orderByDependencies(entries);

  slotCache.set(slot, ordered);
  return ordered as RegistryEntry<S>[];
}

export function isModuleRegistered(name: string) {
  return components.has(name);
}
