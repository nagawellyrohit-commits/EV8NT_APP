import { CanActivate, ExecutionContext, HttpException, Inject, Injectable, Optional, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  evaluateOperationalPermissionGate,
  type OperationalPermissionKey,
  type PermissionGateContext,
} from '@ev8nt/contracts';

export const REQUIRED_PERMISSION_KEY = 'ev8nt:required_permission';
export const RequireOperationalPermission = (permission: OperationalPermissionKey) =>
  SetMetadata(REQUIRED_PERMISSION_KEY, permission);

/**
 * NestJS Server-Side 5-Layer Operational Permission Guard (NAV-06)
 * Evaluates Identity/Consent -> PS/PA Entitlement (+ SCAN-05 live continuity) ->
 * Active Membership -> Action RBAC -> Resource Scope on every protected workspace route.
 */
@Injectable()
export class OperationalPermissionGuard implements CanActivate {
  private readonly reflector: Reflector;

  constructor(@Optional() @Inject(Reflector) reflector?: Reflector) {
    this.reflector = reflector ?? new Reflector();
  }

  canActivate(context: ExecutionContext): boolean {
    const requiredPermission = this.reflector.getAllAndOverride<OperationalPermissionKey | undefined>(
      REQUIRED_PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredPermission) return true;

    const req = context.switchToHttp().getRequest<{ ev8ntGateContext?: Omit<PermissionGateContext, 'requiredPermission'> }>();
    const gateCtx = req.ev8ntGateContext;
    if (!gateCtx) {
      throw new HttpException({ error: { code: 'UNAUTHENTICATED', message: 'Authentication required.' } }, 401);
    }

    const decision = evaluateOperationalPermissionGate({
      ...gateCtx,
      requiredPermission,
    });

    if (!decision.allowed) {
      throw new HttpException(
        {
          error: {
            code: decision.code,
            failedLayer: decision.failedLayer,
            message: `Access denied at Layer ${decision.failedLayer}: ${decision.code}`,
          },
        },
        decision.httpStatus,
      );
    }
    return true;
  }
}
