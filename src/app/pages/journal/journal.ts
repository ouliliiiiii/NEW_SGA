import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { ButtonModule } from 'primeng/button';
import { Auth } from '../../core/services/auth';
@Component({
  selector: 'app-journal',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, SelectModule, DatePickerModule, ButtonModule],
  templateUrl: './journal.html',
  styleUrl: './journal.scss'
})
export class Journal implements OnInit {

  private auth = inject(Auth);
  private cdr = inject(ChangeDetectorRef);

  // Stats (cartes)
  stats: any = { connexionsAujourdhui: 0, actionsAujourdhui: 0, actionsSemaine: 0, total: 0 };

  // Données du tableau
  lignes: any[] = [];
  chargement = false;

  // Filtres
  utilisateurs: any[] = [];
  actions: { label: string; value: string }[] = [];
  filtreUtilisateur: number | null = null;
  filtreAction: string | null = null;
  filtreDebut: Date | null = null;
  filtreFin: Date | null = null;

  ngOnInit(): void {
    this.chargerStats();
    this.chargerActions();
    this.chargerUtilisateurs();
    this.charger();
  }

  chargerStats(): void {
    this.auth.getJournalStats().subscribe({
      next: (s) => { this.stats = s; this.cdr.detectChanges(); },
      error: (e) => console.error('Erreur stats journal', e)
    });
  }

  chargerActions(): void {
    this.auth.getJournalActions().subscribe({
      next: (codes) => {
        this.actions = codes.map(c => ({ label: this.libelleAction(c), value: c }));
      },
      error: (e) => console.error('Erreur actions journal', e)
    });
  }

  chargerUtilisateurs(): void {
    this.auth.getUtilisateursRoles().subscribe({
      next: (us) => this.utilisateurs = us,
      error: (e) => console.error('Erreur utilisateurs', e)
    });
  }

 charger(): void {
    this.chargement = true;
    const filtres: any = {};
    if (this.filtreUtilisateur) filtres.idUtilisateur = this.filtreUtilisateur;
    if (this.filtreAction) filtres.action = this.filtreAction;
    if (this.filtreDebut) filtres.debut = this.formatDate(this.filtreDebut);
    if (this.filtreFin) filtres.fin = this.formatDate(this.filtreFin);

    this.auth.getJournal(filtres).subscribe({
      next: (data) => { this.lignes = data; this.chargement = false; this.cdr.detectChanges(); },
      error: (e) => { console.error('Erreur journal', e); this.chargement = false; this.cdr.detectChanges(); }
    });
  }

  reinitialiser(): void {
    this.filtreUtilisateur = null;
    this.filtreAction = null;
    this.filtreDebut = null;
    this.filtreFin = null;
    this.charger();
  }

  // yyyy-MM-dd (ce que le backend attend)
  private formatDate(d: Date): string {
    const an = d.getFullYear();
    const mois = String(d.getMonth() + 1).padStart(2, '0');
    const jour = String(d.getDate()).padStart(2, '0');
    return `${an}-${mois}-${jour}`;
  }

  // Libellés lisibles pour l'affichage (badge + filtre)
  libelleAction(code: string): string {
    const map: any = {
      'CONNEXION': 'Connexion',
      'CREATION_EMPLOYE': 'Création employé',
      'MODIFICATION_EMPLOYE': 'Modification employé',
      'CREATION_DEMANDE': 'Création demande',
      'VALIDATION_ETAPE': 'Validation étape',
      'VALIDATION_DEMANDE': 'Validation finale',
      'REFUS_DEMANDE': 'Refus demande',
      'ATTRIBUTION_ROLE': 'Rôle admin'
    };
    return map[code] || code;
  }

  // Couleur du badge par famille d'action
  classeAction(code: string): string {
    if (code === 'CONNEXION') return 'badge-bleu';
    if (code === 'REFUS_DEMANDE') return 'badge-rouge';
    if (code.startsWith('VALIDATION')) return 'badge-vert';
    if (code === 'CREATION_EMPLOYE' || code === 'CREATION_DEMANDE') return 'badge-violet';
    if (code === 'ATTRIBUTION_ROLE') return 'badge-orange';
    return 'badge-gris';
  }
}