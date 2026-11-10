import { Injectable } from '@angular/core';
import { Auth } from './auth';

@Injectable({ providedIn: 'root' })
export class Droits {

  constructor(private authService: Auth) {}

  private user(): any {
    return this.authService.getUtilisateurConnecte();
  }

  private codeProfil(): string {
    const u = this.user();
    return u && u.codeProfil ? u.codeProfil : '';
  }

  // === DROIT ADMINISTRATEUR : basé sur le booléen est_admin (plus sur le profil) ===
  estAdmin(): boolean {
    const u = this.user();
    return u ? (u.estAdmin === true) : false;
  }

  // === SUPERADMIN : profil dédié, gère uniquement les rôles ===
  estSuperAdmin(): boolean {
    return this.codeProfil() === 'SUPERADMIN';
  }

  // Haute direction : voient tout en consultation
  estHauteDirection(): boolean {
    return ['DG', 'SG', 'DAF'].includes(this.codeProfil());
  }

  peutToutConsulter(): boolean {
    return this.estAdmin() || this.estHauteDirection();
  }

  estValidateur(): boolean {
    const validateurs = ['CHEF_DIVISION', 'DIRECTEUR', 'ADMIN', 'DAF', 'CSR', 'SG'];
    return validateurs.includes(this.codeProfil());
  }

  // === MENUS ===
  peutVoirValidation(): boolean { return this.estValidateur() || this.peutToutConsulter(); }
  peutVoirTableauDeBord(): boolean { return this.estValidateur() || this.peutToutConsulter(); }
  peutVoirHistorique(): boolean { return true; }
  peutVoirEmployes(): boolean { return this.peutToutConsulter(); }
  peutVoirParametrages(): boolean { return this.peutToutConsulter(); }
  peutVoirRegularisation(): boolean { return this.estAdmin(); }

  // === Gestion des rôles : SUPERADMIN uniquement ===
  peutGererRoles(): boolean { return this.estSuperAdmin(); }

  // === Journal d'activité : SUPERADMIN uniquement ===
  peutVoirJournal(): boolean { return this.estSuperAdmin(); }

  // === ACTIONS GESTION : droit admin ===
  peutGererEmployes(): boolean { return this.estAdmin(); }
  peutGererParametrages(): boolean { return this.estAdmin(); }
}