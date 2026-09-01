import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../core/services/auth';
import { Droits } from '../../core/services/droits';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { DialogModule } from 'primeng/dialog';
import { TableModule } from 'primeng/table';
import { SelectModule } from 'primeng/select';

@Component({
  selector: 'app-historique',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, ToastModule, DialogModule, TableModule, SelectModule],
  providers: [MessageService],
  templateUrl: './historique.html',
  styleUrl: './historique.scss'
})
export class Historique implements OnInit {

  demandes: any[] = [];
  chargement = false;

  // === FILTRES ===
  recherche = '';                 // nom / prénom / matricule
  filtreStatut = '';              // '' | EN_ATTENTE | EN_COURS | VALIDEE | REFUSEE
  filtreDirection = '';           // libellé direction (texte libre depuis la liste)
  dateDebutFiltre = '';           // borne période (date de début >=)
  dateFinFiltre = '';  
  filtreSexe = null;  
  filtreLieu = null;
  directions: any[] = [];
  unites: any[] = [];       
    optionsLieu = [
    { label: 'Siège',  value: 'SIEGE' },
    { label: 'Région', value: 'REGIONAL' }
  ];
  sexes = [
    { label: 'Masculin', value: 'M' },
    { label: 'Féminin',  value: 'F' }
  ];     // sexe de l'agent
  // Options du filtre statut (pour p-select)
  statutsFiltre = [
    { label: 'En attente', value: 'EN_ATTENTE' },
    { label: 'En cours',   value: 'EN_COURS' },
    { label: 'Validée',    value: 'VALIDEE' },
    { label: 'Refusée',    value: 'REFUSEE' }
  ];
  filtreDivision = '';
  // Listes distinctes pour les <select> (remplies à partir des données)
  directionsDispo: string[] = [];

  // === MODALE DÉTAIL ===
  detailVisible = false;
  demandeDetail: any = null;
  soldeAgent: any = null;
  chargementSolde = false;
  etapesCircuit: any[] = [];
  chargementEtapes = false;

  constructor(
    private authService: Auth,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef,
    public droits: Droits
  ) {}

  ngOnInit() {
    this.chargerHistorique();
  }

   chargerHistorique() {
    this.chargement = true;

    // Charger les listes complètes pour les filtres (directions/cellules + unités)
    this.authService.getDirections().subscribe(d => { this.directions = d; this.cdr.detectChanges(); });
    this.authService.getUnites().subscribe(u => { this.unites = u; this.cdr.detectChanges(); });

    this.authService.getHistorique().subscribe({
      next: (data: any[]) => {
        this.demandes = data;
        this.chargement = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.chargement = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Impossible de charger l\'historique', life: 4000 });
      }
    });
  }

  // Récupère les directions distinctes présentes dans les données
  construireDirections() {
    const set = new Set<string>();
    for (const d of this.demandes) {
      if (d.directionAgent) set.add(d.directionAgent);
    }
    this.directionsDispo = Array.from(set).sort();
  }

  // === FILTRAGE (getter appliqué au tableau) ===
   get demandesFiltrees(): any[] {
    return this.demandes.filter(d => {
      // Recherche texte : nom, prénom, matricule
      if (this.recherche.trim()) {
        const q = this.recherche.trim().toLowerCase();
        const cible = `${d.prenomAgent || ''} ${d.nomAgent || ''} ${d.matriculeAgent || ''}`.toLowerCase();
        if (!cible.includes(q)) return false;
      }
      if (this.filtreDivision && d.divisionAgent !== this.filtreDivision) return false;
      // Statut
      if (this.filtreStatut && d.statut !== this.filtreStatut) return false;
      // Direction
      if (this.filtreDirection && d.directionAgent !== this.filtreDirection) return false;
      // Sexe
      if (this.filtreSexe && d.sexeAgent !== this.filtreSexe) return false;
      // Siège / Région
      if (this.filtreLieu && d.typeLieuAgent !== this.filtreLieu) return false;
      // Période : date de début de la demande >= dateDebutFiltre
      if (this.dateDebutFiltre && d.dateDebut < this.dateDebutFiltre) return false;
      // Période : date de fin de la demande <= dateFinFiltre
      if (this.dateFinFiltre && d.dateFin > this.dateFinFiltre) return false;
      return true;
    });
  }

  reinitialiserFiltres() {
    this.recherche = '';
    this.filtreStatut = '';
    this.filtreDirection = '';
    this.filtreSexe = null;
    this.filtreLieu = null;
    this.dateDebutFiltre = '';
    this.dateFinFiltre = '';
    this.filtreDivision = '';
  }
  initiales(d: any): string {
    const p = d.prenomAgent ? d.prenomAgent.charAt(0) : '';
    const n = d.nomAgent ? d.nomAgent.charAt(0) : '';
    return (p + n).toUpperCase();
  }

  libelleStatut(s: string): string {
    switch (s) {
      case 'EN_ATTENTE': return 'En attente';
      case 'EN_COURS':   return 'En cours';
      case 'VALIDEE':    return 'Validée';
      case 'REFUSEE':    return 'Refusée';
      default:           return s || '—';
    }
  }

  classeStatut(s: string): string {
    switch (s) {
      case 'VALIDEE':  return 'st-validee';
      case 'REFUSEE':  return 'st-refusee';
      case 'EN_COURS': return 'st-encours';
      default:         return 'st-attente';
    }
  }

  // Texte « chez qui est la demande »
  etapeActuelle(d: any): string {
    if (d.statut === 'VALIDEE' || d.statut === 'REFUSEE') return '—';
    if (d.libelleEtapeCourante) {
      return d.nomValidateurAttendu
        ? `${d.libelleEtapeCourante} (${d.nomValidateurAttendu})`
        : d.libelleEtapeCourante;
    }
    return '—';
  }

  libelleCategorie(cat: string): string {
    if (cat === 'DEDUCTIBLE') return 'Déductible';
    if (cat === 'NON_DEDUCTIBLE') return 'Non déductible';
    if (cat === 'SANS_SOLDE') return 'Sans solde';
    return cat || '—';
  }

  // === MODALE DÉTAIL ===
  ouvrirDetail(d: any) {
    this.demandeDetail = d;
    this.soldeAgent = null;
    this.etapesCircuit = [];
    this.detailVisible = true;

    if (d.idAgent) {
      this.chargementSolde = true;
      this.authService.getSolde(d.idAgent).subscribe({
        next: (s: any) => { this.soldeAgent = s; this.chargementSolde = false; this.cdr.detectChanges(); },
        error: () => { this.chargementSolde = false; this.cdr.detectChanges(); }
      });
    }

    // Ici la clé de la demande s'appelle "id" (DemandeCongeDTO), pas "idDemande"
    if (d.id) {
      this.chargementEtapes = true;
      this.authService.getEtapesValidation(d.id).subscribe({
        next: (etapes: any[]) => { this.etapesCircuit = etapes; this.chargementEtapes = false; this.cdr.detectChanges(); },
        error: () => { this.chargementEtapes = false; this.cdr.detectChanges(); }
      });
    }
  }

  fermerDetail() {
    this.detailVisible = false;
    this.demandeDetail = null;
    this.soldeAgent = null;
    this.etapesCircuit = [];
  }

  // === EXPORT EXCEL (respecte les filtres) ===
  exporter() {
    const ids = this.demandesFiltrees.map(d => d.id);
    if (ids.length === 0) {
      this.messageService.add({ severity: 'warn', summary: 'Rien à exporter', detail: 'Aucune demande ne correspond aux filtres', life: 4000 });
      return;
    }
    this.authService.exporterHistoriqueExcel(ids).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'historique_demandes.xlsx';
        a.click();
        window.URL.revokeObjectURL(url);
        this.messageService.add({ severity: 'success', summary: 'Export', detail: 'Fichier Excel généré', life: 3000 });
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Échec de l\'export Excel', life: 4000 });
      }
    });
  }
}