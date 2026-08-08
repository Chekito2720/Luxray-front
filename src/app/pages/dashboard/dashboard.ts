import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData, ChartOptions } from 'chart.js';
import { AnalyticsService, DatosDashboard, Kpi, TopCurso } from '../../services/analytics.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, BaseChartDirective],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.scss']
})
export class DashboardComponent implements OnInit {

  cargando = signal(true);
  kpis: Kpi[] = [];
  topCursos: TopCurso[] = [];

  // Line chart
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

  // Bar chart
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

  // Doughnut chart
  doughnutChartData: ChartData<'doughnut'> = { labels: [], datasets: [] };
  doughnutChartOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '65%',
    plugins: { legend: { position: 'bottom', labels: { padding: 14, usePointStyle: true } } }
  };
  readonly doughnutChartType = 'doughnut' as const;

  constructor(private analytics: AnalyticsService) {}

  ngOnInit(): void {
    this.cargando.set(true);
    this.analytics.getDashboard().subscribe({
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

  private llenarGraficas(d: DatosDashboard): void {
    this.lineChartData = {
      labels: d.inscripciones6m.labels,
      datasets: [{
        label: 'Inscripciones',
        data: d.inscripciones6m.data,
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

    this.barChartData = {
      labels: d.tiempoPorModulo.labels,
      datasets: [{
        label: 'Horas por módulo',
        data: d.tiempoPorModulo.data,
        backgroundColor: '#fdd835',
        borderColor: '#fdd835',
        borderRadius: 6,
        maxBarThickness: 40
      }]
    };

    this.doughnutChartData = {
      labels: d.progresoNiveles.labels,
      datasets: [{
        data: d.progresoNiveles.data,
        backgroundColor: ['#16a34a', '#1565c0', '#cbd5e1'],
        borderWidth: 0,
        hoverOffset: 6
      }]
    };
  }

  deltaClass(delta: number): string {
    if (delta > 0) return 'lr-delta-pos';
    if (delta < 0) return 'lr-delta-neg';
    return 'lr-delta-zero';
  }
  deltaArrow(delta: number): string {
    if (delta > 0) return 'pi-arrow-up';
    if (delta < 0) return 'pi-arrow-down';
    return 'pi-minus';
  }
}
