import { Component } from '@angular/core';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-accueil',
  imports: [ButtonModule],
  templateUrl: './accueil.html',
  styleUrl: './accueil.scss',
})
export class Accueil {
  // À vous d'ajo ongletActif: string = 'solde';

  ongletActif: string = 'solde';

  changerOnglet(onglet: string) {
    this.ongletActif = onglet;
  }
}