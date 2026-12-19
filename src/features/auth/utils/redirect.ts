export interface RedirectFromLocation {
  pathname?: unknown;
  search?: unknown;
}

export const getSafeRedirectPath = (from: RedirectFromLocation | null | undefined): string => {
  if (
    !from ||
    typeof from.pathname !== 'string' ||
    !from.pathname.startsWith('/') ||
    from.pathname.startsWith('//') ||
    ['/login', '/register', '/forgot-password'].includes(from.pathname)
  ) {
    return '/';
  }
  const search = typeof from.search === 'string' ? from.search : '';
  return `${from.pathname}${search}`;
};
