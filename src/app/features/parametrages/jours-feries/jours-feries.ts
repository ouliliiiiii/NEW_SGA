import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DatePickerModule } from 'primeng/datepicker';

@Component({
  selector: 'app-jours-feries',
  imports: [CommonModule, FormsModule, DatePickerModule],
  templateUrl: './jours-feries.html',
  styleUrl: './jours-feries.scss',
})
export class JoursFeries {

  ongletActif: string = 'calendrier';

  anneeActuelle: number = 2026;
  dateSelectionnee: Date | null = null;

  joursFeriesFixes: { nom: string, jour: number, mois: number }[] = [
    { nom: 'Jour de l\'an', jour: 1, mois: 1 },
    { nom: 'Fête du Travail', jour: 1, mois: 5 },
    { nom: 'Indépendance', jour: 4, mois: 4 },
    { nom: 'Pâques', jour: 21, mois: 4 },
    { nom: 'Ascension', jour: 29, mois: 5 },
    { nom: 'Assomption', jour: 15, mois: 8 },
    { nom: 'Toussaint', jour: 1, mois: 11 },
    { nom: 'Noël', jour: 25, mois: 12 }
  ];

  joursFeriesMobiles: { nom: string, date: Date }[] = [
    { nom: 'Korité', date: new Date(2026, 2, 20) },
    { nom: 'Tabaski', date: new Date(2026, 4, 28) },
    { nom: 'Maouloud', date: new Date(2026, 6, 25) }
  ];

  changerOnglet(onglet: string) {
    this.ongletActif = onglet;
  }

  getDateFerie(jour: number, mois: number): Date {
    return new Date(this.anneeActuelle, mois - 1, jour);
  }

  changerAnnee(delta: number) {
    this.anneeActuelle += delta;
  }

  estJourFerieDate(dateObj: any): boolean {
    const jour = dateObj.day;
    const mois = dateObj.month + 1;
    const annee = dateObj.year;

    const estFixe = this.joursFeriesFixes.some(jf =>
      jf.jour === jour && jf.mois === mois
    );

    const estMobile = this.joursFeriesMobiles.some(jf =>
      jf.date.getDate() === jour &&
      jf.date.getMonth() === dateObj.month &&
      jf.date.getFullYear() === annee
    );

    return estFixe || estMobile;
  }

}