import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../core/services/auth';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { DialogModule } from 'primeng/dialog';

@Component({
  selector: 'app-validation',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, ToastModule, DialogModule],
  providers: [MessageService],
  templateUrl: './validation.html',
  styleUrl: './validation.scss'
})
export class Validation implements OnInit {

  demandes: any[] = [];
  chargement = false;

  refusEnCours: number | null = null;
  commentaireRefus = '';

  // === MODALE DÉTAIL ===
  detailVisible = false;
  demandeDetail: any = null;      // la demande affichée dans la modale
  soldeAgent: any = null;         // le solde de l'agent concerné
  chargementSolde = false;
  etapesCircuit: any[] = [];      // le processus de validation
  chargementEtapes = false;
  // Commentaire optionnel du valideur (approbation ou refus) dans la modale
  commentaireDetail = '';

  constructor(
    private authService: Auth,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.chargerDemandes();
  }

  chargerDemandes() {
    const utilisateur = this.authService.getUtilisateurConnecte();
    if (!utilisateur) return;

    this.chargement = true;
    this.authService.getDemandesAValider(utilisateur.id).subscribe({
      next: (data: any[]) => {
        this.demandes = data;
        this.chargement = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.chargement = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Impossible de charger les demandes', life: 4000 });
      }
    });
  }

  initiales(d: any): string {
    const p = d.prenomAgent ? d.prenomAgent.charAt(0) : '';
    const n = d.nomAgent ? d.nomAgent.charAt(0) : '';
    return (p + n).toUpperCase();
  }

  // === OUVRIR LE DÉTAIL (modale) ===
  ouvrirDetail(d: any) {
    this.demandeDetail = d;
    this.soldeAgent = null;
    this.etapesCircuit = [];
    this.commentaireDetail = '';
    this.detailVisible = true;

    // Charger le solde de l'agent concerné
    if (d.idAgent) {
      this.chargementSolde = true;
      this.authService.getSolde(d.idAgent).subscribe({
        next: (s: any) => { this.soldeAgent = s; this.chargementSolde = false; this.cdr.detectChanges(); },
        error: () => { this.chargementSolde = false; this.cdr.detectChanges(); }
      });
    }

    // Charger le processus de validation (les étapes)
    if (d.idDemande) {
      this.chargementEtapes = true;
      this.authService.getEtapesValidation(d.idDemande).subscribe({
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
    this.commentaireDetail = '';
  }

  // Libellé lisible de la catégorie
  libelleCategorie(cat: string): string {
    if (cat === 'DEDUCTIBLE') return 'Déductible';
    if (cat === 'NON_DEDUCTIBLE') return 'Non déductible';
    if (cat === 'SANS_SOLDE') return 'Sans solde';
    return cat || '—';
  }

  // Faut-il afficher le type ? (seulement si non déductible et type renseigné)
  afficherType(): boolean {
    return this.demandeDetail
      && this.demandeDetail.categorieConge === 'NON_DEDUCTIBLE'
      && !!this.demandeDetail.libelleTypeConge;
  }

  // === APPROBATION (depuis la liste OU la modale) ===
  approuver(d: any, depuisDetail = false) {
    const utilisateur = this.authService.getUtilisateurConnecte();
    if (!utilisateur) return;

    if (d.etapeFinale) {
      const ok = confirm(
        'Ceci est la VALIDATION FINALE de la demande.\n\n' +
        'Elle clôturera définitivement le circuit et déduira les ' +
        d.nombreJours + ' jour(s) du solde de l\'agent.\n\nConfirmer ?'
      );
      if (!ok) return;
    }

    // Commentaire optionnel : uniquement depuis la modale détail
    const commentaire = depuisDetail ? this.commentaireDetail : '';

    const data = { idEtape: d.idEtape, idValidateur: utilisateur.id, commentaire: commentaire };

    this.authService.validerEtape(data).subscribe({
      next: () => {
        const msg = d.etapeFinale ? 'Demande validée définitivement' : 'Demande approuvée';
        this.messageService.add({ severity: 'success', summary: 'Validé', detail: msg, life: 3000 });
        if (depuisDetail) this.fermerDetail();
        this.chargerDemandes();
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec de la validation', life: 4000 });
      }
    });
  }

  // === REFUS depuis la MODALE (commentaire optionnel) ===
  refuserDepuisDetail() {
    const utilisateur = this.authService.getUtilisateurConnecte();
    if (!utilisateur || !this.demandeDetail) return;

    const data = {
      idEtape: this.demandeDetail.idEtape,
      idValidateur: utilisateur.id,
      commentaire: this.commentaireDetail
    };

    this.authService.refuserEtape(data).subscribe({
      next: () => {
        this.messageService.add({ severity: 'info', summary: 'Refusée', detail: 'Demande refusée', life: 3000 });
        this.fermerDetail();
        this.chargerDemandes();
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec du refus', life: 4000 });
      }
    });
  }

  // === REFUS depuis la LISTE ===
  ouvrirRefus(d: any) {
    this.refusEnCours = d.idEtape;
    this.commentaireRefus = '';
  }

  annulerRefus() {
    this.refusEnCours = null;
    this.commentaireRefus = '';
  }

  confirmerRefus(d: any) {
    if (!this.commentaireRefus.trim()) {
      this.messageService.add({ severity: 'warn', summary: 'Commentaire requis', detail: 'Indiquez le motif du refus', life: 4000 });
      return;
    }
    const utilisateur = this.authService.getUtilisateurConnecte();
    if (!utilisateur) return;

    const data = { idEtape: d.idEtape, idValidateur: utilisateur.id, commentaire: this.commentaireRefus };

    this.authService.refuserEtape(data).subscribe({
      next: () => {
        this.messageService.add({ severity: 'info', summary: 'Refusée', detail: 'Demande refusée', life: 3000 });
        this.annulerRefus();
        this.chargerDemandes();
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec du refus', life: 4000 });
      }
    });
  }
}