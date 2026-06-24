import { Component } from '@angular/core';
import { RouterLink  } from '@angular/router';
@Component({
  selector: 'app-sidebar',
  imports: [RouterLink],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})
export class Sidebar {
  menuAbsencesOuvert: boolean = false;
  menuParametragesOuvert: boolean = false;

  toggleAbsences() {
    this.menuAbsencesOuvert = !this.menuAbsencesOuvert;
  }

  toggleParametrages() {
    this.menuParametragesOuvert = !this.menuParametragesOuvert;
  }
}