import { type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Public } from '../decorators/public.decorator';
import { Permissions } from '../decorators/permissions.decorator';
import type { AuthRepository } from '../repositories/auth.repository';
import { RoleGuard } from './role.guard';

class Routes {
  @Public()
  @Permissions('view')
  publicRoute() {}

  @Permissions('view', 'edit')
  protectedRoute() {}
}

function fixture(route: keyof Routes, sub?: string) {
  const context = {
    getHandler: () => Routes.prototype[route],
    getClass: () => Routes,
    switchToHttp: () => ({ getRequest: () => ({ user: { sub } }) }),
  } as unknown as ExecutionContext;
  const getPermissionsForUser = jest.fn();
  const guard = new RoleGuard(new Reflector(), { getPermissionsForUser } as unknown as AuthRepository);
  return { check: () => guard.canActivate(context), getPermissionsForUser };
}

it('respects public metadata without loading permissions', async () => {
  const { check, getPermissionsForUser } = fixture('publicRoute');
  expect(await check()).toBe(true);
  expect(getPermissionsForUser).not.toHaveBeenCalled();
});

it('requires an authenticated subject on permissioned routes', async () => {
  const { check } = fixture('protectedRoute');
  expect(await check()).toBe(false);
});

it('requires every declared permission', async () => {
  const { check, getPermissionsForUser } = fixture('protectedRoute', 'owner');
  getPermissionsForUser.mockResolvedValueOnce(['view']).mockResolvedValueOnce(['edit', 'view']);
  expect(await check()).toBe(false);
  expect(await check()).toBe(true);
});
