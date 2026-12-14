
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

import {
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';

import { AuthService, Employee } from '../auth';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet
  ],
  templateUrl: './layout.html',
  styleUrl: './layout.css'
})
export class LayoutComponent implements OnInit {

  menuOpen = true;

  // Store complete employee data
  employee: Employee | null = null;

  constructor(
    public authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadEmployee();
  }

  // Assign employee data from localStorage
  loadEmployee(): void {
    this.employee = this.authService.getEmployee();

    console.log('Logged in employee:', this.employee);
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  // Employee name
  get userName(): string {
    return this.employee?.employeeName || 'Employee';
  }

  // Employee email
  get userEmail(): string {
    return this.employee?.email || '';
  }

  // Employee phone
  get userPhone(): string {
    return this.employee?.phoneNo || '';
  }

  // Employee address
  get userAddress(): string {
    return this.employee?.address || '';
  }

  // Company name
  get companyName(): string {
    return this.employee?.company?.companyName || '';
  }

}
