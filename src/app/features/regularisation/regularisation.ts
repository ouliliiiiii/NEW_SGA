import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../core/services/auth';
import { Droits } from '../../core/services/droits';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { InputNumberModule } from 'primeng/inputnumber';
import { ToastModule } from 'primeng/toast';

@Component({
  selector: 'app-regularisation',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, TableModule, DialogModule, SelectModule, InputNumberModule, ToastModule
  ],
  providers: [MessageService],
  templateUrl: './regularisation.html',
  styleUrl: './regularisation.scss'
})
export class Regularisation implements OnInit {

  agents: any[] = [];
  tousLesAgents: any[] = [];
  chargement = false;
  recalculGlobalEnCours = false;

  // Filtres
  recherche = '';
  filtreDirection: any = null;
  filtreDivision: any = null;
  filtreStatut: any = null;

  directions: any[] = [];
  unites: any[] = [];

   statutsAgent = [
    { label: 'Actif',   value: 'ACTIF' },
    { label: 'Inactif', value: 'INACTIF' }
  ];

  // Modale d'ajustement
  afficherModale = false;
  agentEnAjustement: any = null;
  enregistrement = false;
   ajustement: any = {
    nbJourPrisDeductible: 0,
    nbJourSansSolde: 0
  };

  constructor(
    private authService: Auth,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef,
    public droits: Droits
  ) {}

  ngOnInit() {
    this.chargerReferentiels();
    this.chargerSoldes();
  }

  chargerReferentiels() {
    this.authService.getDirections().subscribe(d => { this.directions = d; this.cdr.detectChanges(); });
    this.authService.getUnites().subscribe(d => { this.unites = d; this.cdr.detectChanges(); });
  }

  chargerSoldes() {
    this.chargement = true;
    this.authService.getSoldesRegularisation().subscribe({
      next: (d) => {
        this.tousLesAgents = d;
        this.agents = d;
        this.chargement = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.chargement = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Impossible de charger les soldes', life: 4000 });
      }
    });
  }

  // ===== FILTRAGE =====
  get agentsFiltres(): any[] {
    let liste = this.tousLesAgents;
    if (this.recherche && this.recherche.trim() !== '') {
      const q = this.recherche.toLowerCase().trim();
      liste = liste.filter(e =>
        (e.nom && e.nom.toLowerCase().includes(q)) ||
        (e.prenom && e.prenom.toLowerCase().includes(q)) ||
        (e.matricule && e.matricule.toLowerCase().includes(q))
      );
    }
    if (this.filtreDirection != null) liste = liste.filter(e => e.idDirection === this.filtreDirection);
    if (this.filtreDivision != null) liste = liste.filter(e => e.idUniteo === this.filtreDivision);
    if (this.filtreStatut != null) liste = liste.filter(e => e.statut === this.filtreStatut);
    return liste;
  }

  get nombreAgents(): number { return this.agentsFiltres.length; }

  reinitialiserFiltres() {
    this.recherche = '';
    this.filtreDirection = null;
    this.filtreDivision = null;
    this.filtreStatut = null;
  }

  // ===== RECALCUL =====
  recalculerTout() {
    if (!confirm('Recalculer les soldes de TOUS les agents ? Les ajustements manuels seront écrasés par le calcul automatique.')) return;
    this.recalculGlobalEnCours = true;
    this.authService.recalculerTousLesSoldes().subscribe({
      next: () => {
        this.recalculGlobalEnCours = false;
        this.messageService.add({ severity: 'success', summary: 'Recalcul terminé', detail: 'Tous les soldes ont été recalculés', life: 4000 });
        this.chargerSoldes();
      },
      error: (err) => {
        this.recalculGlobalEnCours = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec du recalcul', life: 5000 });
      }
    });
  }

  recalculerAgent(agent: any) {
    if (!confirm('Recalculer le solde de ' + agent.prenom + ' ' + agent.nom + ' ?')) return;
    this.authService.recalculerSoldeAgent(agent.idAgent).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Recalculé', detail: 'Solde recalculé', life: 3000 });
        this.chargerSoldes();
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec', life: 5000 });
      }
    });
  }

  // ===== AJUSTEMENT =====
  ouvrirAjustement(agent: any) {
    this.agentEnAjustement = agent;
    this.ajustement = {
      nbJourPrisDeductible: agent.nbJourPrisDeductible ?? 0,
      nbJourSansSolde: agent.nbJourSansSolde ?? 0
    };
    this.afficherModale = true;
  }

  fermerModale() {
    this.afficherModale = false;
    this.agentEnAjustement = null;
  }

  enregistrerAjustement() {
    if (!this.agentEnAjustement) return;
    this.enregistrement = true;
    this.authService.ajusterSolde(this.agentEnAjustement.idAgent, this.ajustement).subscribe({
      next: () => {
        this.enregistrement = false;
        this.messageService.add({ severity: 'success', summary: 'Ajusté', detail: 'Solde ajusté avec succès', life: 3000 });
        this.fermerModale();
        this.chargerSoldes();
      },
      error: (err) => {
        this.enregistrement = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec de l\'ajustement', life: 5000 });
      }
    });
  }
 
}