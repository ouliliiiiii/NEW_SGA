import { Injectable } from '@angular/core';
import { Auth } from './auth';

@Injectable({
  providedIn: 'root'
})
export class Droits {

  constructor(private authService: Auth) {}

  private codeProfil(): string {
    const u = this.authService.getUtilisateurConnecte();
    return u && u.codeProfil ? u.codeProfil : '';
  }

  // === Helpers de base ===
  estAdmin(): boolean {
    return this.codeProfil() === 'ADMIN';
  }

  // Profils de la haute direction : voient tout en consultation
  estHauteDirection(): boolean {
    const hauts = ['DG', 'SG', 'DAF'];
    return hauts.includes(this.codeProfil());
  }

  // Peut consulter l'ensemble de l'application (admin + haute direction)
  peutToutConsulter(): boolean {
    return this.estAdmin() || this.estHauteDirection();
  }

  // Les profils qui participent au circuit de validation
  estValidateur(): boolean {
    const validateurs = ['CHEF_DIVISION', 'DIRECTEUR', 'ADMIN', 'DAF', 'CSR', 'SG'];
    return validateurs.includes(this.codeProfil());
  }

  // === Visibilité des MENUS ===

  // Validation : validateurs + haute direction (pour voir)
  peutVoirValidation(): boolean {
    return this.estValidateur() || this.peutToutConsulter();
  }

  // Tableau de bord : validateurs + haute direction
  peutVoirTableauDeBord(): boolean {
    return this.estValidateur() || this.peutToutConsulter();
  }

  // Historique : validateurs + haute direction
  // Historique : accessible à tous les agents (chacun voit sa direction)
  peutVoirHistorique(): boolean {
    return true;
  }

  // Employés : admin + haute direction (consultation)
  peutVoirEmployes(): boolean {
    return this.peutToutConsulter();
  }

  // Paramétrages / Structure : admin + haute direction (consultation)
  peutVoirParametrages(): boolean {
    return this.peutToutConsulter();
  }

  // Régularisation : ADMIN seulement (exclu pour la haute direction)
  peutVoirRegularisation(): boolean {
    return this.estAdmin();
  }

  // === Actions réservées (GESTION) : ADMIN seulement ===

  // Boutons activer/modifier/créer/archiver sur Employés
  peutGererEmployes(): boolean {
    return this.estAdmin();
  }

  // Ajouter/modifier/archiver dans les paramétrages
  peutGererParametrages(): boolean {
    return this.estAdmin();
  }
}