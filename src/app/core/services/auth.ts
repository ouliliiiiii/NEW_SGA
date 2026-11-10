import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { BehaviorSubject } from 'rxjs';



@Injectable({
  providedIn: 'root'
})
export class Auth {


    private apiUrl = '/api';
    //private apiUrl = 'http://localhost:8080/api'; 

  constructor(private http: HttpClient) {}

  // ============================================================
  // AUTHENTIFICATION
  // ============================================================

  login(login: string, motDePasse: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/login`, { login, motDePasse });
  }

  // Profil complet de l'utilisateur connecté (AgentDTO)
  getMonProfil(userId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/auth/me?userId=${userId}`);
  }

  changerMotDePasse(data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/auth/changer-mot-de-passe`, data, { responseType: 'text' });
  }

  demanderReset(login: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/mot-de-passe-oublie`, { login }, { responseType: 'text' });
  }

  reinitialiserMotDePasse(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/reinitialiser-mot-de-passe`, data, { responseType: 'text' });
  }

  // Utilisateur stocké au login (localStorage)
  getUtilisateurConnecte(): any {
    const data = localStorage.getItem('utilisateur');
    return data ? JSON.parse(data) : null;
  }

  // ============================================================
  // EMPLOYÉS
  // ============================================================

  creerEmploye(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/employes`, data);
  }

  getAgents(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/employes/agents`);
  }

  getAgentsReferentiel(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/employes/agents`);
  }

  getEmploye(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/employes/${id}`);
  }

  modifierEmploye(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/employes/${id}`, data);
  }

  changerStatutAgent(idAgent: number, statut: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/employes/${idAgent}/statut`, { statut }, { responseType: 'text' });
  }

  getSolde(idAgent: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/employes/${idAgent}/solde`);
  }

  // ============================================================
  // ENFANTS
  // ============================================================

  getEnfants(idAgent: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/employes/${idAgent}/enfants`);
  }

  ajouterEnfant(idAgent: number, data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/employes/${idAgent}/enfants`, data);
  }

  // ============================================================
  // RÉFÉRENTIELS (listes déroulantes)
  // ============================================================

  getLieuxTravail(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/referentiel/lieux-travail`);
  }

  getDirections(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/referentiel/directions`);
  }

  getFonctions(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/referentiel/fonctions`);
  }

  getCategoriesSocioPro(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/referentiel/categories-socio-pro`);
  }

  getProfils(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/referentiel/profils`);
  }

  // ============================================================
  // DEMANDES DE CONGÉ
  // ============================================================

  getTypesConge(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/types-conge`);
  }
// ============================================================
  // JOURS FÉRIÉS
  // ============================================================

  getJoursFeries(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/jours-feries`);
  }

  getJoursFeriesArchives(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/jours-feries/archives`);
  }

  creerJourFerie(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/jours-feries`, data);
  }

  modifierJourFerie(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/jours-feries/${id}`, data);
  }

  archiverJourFerie(id: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/jours-feries/${id}/archiver`, {}, { responseType: 'text' });
  }

  restaurerJourFerie(id: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/jours-feries/${id}/restaurer`, {}, { responseType: 'text' });
  }

  creerDemandeConge(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/demandes-conge`, data);
  }

  uploaderJustificatif(idDemande: number, fichier: File): Observable<any> {
    const formData = new FormData();
    formData.append('fichier', fichier);
    return this.http.post(`${this.apiUrl}/demandes-conge/${idDemande}/justificatif`, formData, { responseType: 'text' });
  }

  // ============================================================
  // VALIDATION
  // ============================================================

  getDemandesAValider(idUtilisateur: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/validation/a-valider/${idUtilisateur}`);
  }

  getEtapesValidation(idDemande: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/validation/demande/${idDemande}/etapes`);
  }

  validerEtape(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/validation/valider`, data, { responseType: 'text' });
  }

  refuserEtape(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/validation/refuser`, data, { responseType: 'text' });
  }

  // ============================================================
  // DIRECTIONS (gestion structure)
  // ============================================================

  getDirectionsGestion(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/directions`);
  }

  getDirectionsArchivees(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/directions/archivees`);
  }

  creerDirection(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/directions`, data);
  }

  modifierDirection(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/directions/${id}`, data);
  }

  archiverDirection(id: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/directions/${id}/archiver`, {}, { responseType: 'text' });
  }

  restaurerDirection(id: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/directions/${id}/restaurer`, {}, { responseType: 'text' });
  }

  // ============================================================
  // UNITÉS ORGANISATIONNELLES (divisions + services régionaux)
  // ============================================================

  getUnites(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/unites`);
  }

  getUnitesArchivees(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/unites/archivees`);
  }

  creerUnite(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/unites`, data);
  }

  modifierUnite(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/unites/${id}`, data);
  }

  archiverUnite(id: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/unites/${id}/archiver`, {}, { responseType: 'text' });
  }

  restaurerUnite(id: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/unites/${id}/restaurer`, {}, { responseType: 'text' });
  }
  // ============================================
// MES DEMANDES (agent connecté)
// ============================================
getMesDemandes(idAgent: number): Observable<any[]> {
  return this.http.get<any[]>(`${this.apiUrl}/demandes-conge/agent/${idAgent}`);
}
exporterEmployesExcel(ids: number[]): Observable<Blob> {
  return this.http.post(`${this.apiUrl}/employes/export`, ids, { responseType: 'blob' });
}

// Tous les types (admin)
  getTousTypesConge(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/types-conge/tous`);
  }
 
  creerTypeConge(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/types-conge`, data);
  }
 
  modifierTypeConge(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/types-conge/${id}`, data);
  }
 
  archiverTypeConge(id: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/types-conge/${id}/archiver`, {});
  }
 
  desarchiverTypeConge(id: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/types-conge/${id}/desarchiver`, {});
  }


  // Régularisation des soldes
  getSoldesRegularisation(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/soldes/regularisation`);
  }

  recalculerTousLesSoldes(): Observable<any> {
    return this.http.post(`${this.apiUrl}/soldes/recalculer`, {}, { responseType: 'text' });
  }

  recalculerSoldeAgent(idAgent: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/soldes/recalculer/${idAgent}`, {}, { responseType: 'text' });
  }

  ajusterSolde(idAgent: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/soldes/${idAgent}`, data, { responseType: 'text' });
  }
  // ============================================
  // HISTORIQUE (admin) — toutes les demandes
  // ============================================
 getHistorique(): Observable<any[]> {
    const user = this.getUtilisateurConnecte();
    const id = user?.id;
    return this.http.get<any[]>(`${this.apiUrl}/demandes-conge/historique/${id}`);
  }

  exporterHistoriqueExcel(ids: number[]): Observable<Blob> {
    return this.http.post(`${this.apiUrl}/demandes-conge/export`, ids, { responseType: 'blob' });
  }
    exporterDashboardExcel(ids: number[]): Observable<Blob> {
    return this.http.post(`${this.apiUrl}/demandes-conge/dashboard/export`, ids, { responseType: 'blob' });
  }
  // === NOTIFICATIONS ===
  getNotifications(idUtilisateur: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/notifications/${idUtilisateur}`);
  }

  compterNotificationsNonLues(idUtilisateur: number): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/notifications/${idUtilisateur}/non-lues/count`);
  }

  marquerNotificationLue(idNotification: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/notifications/${idNotification}/lue`, {});
  }

  marquerToutesNotificationsLues(idUtilisateur: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/notifications/${idUtilisateur}/toutes-lues`, {});
  }
    // Lire les colonnes d'un fichier Excel (pour le mapping)
  lireColonnesImport(fichier: File) {
    const formData = new FormData();
    formData.append('fichier', fichier);
    return this.http.post<string[]>(`${this.apiUrl}/employes/import/colonnes`, formData);
  }

  // Importer les employés avec un mapping de colonnes
   importerEmployesAvecMapping(fichier: File, mapping: { [champ: string]: string }) {
    const formData = new FormData();
    formData.append('fichier', fichier);
    // On envoie le mapping sous forme "champ=colonne" séparés par des ;
    const mappingStr = Object.entries(mapping)
      .filter(([_, col]) => col)   // on ignore les champs non mappés
      .map(([champ, col]) => `${champ}::${col}`)
      .join(';;');
    formData.append('mapping', mappingStr);
    return this.http.post(`${this.apiUrl}/employes/import/mapping`, formData);
  }

  
    getPostesParDivision(idUnite: number) {
    return this.http.get<any[]>(`${this.apiUrl}/employes/postes/par-division/${idUnite}`);
  }
    getPostesParDirection(idDirection: number) {
    return this.http.get<any[]>(`${this.apiUrl}/employes/postes/par-direction/${idDirection}`);
  }
    getEchusADate(idAgent: number, date: string) {
    return this.http.get<any>(`${this.apiUrl}/demandes-conge/echus-a-date?idAgent=${idAgent}&date=${date}`);
  }

    // Historique des régularisations
  getHistoriqueRegularisations(): Observable<any> {
    return this.http.get(`${this.apiUrl}/soldes/regularisation/historique`);
  }

  // Import de régularisations en masse
  importerRegularisations(fichier: File): Observable<any> {
    const formData = new FormData();
    formData.append('fichier', fichier);
    return this.http.post(`${this.apiUrl}/soldes/regularisation/import`, formData);
  } 

  exporterDemandesZip(ids: number[]): Observable<Blob> {
  return this.http.post(`${this.apiUrl}/demandes-conge/export-zip`, ids, { responseType: 'blob' });
}

// Télécharger la permission (PDF) — titre optionnel
telechargerPermission(idDemande: number, titre?: string): Observable<Blob> {
  let url = `${this.apiUrl}/demandes-conge/${idDemande}/permission`;
  if (titre) url += `?titre=${encodeURIComponent(titre)}`;
  return this.http.get(url, { responseType: 'blob' });
}

// URL du justificatif (pour l'ouvrir dans un nouvel onglet)
getUrlJustificatif(idDemande: number): string {
  return `${this.apiUrl}/demandes-conge/${idDemande}/justificatif-fichier`;
}

  // ===== GESTION DES RÔLES (SUPERADMIN) =====

  // Liste des utilisateurs avec leur droit admin
  getUtilisateursRoles(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/roles/utilisateurs`);
  }

  // Donner (true) ou retirer (false) le droit d'administration à un utilisateur
  changerDroitAdmin(idUtilisateur: number, valeur: boolean): Observable<any> {
    return this.http.put(`${this.apiUrl}/roles/${idUtilisateur}/admin?valeur=${valeur}`,
      {}, { responseType: 'text' });
  }


    // ============================================================
  // JOURNAL D'ACTIVITÉ (SUPERADMIN)
  // ============================================================

  getJournalStats(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/journal/stats`);
  }

  getJournalActions(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/journal/actions`);
  }

  getJournal(filtres: { idUtilisateur?: number; action?: string; debut?: string; fin?: string } = {}): Observable<any[]> {
    let params: any = {};
    if (filtres.idUtilisateur) params.idUtilisateur = filtres.idUtilisateur;
    if (filtres.action) params.action = filtres.action;
    if (filtres.debut) params.debut = filtres.debut;
    if (filtres.fin) params.fin = filtres.fin;
    return this.http.get<any[]>(`${this.apiUrl}/journal`, { params });
  }

  // Liste des utilisateurs (réutilise l'endpoint des rôles) pour le filtre "par auteur"
 
}