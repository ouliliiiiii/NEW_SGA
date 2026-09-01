import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../core/services/auth';
import { Droits } from '../../../core/services/droits';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { DialogModule } from 'primeng/dialog';
import Swal from 'sweetalert2';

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

  // Onglet actif (admin uniquement) : 'courantes' | 'finales'
  ongletActif: 'courantes' | 'finales' = 'courantes';

  refusEnCours: number | null = null;
  commentaireRefus = '';

    etapeEnCours: any = null;   // id de l'étape en cours de validation
  // === MODALE DÉTAIL ===
  detailVisible = false;
  demandeDetail: any = null;
  soldeAgent: any = null;
  chargementSolde = false;
  etapesCircuit: any[] = [];
  chargementEtapes = false;
  commentaireDetail = '';

  constructor(
    private authService: Auth,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef,
    public droits: Droits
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

  // === LISTES FILTRÉES (onglets admin) ===
  get demandesCourantes(): any[] {
    return this.demandes.filter(d => !d.etapeFinale);
  }
  get demandesFinales(): any[] {
    return this.demandes.filter(d => d.etapeFinale);
  }
  // Liste affichée : onglets pour l'admin, liste complète pour les autres
  get demandesAffichees(): any[] {
    if (!this.droits.estAdmin()) return this.demandes;
    return this.ongletActif === 'finales' ? this.demandesFinales : this.demandesCourantes;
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

    if (d.idAgent) {
      this.chargementSolde = true;
      this.authService.getSolde(d.idAgent).subscribe({
        next: (s: any) => { this.soldeAgent = s; this.chargementSolde = false; this.cdr.detectChanges(); },
        error: () => { this.chargementSolde = false; this.cdr.detectChanges(); }
      });
    }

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

  libelleCategorie(cat: string): string {
    if (cat === 'DEDUCTIBLE') return 'Déductible';
    if (cat === 'NON_DEDUCTIBLE') return 'Non déductible';
    if (cat === 'SANS_SOLDE') return 'Sans solde';
    return cat || '—';
  }

  afficherType(): boolean {
    return this.demandeDetail
      && this.demandeDetail.categorieConge === 'NON_DEDUCTIBLE'
      && !!this.demandeDetail.libelleTypeConge;
  }

 approuver(d: any, depuisDetail = false) {
    const utilisateur = this.authService.getUtilisateurConnecte();
    if (!utilisateur) return;

    const texte = d.etapeFinale
      ? `Ceci est la validation finale. Elle clôturera le circuit et déduira ${d.nombreJours} jour(s) du solde de l'agent.`
      : 'Cette demande sera transmise à l\'étape suivante du circuit.';

    Swal.fire({
      title: 'Êtes-vous sûr de vouloir accepter ?',
      text: texte,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Oui, accepter',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#1B4D3E',
      cancelButtonColor: '#6b7280'
    }).then((result) => {
      if (!result.isConfirmed) return;

      const commentaire = depuisDetail ? this.commentaireDetail : '';
      const data = { idEtape: d.idEtape, idValidateur: utilisateur.id, commentaire: commentaire };

      this.etapeEnCours = d.idEtape;   // ← marque cette demande comme en cours

      this.authService.validerEtape(data).subscribe({
        next: () => {
          this.etapeEnCours = null;    // ← fin
          const msg = d.etapeFinale ? 'Demande validée définitivement' : 'Demande approuvée';
          this.messageService.add({ severity: 'success', summary: 'Validé', detail: msg, life: 3000 });
          if (depuisDetail) this.fermerDetail();
          this.chargerDemandes();
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.etapeEnCours = null;    // ← fin (erreur)
          this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec de la validation', life: 4000 });
          this.cdr.detectChanges();
        }
      });
    });
  }
   refuserDepuisDetail() {
    const utilisateur = this.authService.getUtilisateurConnecte();
    if (!utilisateur || !this.demandeDetail) return;

    if (!this.commentaireDetail.trim()) {
      Swal.fire({
        title: 'Motif requis',
        text: 'Vous devez indiquer le motif du refus avant de confirmer.',
        icon: 'warning',
        confirmButtonColor: '#1B4D3E'
      });
      return;
    }

    Swal.fire({
      title: 'Êtes-vous sûr de vouloir refuser ?',
      text: 'Cette action refusera définitivement la demande.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Oui, refuser',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6b7280'
    }).then((result) => {
      if (!result.isConfirmed) return;

      const data = {
        idEtape: this.demandeDetail.idEtape,
        idValidateur: utilisateur.id,
        commentaire: this.commentaireDetail
      };

      this.etapeEnCours = this.demandeDetail.idEtape;

      this.authService.refuserEtape(data).subscribe({
        next: () => {
          this.etapeEnCours = null;
          this.messageService.add({ severity: 'info', summary: 'Refusée', detail: 'Demande refusée', life: 3000 });
          this.fermerDetail();
          this.chargerDemandes();
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.etapeEnCours = null;
          this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec du refus', life: 4000 });
          this.cdr.detectChanges();
        }
      });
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
      Swal.fire({
        title: 'Motif requis',
        text: 'Indiquez le motif du refus.',
        icon: 'warning',
        confirmButtonColor: '#1B4D3E'
      });
      return;
    }

    Swal.fire({
      title: 'Êtes-vous sûr de vouloir refuser ?',
      text: 'Cette action refusera définitivement la demande.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Oui, refuser',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6b7280'
    }).then((result) => {
      if (!result.isConfirmed) return;

      const utilisateur = this.authService.getUtilisateurConnecte();
      if (!utilisateur) return;

      const data = { idEtape: d.idEtape, idValidateur: utilisateur.id, commentaire: this.commentaireRefus };

      this.etapeEnCours = d.idEtape;

      this.authService.refuserEtape(data).subscribe({
        next: () => {
          this.etapeEnCours = null;
          this.messageService.add({ severity: 'info', summary: 'Refusée', detail: 'Demande refusée', life: 3000 });
          this.annulerRefus();
          this.chargerDemandes();
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.etapeEnCours = null;
          this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec du refus', life: 4000 });
          this.cdr.detectChanges();
        }
      });
    });
  }
}