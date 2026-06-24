import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Auth } from '../../../core/services/auth';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Component({
  selector: 'app-detail-employe',
  standalone: true,
  imports: [CommonModule, RouterModule, ButtonModule, TagModule],
  templateUrl: './detail-employe.html',
  styleUrl: './detail-employe.scss'
})
export class DetailEmploye implements OnInit {

  employe: any = null;
  enfants: any[] = [];
  solde: any = null;
  chargement: boolean = true;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: Auth,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.chargerTout(id);
  }

  chargerTout(id: number) {
  this.authService.getEmploye(id).pipe(catchError(() => of(null))).subscribe({
    next: (employe) => {
      this.employe = employe;
      this.enfants = employe?.enfants || [];
      this.solde   = employe?.solde || null;
      this.chargement = false;
      this.cdr.detectChanges();
    },
    error: () => {
      this.chargement = false;
      this.cdr.detectChanges();
    }
  });
}

  calculerAge(dateNaissance: string): number {
    const naissance = new Date(dateNaissance);
    const aujourd_hui = new Date();
    let age = aujourd_hui.getFullYear() - naissance.getFullYear();
    const mois = aujourd_hui.getMonth() - naissance.getMonth();
    if (mois < 0 || (mois === 0 && aujourd_hui.getDate() < naissance.getDate())) {
      age--;
    }
    return age;
  }

  retourListe() {
    this.router.navigate(['/employes']);
  }

 modifierEmploye() {
  this.router.navigate(['/employes'], { queryParams: { modifier: this.employe.id } });
}
}