import { ChangeDetectorRef, Component, NgZone, afterNextRender } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';

interface Company {
  id: number;
  companyName: string;
  depositeAmt: number;
  profitAmt: number;
}

interface Customer {
  id: number;
  name: string;
  status: string;
}

interface Employee {
  id: number;
  employeeName: string;
}

interface Loan {
  id: number;
  loanNo: string;
  status: string;
  loanTransactions?: unknown[];
}

interface Activity {
  icon: string;
  text: string;
  time: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class DashboardComponent {

  company: Company | null = null;
  customers: Customer[] = [];
  employees: Employee[] = [];
  loans: Loan[] = [];
  activities: Activity[] = [];

  loading = true;
  errorMessage = '';

  private baseUrl = 'http://localhost:8302';

  constructor(
    private http: HttpClient,
    private zone: NgZone,
    private cdr: ChangeDetectorRef
  ) {
    // ngOnInit also runs during SSR prerender. Hydration reuses that server
    // state, so load in the browser only, after the first render.
    afterNextRender(() => this.zone.run(() => this.loadDashboard()));
  }

  get activeLoans(): number {
    return this.loans.filter(
      (loan) => String(loan.status).toLowerCase() === 'active'
    ).length;
  }

  loadDashboard(): void {
    this.loading = true;
    this.errorMessage = '';

    forkJoin({
      company: this.http.get<Company>(`${this.baseUrl}/api/company`)
        .pipe(catchError(() => of(null))),

      customers: this.http.get<Customer[]>(`${this.baseUrl}/api/customers`)
        .pipe(catchError(() => of([] as Customer[]))),

      employees: this.http.get<Employee[]>(`${this.baseUrl}/api/employees`)
        .pipe(catchError(() => of([] as Employee[]))),

      loans: this.http.get<Loan[]>(`${this.baseUrl}/api/loanmaster`)
        .pipe(catchError(() => of([] as Loan[])))
    }).subscribe((result) => {
      this.company = result.company;
      this.customers = result.customers;
      this.employees = result.employees;
      this.loans = result.loans;
      this.activities = this.buildActivities();
      this.loading = false;

      if (!result.company) {
        this.errorMessage = 'Unable to load some dashboard data. Check the backend connection.';
      }

      // SSR hydration can leave the view untouched; force a refresh.
      this.cdr.detectChanges();
    });
  }

  private buildActivities(): Activity[] {
    const items: Activity[] = [];

    if (this.company) {
      items.push({
        icon: '🏢',
        text: `${this.company.companyName} dashboard is live`,
        time: 'Now'
      });
      items.push({
        icon: '💰',
        text: `Deposit updated to ₹${Number(this.company.depositeAmt).toLocaleString('en-IN')}`,
        time: 'Now'
      });
    }

    items.push({
      icon: '👥',
      text: `${this.customers.length} registered customer${this.customers.length === 1 ? '' : 's'}`,
      time: 'Current'
    });

    items.push({
      icon: '🧑‍💼',
      text: `${this.employees.length} employee${this.employees.length === 1 ? '' : 's'} on record`,
      time: 'Current'
    });

    items.push({
      icon: '₹',
      text: `${this.activeLoans} active loan${this.activeLoans === 1 ? '' : 's'} out of ${this.loans.length}`,
      time: 'Current'
    });

    return items;
  }
}
