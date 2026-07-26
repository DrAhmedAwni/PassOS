import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthorizationService, type AuthorizationContext } from '@passos/authorization';
import { PUBLIC_ROUTE, SESSION_ROUTE } from '../authentication/authentication.constants.js';

interface RequestWithAuthorization {
  readonly authorizationContext?: AuthorizationContext;
}

@Injectable()
export class AuthorizationGuard implements CanActivate {
  constructor(
    @Inject(AuthorizationService)
    private readonly authorization: AuthorizationService,
    @Inject(Reflector) private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    if (
      this.reflector.getAllAndOverride<boolean>(PUBLIC_ROUTE, [
        context.getHandler(),
        context.getClass(),
      ]) === true ||
      this.reflector.getAllAndOverride<boolean>(SESSION_ROUTE, [
        context.getHandler(),
        context.getClass(),
      ]) === true
    ) {
      return true;
    }
    const request = context.switchToHttp().getRequest<RequestWithAuthorization>();
    if (request.authorizationContext === undefined) {
      return false;
    }
    return this.authorization.decide(request.authorizationContext).allowed;
  }
}
