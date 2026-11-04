import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../core/services/auth';
import { Droits } from '../../core/services/droits';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { SelectModule } from 'primeng/select';
import { ChartModule } from 'primeng/chart';
import { AutoCompleteModule } from 'primeng/autocomplete';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, ToastModule, AutoCompleteModule, SelectModule, ChartModule],
  providers: [MessageService],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class Dashboard implements OnInit {

  demandes: any[] = [];
  chargement = false;

  // === FILTRES ===
  filtreSexe = '';
  filtreDirection = '';
  filtreDivision = '';
  filtreType = '';
  filtreStatut = '';
  filtreAgent: number | null = null;
  dateDebutFiltre = '';
  dateFinFiltre = '';
    filtreLieu: any = null;
  optionsLieu = [
    { label: 'Siège',  value: 'SIEGE' },
    { label: 'Région', value: 'REGIONAL' }
  ];
    recherche = '';

  // === OPTIONS DES LISTES DÉROULANTES ===
  sexes = [
    { label: 'Masculin', value: 'M' },
    { label: 'Féminin',  value: 'F' }
  ];
  statutsFiltre = [
    { label: 'En attente', value: 'EN_ATTENTE' },
    { label: 'En cours',   value: 'EN_COURS' },
    { label: 'Validée',    value: 'VALIDEE' },
    { label: 'Refusée',    value: 'REFUSEE' }
  ];
  directions: any[] = [];
  unites: any[] = [];
  typesConge: any[] = [];
  agents: any[] = [];
  employesSelectionnes: any[] = [];   // les employés choisis (pour filtre + export)
suggestions: any[] = [];


  // === DONNÉES GRAPHIQUES ===
  chartStatut: any;
  chartType: any;
  chartMensuel: any;
  chartSexe: any; 
chartDirection: any;
chartLieu: any;
  optionsDonut: any;
  optionsBarres: any;
  optionsCourbe: any;
  optionsBarresHorizontales: any;

  // Couleurs Swiss-UMEF
  private vert = '#1B4D3E';
  private or = '#D4A017';
  private palette = ['#1B4D3E', '#D4A017', '#2E7D5B', '#E8B84B', '#6b7280', '#8FbC8F', '#C0392B', '#1565C0'];

  constructor(
    private authService: Auth,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef,
    public droits: Droits
  ) {}

  ngOnInit() {
    this.initOptionsGraphiques();
    this.chargerReferentiels();
    this.chargerHistorique();
  }

  chargerReferentiels() {
    this.authService.getDirections().subscribe({ next: (d) => { this.directions = d; this.cdr.detectChanges(); }, error: () => {} });
    this.authService.getUnites().subscribe({ next: (u) => { this.unites = u; this.cdr.detectChanges(); }, error: () => {} });
    this.authService.getTypesConge().subscribe({ next: (t) => { this.typesConge = t; this.cdr.detectChanges(); }, error: () => {} });
   this.authService.getAgents().subscribe({
      next: (a) => {
        this.agents = a.map(ag => ({ ...ag, nomComplet: `${ag.prenom || ''} ${ag.nom || ''}`.trim() }));
        this.cdr.detectChanges();
      },
      error: () => {}
    });  }

  chargerHistorique() {
    this.chargement = true;
    this.authService.getHistorique().subscribe({
      next: (data: any[]) => {
        this.demandes = data;
        this.chargement = false;
        this.recalculerGraphiques();
        this.cdr.detectChanges();
      },
      error: () => {
        this.chargement = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Impossible de charger les données', life: 4000 });
      }
    });
  }

  // === FILTRAGE ===
   get demandesFiltrees(): any[] {
    return this.demandes.filter(d => {
      // Filtre par employés sélectionnés (autocomplete)
      if (this.employesSelectionnes && this.employesSelectionnes.length > 0) {
        const matricules = this.employesSelectionnes.map(e => e.matricule);
        if (!matricules.includes(d.matriculeAgent)) return false;
      }
      if (this.filtreSexe && d.sexeAgent !== this.filtreSexe) return false;
      if (this.filtreDirection && d.directionAgent !== this.filtreDirection) return false;
      if (this.filtreDivision && d.divisionAgent !== this.filtreDivision) return false;
      if (this.filtreType && d.libelleTypeConge !== this.filtreType) return false;
      if (this.filtreStatut && d.statut !== this.filtreStatut) return false;
      if (this.filtreLieu && d.typeLieuAgent !== this.filtreLieu) return false;
      if (this.dateDebutFiltre && d.dateDebut < this.dateDebutFiltre) return false;
      if (this.dateFinFiltre && d.dateFin > this.dateFinFiltre) return false;
      return true;
    });
  }
// Appelé quand l'utilisateur tape : propose les employés correspondants
  rechercherEmployes(event: any) {
    const q = (event.query || '').toLowerCase().trim();
    const vus = new Set<string>();
    const agents: any[] = [];
    for (const d of this.demandes) {
      const cle = d.matriculeAgent;
      if (cle && !vus.has(cle)) {
        vus.add(cle);
        agents.push({
          matricule: d.matriculeAgent,
          label: `${d.prenomAgent || ''} ${d.nomAgent || ''} (${d.matriculeAgent})`
        });
      }
    }
    this.suggestions = agents.filter(a => a.label.toLowerCase().includes(q));
  }
  reinitialiserFiltres() {
    this.filtreSexe = '';
    this.filtreDirection = '';
    this.filtreDivision = '';
    this.filtreType = '';
    this.filtreStatut = '';
    this.filtreAgent = null;
    this.dateDebutFiltre = '';
    this.dateFinFiltre = '';
    this.recalculerGraphiques();
  }

  appliquerFiltres() {
    this.recalculerGraphiques();
  }

  // === CARTES DE SYNTHÈSE ===
  get total(): number { return this.demandesFiltrees.length; }
  get nbEnCours(): number { return this.demandesFiltrees.filter(d => d.statut === 'EN_ATTENTE' || d.statut === 'EN_COURS').length; }
  get nbValidees(): number { return this.demandesFiltrees.filter(d => d.statut === 'VALIDEE').length; }
  get nbRefusees(): number { return this.demandesFiltrees.filter(d => d.statut === 'REFUSEE').length; }

  // === CALCUL DES GRAPHIQUES ===
  recalculerGraphiques() {
    const data = this.demandesFiltrees;

    // 1) Par statut (diagramme circulaire)
    const parStatut: any = { EN_ATTENTE: 0, EN_COURS: 0, VALIDEE: 0, REFUSEE: 0 };
    for (const d of data) { if (parStatut[d.statut] !== undefined) parStatut[d.statut]++; }
    this.chartStatut = {
      labels: ['En attente', 'En cours', 'Validée', 'Refusée'],
      datasets: [{
        data: [parStatut.EN_ATTENTE, parStatut.EN_COURS, parStatut.VALIDEE, parStatut.REFUSEE],
        backgroundColor: ['#FFC107', '#1565C0', '#1B4D3E', '#C0392B']
      }]
    };

   
       // Par catégorie : Déductible vs Non déductible (regroupe les 3 types en 2)
    let nbDeductible = 0, nbNonDeductible = 0;
    for (const d of data) {
      if ((d.categorieTypeConge || '').toUpperCase() === 'DEDUCTIBLE') {
        nbDeductible++;
      } else {
        nbNonDeductible++;
      }
    }
    this.chartType = {
      labels: ['Déductible', 'Non déductible'],
      datasets: [{
        label: 'Demandes',
        data: [nbDeductible, nbNonDeductible],
        backgroundColor: [this.vert, this.or],
        borderRadius: 6
      }]
    };

    // 3) Évolution par mois (courbe) — basé sur dateCreation
    const parMois: any = {};
    for (const d of data) {
      if (!d.dateCreation) continue;
      const mois = String(d.dateCreation).substring(0, 7); // "AAAA-MM"
      parMois[mois] = (parMois[mois] || 0) + 1;
    }
    const moisTries = Object.keys(parMois).sort();
    this.chartMensuel = {
      labels: moisTries.map(m => this.formaterMois(m)),
      datasets: [{
        label: 'Demandes par mois',
        data: moisTries.map(m => parMois[m]),
        borderColor: this.vert,
        backgroundColor: 'rgba(27, 77, 62, 0.1)',
        fill: true,
        tension: 0.3
      }]
    };

    // 4) Par sexe (barres horizontales)
    const parSexe: any = { M: 0, F: 0 };
    for (const d of data) { if (parSexe[d.sexeAgent] !== undefined) parSexe[d.sexeAgent]++; }
    this.chartSexe = {
      labels: ['Masculin', 'Féminin'],
      datasets: [{
        label: 'Agents',
        data: [parSexe.M, parSexe.F],
        backgroundColor: [this.vert, this.or],
        borderRadius: 6
      }]
    };

    // ① Par direction/cellule — trié du plus grand au plus petit
    const parDirection: any = {};
    for (const d of data) {
      const dir = d.directionAgent || 'Non définie';
      parDirection[dir] = (parDirection[dir] || 0) + 1;
    }
    // Trier par nombre de demandes décroissant
    const dirTriees = Object.entries(parDirection)
      .sort((a: any, b: any) => b[1] - a[1]);
    this.chartDirection = {
      labels: dirTriees.map((e: any) => e[0]),
      datasets: [{
        label: 'Demandes par direction',
        data: dirTriees.map((e: any) => e[1]),
        backgroundColor: this.vert,
        borderRadius: 6
      }]
    };

    // ② Siège vs Région
    const parLieu: any = { SIEGE: 0, REGIONAL: 0 };
    for (const d of data) {
      const lieu = d.typeLieuAgent === 'REGIONAL' ? 'REGIONAL' : 'SIEGE';
      parLieu[lieu]++;
    }
    this.chartLieu = {
      labels: ['Siège', 'Région'],
      datasets: [{
        data: [parLieu.SIEGE, parLieu.REGIONAL],
        backgroundColor: [this.vert, this.or]
      }]
    };

  }

  formaterMois(m: string): string {
    // m = "AAAA-MM"
    const [annee, mois] = m.split('-');
    const noms = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
    return `${noms[parseInt(mois, 10) - 1]} ${annee}`;
  }

  initOptionsGraphiques() {
    this.optionsDonut = {
      plugins: { legend: { position: 'bottom', labels: { font: { size: 12 } } } },
      maintainAspectRatio: false
    };
    this.optionsBarres = {
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
      maintainAspectRatio: false
    };
    this.optionsCourbe = {
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
      maintainAspectRatio: false
    };
    this.optionsBarresHorizontales = {
      indexAxis: 'y',   // rend les barres horizontales
      plugins: { legend: { display: false } },
      scales: { x: { beginAtZero: true, ticks: { precision: 0 } } },
      maintainAspectRatio: false
    };
  }
     exporter() {
    const ids = this.demandesFiltrees.map(d => d.id);
    if (ids.length === 0) {
      this.messageService.add({ severity: 'warn', summary: 'Rien à exporter',
        detail: 'Aucune demande ne correspond aux filtres', life: 4000 });
      return;
    }
    this.authService.exporterDashboardExcel(ids).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'export_dashboard.xlsx';
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Erreur',
          detail: 'Échec de l\'export', life: 4000 });
      }
    });
  }


  // Hauteur dynamique pour un graphe à barres, selon son nombre de lignes
hauteurBarres(chart: any): string {
  const nb = chart?.labels?.length || 1;
  return Math.max(nb * 42, 160) + 'px';   // 42px par barre, minimum 160px
}

}