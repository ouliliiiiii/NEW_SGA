import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Directions } from '../directions/directions';
import { Unites } from '../unites/unites';

@Component({
  selector: 'app-structure',
  standalone: true,
  imports: [CommonModule, Directions, Unites],
  templateUrl: './structure.html',
  styleUrl: './structure.scss'
})
export class Structure {
  ongletPrincipal: 'directions' | 'unites' = 'directions';
}