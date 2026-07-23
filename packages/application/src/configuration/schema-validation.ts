import Ajv, { type ErrorObject } from 'ajv';
import type { ConfigurationSchema } from '@passos/domain';

export interface SchemaValidationResult {
  readonly valid: boolean;
  readonly errors: readonly string[];
}

const validator = new Ajv({ allErrors: true, strict: true });

export function validateConfigurationPayload(
  schema: ConfigurationSchema,
  payload: Readonly<Record<string, unknown>>,
): SchemaValidationResult {
  const bytes = Buffer.byteLength(JSON.stringify(payload), 'utf8');
  if (bytes > schema.maxPayloadBytes) {
    return Object.freeze({ valid: false, errors: ['CONFIGURATION_PAYLOAD_TOO_LARGE'] });
  }
  const validate = validator.compile(schema.jsonSchema);
  const schemaValid = validate(payload);
  const errors = schemaValid ? [] : normalizeErrors(validate.errors);
  for (const [key, floor] of Object.entries(schema.securityFloors)) {
    if (floor === true && payload[key] !== true) {
      errors.push(`SECURITY_FLOOR_${key.replaceAll(/([a-z])([A-Z])/gu, '$1_$2').toUpperCase()}`);
    }
  }
  return Object.freeze({ valid: errors.length === 0, errors: Object.freeze([...new Set(errors)]) });
}

function normalizeErrors(errors: readonly ErrorObject[] | null | undefined): string[] {
  return (errors ?? []).map(
    (error) => `CONFIGURATION_SCHEMA_${error.keyword.toUpperCase()}:${error.instancePath || '/'}`,
  );
}
