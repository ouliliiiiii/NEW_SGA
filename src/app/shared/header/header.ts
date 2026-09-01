import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { Router, NavigationEnd, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { filter } from 'rxjs/operators';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { Auth } from '../../core/services/auth';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule, ButtonModule, TooltipModule],
  templateUrl: './header.html',
  styleUrl: './header.scss'
})
export class Header implements OnInit, OnDestroy {

  menuProfilOuvert: boolean = false;
  utilisateurConnecte: any = null;

  // === NOTIFICATIONS ===
  notifications: any[] = [];
  nbNonLues: number = 0;
  panneauNotifOuvert: boolean = false;
  private intervalNotif: any = null;

  private pages: { [key: string]: { titre: string; sousTitre?: string; icone?: string } } = {
    '/accueil':                          { titre: 'Accueil', sousTitre: 'Votre espace personnel', icone: 'pi pi-home' },
    '/dashboard':                  { titre: 'Tableau de bord', icone: 'pi pi-chart-bar' },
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
    '/gestion_absences/mes-demandes': { titre: 'Mes demandes', sousTitre: 'Suivi de vos congés', icone: 'pi pi-file' },
  };

  private urlCourante: string = '';

  constructor(private router: Router, private authService: Auth) {}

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
    this.urlCourante = this.router.url;

    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.urlCourante = event.urlAfterRedirects;
      this.menuProfilOuvert = false;
      this.panneauNotifOuvert = false;
    });

    const userStr = localStorage.getItem('utilisateur');
    if (userStr) {
      this.utilisateurConnecte = JSON.parse(userStr);
    }

    // Charger le compteur au démarrage puis toutes les 30 secondes
    this.rafraichirCompteur();
    this.intervalNotif = setInterval(() => this.rafraichirCompteur(), 30000);
  }

  ngOnDestroy() {
    if (this.intervalNotif) {
      clearInterval(this.intervalNotif);
    }
  }

  // === NOTIFICATIONS ===
  rafraichirCompteur() {
    if (!this.utilisateurConnecte?.id) return;
    this.authService.compterNotificationsNonLues(this.utilisateurConnecte.id).subscribe({
      next: (n) => this.nbNonLues = n,
      error: () => {}
    });
  }

 togglePanneauNotif() {
    this.panneauNotifOuvert = !this.panneauNotifOuvert;
    if (this.panneauNotifOuvert) {
      this.chargerNotifications();
      // Marquer toutes les notifications comme lues à l'ouverture
      if (this.nbNonLues > 0 && this.utilisateurConnecte?.id) {
        this.authService.marquerToutesNotificationsLues(this.utilisateurConnecte.id).subscribe({
          next: () => {
            this.nbNonLues = 0;
          }
        });
      }
    }
  }

  chargerNotifications() {
    if (!this.utilisateurConnecte?.id) return;
    this.authService.getNotifications(this.utilisateurConnecte.id).subscribe({
      next: (data) => this.notifications = data,
      error: () => {}
    });
  }

  cliquerNotification(n: any) {
    if (!n.lu) {
      this.authService.marquerNotificationLue(n.id).subscribe({
        next: () => {
          n.lu = true;
          this.rafraichirCompteur();
        }
      });
    }
    // Rediriger vers la validation ou les demandes selon le type
    if (n.type === 'DEMANDE_A_VALIDER') {
      this.router.navigate(['/validation']);
    } else {
      this.router.navigate(['/gestion_absences/mes-demandes']);
    }
    this.panneauNotifOuvert = false;
  }

  toutMarquerLu() {
    if (!this.utilisateurConnecte?.id) return;
    this.authService.marquerToutesNotificationsLues(this.utilisateurConnecte.id).subscribe({
      next: () => {
        this.notifications.forEach(n => n.lu = true);
        this.nbNonLues = 0;
      }
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (!target.closest('.profil-menu-container')) {
      this.menuProfilOuvert = false;
    }
    if (!target.closest('.notif-container')) {
      this.panneauNotifOuvert = false;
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