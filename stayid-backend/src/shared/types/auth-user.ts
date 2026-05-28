export type AuthUser = {
  sub: string;
  email?: string | null;
  ownerId?: string | null;
  roles: string[];
};

export function hasRole(user: AuthUser, role: string) {
  return user.roles.includes(role);
}

export function isAdmin(user: AuthUser) {
  return hasRole(user, 'ADMIN');
}
