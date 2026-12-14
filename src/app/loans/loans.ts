import { ChangeDetectorRef, Component, afterNextRender } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import { AuthService } from '../auth';

interface LoanTransaction {
  id: number;
  loanId: number;
  dueAmount: number;
  dueDate: string;
  status: string;
  principalAmount?: number | null;
  interestAmount?: number | null;
  paidAmount?: number | null;
  paidDate?: string | null;
}

interface Loan {
  id: number;
  loanNo: string;
  loanType: string;
  loanAmount: number;
  principalAmount?: number | null;
  interestRate: number;
  installment: number;
  status: string;
  createdBy: string;
  createdDate: string;
  customerId: number;
  loanTransactions: LoanTransaction[];
}

interface CustomerOption {
  id: number;
  name: string;
  customerName?: string;
}

interface LoanForm {
  customerId: number | null;
  loanNo: string;
  loanType: string;
  loanAmount: number | null;
  interestRate: number | null;
  installment: number | null;
  createdBy: string;
  status: string;
}

@Component({
  selector: 'app-loans',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './loans.html',
  styleUrl: './loans.css'
})
export class LoansComponent {

  private loanApiUrl = 'http://localhost:8302/api/loanmaster';
  private transactionApiUrl = 'http://localhost:8302/api/loan-transactions';

  loans: Loan[] = [];
  filteredLoans: Loan[] = [];
  customers: CustomerOption[] = [];

  searchText = '';
  loading = false;
  saving = false;
  showForm = false;

  errorMessage = '';
  successMessage = '';

  form: LoanForm = {
    customerId: null,
    loanNo: '',
    loanType: 'Personal Loan',
    loanAmount: null,
    interestRate: null,
    installment: null,
    createdBy: '',
    status: 'Active'
  };

  expandedLoans = new Set<number>();
  transactionLoading: Record<number, boolean> = {};

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {
    this.form = this.emptyForm();
    afterNextRender(() => {
      this.loadLoans();
      this.loadCustomers();
    });
  }

  private emptyForm(): LoanForm {
    return {
      customerId: null,
      loanNo: '',
      loanType: 'Personal Loan',
      loanAmount: null,
      interestRate: null,
      installment: null,
      createdBy: this.authService.getEmployeeName(),
      status: 'Active'
    };
  }

  loadLoans(): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<Loan[]>(this.loanApiUrl)
      .pipe(finalize(() => this.loading = false))
      .subscribe({
        next: (data) => {
          if (!Array.isArray(data)) {
            this.errorMessage = 'API response format is incorrect.';
            this.loans = [];
            this.filteredLoans = [];
            return;
          }

          this.loans = data;
          this.filteredLoans = [...data];
          this.searchLoans();
        },
        error: (error) => {
          this.loans = [];
          this.filteredLoans = [];
          this.errorMessage = this.describeError(error, 'load loans');
        }
      }).add(() => this.cdr.detectChanges());
  }

  loadCustomers(): void {
    this.http.get<CustomerOption[]>('http://localhost:8302/api/customers')
      .subscribe({
        next: (data) => {
          this.customers = Array.isArray(data)
            ? [...data].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
            : [];
        },
        error: () => {
          this.customers = [];
        }
      }).add(() => this.cdr.detectChanges());
  }

  searchLoans(): void {
    const search = this.searchText.trim().toLowerCase();

    if (!search) {
      this.filteredLoans = [...this.loans];
      return;
    }

    this.filteredLoans = this.loans.filter((loan) =>
      (loan.loanNo || '').toLowerCase().includes(search) ||
      (loan.loanType || '').toLowerCase().includes(search) ||
      (loan.status || '').toLowerCase().includes(search) ||
      (loan.createdBy || '').toLowerCase().includes(search) ||
      this.customerName(loan.customerId).toLowerCase().includes(search) ||
      String(loan.id).includes(search)
    );
  }

  clearSearch(): void {
    this.searchText = '';
    this.filteredLoans = [...this.loans];
  }

  customerName(id: number | null | undefined): string {
    const customer = this.customers.find((item) => item.id === id);

    return customer?.name || customer?.customerName || (id ? `#${id}` : '-');
  }

  openAddForm(): void {
    this.form = this.emptyForm();
    this.form.customerId = this.customers[0]?.id ?? null;
    this.showForm = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  closeForm(): void {
    this.showForm = false;
    this.form = this.emptyForm();
  }

  saveLoan(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.form.customerId) {
      this.errorMessage = 'Please select a customer.';
      return;
    }
    if (!this.form.loanAmount || this.form.loanAmount <= 0) {
      this.errorMessage = 'Loan amount must be greater than 0.';
      return;
    }
    if (this.form.interestRate === null) {
      this.errorMessage = 'Interest rate is required.';
      return;
    }
    if (!this.form.installment || this.form.installment <= 0) {
      this.errorMessage = 'Installment must be greater than 0.';
      return;
    }

    this.saving = true;

    this.http.post<Loan>(this.loanApiUrl, {
      customerId: this.form.customerId,
      loanNo: this.form.loanNo.trim(),
      loanType: this.form.loanType.trim(),
      loanAmount: Number(this.form.loanAmount),
      principalAmount: Number(this.form.loanAmount),
      interestRate: Number(this.form.interestRate),
      installment: Number(this.form.installment),
      createdBy: this.form.createdBy.trim(),
      status: this.form.status
    })
      .pipe(finalize(() => this.saving = false))
      .subscribe({
        next: () => {
          this.successMessage = 'Loan created successfully.';
          this.closeForm();
          this.loadLoans();
        },
        error: (error) => {
          this.errorMessage = this.describeError(error, 'create loan');
        }
      }).add(() => this.cdr.detectChanges());
  }

  changeStatus(loan: Loan, status: string): void {
    this.errorMessage = '';
    this.successMessage = '';

    this.http.put<Loan>(`${this.loanApiUrl}/${loan.id}`, {
      loanNo: loan.loanNo,
      loanType: loan.loanType,
      loanAmount: loan.loanAmount,
      principalAmount: loan.principalAmount ?? loan.loanAmount,
      interestRate: loan.interestRate,
      installment: loan.installment,
      status,
      createdBy: loan.createdBy,
      customerId: loan.customerId
    }).subscribe({
      next: () => {
        this.successMessage = `Loan ${loan.loanNo} marked ${status}.`;
        this.loadLoans();
      },
      error: (error) => {
        this.errorMessage = this.describeError(error, 'update loan status');
      }
    }).add(() => this.cdr.detectChanges());
  }

  deleteLoan(loan: Loan): void {
    if (!confirm(`Delete loan ${loan.loanNo}?`)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.http.delete<string>(`${this.loanApiUrl}/${loan.id}`)
      .subscribe({
        next: () => {
          this.successMessage = `Loan ${loan.loanNo} deleted.`;
          this.loadLoans();
        },
        error: (error) => {
          this.errorMessage = this.describeError(error, 'delete loan');
        }
      }).add(() => this.cdr.detectChanges());
  }

  isExpanded(loanId: number): boolean {
    return this.expandedLoans.has(loanId);
  }

  isPaid(status: string | null | undefined): boolean {
    return String(status).toUpperCase() === 'PAID';
  }

  toggleInstallments(loan: Loan): void {
    if (this.expandedLoans.has(loan.id)) {
      this.expandedLoans.delete(loan.id);
      return;
    }

    this.expandedLoans.add(loan.id);
    this.loadTransactionsForLoan(loan.id);
  }

  loadTransactionsForLoan(loanId: number): void {
    this.transactionLoading[loanId] = true;

    this.http.get<LoanTransaction[]>(`${this.transactionApiUrl}/loan/${loanId}`)
      .pipe(finalize(() => this.transactionLoading[loanId] = false))
      .subscribe({
        next: (data) => {
          const loan = this.loans.find((item) => item.id === loanId);
          if (loan) {
            loan.loanTransactions = Array.isArray(data) ? data : [];
            this.filteredLoans = [...this.loans];
            this.searchLoans();
          }
        },
        error: (error) => {
          this.errorMessage = this.describeError(error, 'load installments');
        }
      }).add(() => this.cdr.detectChanges());
  }

  payInstallment(loan: Loan, transaction: LoanTransaction): void {
    if (String(transaction.status).toUpperCase() === 'PAID') {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.http.put<LoanTransaction>(`${this.transactionApiUrl}/pay/${transaction.id}`, {})
      .subscribe({
        next: () => {
          this.successMessage = `Installment #${transaction.id} paid.`;
          this.loadTransactionsForLoan(loan.id);
        },
        error: (error) => {
          this.errorMessage = this.describeError(error, 'pay installment');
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
