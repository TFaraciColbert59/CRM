import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Label } from '../components/ui/label';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Separator } from '../components/ui/separator';
import { Badge } from '../components/ui/badge';
import { User, Shield, Bell, Database } from 'lucide-react';

export const SettingsPage = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6 max-w-4xl" data-testid="settings-page">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Paramètres</h1>
        <p className="text-slate-600 mt-1">Gérez votre compte et vos préférences.</p>
      </div>

      {/* Profile Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            Profil
          </CardTitle>
          <CardDescription>Vos informations personnelles</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Prénom</Label>
              <Input value={user?.first_name || ''} readOnly className="bg-slate-50" />
            </div>
            <div className="space-y-2">
              <Label>Nom</Label>
              <Input value={user?.last_name || ''} readOnly className="bg-slate-50" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Email</Label>
            <Input value={user?.email || ''} readOnly className="bg-slate-50" />
          </div>
          <div className="flex items-center gap-2">
            <Label>Rôle</Label>
            <Badge variant="secondary" className="capitalize">{user?.role || 'agent'}</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Security Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Sécurité
          </CardTitle>
          <CardDescription>Gérez la sécurité de votre compte</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Mot de passe</p>
              <p className="text-sm text-slate-500">Dernière modification: inconnue</p>
            </div>
            <Button variant="outline" disabled>
              Modifier
            </Button>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Authentification à deux facteurs</p>
              <p className="text-sm text-slate-500">Ajoutez une couche de sécurité supplémentaire</p>
            </div>
            <Badge variant="outline">Bientôt disponible</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Notifications Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Notifications
          </CardTitle>
          <CardDescription>Configurez vos préférences de notification</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Notifications par email</p>
              <p className="text-sm text-slate-500">Recevez des mises à jour par email</p>
            </div>
            <Badge variant="outline">Bientôt disponible</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Data Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-5 h-5" />
            Données
          </CardTitle>
          <CardDescription>Gérez vos données (conformité RGPD)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Exporter mes données</p>
              <p className="text-sm text-slate-500">Téléchargez toutes vos données au format JSON</p>
            </div>
            <Button variant="outline" disabled>
              Exporter
            </Button>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-red-600">Supprimer mon compte</p>
              <p className="text-sm text-slate-500">Cette action est irréversible</p>
            </div>
            <Button variant="destructive" disabled>
              Supprimer
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
