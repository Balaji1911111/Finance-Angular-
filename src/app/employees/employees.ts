import { ChangeDetectorRef, Component, afterNextRender } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import { AuthService } from '../auth';

interface Employee {
  id: number;
  employeeName: string;
  address: string;
  email: string;
  phoneNo: string;
  companyId: number | null;
  company?: { companyName?: string } | null;
}

interface EmployeeForm {
  id: number | null;
  employeeName: string;
  address: string;
  email: string;
  phoneNo: string;
  companyId: number | null;
}

interface EmployeePayload {
  id?: number;
  name: string;
  employeeName: string;
  address: string;
  email: string;
  phoneNo: string;
  companyId: number | null;
}

@Component({
  selector: 'app-employees',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './employees.html',
  styleUrl: './employees.css'
})
export class EmployeesComponent {

  private apiUrl = 'http://localhost:8302/api/employees';

  employees: Employee[] = [];
  filteredEmployees: Employee[] = [];

  searchText = '';
  loading = false;
  saving = false;
  showForm = false;

  errorMessage = '';
  successMessage = '';

  form: EmployeeForm = {
    id: null,
    employeeName: '',
    address: '',
    email: '',
    phoneNo: '',
    companyId: null
  };

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {
    this.form = this.emptyForm();
    afterNextRender(() => this.loadEmployees());
  }

  private emptyForm(): EmployeeForm {
    const loggedIn = this.authService.getEmployee();

    return {
      id: null,
      employeeName: '',
      address: '',
      email: '',
      phoneNo: '',
      companyId: loggedIn?.companyId ?? loggedIn?.company?.companyId ?? null
    };
  }

  loadEmployees(): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<Employee[]>(this.apiUrl)
      .pipe(finalize(() => this.loading = false))
      .subscribe({
        next: (data) => {
          if (!Array.isArray(data)) {
            this.errorMessage = 'API response format is incorrect.';
            this.employees = [];
            this.filteredEmployees = [];
            return;
          }

          this.employees = data;
          this.filteredEmployees = [...data];
          this.searchEmployees();
        },
        error: (error) => {
          this.employees = [];
          this.filteredEmployees = [];
          this.errorMessage = this.describeError(error, 'employees');
        }
      }).add(() => this.cdr.detectChanges());
  }

  searchEmployees(): void {
    const search = this.searchText.trim().toLowerCase();

    if (!search) {
      this.filteredEmployees = [...this.employees];
      return;
    }

    this.filteredEmployees = this.employees.filter((employee) =>
      (employee.employeeName || '').toLowerCase().includes(search) ||
      (employee.email || '').toLowerCase().includes(search) ||
      (employee.phoneNo || '').toLowerCase().includes(search) ||
      (employee.address || '').toLowerCase().includes(search) ||
      String(employee.id).includes(search)
    );
  }

  clearSearch(): void {
    this.searchText = '';
    this.filteredEmployees = [...this.employees];
  }

  openAddForm(): void {
    this.form = this.emptyForm();
    this.showForm = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  editEmployee(employee: Employee): void {
    this.form = {
      id: employee.id,
      employeeName: employee.employeeName,
      address: employee.address || '',
      email: employee.email || '',
      phoneNo: employee.phoneNo || '',
      companyId: employee.companyId ?? null
    };
    this.showForm = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  closeForm(): void {
    this.showForm = false;
    this.form = this.emptyForm();
  }

  saveEmployee(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.form.employeeName.trim() || !this.form.email.trim()) {
      this.errorMessage = 'Employee name and email are required.';
      return;
    }

    const id = this.form.id;
    const isUpdate = id !== null;

    const payload: EmployeePayload = {
      name: this.form.employeeName.trim(),
      employeeName: this.form.employeeName.trim(),
      address: this.form.address.trim(),
      email: this.form.email.trim(),
      phoneNo: this.form.phoneNo.trim(),
      companyId: this.form.companyId
    };

    if (isUpdate) {
      payload.id = id;
    }

    const request$ = isUpdate
      ? this.http.put<Employee>(`${this.apiUrl}/${id}`, payload)
      : this.http.post<Employee>(this.apiUrl, payload);

    this.saving = true;

    request$
      .pipe(finalize(() => this.saving = false))
      .subscribe({
        next: () => {
          this.successMessage = isUpdate
            ? 'Employee updated successfully.'
            : 'Employee added successfully.';
          this.closeForm();
          this.loadEmployees();
        },
        error: (error) => {
          this.errorMessage = this.describeError(error, 'save employee');
        }
      }).add(() => this.cdr.detectChanges());
  }

  deleteEmployee(employee: Employee): void {
    if (!confirm(`Delete employee "${employee.employeeName}"?`)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.http.delete<string>(`${this.apiUrl}/${employee.id}`)
      .subscribe({
        next: () => {
          this.successMessage = 'Employee deleted successfully.';
          this.loadEmployees();
        },
        error: (error) => {
          this.errorMessage = this.describeError(error, 'delete employee');
        }
      }).add(() => this.cdr.detectChanges());
  }

  private describeError(error: any, action: string): string {
    if (error?.status === 0) {
      return `Cannot connect to backend while trying to ${action}.`;
    }

    const backendMessage = typeof error?.error === 'string'
      ? error.error
      : '';

    return backendMessage || `Unable to ${action}. HTTP status: ${error?.status ?? 'unknown'}`;
  }
}
