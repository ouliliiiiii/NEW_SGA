import { Injectable } from '@angular/core';
import { Auth } from './auth';

@Injectable({
  providedIn: 'root'
})
export class Droits {

  constructor(private authService: Auth) {}

  // Code du profil de l'utilisateur connecté (ex. "ADMIN", "DIRECTEUR", "CHEF_BUREAU")
  private codeProfil(): string {
    const u = this.authService.getUtilisateurConnecte();
    return u && u.codeProfil ? u.codeProfil : '';
  }

  // === Helpers de base ===
  estAdmin(): boolean {
    return this.codeProfil() === 'ADMIN';
  }

  // Les profils qui participent au circuit de validation
  estValidateur(): boolean {
    const validateurs = ['CHEF_DIVISION', 'DIRECTEUR', 'ADMIN', 'DAF', 'CSR', 'SG'];
    return validateurs.includes(this.codeProfil());
  }

  // === Visibilité des MENUS ===

  // Validation : seulement les validateurs
  peutVoirValidation(): boolean {
    return this.estValidateur();
  }

  // Tableau de bord : seulement les validateurs (caché aux chefs de bureau/employés)
  peutVoirTableauDeBord(): boolean {
    return this.estValidateur();
  }

  // Historique : seulement les validateurs
  peutVoirHistorique(): boolean {
    return this.estValidateur();
  }

  // Régularisation : ADMIN seulement
  peutVoirRegularisation(): boolean {
    return this.estAdmin();
  }

  // Paramétrages (menu entier) : ADMIN seulement
  peutVoirParametrages(): boolean {
    return this.estAdmin();
  }

  // === Actions réservées (dans les pages) ===

  // Boutons activer/modifier/consulter sur Employés : ADMIN seulement
  peutGererEmployes(): boolean {
    return this.estAdmin();
  }

  // Ajouter/modifier/archiver dans les paramétrages : ADMIN seulement
  peutGererParametrages(): boolean {
    return this.estAdmin();
  }
}