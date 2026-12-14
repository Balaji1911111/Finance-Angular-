import { ChangeDetectorRef, Component, afterNextRender } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { finalize, timeout } from 'rxjs';

interface Customer {
  id: number;
  name: string;
  customerName?: string;
  address: string;
  email: string;
  phoneNo: string;
  status: string;
  loanCount?: number;
}

interface CustomerForm {
  id: number | null;
  name: string;
  address: string;
  email: string;
  phoneNo: string;
  loanCount: number | null;
}

@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './customers.html',
  styleUrl: './customers.css'
})
export class CustomersComponent {

  private apiUrl = 'http://localhost:8302/api/customers';

  customers: Customer[] = [];
  filteredCustomers: Customer[] = [];

  searchText = '';
  loading = false;
  saving = false;
  showForm = false;

  errorMessage = '';
  successMessage = '';

  form: CustomerForm = this.emptyForm();

  constructor(private http: HttpClient, private cdr: ChangeDetectorRef) {
    afterNextRender(() => this.loadCustomers());
  }

  get nextCustomerId(): number {
    return this.customers.reduce(
      (max, customer) => Math.max(max, customer.id || 0),
      0
    ) + 1;
  }

  private emptyForm(): CustomerForm {
    return {
      id: null,
      name: '',
      address: '',
      email: '',
      phoneNo: '',
      loanCount: 0
    };
  }

  // Load customers from backend API
  loadCustomers(): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<Customer[]>(this.apiUrl)
      .pipe(
        timeout(15000),
        finalize(() => this.loading = false)
      )
      .subscribe({
        next: (data) => {
          if (!Array.isArray(data)) {
            this.errorMessage = 'API response format is incorrect.';
            this.customers = [];
            this.filteredCustomers = [];
            return;
          }

          this.customers = data;
          this.filteredCustomers = [...data];
          this.searchCustomers();
        },
        error: (error) => {
          this.customers = [];
          this.filteredCustomers = [];
          this.errorMessage = this.describeError(error, 'load customers');
        }
      }).add(() => this.cdr.detectChanges());
  }

  searchCustomers(): void {
    const search = this.searchText.trim().toLowerCase();

    if (!search) {
      this.filteredCustomers = [...this.customers];
      return;
    }

    this.filteredCustomers = this.customers.filter((customer) =>
      (customer.name || '').toLowerCase().includes(search) ||
      (customer.email || '').toLowerCase().includes(search) ||
      (customer.phoneNo || '').toLowerCase().includes(search) ||
      (customer.address || '').toLowerCase().includes(search) ||
      (customer.status || '').toLowerCase().includes(search) ||
      String(customer.id).includes(search)
    );
  }

  clearSearch(): void {
    this.searchText = '';
    this.filteredCustomers = [...this.customers];
  }

  openAddForm(): void {
    this.form = this.emptyForm();
    this.form.id = this.nextCustomerId;
    this.showForm = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  editCustomer(customer: Customer): void {
    this.form = {
      id: customer.id,
      name: customer.name || customer.customerName || '',
      address: customer.address || '',
      email: customer.email || '',
      phoneNo: customer.phoneNo || '',
      loanCount: customer.loanCount ?? 0
    };
    this.showForm = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  closeForm(): void {
    this.showForm = false;
    this.form = this.emptyForm();
  }

  saveCustomer(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.form.name.trim() || !this.form.email.trim()) {
      this.errorMessage = 'Customer name and email are required.';
      return;
    }

    const id = this.form.id;
    const isUpdate = id !== null && this.customers.some((c) => c.id === id);

    const payload = {
      id: isUpdate ? id : this.nextCustomerId,
      name: this.form.name.trim(),
      customerName: this.form.name.trim(),
      address: this.form.address.trim(),
      email: this.form.email.trim(),
      phoneNo: this.form.phoneNo.trim(),
      loanCount: Number(this.form.loanCount ?? 0)
    };

    this.saving = true;

    const request$ = isUpdate
      ? this.http.put<Customer>(`${this.apiUrl}/${payload.id}`, payload)
      : this.http.post<Customer>(this.apiUrl, payload);

    request$
      .pipe(finalize(() => this.saving = false))
      .subscribe({
        next: () => {
          this.successMessage = isUpdate
            ? 'Customer updated successfully.'
            : 'Customer added successfully.';
          this.closeForm();
          this.loadCustomers();
        },
        error: (error) => {
          this.errorMessage = this.describeError(error, 'save customer');
        }
      }).add(() => this.cdr.detectChanges());
  }

  deleteCustomer(customer: Customer): void {
    if (!confirm(`Delete customer "${customer.name}"?`)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.http.delete<string>(`${this.apiUrl}/${customer.id}`)
      .subscribe({
        next: () => {
          this.successMessage = 'Customer deleted successfully.';
          this.loadCustomers();
        },
        error: (error) => {
          this.errorMessage = this.describeError(error, 'delete customer');
        }
      }).add(() => this.cdr.detectChanges());
  }

  private describeError(error: any, action: string): string {
    if (error?.name === 'TimeoutError') {
      return `Request timed out while trying to ${action}.`;
    }

    if (error?.status === 0) {
      return `Cannot connect to backend while trying to ${action}.`;
    }

    const backendMessage = typeof error?.error === 'string'
      ? error.error
      : '';

    return backendMessage || `Unable to ${action}. HTTP status: ${error?.status ?? 'unknown'}`;
  }
}
