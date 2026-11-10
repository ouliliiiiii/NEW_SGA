import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../core/services/auth';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { ToastModule } from 'primeng/toast';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-attribution-roles',
  standalone: true,
 imports: [CommonModule, FormsModule, ButtonModule, TableModule, ToastModule, ToggleSwitchModule],
  providers: [MessageService],
  templateUrl: './attribution-roles.html',
  styleUrl: './attribution-roles.scss'
})
export class AttributionRoles implements OnInit {

  utilisateurs: any[] = [];
  chargement = false;
  recherche = '';

  constructor(
    private authService: Auth,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.charger();
  }

  charger() {
    this.chargement = true;
    this.authService.getUtilisateursRoles().subscribe({
      next: (data: any[]) => {
        this.utilisateurs = data || [];
        this.chargement = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.chargement = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur',
          detail: 'Impossible de charger les utilisateurs', life: 4000 });
      }
    });
  }

  get utilisateursFiltres(): any[] {
    if (!this.recherche || !this.recherche.trim()) return this.utilisateurs;
    const q = this.recherche.toLowerCase().trim();
    return this.utilisateurs.filter(u => {
      const cible = `${u.prenom || ''} ${u.nom || ''} ${u.matricule || ''} ${u.login || ''}`.toLowerCase();
      return cible.includes(q);
    });
  }

  // Appelé quand on bascule le switch d'un utilisateur
  basculerAdmin(u: any) {
    const nouvelleValeur = u.estAdmin;   // le switch a déjà changé la valeur via ngModel
    const action = nouvelleValeur ? 'accorder' : 'retirer';

    Swal.fire({
      title: `Voulez-vous ${action} le droit d'administration ?`,
      text: `${u.prenom} ${u.nom} (${u.login})`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: `Oui, ${action}`,
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#1B4D3E',
      cancelButtonColor: '#6b7280'
    }).then((result) => {
      if (!result.isConfirmed) {
        // Annulé → on remet la valeur d'avant
        u.estAdmin = !nouvelleValeur;
        this.cdr.detectChanges();
        return;
      }

      this.authService.changerDroitAdmin(u.id, nouvelleValeur).subscribe({
        next: () => {
          this.messageService.add({ severity: 'success', summary: 'Succès',
            detail: nouvelleValeur ? 'Droit d\'administration accordé' : 'Droit d\'administration retiré',
            life: 3000 });
        },
        error: (err) => {
          // Échec → on remet la valeur d'avant
          u.estAdmin = !nouvelleValeur;
          this.cdr.detectChanges();
          this.messageService.add({ severity: 'error', summary: 'Erreur',
            detail: (err.error && typeof err.error === 'string') ? err.error : 'Opération impossible',
            life: 5000 });
        }
      });
    });
  }

  get nbAdmins(): number {
    return this.utilisateurs.filter(u => u.estAdmin).length;
  }
}