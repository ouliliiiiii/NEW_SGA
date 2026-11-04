import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../core/services/auth';
import { Droits } from '../../core/services/droits';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { InputNumberModule } from 'primeng/inputnumber';
import { ToastModule } from 'primeng/toast';
import { DatePickerModule } from 'primeng/datepicker';
import { ViewChild, ElementRef } from '@angular/core';

@Component({
  selector: 'app-regularisation',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, TableModule, DialogModule, SelectModule, InputNumberModule, ToastModule,
    DatePickerModule,
  ],
  providers: [MessageService],
  templateUrl: './regularisation.html',
  styleUrl: './regularisation.scss'
})
export class Regularisation implements OnInit {
  // Onglets
  ongletActif: 'REGUL' | 'HISTO' = 'REGUL';

  // Historique
  historique: any[] = [];
  rechercheHisto: string = '';

  // Import régularisations
  @ViewChild('fichierRegul') fichierRegul!: ElementRef;
  resultatImport: any = null;
  resultatImportVisible: boolean = false;
  agents: any[] = [];
  tousLesAgents: any[] = [];
  chargement = false;
  recalculGlobalEnCours = false;

  dateDebut: Date | null = null;
dateFin: Date | null = null;
momentDebut: string = 'JOURNEE';
momentFin: string = 'JOURNEE';

// Mêmes options que nouvelle-demande
moments = [
  { label: 'Journée complète', value: 'JOURNEE' },
  { label: 'Matin', value: 'MATIN' },
  { label: 'Après-midi', value: 'APRES_MIDI' }
];

  // Filtres
  recherche = '';
  filtreDirection: any = null;
  filtreDivision: any = null;
  filtreReliquat: any = null;      // B : reliquat (EPUISE / DISPO)
  filtreAnciennete: any = null;    // C : ancienneté (PLUS3 / MOINS3)

  directions: any[] = [];
  unites: any[] = [];

  // Options du filtre Reliquat
  optionsReliquat = [
    { label: 'Reliquat épuisé (≤ 0)',   value: 'EPUISE' },
    { label: 'Reliquat disponible (> 0)', value: 'DISPO' }
  ];

  // Options du filtre Ancienneté
  optionsAnciennete = [
    { label: '3 ans et plus',   value: 'PLUS3' },
    { label: 'Moins de 3 ans',  value: 'MOINS3' }
  ];

  // Modale d'ajustement
  afficherModale = false;
  agentEnAjustement: any = null;
  enregistrement = false;
   ajustement: any = {
    nbJourPrisDeductible: 0,
    nbJourSansSolde: 0
  };

  constructor(
    private authService: Auth,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef,
    public droits: Droits
  ) {}

  ngOnInit() {
    this.chargerReferentiels();
    this.chargerSoldes();
  }

  chargerReferentiels() {
    this.authService.getDirections().subscribe(d => { this.directions = d; this.cdr.detectChanges(); });
    this.authService.getUnites().subscribe(d => { this.unites = d; this.cdr.detectChanges(); });
  }

  chargerSoldes() {
    this.chargement = true;
    this.authService.getSoldesRegularisation().subscribe({
      next: (d) => {
        // On ne régularise que les agents ACTIFS
        const actifs = (d || []).filter((a: any) => a.statut === 'ACTIF');
        this.tousLesAgents = actifs;
        this.agents = actifs;
        this.chargement = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.chargement = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Impossible de charger les soldes', life: 4000 });
      }
    });
  }

  // Ancienneté en années à partir de la date de prise de service
  // ⚠️ adapte 'dateEmbauche' au vrai nom du champ renvoyé par l'API si besoin
  private anneesAnciennete(agent: any): number | null {
    const d = agent?.dateEmbauche;
    if (!d) return null;
    const debut = new Date(d);
    const maintenant = new Date();
    let annees = maintenant.getFullYear() - debut.getFullYear();
    const m = maintenant.getMonth() - debut.getMonth();
    if (m < 0 || (m === 0 && maintenant.getDate() < debut.getDate())) annees--;
    return annees;
  }

  // ===== FILTRAGE =====
  get agentsFiltres(): any[] {
    let liste = this.tousLesAgents;
    if (this.recherche && this.recherche.trim() !== '') {
      const q = this.recherche.toLowerCase().trim();
      liste = liste.filter(e =>
        (e.nom && e.nom.toLowerCase().includes(q)) ||
        (e.prenom && e.prenom.toLowerCase().includes(q)) ||
        (e.matricule && e.matricule.toLowerCase().includes(q))
      );
    }
    if (this.filtreDirection != null) liste = liste.filter(e => e.idDirection === this.filtreDirection);
    if (this.filtreDivision != null) liste = liste.filter(e => e.idUniteo === this.filtreDivision);

    // B : filtre Reliquat
    if (this.filtreReliquat != null) {
      liste = liste.filter(e => {
        const r = e.nbCongesReliquat ?? 0;
        return this.filtreReliquat === 'EPUISE' ? r <= 0 : r > 0;
      });
    }

    // C : filtre Ancienneté
    if (this.filtreAnciennete != null) {
      liste = liste.filter(e => {
        const a = this.anneesAnciennete(e);
        if (a == null) return false;
        return this.filtreAnciennete === 'PLUS3' ? a >= 3 : a < 3;
      });
    }

    return liste;
  }

  get nombreAgents(): number { return this.agentsFiltres.length; }

  reinitialiserFiltres() {
    this.recherche = '';
    this.filtreDirection = null;
    this.filtreDivision = null;
    this.filtreReliquat = null;
    this.filtreAnciennete = null;
  }

  // ===== RECALCUL =====
  recalculerTout() {
    if (!confirm('Recalculer les soldes de TOUS les agents ? Les ajustements manuels seront écrasés par le calcul automatique.')) return;
    this.recalculGlobalEnCours = true;
    this.authService.recalculerTousLesSoldes().subscribe({
      next: () => {
        this.recalculGlobalEnCours = false;
        this.messageService.add({ severity: 'success', summary: 'Recalcul terminé', detail: 'Tous les soldes ont été recalculés', life: 4000 });
        this.chargerSoldes();
      },
      error: (err) => {
        this.recalculGlobalEnCours = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec du recalcul', life: 5000 });
      }
    });
  }

  recalculerAgent(agent: any) {
    if (!confirm('Recalculer le solde de ' + agent.prenom + ' ' + agent.nom + ' ?')) return;
    this.authService.recalculerSoldeAgent(agent.idAgent).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Recalculé', detail: 'Solde recalculé', life: 3000 });
        this.chargerSoldes();
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec', life: 5000 });
      }
    });
  }

  // ===== AJUSTEMENT =====
  ouvrirAjustement(agent: any) {
    this.agentEnAjustement = agent;
    this.ajustement = {
      nbJourPrisDeductible: agent.nbJourPrisDeductible ?? 0,
      nbJourSansSolde: agent.nbJourSansSolde ?? 0
    };
    this.afficherModale = true;
  }

  fermerModale() {
    this.afficherModale = false;
    this.agentEnAjustement = null;
  }


  enregistrerAjustement() {
    if (!this.agentEnAjustement) return;

    // Validation : dates obligatoires
    if (!this.dateDebut || !this.dateFin) {
      this.messageService.add({ severity: 'warn', summary: 'Dates manquantes', detail: 'Veuillez saisir la date de début et de fin.', life: 4000 });
      return;
    }

    // On injecte la période dans l'objet envoyé au backend
    this.ajustement.dateDebut = this.dateDebut;
    this.ajustement.dateFin = this.dateFin;
    this.ajustement.momentDebut = this.momentDebut;
    this.ajustement.momentFin = this.momentFin;

    this.enregistrement = true;
    this.authService.ajusterSolde(this.agentEnAjustement.idAgent, this.ajustement).subscribe({
      next: () => {
        this.enregistrement = false;
        this.messageService.add({ severity: 'success', summary: 'Ajusté', detail: 'Solde ajusté avec succès', life: 3000 });
        this.fermerModale();
        this.chargerSoldes();
      },
      error: (err) => {
        this.enregistrement = false;
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: err.error || 'Échec de l\'ajustement', life: 5000 });
      }
    });
  }

  calculerJoursPris() {
    if (!this.dateDebut || !this.dateFin) { this.ajustement.nbJourPrisDeductible = 0; return; }
    const debut = new Date(this.dateDebut);
    const fin = new Date(this.dateFin);
    if (fin < debut) { this.ajustement.nbJourPrisDeductible = 0; return; }

    let compteur = 0;
    const jour = new Date(debut);
    while (jour <= fin) {
      const d = jour.getDay(); // 0 = dimanche, 6 = samedi
      if (d !== 0 && d !== 6) compteur++;
      jour.setDate(jour.getDate() + 1);
    }
    if (compteur > 0) {
      if (debut.getTime() === fin.getTime()) {
        if (this.momentDebut !== 'JOURNEE' || this.momentFin !== 'JOURNEE') compteur = 0.5;
      } else {
        if (this.momentDebut === 'APRES_MIDI') compteur -= 0.5;
        if (this.momentFin === 'MATIN') compteur -= 0.5;
      }
    }
    this.ajustement.nbJourPrisDeductible = compteur;
  }

    // ===== HISTORIQUE =====
  ouvrirHistorique() {
    this.ongletActif = 'HISTO';
    this.chargerHistorique();
  }

  chargerHistorique() {
    this.authService.getHistoriqueRegularisations().subscribe({
      next: (data: any[]) => {
        this.historique = data || [];
        this.cdr.detectChanges();
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Erreur',
          detail: 'Impossible de charger l\'historique', life: 4000 });
      }
    });
  }

  get historiqueFiltre(): any[] {
    if (!this.rechercheHisto || !this.rechercheHisto.trim()) return this.historique;
    const q = this.rechercheHisto.toLowerCase().trim();
    return this.historique.filter(r => {
      const cible = `${r.prenom || ''} ${r.nom || ''} ${r.matricule || ''}`.toLowerCase();
      return cible.includes(q);
    });
  }

  // ===== IMPORT RÉGULARISATIONS =====
  declencherImportRegul() {
    this.fichierRegul.nativeElement.click();
  }

  onImportRegulFichier(event: any) {
    const fichier = event.target.files?.[0];
    if (!fichier) return;

    const nom = fichier.name.toLowerCase();
    if (!nom.endsWith('.xlsx') && !nom.endsWith('.xls')) {
      this.messageService.add({ severity: 'error', summary: 'Format non autorisé',
        detail: 'Seuls les fichiers Excel (.xlsx) sont autorisés.', life: 5000 });
      event.target.value = '';
      return;
    }

    this.authService.importerRegularisations(fichier).subscribe({
      next: (res: any) => {
        this.resultatImport = res;
        this.resultatImportVisible = true;
        // Recharger les soldes si des régularisations ont été créées
        if (res.crees > 0) {
          this.chargerSoldes();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Échec de l\'import',
          detail: (err.error && typeof err.error === 'string') ? err.error : 'Import impossible', life: 6000 });
      }
    });
    event.target.value = '';
  }


}