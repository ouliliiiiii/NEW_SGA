import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Auth } from '../../../core/services/auth';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { DialogModule } from 'primeng/dialog';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-mes-demandes',
  standalone: true,
  imports: [CommonModule, ButtonModule, ToastModule, DialogModule],
  providers: [MessageService],
  templateUrl: './mes-demandes.html',
  styleUrl: './mes-demandes.scss'
})
export class MesDemandes implements OnInit {

  demandes: any[] = [];
  chargement = false;
  filtre: string = 'TOUTES';   // TOUTES | EN_COURS | VALIDEE | REFUSEE

  // Modale détail
  detailVisible = false;
  demandeDetail: any = null;
  etapesCircuit: any[] = [];
  chargementEtapes = false;

  constructor(
    private authService: Auth,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef,
     private http: HttpClient 
  ) {}

  ngOnInit() {
    this.chargerMesDemandes();
  }

  chargerMesDemandes() {
    const user = this.authService.getUtilisateurConnecte();
    const idAgent = user ? user.idAgent : null;
    if (!idAgent) {
      this.messageService.add({ severity: 'warn', summary: 'Info', detail: 'Aucun agent associé à votre compte', life: 4000 });
      return;
    }

    this.chargement = true;
    this.authService.getMesDemandes(idAgent).subscribe({
      next: (data: any[]) => {
        this.demandes = data;
        this.chargement = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.chargement = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Impossible de charger vos demandes', life: 4000 });
      }
    });
  }

  // Demandes filtrées selon l'onglet
  get demandesFiltrees(): any[] {
    if (this.filtre === 'TOUTES') return this.demandes;
    if (this.filtre === 'EN_COURS') {
      return this.demandes.filter(d => d.statut === 'EN_COURS' || d.statut === 'EN_ATTENTE');
    }
    return this.demandes.filter(d => d.statut === this.filtre);
  }

  // Compteurs pour les onglets
  compte(statut: string): number {
    if (statut === 'TOUTES') return this.demandes.length;
    if (statut === 'EN_COURS') {
      return this.demandes.filter(d => d.statut === 'EN_COURS' || d.statut === 'EN_ATTENTE').length;
    }
    return this.demandes.filter(d => d.statut === statut).length;
  }

  libelleStatut(s: string): string {
    switch (s) {
      case 'EN_ATTENTE': return 'En attente';
      case 'EN_COURS':   return 'En cours';
      case 'VALIDEE':    return 'Acceptée';
      case 'REFUSEE':    return 'Refusée';
      default:           return s;
    }
  }
  classeStatut(s: string): string {
    switch (s) {
      case 'EN_ATTENTE': return 'st-attente';
      case 'EN_COURS':   return 'st-cours';
      case 'VALIDEE':    return 'st-validee';
      case 'REFUSEE':    return 'st-refusee';
      default:           return '';
    }
  }

  libelleCategorie(cat: string): string {
    if (cat === 'DEDUCTIBLE') return 'Déductible';
    if (cat === 'NON_DEDUCTIBLE') return 'Non déductible';
    if (cat === 'SANS_SOLDE') return 'Sans solde';
    return cat || '—';
  }

  // Nom du mois court pour la vignette date
  moisCourt(dateStr: string): string {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const mois = ['JAN','FÉV','MAR','AVR','MAI','JUIN','JUIL','AOÛ','SEP','OCT','NOV','DÉC'];
    return mois[d.getMonth()];
  }
  jour(dateStr: string): string {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return String(d.getDate()).padStart(2, '0');
  }

  // === MODALE DÉTAIL ===
  consulter(d: any) {
    this.demandeDetail = d;
    this.etapesCircuit = [];
    this.detailVisible = true;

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
    this.etapesCircuit = [];
  }
    // Voir le justificatif (ouvre dans un nouvel onglet)
  voirJustificatif(d: any) {
    this.http.get(this.authService.getUrlJustificatif(d.id), { responseType: 'blob' })
      .subscribe({
        next: (blob: Blob) => window.open(window.URL.createObjectURL(blob), '_blank'),
        error: () => this.messageService.add({ severity: 'error', summary: 'Erreur',
          detail: 'Impossible d\'ouvrir le justificatif', life: 4000 })
      });
  }

  // Télécharger ma permission (PDF) — titre automatique
  telechargerPermission(d: any) {
    this.authService.telechargerPermission(d.id).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `permission_${d.id}.pdf`; a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => this.messageService.add({ severity: 'error', summary: 'Erreur',
        detail: 'Impossible de générer la permission', life: 4000 })
    });
  }
}