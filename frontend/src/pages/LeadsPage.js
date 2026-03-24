import { useState, useEffect, useCallback } from 'react';
import { leadsService, propertiesService } from '../services/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { Textarea } from '../components/ui/textarea';
import { ScrollArea } from '../components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Separator } from '../components/ui/separator';
import { toast } from 'sonner';
import {
  Plus,
  Search,
  Sparkles,
  Mail,
  Phone,
  Filter,
  Building2,
  Euro,
  MapPin,
  Clock,
  AlertTriangle,
  TrendingUp,
  MessageSquare,
  Calendar,
  Zap,
  Copy,
  CheckCircle2,
  ArrowRight,
  User,
  Target,
  Bell,
} from 'lucide-react';

const statusOptions = [
  { value: 'new', label: 'Nouveau' },
  { value: 'contacted', label: 'Contacté' },
  { value: 'qualified', label: 'Qualifié' },
  { value: 'negotiation', label: 'Négociation' },
  { value: 'won', label: 'Gagné' },
  { value: 'lost', label: 'Perdu' },
];

const sourceOptions = [
  { value: 'website', label: 'Site Web' },
  { value: 'email', label: 'Email' },
  { value: 'referral', label: 'Recommandation' },
  { value: 'social', label: 'Réseaux sociaux' },
  { value: 'ads', label: 'Publicité' },
  { value: 'phone', label: 'Téléphone' },
];

const propertyTypes = [
  { value: 'apartment', label: 'Appartement' },
  { value: 'house', label: 'Maison' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'land', label: 'Terrain' },
];

const urgencyOptions = [
  { value: 'critical', label: 'Critique (< 1 semaine)' },
  { value: 'high', label: 'Haute (< 1 mois)' },
  { value: 'medium', label: 'Moyenne (1-3 mois)' },
  { value: 'low', label: 'Basse (> 3 mois)' },
];

const gradeColors = {
  A: 'bg-emerald-500 text-white',
  B: 'bg-blue-500 text-white',
  C: 'bg-amber-500 text-white',
  D: 'bg-slate-400 text-white',
};

const urgencyColors = {
  critical: 'bg-red-100 text-red-700 border-red-200',
  high: 'bg-orange-100 text-orange-700 border-orange-200',
  medium: 'bg-amber-100 text-amber-700 border-amber-200',
  low: 'bg-slate-100 text-slate-600 border-slate-200',
};

// Hot Alerts Component
const HotAlertsPanel = ({ alerts, onContactLead }) => {
  if (!alerts || alerts.length === 0) return null;

  return (
    <Card className="border-red-200 bg-red-50/50 mb-6">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2 text-red-700">
          <Bell className="w-5 h-5 animate-pulse" />
          Leads Chauds Non Contactés
          <Badge variant="destructive">{alerts.length}</Badge>
        </CardTitle>
        <CardDescription>Ces leads à fort potentiel n'ont pas été contactés depuis plus de 2h</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {alerts.slice(0, 5).map((alert) => (
            <div key={alert.lead_id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-red-100">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${gradeColors[alert.ai_score >= 80 ? 'A' : 'B']}`}>
                  {alert.ai_score}
                </div>
                <div>
                  <p className="font-medium">{alert.lead_name}</p>
                  <p className="text-xs text-slate-500">
                    Dernier contact: il y a {Math.round(alert.hours_since_contact)}h
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge className={urgencyColors[alert.urgency] || urgencyColors.medium}>
                  {alert.urgency}
                </Badge>
                <Button size="sm" onClick={() => onContactLead(alert.lead_id, alert.suggested_action)}>
                  {alert.suggested_action === 'call' && <Phone className="w-4 h-4 mr-1" />}
                  {alert.suggested_action === 'email' && <Mail className="w-4 h-4 mr-1" />}
                  Contacter
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

// Lead Detail Modal
const LeadDetailModal = ({ lead, onClose, onUpdate }) => {
  const [matchingProperties, setMatchingProperties] = useState([]);
  const [generatedMessage, setGeneratedMessage] = useState('');
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState(false);
  const [selectedAction, setSelectedAction] = useState('email');

  const fetchMatches = async () => {
    setLoadingMatches(true);
    try {
      const response = await leadsService.matchProperties(lead.id);
      setMatchingProperties(response.data.matches || []);
    } catch (error) {
      toast.error('Erreur lors du matching');
    } finally {
      setLoadingMatches(false);
    }
  };

  const generateFollowup = async () => {
    setLoadingMessage(true);
    try {
      const response = await leadsService.generateFollowup(lead.id, selectedAction);
      setGeneratedMessage(response.data.generated_message);
      toast.success('Message généré');
    } catch (error) {
      toast.error('Erreur lors de la génération');
    } finally {
      setLoadingMessage(false);
    }
  };

  const handleLogContact = async (contactType) => {
    try {
      await leadsService.logContact(lead.id, contactType);
      toast.success('Contact enregistré');
      onUpdate();
    } catch (error) {
      toast.error('Erreur');
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedMessage);
    toast.success('Copié dans le presse-papier');
  };

  useEffect(() => {
    if (lead) {
      fetchMatches();
    }
  }, [lead]);

  if (!lead) return null;

  return (
    <div className="space-y-6 max-h-[80vh] overflow-y-auto">
      {/* Lead Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold ${gradeColors[lead.ai_grade] || 'bg-slate-200'}`}>
            {lead.ai_score || '?'}
          </div>
          <div>
            <h2 className="text-2xl font-semibold">{lead.first_name} {lead.last_name}</h2>
            <div className="flex items-center gap-4 mt-1 text-sm text-slate-500">
              {lead.email && <span className="flex items-center gap-1"><Mail className="w-4 h-4" />{lead.email}</span>}
              {lead.phone && <span className="flex items-center gap-1"><Phone className="w-4 h-4" />{lead.phone}</span>}
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <Badge className={`status-${lead.status}`}>{lead.status}</Badge>
          {lead.urgency && <Badge className={urgencyColors[lead.urgency]}>{lead.urgency}</Badge>}
        </div>
      </div>

      <Separator />

      {/* Lead Info Grid */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500">Budget</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-mono font-semibold">
              {lead.budget_min?.toLocaleString() || '?'} - {lead.budget_max?.toLocaleString() || '?'} €
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500">Type de bien</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold capitalize">{lead.property_type || 'Non spécifié'}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500">Zones préférées</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1">
              {lead.preferred_zones?.length > 0 ? (
                lead.preferred_zones.map((zone, i) => (
                  <Badge key={i} variant="outline">{zone}</Badge>
                ))
              ) : (
                <span className="text-slate-400">Non spécifié</span>
              )}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500">Probabilité conversion</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-mono font-semibold">
              {lead.ai_conversion_probability ? `${Math.round(lead.ai_conversion_probability * 100)}%` : 'N/A'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => handleLogContact('call')}>
          <Phone className="w-4 h-4 mr-1" /> Appel
        </Button>
        <Button variant="outline" size="sm" onClick={() => handleLogContact('email')}>
          <Mail className="w-4 h-4 mr-1" /> Email
        </Button>
        <Button variant="outline" size="sm" onClick={() => handleLogContact('sms')}>
          <MessageSquare className="w-4 h-4 mr-1" /> SMS
        </Button>
        <Button variant="outline" size="sm" onClick={() => handleLogContact('meeting')}>
          <Calendar className="w-4 h-4 mr-1" /> RDV
        </Button>
      </div>

      <Separator />

      {/* AI Message Generator */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            Générateur de Message IA
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Select value={selectedAction} onValueChange={setSelectedAction}>
              <SelectTrigger className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="sms">SMS</SelectItem>
                <SelectItem value="whatsapp">WhatsApp</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={generateFollowup} disabled={loadingMessage}>
              {loadingMessage ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
              ) : (
                <Zap className="w-4 h-4 mr-2" />
              )}
              Générer
            </Button>
          </div>
          {generatedMessage && (
            <div className="relative">
              <Textarea value={generatedMessage} readOnly rows={4} className="pr-12" />
              <Button
                size="sm"
                variant="ghost"
                className="absolute top-2 right-2"
                onClick={copyToClipboard}
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Matching Properties */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Target className="w-5 h-5 text-blue-500" />
            Biens Correspondants
            {matchingProperties.length > 0 && (
              <Badge variant="secondary">{matchingProperties.length}</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingMatches ? (
            <div className="text-center py-4">
              <div className="w-6 h-6 border-2 border-slate-300 border-t-slate-900 rounded-full animate-spin mx-auto" />
            </div>
          ) : matchingProperties.length > 0 ? (
            <div className="space-y-3">
              {matchingProperties.slice(0, 5).map((match, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-slate-200 rounded-lg flex items-center justify-center">
                      <Building2 className="w-6 h-6 text-slate-500" />
                    </div>
                    <div>
                      <p className="font-medium">{match.property_title}</p>
                      <p className="text-sm text-slate-500">
                        {match.property_data?.price?.toLocaleString()}€ • {match.property_data?.surface_area}m²
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge className={match.match_score >= 70 ? 'bg-emerald-500' : match.match_score >= 50 ? 'bg-blue-500' : 'bg-amber-500'}>
                      {match.match_score}%
                    </Badge>
                    <div className="text-xs text-slate-500 mt-1">
                      {match.match_reasons?.slice(0, 2).join(', ')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500 text-center py-4">Aucun bien correspondant trouvé</p>
          )}
        </CardContent>
      </Card>

      {/* Notes */}
      {lead.notes && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-slate-500">Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{lead.notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

// Lead Form
const LeadForm = ({ onSubmit, onClose, initialData }) => {
  const [formData, setFormData] = useState(initialData || {
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    source: 'website',
    status: 'new',
    budget_min: '',
    budget_max: '',
    property_type: '',
    preferred_zones: '',
    urgency: '',
    desired_surface_min: '',
    desired_surface_max: '',
    desired_rooms: '',
    notes: '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      ...formData,
      budget_min: formData.budget_min ? parseFloat(formData.budget_min) : null,
      budget_max: formData.budget_max ? parseFloat(formData.budget_max) : null,
      desired_surface_min: formData.desired_surface_min ? parseFloat(formData.desired_surface_min) : null,
      desired_surface_max: formData.desired_surface_max ? parseFloat(formData.desired_surface_max) : null,
      desired_rooms: formData.desired_rooms ? parseInt(formData.desired_rooms) : null,
      preferred_zones: formData.preferred_zones ? formData.preferred_zones.split(',').map(z => z.trim()) : [],
    };
    onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Prénom *</Label>
          <Input
            value={formData.first_name}
            onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
            required
            data-testid="lead-firstname"
          />
        </div>
        <div className="space-y-2">
          <Label>Nom *</Label>
          <Input
            value={formData.last_name}
            onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
            required
            data-testid="lead-lastname"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Email</Label>
          <Input
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            data-testid="lead-email"
          />
        </div>
        <div className="space-y-2">
          <Label>Téléphone</Label>
          <Input
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            data-testid="lead-phone"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label>Source</Label>
          <Select value={formData.source} onValueChange={(v) => setFormData({ ...formData, source: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {sourceOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Statut</Label>
          <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {statusOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Urgence</Label>
          <Select value={formData.urgency || ''} onValueChange={(v) => setFormData({ ...formData, urgency: v })}>
            <SelectTrigger><SelectValue placeholder="Sélectionner..." /></SelectTrigger>
            <SelectContent>
              {urgencyOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Separator />

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Budget Min (€)</Label>
          <Input
            type="number"
            value={formData.budget_min}
            onChange={(e) => setFormData({ ...formData, budget_min: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label>Budget Max (€)</Label>
          <Input
            type="number"
            value={formData.budget_max}
            onChange={(e) => setFormData({ ...formData, budget_max: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Type de bien</Label>
        <Select value={formData.property_type || ''} onValueChange={(v) => setFormData({ ...formData, property_type: v })}>
          <SelectTrigger><SelectValue placeholder="Sélectionner..." /></SelectTrigger>
          <SelectContent>
            {propertyTypes.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Zones préférées</Label>
        <Input
          value={formData.preferred_zones}
          onChange={(e) => setFormData({ ...formData, preferred_zones: e.target.value })}
          placeholder="Lyon 6ème, Villeurbanne, Caluire (séparés par des virgules)"
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label>Surface Min (m²)</Label>
          <Input
            type="number"
            value={formData.desired_surface_min}
            onChange={(e) => setFormData({ ...formData, desired_surface_min: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label>Surface Max (m²)</Label>
          <Input
            type="number"
            value={formData.desired_surface_max}
            onChange={(e) => setFormData({ ...formData, desired_surface_max: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label>Pièces</Label>
          <Input
            type="number"
            value={formData.desired_rooms}
            onChange={(e) => setFormData({ ...formData, desired_rooms: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Notes</Label>
        <Textarea
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          rows={3}
        />
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
        <Button type="submit" data-testid="lead-submit">
          {initialData ? 'Mettre à jour' : 'Créer le lead'}
        </Button>
      </div>
    </form>
  );
};

// Lead Card
const LeadCard = ({ lead, onClick, onScore }) => {
  const [scoring, setScoring] = useState(false);

  const handleScore = async (e) => {
    e.stopPropagation();
    setScoring(true);
    try {
      await onScore(lead.id);
    } finally {
      setScoring(false);
    }
  };

  return (
    <Card className="card-hover cursor-pointer" onClick={() => onClick(lead)}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            {lead.ai_score !== null && lead.ai_score !== undefined ? (
              <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold ${gradeColors[lead.ai_grade] || 'bg-slate-200'}`}>
                {lead.ai_score}
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={handleScore}
                disabled={scoring}
                className="h-12 w-12 p-0 rounded-full"
              >
                {scoring ? (
                  <div className="w-4 h-4 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
              </Button>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">{lead.first_name} {lead.last_name}</h3>
                {lead.is_duplicate && (
                  <Badge variant="outline" className="text-amber-600 border-amber-300">
                    Doublon
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-3 mt-1 text-sm text-slate-500">
                {lead.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{lead.email}</span>}
                {lead.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{lead.phone}</span>}
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Badge className={`status-${lead.status}`}>{lead.status}</Badge>
            {lead.urgency && (
              <Badge className={urgencyColors[lead.urgency]} variant="outline">
                {lead.urgency}
              </Badge>
            )}
          </div>
        </div>
        
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-slate-500">Budget</p>
            <p className="font-medium font-mono">
              {lead.budget_min || lead.budget_max ? 
                `${lead.budget_min?.toLocaleString() || '?'} - ${lead.budget_max?.toLocaleString() || '?'}€` : 
                'N/A'
              }
            </p>
          </div>
          <div>
            <p className="text-slate-500">Conversion</p>
            <p className="font-medium font-mono">
              {lead.ai_conversion_probability ? `${Math.round(lead.ai_conversion_probability * 100)}%` : 'N/A'}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Action</p>
            <p className="font-medium capitalize">{lead.ai_suggested_action || 'N/A'}</p>
          </div>
        </div>

        {lead.matched_properties?.length > 0 && (
          <div className="mt-3 flex items-center gap-2 text-sm text-blue-600">
            <Building2 className="w-4 h-4" />
            {lead.matched_properties.length} bien(s) correspondant(s)
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export const LeadsPage = () => {
  const [leads, setLeads] = useState([]);
  const [hotAlerts, setHotAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [sortBy, setSortBy] = useState('ai_score');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [selectedLead, setSelectedLead] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const fetchLeads = useCallback(async () => {
    try {
      const params = { sort_by: sortBy, sort_order: 'desc' };
      if (statusFilter) params.status = statusFilter;
      if (gradeFilter) params.grade = gradeFilter;
      if (searchTerm) params.search = searchTerm;
      
      const [leadsRes, alertsRes] = await Promise.all([
        leadsService.getAll(params),
        leadsService.getHotAlerts(2),
      ]);
      
      setLeads(leadsRes.data);
      setHotAlerts(alertsRes.data);
    } catch (error) {
      toast.error('Erreur lors du chargement des leads');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, gradeFilter, sortBy, searchTerm]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleCreateOrUpdate = async (data) => {
    try {
      if (editingLead) {
        await leadsService.update(editingLead.id, data);
        toast.success('Lead mis à jour');
      } else {
        await leadsService.create(data);
        toast.success('Lead créé');
      }
      setIsDialogOpen(false);
      setEditingLead(null);
      fetchLeads();
    } catch (error) {
      toast.error('Erreur lors de la sauvegarde');
    }
  };

  const handleScore = async (leadId) => {
    try {
      const result = await leadsService.scoreWithAI(leadId);
      toast.success(`Lead scoré: ${result.data.grade} (${result.data.score})`);
      fetchLeads();
    } catch (error) {
      toast.error('Erreur lors du scoring IA');
    }
  };

  const handleLeadClick = (lead) => {
    setSelectedLead(lead);
    setIsDetailOpen(true);
  };

  const handleContactFromAlert = async (leadId, action) => {
    try {
      await leadsService.logContact(leadId, action);
      toast.success('Contact enregistré');
      fetchLeads();
    } catch (error) {
      toast.error('Erreur');
    }
  };

  // Stats
  const gradeDistribution = leads.reduce((acc, lead) => {
    const grade = lead.ai_grade || 'unscored';
    acc[grade] = (acc[grade] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6" data-testid="leads-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Gestion Leads</h1>
          <p className="text-slate-600 mt-1">{leads.length} leads au total</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) setEditingLead(null); }}>
          <DialogTrigger asChild>
            <Button data-testid="create-lead-button">
              <Plus className="w-4 h-4 mr-2" />
              Nouveau Lead
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingLead ? 'Modifier le lead' : 'Nouveau lead'}</DialogTitle>
            </DialogHeader>
            <LeadForm
              onSubmit={handleCreateOrUpdate}
              onClose={() => { setIsDialogOpen(false); setEditingLead(null); }}
              initialData={editingLead}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Hot Alerts */}
      <HotAlertsPanel alerts={hotAlerts} onContactLead={handleContactFromAlert} />

      {/* Stats Row */}
      <div className="grid grid-cols-4 gap-4">
        {['A', 'B', 'C', 'D'].map((grade) => (
          <Card key={grade} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setGradeFilter(gradeFilter === grade ? '' : grade)}>
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Grade {grade}</p>
                <p className="text-2xl font-bold font-mono">{gradeDistribution[grade] || 0}</p>
              </div>
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${gradeColors[grade]}`}>
                {grade}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Rechercher..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[150px]">
            <Filter className="w-4 h-4 mr-2" />
            <SelectValue placeholder="Statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">Tous</SelectItem>
            {statusOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-[150px]">
            <TrendingUp className="w-4 h-4 mr-2" />
            <SelectValue placeholder="Tri" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ai_score">Score IA</SelectItem>
            <SelectItem value="created_at">Date création</SelectItem>
            <SelectItem value="last_contact">Dernier contact</SelectItem>
          </SelectContent>
        </Select>
        {gradeFilter && (
          <Badge variant="secondary" className="cursor-pointer" onClick={() => setGradeFilter('')}>
            Grade: {gradeFilter} ✕
          </Badge>
        )}
      </div>

      {/* Leads Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <CardContent className="p-5">
                <div className="animate-pulse space-y-3">
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 rounded w-1/2" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : leads.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="leads-grid">
          {leads.map((lead) => (
            <LeadCard
              key={lead.id}
              lead={lead}
              onClick={handleLeadClick}
              onScore={handleScore}
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <User className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500">Aucun lead trouvé.</p>
            <Button className="mt-4" onClick={() => setIsDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Créer votre premier lead
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Lead Detail Modal */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-3xl">
          <LeadDetailModal
            lead={selectedLead}
            onClose={() => setIsDetailOpen(false)}
            onUpdate={fetchLeads}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};
