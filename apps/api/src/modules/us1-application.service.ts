import { Injectable } from '@nestjs/common';
import {
  ConfigurationGovernanceService,
  InMemoryConfigurationRepository,
  LocationCatalogService,
  TenantCatalogService,
} from '@passos/application';

@Injectable()
export class Us1ApplicationService {
  readonly tenants = new TenantCatalogService();
  readonly locations = new LocationCatalogService();
  readonly configurations = new ConfigurationGovernanceService(
    new InMemoryConfigurationRepository(),
  );
}
