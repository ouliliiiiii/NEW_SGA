import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { Auth } from '../../../core/services/auth';
import { Droits } from '../../../core/services/droits';

@Component({
  selector: 'app-jours-feries',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePickerModule, DialogModule, ButtonModule, SelectModule, ToastModule],
  providers: [MessageService],
  templateUrl: './jours-feries.html',
  styleUrl: './jours-feries.scss',
})
export class JoursFeries implements OnInit {

  ongletActif: string = 'calendrier';
  anneeActuelle: number = new Date().getFullYear();
  dateSelectionnee: Date | null = null;

  // Données chargées depuis la base
  joursFeries: any[] = [];          // tous les jours fériés actifs (bruts)
  chargement = false;

  // === MODALE AJOUT / MODIFICATION ===
  modaleVisible = false;
  enModification = false;
  jourEnCours: any = this.nouveauJour();

  typesJour = [
    { label: 'Fixe (même date chaque année)', value: 'FIXE' },
    { label: 'Mobile (date variable)', value: 'MOBILE' }
  ];

  constructor(
    private authService: Auth,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef,
    public droits: Droits
  ) {}

  ngOnInit() {
    this.chargerJoursFeries();
  }

  chargerJoursFeries() {
    this.chargement = true;
    this.authService.getJoursFeries().subscribe({
      next: (data) => {
        this.joursFeries = data || [];
        this.chargement = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.chargement = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Impossible de charger les jours fériés', life: 4000 });
      }
    });
  }

  // === LISTES FILTRÉES (pour l'onglet Liste) ===
  get joursFeriesFixes(): any[] {
    return this.joursFeries.filter(jf => jf.type === 'FIXE');
  }
  get joursFeriesMobiles(): any[] {
    return this.joursFeries.filter(jf => jf.type === 'MOBILE');
  }

  changerOnglet(onglet: string) {
    this.ongletActif = onglet;
  }

  changerAnnee(delta: number) {
    this.anneeActuelle += delta;
  }

  // Date d'un jour fixe pour l'année affichée
  getDateFerie(jour: number, mois: number): Date {
    return new Date(this.anneeActuelle, mois - 1, jour);
  }

  // Le calendrier marque-t-il ce jour comme férié ?
  estJourFerieDate(dateObj: any): boolean {
    const jour = dateObj.day;
    const mois = dateObj.month + 1;
    const annee = dateObj.year;

    const estFixe = this.joursFeriesFixes.some(jf =>
      jf.jour === jour && jf.mois === mois
    );

    const estMobile = this.joursFeriesMobiles.some(jf => {
      if (!jf.date) return false;
      const d = new Date(jf.date);
      return d.getDate() === jour && d.getMonth() === dateObj.month && d.getFullYear() === annee;
    });

    return estFixe || estMobile;
  }

  // ============================================================
  // AJOUT / MODIFICATION (admin uniquement)
  // ============================================================
  nouveauJour() {
    return { id: null, nom: '', type: 'FIXE', jour: null, mois: null, date: null };
  }

  ouvrirAjout() {
    if (!this.droits.peutGererParametrages()) return;
    this.enModification = false;
    this.jourEnCours = this.nouveauJour();
    this.modaleVisible = true;
  }

  ouvrirModification(jf: any) {
    if (!this.droits.peutGererParametrages()) return;
    this.enModification = true;
    // Copie pour ne pas modifier la liste avant enregistrement
    this.jourEnCours = {
      id: jf.id,
      nom: jf.nom,
      type: jf.type,
      jour: jf.jour,
      mois: jf.mois,
      date: jf.date ? new Date(jf.date) : null
    };
    this.modaleVisible = true;
  }

  fermerModale() {
    this.modaleVisible = false;
    this.jourEnCours = this.nouveauJour();
  }

  // Prépare le payload envoyé au backend
  private construirePayload(): any {
    const p: any = {
      nom: this.jourEnCours.nom,
      type: this.jourEnCours.type
    };
    if (this.jourEnCours.type === 'FIXE') {
      p.jour = this.jourEnCours.jour;
      p.mois = this.jourEnCours.mois;
    } else {
      // MOBILE : on envoie la date au format AAAA-MM-JJ
      const d: Date = this.jourEnCours.date;
      if (d) {
        const mois = String(d.getMonth() + 1).padStart(2, '0');
        const jour = String(d.getDate()).padStart(2, '0');
        p.date = `${d.getFullYear()}-${mois}-${jour}`;
      }
    }
    return p;
  }

  enregistrer() {
    // Validation minimale côté frontend
    if (!this.jourEnCours.nom || !this.jourEnCours.nom.trim()) {
      this.messageService.add({ severity: 'warn', summary: 'Champ requis', detail: 'Le nom est obligatoire', life: 3500 });
      return;
    }
    if (this.jourEnCours.type === 'FIXE' && (!this.jourEnCours.jour || !this.jourEnCours.mois)) {
      this.messageService.add({ severity: 'warn', summary: 'Champs requis', detail: 'Indiquez le jour et le mois', life: 3500 });
      return;
    }
    if (this.jourEnCours.type === 'MOBILE' && !this.jourEnCours.date) {
      this.messageService.add({ severity: 'warn', summary: 'Champ requis', detail: 'Indiquez la date', life: 3500 });
      return;
    }

    const payload = this.construirePayload();

    if (this.enModification) {
      this.authService.modifierJourFerie(this.jourEnCours.id, payload).subscribe({
        next: () => {
          this.messageService.add({ severity: 'success', summary: 'Modifié', detail: 'Jour férié mis à jour', life: 3000 });
          this.fermerModale();
          this.chargerJoursFeries();
        },
        error: (err) => {
          this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec de la modification', life: 4000 });
        }
      });
    } else {
      this.authService.creerJourFerie(payload).subscribe({
        next: () => {
          this.messageService.add({ severity: 'success', summary: 'Ajouté', detail: 'Jour férié créé', life: 3000 });
          this.fermerModale();
          this.chargerJoursFeries();
        },
        error: (err) => {
          this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec de l\'ajout', life: 4000 });
        }
      });
    }
  }

  // ============================================================
  // ARCHIVAGE (admin uniquement)
  // ============================================================
  archiver(jf: any) {
    if (!this.droits.peutGererParametrages()) return;
    const ok = confirm(`Archiver le jour férié « ${jf.nom} » ?`);
    if (!ok) return;

    this.authService.archiverJourFerie(jf.id).subscribe({
      next: () => {
        this.messageService.add({ severity: 'info', summary: 'Archivé', detail: 'Jour férié archivé', life: 3000 });
        this.chargerJoursFeries();
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec de l\'archivage', life: 4000 });
      }
    });
  }

  libelleMois(mois: number): string {
    const noms = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
    return (mois >= 1 && mois <= 12) ? noms[mois - 1] : '';
  }
}