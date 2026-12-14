
import { inject } from '@angular/core';
import { PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from './auth';

export const authGuard: CanActivateFn = () => {

  const authService = inject(AuthService);
  const router = inject(Router);
  const platformId = inject(PLATFORM_ID);

  // During SSR, allow the route to render.
  // localStorage cannot be accessed on the server.
  if (!isPlatformBrowser(platformId)) {
    return true;
  }

  // Check login in the browser
  if (authService.isLoggedIn()) {
    return true;
  }

  // Not logged in: redirect to login
  return router.createUrlTree(['/login']);
};
