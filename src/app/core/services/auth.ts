import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class Auth {

  private apiUrl = 'http://localhost:8080/api';

  constructor(private http: HttpClient) {}

  // ============================================
  // AUTHENTIFICATION
  // ============================================

  login(login: string, motDePasse: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/login`, {
      login, motDePasse
    });
  }

  // ============================================
  // EMPLOYÉS
  // ============================================

  creerEmploye(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/employes`, data);
  }

  // ============================================
  // ENFANTS
  // ============================================

  getEnfants(idAgent: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/employes/${idAgent}/enfants`);
  }

  ajouterEnfant(idAgent: number, data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/employes/${idAgent}/enfants`, data);
  }

  // ============================================
  // RÉFÉRENTIELS (listes déroulantes)
  // ============================================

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

  // Liste complète des agents (pour la TABLE employés)
getAgents(): Observable<any[]> {
  return this.http.get<any[]>(`${this.apiUrl}/employes/agents`);
}

// Liste pour la déroulante "supérieur hiérarchique"

getAgentsReferentiel(): Observable<any[]> {
  return this.http.get<any[]>(`${this.apiUrl}/employes/agents`);
}

// Changer le statut d'un agent
changerStatutAgent(idAgent: number, statut: string): Observable<any> {
  return this.http.put(
    `${this.apiUrl}/employes/${idAgent}/statut`,
    { statut },
    { responseType: 'text' }
  );
}
// Récupérer un employé par ID
getEmploye(id: number): Observable<any> {
  return this.http.get(`${this.apiUrl}/employes/${id}`);
}
getSolde(idAgent: number): Observable<any> {
  return this.http.get(`${this.apiUrl}/employes/${idAgent}/solde`);
}
modifierEmploye(id: number, data: any): Observable<any> {
  return this.http.put(`${this.apiUrl}/employes/${id}`, data);
}
// ============================================
// PROFIL CONNECTÉ
// ============================================

// Profil complet de l'utilisateur connecté (AgentDTO)
getMonProfil(userId: number): Observable<any> {
  return this.http.get(`${this.apiUrl}/auth/me?userId=${userId}`);
}

// Changer son mot de passe
changerMotDePasse(data: any): Observable<any> {
  return this.http.put(
    `${this.apiUrl}/auth/changer-mot-de-passe`,
    data,
    { responseType: 'text' }
  );
}

// Récupère l'utilisateur stocké au login (depuis localStorage)
getUtilisateurConnecte(): any {
  const data = localStorage.getItem('utilisateur');
  return data ? JSON.parse(data) : null;
}
// Mot de passe oublié — étape 1 : demander un code
demanderReset(login: string): Observable<any> {
  return this.http.post(
    `${this.apiUrl}/auth/mot-de-passe-oublie`,
    { login },
    { responseType: 'text' }
  );
}

// Mot de passe oublié — étape 2 : valider le code + nouveau mot de passe
reinitialiserMotDePasse(data: any): Observable<any> {
  return this.http.post(
    `${this.apiUrl}/auth/reinitialiser-mot-de-passe`,
    data,
    { responseType: 'text' }
  );
}
// ============================================
// DEMANDES DE CONGÉ
// ============================================

getTypesConge(): Observable<any[]> {
  return this.http.get<any[]>(`${this.apiUrl}/types-conge`);
}

getJoursFeries(): Observable<any[]> {
  return this.http.get<any[]>(`${this.apiUrl}/jours-feries`);
}

creerDemandeConge(data: any): Observable<any> {
  return this.http.post(`${this.apiUrl}/demandes-conge`, data);
}

uploaderJustificatif(idDemande: number, fichier: File): Observable<any> {
  const formData = new FormData();
  formData.append('fichier', fichier);
  return this.http.post(`${this.apiUrl}/demandes-conge/${idDemande}/justificatif`, formData, { responseType: 'text' });
}

}