
import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs';

export interface Company {
  companyId: number;
  companyName: string;
  depositAmount: number;
  profitAmount: number;
  companyAddress: string;
  companyEmail: string;
  companyPhone: string;
  bankName: string;
  accNumber: string;
  ifscCode: string;
}

export interface Employee {
  id: number;
  address: string;
  email: string;
  employeeName: string;
  phoneNo: string;
  companyId?: number | null;
  company: Company;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private apiUrl = 'http://localhost:8302/api/employees/login';

  private employeeKey = 'employee';
  private loginKey = 'isLoggedIn';

  constructor(
    private http: HttpClient,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: object
  ) {}

  // Check whether code is running in the browser
  private isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  // Login API
  login(email: string) {
    return this.http.post<Employee>(
      this.apiUrl,
      { email }
    ).pipe(
      tap((employee) => {

        console.log('Login API response:', employee);

        if (!employee || !employee.id) {
          throw new Error('Invalid employee login response');
        }

        if (this.isBrowser()) {
          localStorage.setItem(
            this.employeeKey,
            JSON.stringify(employee)
          );

          localStorage.setItem(
            this.loginKey,
            'true'
          );

          console.log('Employee saved to localStorage');
        }
      })
    );
  }

  // Check login status
  isLoggedIn(): boolean {
    if (!this.isBrowser()) {
      return false;
    }

    const loginStatus = localStorage.getItem(this.loginKey);
    const employee = localStorage.getItem(this.employeeKey);

    return loginStatus === 'true' && employee !== null;
  }

  // Get employee details
  getEmployee(): Employee | null {
    if (!this.isBrowser()) {
      return null;
    }

    try {
      const employeeData = localStorage.getItem(this.employeeKey);

      if (!employeeData) {
        return null;
      }

      return JSON.parse(employeeData) as Employee;

    } catch (error) {
      console.error('Error reading employee:', error);

      localStorage.removeItem(this.employeeKey);
      localStorage.removeItem(this.loginKey);

      return null;
    }
  }

  // Get employee name
  getEmployeeName(): string {
    const employee = this.getEmployee();

    return employee?.employeeName || 'Employee';
  }

  // Get company details
  getCompany(): Company | null {
    const employee = this.getEmployee();

    return employee?.company || null;
  }

  // Get company name
  getCompanyName(): string {
    const company = this.getCompany();

    return company?.companyName || 'Company';
  }

  // Logout
  logout(): void {
    if (this.isBrowser()) {
      localStorage.removeItem(this.employeeKey);
      localStorage.removeItem(this.loginKey);
    }

    this.router.navigate(['/login']);
  }
}
