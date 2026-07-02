import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Droits } from '../../core/services/droits';
import { Auth } from '../../core/services/auth';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})
export class Sidebar {
  menuAbsencesOuvert = false;
  menuParametragesOuvert = false;

  // Utilisateur connecté (lu depuis le localStorage)
  utilisateur: any;

  constructor(public droits: Droits, private authService: Auth) {
    this.utilisateur = this.authService.getUtilisateurConnecte();
  }

  // Initiales pour l'avatar (ex. "Modou Barro" -> "MB")
  get initiales(): string {
    if (!this.utilisateur) return '';
    const p = this.utilisateur.prenom ? this.utilisateur.prenom.charAt(0) : '';
    const n = this.utilisateur.nom ? this.utilisateur.nom.charAt(0) : '';
    return (p + n).toUpperCase();
  }

  // Nom complet affiché
  get nomComplet(): string {
    if (!this.utilisateur) return '';
    return `${this.utilisateur.prenom || ''} ${this.utilisateur.nom || ''}`.trim();
  }

  // Libellé du profil (ex. "Administrateur", "Directeur")
  get libelleProfil(): string {
    return this.utilisateur && this.utilisateur.libelleProfil ? this.utilisateur.libelleProfil : '';
  }

  toggleAbsences() {
    this.menuAbsencesOuvert = !this.menuAbsencesOuvert;
  }

  toggleParametrages() {
    this.menuParametragesOuvert = !this.menuParametragesOuvert;
  }
}