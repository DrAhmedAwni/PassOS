import { SetMetadata } from '@nestjs/common';

import { PLATFORM_ROUTE, PUBLIC_ROUTE, SESSION_ROUTE } from './authentication.constants.js';

export const PublicRoute = () => SetMetadata(PUBLIC_ROUTE, true);
export const SessionRoute = () => SetMetadata(SESSION_ROUTE, true);
export const PlatformRoute = () => SetMetadata(PLATFORM_ROUTE, true);
