import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { AuthorizationService, type AuthorizationContext } from '@passos/authorization';

interface RequestWithAuthorization {
  readonly authorizationContext?: AuthorizationContext;
}

@Injectable()
export class AuthorizationGuard implements CanActivate {
  constructor(
    @Inject(AuthorizationService)
    private readonly authorization: AuthorizationService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithAuthorization>();
    if (request.authorizationContext === undefined) {
      return false;
    }
    return this.authorization.decide(request.authorizationContext).allowed;
  }
}
