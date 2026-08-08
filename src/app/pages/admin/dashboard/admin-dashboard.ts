import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData, ChartOptions } from 'chart.js';
import { AdminDashboardService, AdminKpi, AdminTopCurso } from '../../../services/admin-dashboard.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, BaseChartDirective],
  templateUrl: './admin-dashboard.html',
  styleUrls: ['./admin-dashboard.scss']
})
export class AdminDashboardComponent implements OnInit {

  cargando = signal(true);
  kpis: AdminKpi[] = [];
  topCursos: AdminTopCurso[] = [];

  // Line chart - inscripciones por mes
  lineChartData: ChartData<'line'> = { labels: [], datasets: [] };
  lineChartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { beginAtZero: true, grid: { color: '#e2e8f0' } },
      x: { grid: { display: false } }
    }
  };
  readonly lineChartType = 'line' as const;

  // Bar chart - cursos por nivel
  barChartData: ChartData<'bar'> = { labels: [], datasets: [] };
  barChartOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { beginAtZero: true, grid: { color: '#e2e8f0' } },
      x: { grid: { display: false } }
    }
  };
  readonly barChartType = 'bar' as const;

  constructor(private adminDashboard: AdminDashboardService) {}

  ngOnInit(): void {
    this.cargarDashboard();
  }

  cargarDashboard(): void {
    this.cargando.set(true);
    this.adminDashboard.getDashboard().subscribe({
      next: (resp) => {
        const data = resp.data;
        if (!data) { this.cargando.set(false); return; }
        this.llenarGraficas(data);
        this.kpis = data.kpis;
        this.topCursos = data.topCursos;
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false)
    });
  }

  private llenarGraficas(d: any): void {
    // Line chart - inscripciones por mes (últimos 6 meses)
    this.lineChartData = {
      labels: d.inscripciones6m?.labels ?? [],
      datasets: [{
        label: 'Inscripciones',
        data: (d.inscripciones6m?.data ?? []).map((n: any) => Number(n)),
        borderColor: '#1565c0',
        backgroundColor: 'rgba(21,101,192,0.15)',
        fill: true,
        tension: 0.4,
        pointRadius: 5,
        pointBackgroundColor: '#1565c0',
        pointBorderColor: '#fff',
        pointBorderWidth: 2
      }]
    };

    // Bar chart - cursos por nivel
    this.barChartData = {
      labels: d.distribucionNiveles?.labels ?? [],
      datasets: [{
        label: 'Cursos por nivel',
        data: (d.distribucionNiveles?.data ?? []).map((n: any) => Number(n)),
        backgroundColor: ['#16a34a', '#1565c0', '#8b5cf6'],
        borderColor: ['#16a34a', '#1565c0', '#8b5cf6'],
        borderRadius: 6,
        maxBarThickness: 50
      }]
    };
  }
}