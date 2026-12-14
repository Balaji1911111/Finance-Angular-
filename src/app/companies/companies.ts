import { ChangeDetectorRef, Component, afterNextRender } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

interface Company {
  id: number;
  companyName: string;
  depositeAmt: number;
  profitAmt: number;
}

@Component({
  selector: 'app-companies',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './companies.html',
  styleUrl: './companies.css'
})
export class CompaniesComponent {

  private apiUrl = 'http://localhost:8302/api/company';

  company: Company | null = null;

  form: Company = {
    id: 0,
    companyName: '',
    depositeAmt: 0,
    profitAmt: 0
  };

  loading = false;
  saving = false;
  errorMessage = '';
  successMessage = '';

  constructor(private http: HttpClient, private cdr: ChangeDetectorRef) {
    afterNextRender(() => this.loadCompany());
  }

  loadCompany(): void {
    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.http.get<Company>(this.apiUrl)
      .pipe(finalize(() => this.loading = false))
      .subscribe({
        next: (data) => {
          this.company = data;
          this.form = { ...data };
        },
        error: (error) => {
          this.company = null;
          this.errorMessage = this.describeError(error, 'load company details');
        }
      }).add(() => this.cdr.detectChanges());
  }

  saveCompany(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.form.companyName.trim()) {
      this.errorMessage = 'Company name is required.';
      return;
    }

    this.saving = true;

    this.http.put<Company>(this.apiUrl, {
      companyName: this.form.companyName.trim(),
      depositeAmt: Number(this.form.depositeAmt),
      profitAmt: Number(this.form.profitAmt)
    })
      .pipe(finalize(() => this.saving = false))
      .subscribe({
        next: () => {
          this.successMessage = 'Company details updated successfully.';
          this.loadCompany();
        },
        error: (error) => {
          this.errorMessage = this.describeError(error, 'update company details');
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
