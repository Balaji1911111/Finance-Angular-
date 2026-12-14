
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService } from '../auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule
  ],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent {

  email = '';
  message = '';
  loading = false;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  login(): void {

    this.message = '';

    if (!this.email.trim()) {
      this.message = 'Please enter your email';
      return;
    }

    this.loading = true;

    this.authService.login(this.email.trim()).subscribe({

      next: (employee) => {

        this.loading = false;

        console.log('Login API response:', employee);

        // Check employee response
        if (!employee || !employee.id) {
          this.message = 'Employee details not received';
          return;
        }

        // Verify localStorage
        const savedEmployee = localStorage.getItem('employee');

        console.log('Saved employee:', savedEmployee);
        console.log('Login status:', localStorage.getItem('isLoggedIn'));

        if (!savedEmployee) {
          this.message = 'Employee data was not saved';
          return;
        }

        this.router.navigate(['/dashboard']);
      },

      error: (error) => {

        this.loading = false;

        console.error('Login error:', error);

        this.message = 'Login failed. Please check your email and backend.';
      }
    });
  }
}
