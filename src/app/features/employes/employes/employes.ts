import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Auth } from '../../../core/services/auth';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { DialogModule } from 'primeng/dialog';
import { TableModule } from 'primeng/table';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { TooltipModule } from 'primeng/tooltip';
import { ToastModule } from 'primeng/toast';
import { TabsModule } from 'primeng/tabs';
import { Droits } from '../../../core/services/droits';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-employes',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, FormsModule,
    ButtonModule, InputTextModule, InputNumberModule, DialogModule,
    TableModule, SelectModule, DatePickerModule,
    TooltipModule, ToastModule, TabsModule,FormsModule 
  ],
  providers: [MessageService],
  templateUrl: './employes.html',
  styleUrl: './employes.scss'
})
export class Employes implements OnInit {
  unitesFiltrees: any[] = [];
  
  dateMaxNaissance = new Date(new Date().setFullYear(new Date().getFullYear() - 18));
  // Le lieu de travail choisi est-il régional ?
  estRegional = false;

  get servicesRegionaux(): any[] {
    return this.unites.filter(u => u.type === 'SERVICE_REGIONAL');
  }

  afficherModale = false;
  chargement = false;
  employes: any[] = [];
  tousLesEmployes: any[] = [];
  today = new Date();
  employeEnModification: any = null;

  soldeLectureSeule: any = {};

  lieuxTravail: any[] = [];
  directions: any[] = [];
  unites: any[] = [];
  fonctions: any[] = [];
  categoriesSocioPro: any[] = [];
  profils: any[] = [];
  agents: any[] = [];
    postesDivision: any[] = [];

  recherche = '';
  filtreDivision: any = null;
  filtreDirection: any = null;
  filtreStatut: any = null;
  filtreProfil: any = null;
    filtreSexe: any = null;
  optionsSexe = [
    { label: 'Masculin', value: 'M' },
    { label: 'Féminin',  value: 'F' }
  ];
  // Onglet actif : 'actifs' | 'inactifs'
  ongletStatut: 'actifs' | 'inactifs' = 'actifs';
    filtreLieu: any = null;
  optionsLieu = [
    { label: 'Siège',  value: 'SIEGE' },
    { label: 'Région', value: 'REGIONAL' }
  ];

  // Sélection multiple
  employesSelectionnes: any[] = [];
  resultatImportVisible = false;
  resultatImport: any = null;
  importEnCours = false;

  sexes = [
    { label: 'Masculin', value: 'M' },
    { label: 'Feminin', value: 'F' }
  ];

   statutsAgent = [
    { label: 'Actif',   value: 'ACTIF' },
    { label: 'Inactif', value: 'INACTIF' }
  ];
   // === MAPPING D'IMPORT ===
  fichierImport: File | null = null;      // le fichier choisi
  colonnesFichier: string[] = [];         // les colonnes lues dans le fichier
  mappingVisible = false;                 // affichage du popup de mapping
  mapping: { [champ: string]: string } = {};  // champ système -> nom de colonne du fichier
    // Variables qui pilotent l'affichage des champs selon le profil
  afficherDirection = true;    // afficher le champ Direction ?
  afficherDivision = false;    // afficher le champ Division ?
  afficherLieu = true;         // afficher le champ Lieu de travail ?
  directionFigee = false;      // la direction est-elle verrouillée (cas DAF) ?

  // Les champs du système (5 essentiels + optionnels)
  champsImport = [
    { cle: 'matricule',   libelle: 'Matricule',              obligatoire: true },
    { cle: 'nom',         libelle: 'Nom',                    obligatoire: true },
    { cle: 'prenom',      libelle: 'Prénom',                 obligatoire: true },
    { cle: 'email',       libelle: 'Email professionnel',    obligatoire: true },
    { cle: 'profil',      libelle: 'Profil',                 obligatoire: true },
    { cle: 'dateNaissance', libelle: 'Date de naissance',    obligatoire: false },
    { cle: 'sexe',        libelle: 'Sexe',                   obligatoire: false },
    { cle: 'cni',         libelle: 'CNI',                    obligatoire: false },
    { cle: 'dateEmbauche', libelle: 'Date d\'embauche',      obligatoire: false },
    { cle: 'poste',       libelle: 'Poste',                  obligatoire: false },
    { cle: 'direction',   libelle: 'Direction',             obligatoire: false },
    { cle: 'division',    libelle: 'Division',              obligatoire: false },
    { cle: 'fonction',    libelle: 'Fonction',              obligatoire: false },
    { cle: 'categorie',   libelle: 'Catégorie socio-pro',   obligatoire: false },
    { cle: 'statut',      libelle: 'Statut',                obligatoire: false },
    { cle: 'telephone',   libelle: 'Téléphone',             obligatoire: false },
    { cle: 'emailPersonnel', libelle: 'Email personnel',    obligatoire: false },
    { cle: 'adresse1',    libelle: 'Adresse 1',             obligatoire: false },
    { cle: 'adresse2',    libelle: 'Adresse 2',             obligatoire: false },
    { cle: 'ville',       libelle: 'Ville',                 obligatoire: false }
  ];
   

  employeForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private authService: Auth,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private route: ActivatedRoute,
    public droits: Droits
  ) {
    this.employeForm = this.fb.group({
      matricule:          ['', Validators.required],
      nom:                ['', Validators.required],
      prenom:             ['', Validators.required],
      dateNaissance:      [null],
      dateEmbauche:       [null, Validators.required],
      dateFinContrat: [null],
      cni: ['', [Validators.required, Validators.pattern(/^[0-9]{14}$/)]],
      sexe:               [null],
      idLieuTravail:      [null, Validators.required],
      idDirection:        [null],
      idUnite:            [null],
      statut:             ['ACTIF', Validators.required],
      idFonction:         [null],
      idCategorieSocioPro:[null],
      idSuperieur:        [null],
      telephone: ['', [Validators.pattern(/^[0-9]{9}$/)]],
      numeroDePoste: ['', [Validators.pattern(/^[0-9]{9}$/)]],
      idPoste:            [null],
      emailPersonnel:     [''],
      emailProfessionnel: ['', [Validators.required, Validators.email]],
      adresse1:           [''],
      adresse2:           [''],
      ville:              [''],
      idProfil:           [null, Validators.required],
      enfants:            this.fb.array([]),
      solde:              this.fb.group({
        nbCongesAcquis:         [0],
        nbCongesReliquat:       [0],
        nbCongesSupplementaire: [0],
        nbJourSansSolde:        [0]
      })
    });
  }

  ngOnInit() {
    this.chargerReferentiels();
    this.chargerEmployes(() => {
      const idModif = this.route.snapshot.queryParamMap.get('modifier');
      if (idModif) {
        const employe = this.tousLesEmployes.find(e => e.id === Number(idModif));
        if (employe) this.ouvrirModaleModification(employe);
        this.router.navigate([], { queryParams: {} });
      }
    });
  }

  get enfantsArray(): FormArray { return this.employeForm.get('enfants') as FormArray; }
  get soldeGroup(): FormGroup { return this.employeForm.get('solde') as FormGroup; }

  creerLigneEnfant(enfant?: any): FormGroup {
    return this.fb.group({
      id:            [enfant?.id ?? null],
      prenom:        [enfant?.prenom ?? ''],
      dateNaissance: [enfant?.dateNaissance ? new Date(enfant.dateNaissance) : null, Validators.required]
    });
  }

  ajouterLigneEnfant() { this.enfantsArray.push(this.creerLigneEnfant()); }
  supprimerLigneEnfant(i: number) { this.enfantsArray.removeAt(i); }

  chargerReferentiels() {
    this.authService.getLieuxTravail().subscribe(d => { this.lieuxTravail = d; this.cdr.detectChanges(); });
    this.authService.getDirections().subscribe(d => { this.directions = d; this.cdr.detectChanges(); });
    this.authService.getUnites().subscribe(d => { this.unites = d; this.cdr.detectChanges(); });
    this.authService.getFonctions().subscribe(d => { this.fonctions = d; this.cdr.detectChanges(); });
    this.authService.getCategoriesSocioPro().subscribe(d => { this.categoriesSocioPro = d; this.cdr.detectChanges(); });
    this.authService.getProfils().subscribe(d => { this.profils = d; this.cdr.detectChanges(); });
    this.authService.getAgentsReferentiel().subscribe(d => { this.agents = d; this.cdr.detectChanges(); });
  }

     chargerEmployes(apres?: () => void) {
    this.authService.getAgents().subscribe(d => {
      // Trier par date de création décroissante : les plus récents en haut
      const tries = [...d].sort((a: any, b: any) => {
        const dateA = a.dateCreation ? new Date(a.dateCreation).getTime() : 0;
        const dateB = b.dateCreation ? new Date(b.dateCreation).getTime() : 0;
        return dateB - dateA;
      });
      this.tousLesEmployes = tries;
      this.employes = tries;
      this.cdr.detectChanges();
      if (apres) apres();
    });
  }

  get employesFiltres(): any[] {
    let liste = this.tousLesEmployes;

    // Filtre par onglet : actifs vs inactifs
    if (this.ongletStatut === 'actifs') {
      liste = liste.filter(e => e.statut === 'ACTIF');
    } else {
      liste = liste.filter(e => e.statut === 'INACTIF');
    }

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
    if (this.filtreProfil != null) liste = liste.filter(e => e.idProfil === this.filtreProfil);
    if (this.filtreSexe != null) liste = liste.filter(e => e.sexe === this.filtreSexe);
      if (this.filtreLieu != null) liste = liste.filter(e => e.typeLieuTravail === this.filtreLieu);
    return liste;
  }
  // Compteurs pour les onglets
  get nbActifs(): number {
    return this.tousLesEmployes.filter(e => e.statut === 'ACTIF').length;
  }
  get nbInactifs(): number {
    return this.tousLesEmployes.filter(e => e.statut === 'INACTIF').length;
  }
  // Changer d'onglet (réinitialise la sélection)
  changerOnglet(onglet: 'actifs' | 'inactifs') {
    this.ongletStatut = onglet;
    this.employesSelectionnes = [];
  }

  get nombreEmployes(): number { return this.employesFiltres.length; }

  reinitialiserFiltres() {
    this.recherche = '';
    this.filtreDivision = null;
    this.filtreDirection = null;
    this.filtreStatut = null;
  }
  // ===== EXPORT DE LA SÉLECTION =====
  exporterSelection() {
    if (this.employesSelectionnes.length === 0) return;
    const ids = this.employesSelectionnes.map(e => e.id);
    this.authService.exporterEmployesExcel(ids).subscribe({
      next: (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'employes_selection.xlsx';
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Échec de l\'export', life: 4000 })
    });
  }

  // ===== ARCHIVER (suspendre) LA SÉLECTION =====
  archiverSelection() {
    if (this.employesSelectionnes.length === 0) return;

    const total = this.employesSelectionnes.length;
    let traites = 0;
    let erreurs = 0;

    this.employesSelectionnes.forEach(emp => {
      this.authService.changerStatutAgent(emp.id, 'INACTIF').subscribe({
        next: () => {
          traites++;
          if (traites + erreurs === total) this.terminerArchivageGroupe(traites, erreurs);
        },
        error: () => {
          erreurs++;
          if (traites + erreurs === total) this.terminerArchivageGroupe(traites, erreurs);
        }
      });
    });
  }

  private terminerArchivageGroupe(traites: number, erreurs: number) {
    this.messageService.add({
      severity: erreurs === 0 ? 'success' : 'warn',
      summary: 'Archivage groupé',
      detail: `${traites} employé(s) inactif(s)` + (erreurs > 0 ? `, ${erreurs} erreur(s)` : ''),
      life: 4000
    });
    this.employesSelectionnes = [];
    this.chargerEmployes();
  }

  // ===== EXPORT (respecte les filtres) =====
  exporterEmployes() {
    const ids = this.employesFiltres.map(e => e.id);
    this.authService.exporterEmployesExcel(ids).subscribe({
      next: (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'employes.xlsx';
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Échec de l\'export', life: 4000 })
    });
  }

  // ===== IMPORT =====
  declencherImport() {
    const input = document.getElementById('importInput') as HTMLInputElement;
    if (input) input.click();
  }

  onImportFichier(event: any) {
    const fichier = event.target.files?.[0];
    if (!fichier) return;

    // --- Vérification du type de fichier (doit être Excel) ---
    const nom = fichier.name.toLowerCase();
    if (!nom.endsWith('.xlsx') && !nom.endsWith('.xls')) {
      this.messageService.add({
        severity: 'error',
        summary: 'Format non autorisé',
        detail: 'Seuls les fichiers Excel (.xlsx ou .xls) sont autorisés.',
        life: 5000
      });
      event.target.value = '';
      return;
    }

    this.fichierImport = fichier;
    this.importEnCours = true;

    // Lire les colonnes du fichier pour préparer le mapping
    this.authService.lireColonnesImport(fichier).subscribe({
            next: (colonnes: string[]) => {
        this.importEnCours = false;

        if (!colonnes || colonnes.length === 0) {
          this.messageService.add({
            severity: 'error',
            summary: 'Fichier vide',
            detail: 'Le fichier ne contient aucune colonne. Vérifiez qu\'il a bien une ligne d\'en-têtes.',
            life: 6000
          });
          return;
        }

        this.colonnesFichier = colonnes;
        this.initialiserMapping();       // ← prépare directement le mapping (plus de choix de type)
        this.mappingVisible = true;      // ouvrir le popup de mapping
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.importEnCours = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Fichier illisible',
          detail: 'Impossible de lire ce fichier. Vérifiez qu\'il s\'agit d\'un fichier Excel valide et non corrompu.',
          life: 6000
        });
      }
    });
    event.target.value = '';
  }

   
     // Pré-remplissage automatique : associe les colonnes dont le nom correspond
  initialiserMapping() {
    this.mapping = {};
    for (const champ of this.champsImport) {
      const trouvee = this.colonnesFichier.find(col =>
        this.normaliser(col) === this.normaliser(champ.libelle)
        || this.normaliser(col) === this.normaliser(champ.cle)
      );
      this.mapping[champ.cle] = trouvee || '';
    }
  }

  // Normalise un texte pour comparaison (minuscules, sans accents, sans espaces)
  normaliser(texte: string): string {
    return (texte || '')
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')  // enlève les accents
      .replace(/[^a-z0-9]/g, '');                        // enlève espaces/ponctuation
  }

  // Les champs obligatoires non mappés (pour bloquer l'import)
  get champsObligatoiresManquants(): string[] {
    return this.champsImport
      .filter(c => c.obligatoire && !this.mapping[c.cle])
      .map(c => c.libelle);
  }

  get peutLancerImport(): boolean {
    // Tous les champs obligatoires doivent être mappés
    return this.champsObligatoiresManquants.length === 0;
  }

    // Lancer l'import (employés + enfants dans le même fichier)
  lancerImportAvecMapping() {
    if (!this.fichierImport || !this.peutLancerImport) return;

    this.importEnCours = true;
    this.mappingVisible = false;

    this.authService.importerEmployesAvecMapping(this.fichierImport, this.mapping).subscribe({
      next: (res: any) => {
        this.importEnCours = false;
        this.resultatImport = res;
        this.resultatImportVisible = true;
        if (res.crees > 0) this.chargerEmployes();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.importEnCours = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Échec de l\'import',
          detail: (err.error && typeof err.error === 'string') ? err.error : 'Le fichier n\'a pas pu être importé',
          life: 6000
        });
      }
    });
  }

  fermerMapping() {
    this.mappingVisible = false;
    this.fichierImport = null;
    this.colonnesFichier = [];
    this.mapping = {};
  }

  fermerResultatImport() {
    this.resultatImportVisible = false;
    this.resultatImport = null;
  }

  private reinitialiserFormulaire() {
    while (this.enfantsArray.length) this.enfantsArray.removeAt(0);
    this.employeForm.reset({ statut: 'ACTIF' });
    this.soldeGroup.reset({ nbCongesAcquis: 0, nbCongesReliquat: 0, nbCongesSupplementaire: 0, nbJourSansSolde: 0 });
  }

  ouvrirModale() {
    this.employeEnModification = null;
    this.soldeLectureSeule = {};
    this.reinitialiserFormulaire();
    this.afficherModale = true;
  }

  fermerModale() {
    this.afficherModale = false;
    this.employeEnModification = null;
  }

  ouvrirModaleModification(employe: any) {
    this.employeEnModification = employe;
    this.soldeLectureSeule = {};
    while (this.enfantsArray.length) this.enfantsArray.removeAt(0);
    this.afficherModale = true;

    this.authService.getEmploye(employe.id).subscribe({
      next: (detail: any) => {
        this.employeForm.patchValue({
          matricule:           detail.matricule,
          nom:                 detail.nom,
          prenom:              detail.prenom,
          dateNaissance:       detail.dateNaissance ? new Date(detail.dateNaissance) : null,
          dateEmbauche:        detail.dateEmbauche ? new Date(detail.dateEmbauche) : null,
          dateFinContrat:      detail.dateFinContrat ? new Date(detail.dateFinContrat) : null,
          cni:                 detail.cni,
          sexe:                detail.sexe,
          idLieuTravail:       detail.idLieuTravail,
          idDirection:         detail.idDirection,
          idUnite:             detail.idUniteo,
          statut:              detail.statut,
          idFonction:          detail.idFonction,
          idCategorieSocioPro: detail.idCategorieSocioPro,
          idSuperieur:         detail.idSuperieur,
          telephone:           detail.telephone,
          numeroDePoste:       detail.numeroDePoste,
          idPoste:             detail.idPoste,
          emailPersonnel:      detail.emailPersonnel,
          emailProfessionnel:  detail.email,
          adresse1:            detail.adresse1,
          adresse2:            detail.adresse2,
          ville:               detail.ville,
          idProfil:            detail.idProfil
        });
     

        (detail.enfants || []).forEach((enf: any) => {
          this.enfantsArray.push(this.creerLigneEnfant(enf));
        });
        // Afficher les bons champs selon le profil de l'employé
        this.onChangeProfil(true);
                // Charger les postes de la division pour que la liste idPoste soit remplie
        if (detail.idUniteo) {
          this.authService.getPostesParDivision(detail.idUniteo).subscribe(postes => {
            this.postesDivision = postes;
            this.cdr.detectChanges();
          });
        }
         const s = detail.solde || {};
        this.soldeLectureSeule = {
          nbCongesAcquis:         s.nbCongesAcquis ?? 0,
          nbCongesReliquat:       s.nbCongesReliquat ?? 0,
          nbCongesSupplementaire: s.nbCongesSupplementaire ?? 0,
          nbJourSansSolde:        s.nbJourSansSolde ?? 0,
          nbJourPrisDeductible:   s.nbJourPrisDeductible ?? 0,
          nbCongesEncours:        s.nbCongesEncours ?? 0,
          nbCongesEchus:          s.nbCongesEchus ?? 0,
          dateDernierCalcul:      s.dateDernierCalcul
        };

         this.employeForm.markAllAsTouched();

        this.cdr.detectChanges();
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Impossible de charger le detail de l\'employe', life: 5000 });
      }
    });
  }

  onSubmit() {
    if (this.employeForm.invalid) return;
    this.chargement = true;
    const f = this.employeForm.value;

    const data: any = {
      matricule:           f.matricule,
      nom:                 f.nom,
      prenom:              f.prenom,
      dateNaissance:       f.dateNaissance,
      dateEmbauche:        f.dateEmbauche,
      dateFinContrat:      f.dateFinContrat,
      cni:                 f.cni,
      sexe:                f.sexe,
      nbEnfants:           f.enfants?.length || 0,
      idEntite:            f.idLieuTravail,
      idDirection:         f.idDirection,
      idUnite:             f.idUnite,
      statut:              f.statut,
      idFonction:          f.idFonction,
      idCategorieSocioPro: f.idCategorieSocioPro,
      idSuperieur:         f.idSuperieur,
      telephone:           f.telephone,
      numeroDePoste:       f.numeroDePoste,
      idPoste:             f.idPoste,
      emailPersonnel:      f.emailPersonnel,
      email:               f.emailProfessionnel,
      adresse1:            f.adresse1,
      adresse2:            f.adresse2,
      ville:               f.ville,
      idProfil:            f.idProfil,
      enfants:             f.enfants || []
    };

    const appel = this.employeEnModification
      ? this.authService.modifierEmploye(this.employeEnModification.id, data)
      : this.authService.creerEmploye(data);

    appel.subscribe({
      next: () => {
        this.chargement = false;
        this.messageService.add({
          severity: 'success',
          summary: 'Succes',
          detail: this.employeEnModification
            ? 'Employe modifie avec succes'
            : `Compte cree ! Email envoye a ${f.emailProfessionnel}`,
          life: 6000
        });
        this.employeEnModification = null;
        this.reinitialiserFormulaire();
        this.fermerModale();
        this.chargerEmployes();
      },
      error: (err) => {
        this.chargement = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Erreur',
          detail: err.error || 'Une erreur est survenue',
          life: 6000
        });
      }
    });
  }
  // Quand on change de type d'affectation (Siège / Régional)
  onChangeTypeAffectation() {
    // On réinitialise les rattachements pour éviter les incohérences
    this.employeForm.patchValue({ idDirection: null, idUnite: null, idSuperieur: null });
    this.unitesFiltrees = [];
  }

  // Pré-remplit le supérieur hiérarchique selon le profil et le rattachement
 

  consulterEmploye(employe: any) { this.router.navigate(['/employes', employe.id]); }
  modifierEmploye(employe: any) { this.ouvrirModaleModification(employe); }

  changerStatutAgent(employe: any, nouveauStatut: string) {
    const action = nouveauStatut === 'ACTIF' ? 'activer' : 'désactiver';

    Swal.fire({
      title: `Voulez-vous ${action} ce compte ?`,
      text: `${employe.nom} ${employe.prenom}`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: `Oui, ${action}`,
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#1B4D3E',
      cancelButtonColor: '#6b7280'
    }).then((result) => {
      if (!result.isConfirmed) return;

      this.authService.changerStatutAgent(employe.id, nouveauStatut).subscribe({
        next: () => {
          employe.statut = nouveauStatut;
          this.cdr.detectChanges();
          Swal.fire({
            title: 'Succès',
            text: `Le compte a été ${action === 'activer' ? 'activé' : 'désactivé'}.`,
            icon: 'success',
            confirmButtonColor: '#1B4D3E',
            timer: 2500
          });
        },
        error: (err) => {
          Swal.fire({
            title: 'Erreur',
            text: (err.error && typeof err.error === 'string') ? err.error : 'Une erreur est survenue.',
            icon: 'error',
            confirmButtonColor: '#d33'
          });
        }
      });
    });
  }
  // Quand on choisit le lieu de travail : déduire Siège ou Régional
  onChangeLieuTravail() {
    const idLieu = this.employeForm.get('idLieuTravail')?.value;
    const lieu = this.lieuxTravail.find(l => l.id === idLieu);
    this.estRegional = lieu ? (lieu.typeEntite === 'REGIONAL') : false;

    // On réinitialise les rattachements
    this.employeForm.patchValue({ idDirection: null, idUnite: null, idSuperieur: null });
    this.unitesFiltrees = [];

    // Si régional : sélectionner automatiquement la CSUR de ce lieu
    if (this.estRegional) {
      const csur = this.servicesRegionaux.find(u => u.idLieuTravail === idLieu);
      if (csur) {
        this.employeForm.patchValue({ idUnite: csur.id });
        this.premplirSuperieur();
      }
    }
  }
    // Pilote l'affichage des champs selon le profil choisi
    onChangeProfil(conserverValeurs: boolean = false) {
    const idProfil = this.employeForm.get('idProfil')?.value;
    const profil = this.profils.find(p => p.id === idProfil);
    const code = profil ? (profil.code || '').toUpperCase() : '';

    // Réinitialiser les rattachements SEULEMENT en création (pas quand on charge un employé)
    if (!conserverValeurs) {
      this.employeForm.patchValue({ idDirection: null, idUnite: null, idSuperieur: null });
      this.unitesFiltrees = [];
    }
    this.directionFigee = false;

    switch (code) {
      case 'DG':
      case 'SG':
        this.afficherLieu = false;
        this.afficherDirection = false;
        this.afficherDivision = false;
        break;

      case 'DAF':
        this.afficherLieu = false;
        this.afficherDirection = true;
        this.afficherDivision = false;
        this.directionFigee = true;
        if (!conserverValeurs) {
          this.employeForm.patchValue({ idDirection: 15 });  // DAFCH = id 15
        }
        break;

      case 'DIRECTEUR':
        this.afficherLieu = false;
        this.afficherDirection = true;
        this.afficherDivision = false;
        break;

      case 'CHEF_DIVISION':
        this.afficherLieu = false;
        this.afficherDirection = true;
        this.afficherDivision = true;
        // En modification, reconstituer la liste des divisions filtrées
        if (conserverValeurs) {
          const idDir = this.employeForm.get('idDirection')?.value;
          if (idDir) {
            this.unitesFiltrees = this.unites.filter(u => u.type === 'DIVISION' && u.idDirection === idDir);
          }
        }
        break;

      case 'CSR':
        this.afficherLieu = true;
        this.afficherDirection = false;
        this.afficherDivision = false;
        break;

      default:
        // AGENT / CHEF_BUREAU : selon le lieu de travail
        this.afficherLieu = true;
        this.afficherDirection = true;
        this.afficherDivision = true;
        // En modification, recalculer estRegional et les divisions
        if (conserverValeurs) {
          const idLieu = this.employeForm.get('idLieuTravail')?.value;
          const lieu = this.lieuxTravail.find(l => l.id === idLieu);
          this.estRegional = lieu ? (lieu.typeEntite === 'REGIONAL') : false;
          const idDir = this.employeForm.get('idDirection')?.value;
          if (idDir) {
            this.unitesFiltrees = this.unites.filter(u => u.type === 'DIVISION' && u.idDirection === idDir);
          }
        }
        break;
    }

       // ─── Synchroniser les validateurs des rattachements avec leur affichage ───
    const ctrlLieu = this.employeForm.get('idLieuTravail');
    if (this.afficherLieu) {
      ctrlLieu?.setValidators([Validators.required]);
    } else {
      ctrlLieu?.clearValidators();
      ctrlLieu?.setValue(null);
    }
    ctrlLieu?.updateValueAndValidity();

    const ctrlDir = this.employeForm.get('idDirection');
    if (this.afficherDirection) {
      ctrlDir?.setValidators([Validators.required]);
    } else {
      ctrlDir?.clearValidators();
      // on ne vide PAS si la direction est figée (ex: DAF = id 15)
      if (!this.directionFigee) ctrlDir?.setValue(null);
    }
    ctrlDir?.updateValueAndValidity();

    const ctrlUnite = this.employeForm.get('idUnite');
    if (this.afficherDivision) {
      ctrlUnite?.setValidators([Validators.required]);
    } else {
      ctrlUnite?.clearValidators();
      ctrlUnite?.setValue(null);
    }
    ctrlUnite?.updateValueAndValidity();

    // Pré-remplir le supérieur seulement en création
    if (!conserverValeurs) {
      this.premplirSuperieur();
    }
    this.cdr.detectChanges();
  }
  // Quand on choisit une direction (siège) : filtrer les divisions
   onChangeDirection() {
    const idDir = this.employeForm.get('idDirection')?.value;
    if (idDir) {
      this.unitesFiltrees = this.unites.filter(
        u => u.type === 'DIVISION' && u.idDirection === idDir
      );

      // Si la direction/cellule n'a PAS de divisions → charger ses postes directement
      if (this.unitesFiltrees.length === 0) {
        this.authService.getPostesParDirection(idDir).subscribe(postes => {
          this.postesDivision = postes;
          this.cdr.detectChanges();
        });
      } else {
        this.postesDivision = [];  // il y a des divisions → on attend le choix d'une division
      }
    } else {
      this.unitesFiltrees = [];
      this.postesDivision = [];
    }
    this.employeForm.patchValue({ idUnite: null });
    this.premplirSuperieur();
  }

  onChangeUnite() {
    this.premplirSuperieur();
    // Charger les postes de la division choisie
    const idUnite = this.employeForm.get('idUnite')?.value;
    if (idUnite) {
      this.authService.getPostesParDivision(idUnite).subscribe(postes => {
        this.postesDivision = postes;
        this.cdr.detectChanges();
      });
    } else {
      this.postesDivision = [];
    }
  }

  // Pré-remplit le supérieur selon le profil et le rattachement
  premplirSuperieur() {
    const idProfil = this.employeForm.get('idProfil')?.value;
    const idDir = this.employeForm.get('idDirection')?.value;
    const idUnite = this.employeForm.get('idUnite')?.value;
    if (!idProfil) return;

    const profil = this.profils.find(p => p.id === idProfil);
    const lib = profil ? (profil.libelle || '').toLowerCase() : '';

    let superieur: any = null;

    if (lib.includes('chef de bureau')) {
      if (this.estRegional && idUnite) {
        // Agent régional → Chef de Service Régional de sa CSUR
        superieur = this.agents.find(a =>
          (a.libelleProfil || '').toLowerCase().includes('service régional') && a.idUniteo === idUnite);
      } else if (idUnite) {
        // Agent siège → Chef de Division de sa division
        superieur = this.agents.find(a =>
          (a.libelleProfil || '').toLowerCase().includes('chef de division') && a.idUniteo === idUnite);
      }
    } else if (lib.includes('chef de division')) {
      superieur = this.agents.find(a =>
        (a.libelleProfil || '').toLowerCase() === 'directeur' && a.idDirection === idDir);
    } else if (lib.includes('service régional')) {
      superieur = this.agents.find(a =>
        (a.libelleProfil || '').toLowerCase().includes('secrétaire général'));
    } else if (lib.includes('directeur') && !lib.includes('général')) {
      superieur = this.agents.find(a =>
        (a.libelleProfil || '').toLowerCase().includes('secrétaire général'));
    }

    if (superieur) {
      this.employeForm.patchValue({ idSuperieur: superieur.id });
    }
  }
    get controlesInvalides(): string[] {
    const invalides: string[] = [];
    const controls = this.employeForm.controls;
    for (const nom in controls) {
      if (controls[nom].invalid) invalides.push(nom);
    }
    return invalides;
  }
    // Réinitialise l'affichage des champs (à l'ouverture du formulaire)
  reinitialiserAffichageProfil() {
    this.afficherLieu = false;
    this.afficherDirection = false;
    this.afficherDivision = false;
    this.directionFigee = false;
    this.estRegional = false;
    this.unitesFiltrees = [];
  }
    // Bloque tout ce qui n'est pas un chiffre à la frappe
  autoriserChiffresSeulement(event: KeyboardEvent) {
    const char = event.key;
    if (!/[0-9]/.test(char)) {
      event.preventDefault();
    }
  }

  // Quand on colle, ne garder que les chiffres (max 14)
  nettoyerCollageCni(event: ClipboardEvent) {
    event.preventDefault();
    const texte = event.clipboardData?.getData('text') || '';
    const chiffres = texte.replace(/[^0-9]/g, '').substring(0, 14);
    this.employeForm.get('cni')?.setValue(chiffres);
  }
    // Collage : ne garder que les chiffres, limité à un maximum
  nettoyerCollageNumerique(event: ClipboardEvent, champ: string, max: number) {
    event.preventDefault();
    const texte = event.clipboardData?.getData('text') || '';
    const chiffres = texte.replace(/[^0-9]/g, '').substring(0, max);
    this.employeForm.get(champ)?.setValue(chiffres);
  }

  get champsInvalides(): string[] {
  const invalides: string[] = [];
  Object.keys(this.employeForm.controls).forEach(nom => {
    if (this.employeForm.get(nom)?.invalid) {
      invalides.push(nom);
    }
  });
  return invalides;
}
}