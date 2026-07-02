import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { Auth } from '../../core/services/auth';

@Component({
  selector: 'app-accueil',
  standalone: true,
  imports: [CommonModule, ButtonModule],
  templateUrl: './accueil.html',
  styleUrl: './accueil.scss',
})
export class Accueil implements OnInit {

  ongletActif: string = 'solde';

  // Profil complet de l'utilisateur connecté (AgentDTO)
  profil: any = null;
  solde: any = null;

  // Date et heure courantes pour l'en-tête
  maintenant = new Date();

  constructor(
    private authService: Auth,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.chargerProfil();
    // Met à jour l'horloge chaque minute
    setInterval(() => { this.maintenant = new Date(); this.cdr.detectChanges(); }, 60000);
  }

  changerOnglet(onglet: string) {
    this.ongletActif = onglet;
  }

  chargerProfil() {
    const utilisateur = this.authService.getUtilisateurConnecte();
    if (!utilisateur) return;

    this.authService.getMonProfil(utilisateur.id).subscribe({
      next: (data: any) => {
        this.profil = data;
        this.solde = data.solde || null;
        this.cdr.detectChanges();
      },
      error: () => {
        this.profil = null;
        this.solde = null;
      }
    });
  }

  // Initiales pour l'avatar (ex. "MB")
  get initiales(): string {
    if (!this.profil) return '';
    const n = this.profil.nom ? this.profil.nom.charAt(0) : '';
    const p = this.profil.prenom ? this.profil.prenom.charAt(0) : '';
    return (p + n).toUpperCase();
  }
}