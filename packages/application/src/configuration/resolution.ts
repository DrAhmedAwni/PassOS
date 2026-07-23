export interface ConfigurationLayer {
  readonly scope: 'platform' | 'tenant' | 'organization' | 'site' | 'access-point';
  readonly values: Readonly<Record<string, unknown>>;
}

export interface ResolvedConfiguration {
  readonly values: Readonly<Record<string, unknown>>;
  readonly sources: Readonly<Record<string, ConfigurationLayer['scope']>>;
  readonly blockers: readonly string[];
}

export function resolveConfiguration(
  layers: readonly ConfigurationLayer[],
  floors: Readonly<Record<string, unknown>>,
): ResolvedConfiguration {
  const values: Record<string, unknown> = {};
  const sources: Record<string, ConfigurationLayer['scope']> = {};
  const blockers: string[] = [];
  const order = ['platform', 'tenant', 'organization', 'site', 'access-point'];

  for (const layer of [...layers].sort(
    (left, right) => order.indexOf(left.scope) - order.indexOf(right.scope),
  )) {
    for (const [key, value] of Object.entries(layer.values)) {
      if (floors[key] === true && value === false) {
        blockers.push(`SECURITY_FLOOR_${camelToConstant(key)}`);
        continue;
      }
      values[key] = value;
      sources[key] = layer.scope;
    }
  }
  for (const [key, value] of Object.entries(floors)) {
    if (values[key] === undefined || (value === true && values[key] !== true)) {
      values[key] = value;
      sources[key] = 'platform';
    }
  }

  return Object.freeze({
    values: Object.freeze(values),
    sources: Object.freeze(sources),
    blockers: Object.freeze([...new Set(blockers)]),
  });
}

function camelToConstant(value: string): string {
  return value.replaceAll(/([a-z])([A-Z])/gu, '$1_$2').toUpperCase();
}
