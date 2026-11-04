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

  utilisateur: any;

  constructor(public droits: Droits, private authService: Auth) {
    this.utilisateur = this.authService.getUtilisateurConnecte();
  }

   ngOnInit() {
    this.utilisateur = this.authService.getUtilisateurConnecte();
  }

  get initiales(): string {
    if (!this.utilisateur) return '';
    const p = this.utilisateur.prenom ? this.utilisateur.prenom.charAt(0) : '';
    const n = this.utilisateur.nom ? this.utilisateur.nom.charAt(0) : '';
    return (p + n).toUpperCase();
  }

  get nomComplet(): string {
    if (!this.utilisateur) return '';
    return `${this.utilisateur.prenom || ''} ${this.utilisateur.nom || ''}`.trim();
  }

  // Libellé du profil, enrichi du nom de la division pour un chef de division
  // Libellé du profil, enrichi du nom de la structure de rattachement
  get libelleProfil(): string {
    if (!this.utilisateur) return '';
    const profil = this.utilisateur.libelleProfil || '';
    const code = (this.utilisateur.codeProfil || '').toUpperCase();

    // Profils du sommet : pas de rattachement à préciser
    if (['ADMIN', 'DG', 'SG'].includes(code)) {
      return profil;
    }

    // DAF = directeur de la DAFCH → préciser sa direction
    if (code === 'DAF' && this.utilisateur.libelleDirection) {
      return `${profil} — ${this.utilisateur.libelleDirection}`;
    }

    // Directeur / coordonnateur de cellule → préciser la direction ou cellule
    if (code === 'DIRECTEUR' && this.utilisateur.libelleDirection) {
      return `${profil} — ${this.utilisateur.libelleDirection}`;
    }

    // Chef de division / CSR → préciser la division ou l'antenne
    if (['CHEF_DIVISION', 'CSR'].includes(code) && this.utilisateur.libelleUnite) {
      return `${profil} — ${this.utilisateur.libelleUnite}`;
    }

    // Chef de bureau / agent simple → sa division si présente, sinon sa direction
    if (code === 'CHEF_BUREAU') {
      if (this.utilisateur.libelleUnite) {
        return `${profil} — ${this.utilisateur.libelleUnite}`;
      }
      if (this.utilisateur.libelleDirection) {
        return `${profil} — ${this.utilisateur.libelleDirection}`;
      }
    }

    return profil;
  }

  toggleAbsences() {
    this.menuAbsencesOuvert = !this.menuAbsencesOuvert;
  }

  toggleParametrages() {
    this.menuParametragesOuvert = !this.menuParametragesOuvert;
  }
}