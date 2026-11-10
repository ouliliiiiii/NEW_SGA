import { Routes } from '@angular/router';
import { Login } from './features/auth/login/login';
import { MainLayout } from './layouts/main-layout/main-layout';
import { Accueil } from './features/accueil/accueil';
import { TypesConges } from './features/parametrages/types-conges/types-conges';
import { JoursFeries } from './features/parametrages/jours-feries/jours-feries';
import { NouvelleDemande } from './features/gestion_absences/nouvelle-demande/nouvelle-demande';
import { MesDemandes } from './features/gestion_absences/mes-demandes/mes-demandes';
import { Employes } from './features/employes/employes/employes';
import { DetailEmploye } from './features/employes/detail-employe/detail-employe';
import { Profil } from './features/profil/profil/profil';
import { MotDePasseOublie } from './features/auth/mot-de-passe-oublie/mot-de-passe-oublie';
import { Validation } from './features/validation/validation/validation';
import { Structure } from './features/parametrages/structure/structure';
import { Regularisation } from './features/regularisation/regularisation';
import { Historique } from './features/historique/historique';
import { Dashboard } from './features/dashboard/dashboard';
import { AttributionRoles } from './features/attribution-roles/attribution-roles';

import { authGuard } from './core/guards/auth.guard';
import { Journal } from './pages/journal/journal';

export const routes: Routes = [
    { path: '', redirectTo: 'login', pathMatch: 'full' },
    { path: 'login', component: Login },
    { path: 'mot-de-passe-oublie', component: MotDePasseOublie },
    {
        path: '',
        component: MainLayout,
        canActivate: [authGuard],   // ← protège TOUTES les pages enfants d'un coup
        children: [
            { path: '', redirectTo: 'accueil', pathMatch: 'full' },
            { path: 'accueil', component: Accueil },
            { path: 'parametrages/types-conges', component: TypesConges },
            { path: 'parametrages/jours-feries', component: JoursFeries },
            { path: 'parametrages/structure', component: Structure },
            { path: 'gestion_absences/nouvelle-demande', component: NouvelleDemande },
            { path: 'gestion_absences/mes-demandes', component: MesDemandes },
            { path: 'employes', component: Employes },
            { path: 'profil', component: Profil },
            { path: 'regularisation', component: Regularisation },
            { path: 'employes/:id', component: DetailEmploye },
            { path: 'validation', component: Validation },
            { path: 'historique', component: Historique },
            { path: 'dashboard', component: Dashboard },
            { path: 'attribution-roles', component: AttributionRoles },
            { path: 'journal', component: Journal },
        ]
    }
];