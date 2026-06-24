import { Component } from '@angular/core';

@Component({
  selector: 'app-types-conges',
  imports: [],
  templateUrl: './types-conges.html',
  styleUrl: './types-conges.scss',
})
export class TypesConges {

  typesSansSolde: string[] = [
    'Congé sans solde'
  ];

  typesDeductibles: string[] = [
    'Congé annuel',
    'Congé maladie',
    'Formation'
  ];

  typesNonDeductibles: { nom: string, duree: number }[] = [
    { nom: 'Mariage', duree: 3 },
    { nom: 'Baptême', duree: 2 },
    { nom: 'Décès conjoint', duree: 5 },
    { nom: 'Décès parent', duree: 3 },
    { nom: 'Naissance', duree: 3 },
    { nom: 'Maladie enfant', duree: 2 }
  ];

}