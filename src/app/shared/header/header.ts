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

  titrePage: string = '';
  menuProfilOuvert: boolean = false;
  utilisateurConnecte: any = null;

  private titres: { [key: string]: string } = {
    '/accueil': 'Accueil',
    '/tableau-de-bord': 'Tableau de bord',
    '/employes': 'Employés',
    '/validation': 'Validation',
    '/regularisation': 'Régularisation',
    '/gestion_absences/nouvelle-demande': 'Nouvelle demande de congé',
    '/historique': 'Historique',
    '/archive': 'Archive',
    '/parametrages/types-conges': 'Types de congés',
    '/parametrages/jours-feries': 'Jours fériés',
    '/mon-profil': 'Mon profil',
  };

  constructor(private router: Router) {}

  ngOnInit() {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.titrePage = this.titres[event.urlAfterRedirects] || 'SGA';
      // Fermer le menu à chaque changement de page
      this.menuProfilOuvert = false;
    });
    this.titrePage = this.titres[this.router.url] || 'SGA';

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