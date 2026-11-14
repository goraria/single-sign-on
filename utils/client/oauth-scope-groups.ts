export function getOAuthScopeGroups(scope: string) {
  return scope.split(":").slice(0, -1)
}
