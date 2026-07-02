import { Component, OnInit, HostListener } from '@angular/core';
import { Router, NavigationEnd, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { filter } from 'rxjs/operators';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule, ButtonModule, TooltipModule],
  templateUrl: './header.html',
  styleUrl: './header.scss'
})
export class Header implements OnInit {

  menuProfilOuvert: boolean = false;
  utilisateurConnecte: any = null;

  private pages: { [key: string]: { titre: string; sousTitre?: string; icone?: string } } = {
    '/accueil':                          { titre: 'Accueil', sousTitre: 'Votre espace personnel', icone: 'pi pi-home' },
    '/tableau-de-bord':                  { titre: 'Tableau de bord', icone: 'pi pi-chart-bar' },
    '/employes':                         { titre: 'Employés', sousTitre: 'Gestion du personnel', icone: 'pi pi-users' },
    '/validation':                       { titre: 'Validation', sousTitre: 'Demandes à traiter', icone: 'pi pi-check-circle' },
    '/regularisation':                   { titre: 'Régularisation', icone: 'pi pi-refresh' },
    '/gestion_absences/nouvelle-demande':{ titre: 'Nouvelle demande de congé', sousTitre: 'Renseignez les informations de la demande ', icone: 'pi pi-calendar-plus' },
    '/historique':                       { titre: 'Historique', icone: 'pi pi-history' },
    '/archive':                          { titre: 'Archive', icone: 'pi pi-inbox' },
    '/parametrages/types-conges':        { titre: 'Types de congés', sousTitre: 'Gérez les catégories et types de congés disponibles dans l\'application', icone: 'pi pi-tags' },
    '/parametrages/jours-feries':        { titre: 'Jours fériés', sousTitre: 'Gérez les jours fériés fixes et mobiles de l\'application', icone: 'pi pi-calendar' },
    '/parametrages/structure':           { titre: 'Structure organisationnelle',  sousTitre: 'Gérez les directions, divisions et services régionaux', icone: 'pi pi-sitemap' },
    '/profil':                           { titre: 'Mon profil', icone: 'pi pi-user' },
  };

  // URL courante (mise à jour à chaque navigation)
  private urlCourante: string = '';

  constructor(private router: Router) {}

  get titreActuel(): string {
    return this.pages[this.urlCourante]?.titre || 'SGA';
  }

  get sousTitreActuel(): string {
    return this.pages[this.urlCourante]?.sousTitre || '';
  }

  get iconeActuelle(): string {
    return this.pages[this.urlCourante]?.icone || '';
  }

  ngOnInit() {
    // Initialiser avec l'URL actuelle
    this.urlCourante = this.router.url;

    // Mettre à jour à chaque changement de page
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.urlCourante = event.urlAfterRedirects;
      this.menuProfilOuvert = false;
    });

    // Récupérer l'utilisateur connecté depuis localStorage
    const userStr = localStorage.getItem('utilisateur');
    if (userStr) {
      this.utilisateurConnecte = JSON.parse(userStr);
    }
  }

  // Fermer le menu si on clique ailleurs
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (!target.closest('.profil-menu-container')) {
      this.menuProfilOuvert = false;
    }
  }

  toggleMenuProfil() {
    this.menuProfilOuvert = !this.menuProfilOuvert;
  }

  allerVersMonProfil() {
    this.menuProfilOuvert = false;
    this.router.navigate(['/profil']);
  }

  deconnecter() {
    localStorage.clear();
    sessionStorage.clear();
    this.router.navigate(['/login']);
  }
}