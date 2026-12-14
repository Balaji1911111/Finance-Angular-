
import { Routes } from '@angular/router';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

import { LoginComponent } from './login/login';
import { LayoutComponent } from './layout/layout';
import { DashboardComponent } from './dashboard/dashboard';
import { CustomersComponent } from './customers/customers';
import { EmployeesComponent } from './employees/employees';
import { CompaniesComponent } from './companies/companies';
import { LoansComponent } from './loans/loans';

import { AuthService } from './auth';

// Authentication Guard
const authGuard = () => {

  const authService = inject(AuthService);
  const router = inject(Router);
  const platformId = inject(PLATFORM_ID);

  // During SSR, localStorage is not available.
  // Allow server rendering to continue.
  if (!isPlatformBrowser(platformId)) {
    return true;
  }

  // Check login status in browser
  if (authService.isLoggedIn()) {
    return true;
  }

  // If not logged in, redirect to login
  return router.createUrlTree(['/login']);
};

export const routes: Routes = [

  // Login page
  {
    path: 'login',
    component: LoginComponent
  },

  // Protected application layout
  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
    children: [

      // Default route
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },

      {
        path: 'dashboard',
        component: DashboardComponent
      },

      {
        path: 'customers',
        component: CustomersComponent
      },

      {
        path: 'employees',
        component: EmployeesComponent
      },

      {
        path: 'companies',
        component: CompaniesComponent
      },

      {
        path: 'loans',
        component: LoansComponent
      }

    ]
  },

  // Unknown route
  {
    path: '**',
    redirectTo: 'login'
  }

];
