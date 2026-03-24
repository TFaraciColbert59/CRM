import { useState, useEffect, useCallback } from 'react';
import { inboxService, leadsService } from '../services/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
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
import { toast } from 'sonner';
import {
  Inbox,
  Mail,
  Phone,
  Globe,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Building2,
  User,
  Euro,
  MapPin,
  Clock,
  Zap,
  Send,
} from 'lucide-react';

const sourceIcons = {
  email: Mail,
  website: Globe,
  phone: Phone,
  api: Zap,
};

const gradeColors = {
  A: 'bg-emerald-100 text-emerald-700 border-emerald-300',
  B: 'bg-blue-100 text-blue-700 border-blue-300',
  C: 'bg-amber-100 text-amber-700 border-amber-300',
  D: 'bg-slate-100 text-slate-600 border-slate-300',
};

const InboxForm = ({ onSubmit, onClose }) => {
  const [formData, setFormData] = useState({
    raw_content: '',
    source: 'email',
    sender_email: '',
    sender_phone: '',
    sender_name: '',
  });
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setProcessing(true);
    try {
      await onSubmit(formData);
      onClose();
    } finally {
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Source</Label>
        <Select value={formData.source} onValueChange={(v) => setFormData({ ...formData, source: v })}>
          <SelectTrigger data-testid="inbox-source">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="email">Email</SelectItem>
            <SelectItem value="website">Site Web</SelectItem>
            <SelectItem value="phone">Téléphone</SelectItem>
            <SelectItem value="api">API externe</SelectItem>
            <SelectItem value="social">Réseaux sociaux</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Email expéditeur</Label>
          <Input
            type="email"
            value={formData.sender_email}
            onChange={(e) => setFormData({ ...formData, sender_email: e.target.value })}
            placeholder="client@exemple.com"
            data-testid="inbox-sender-email"
          />
        </div>
        <div className="space-y-2">
          <Label>Nom expéditeur</Label>
          <Input
            value={formData.sender_name}
            onChange={(e) => setFormData({ ...formData, sender_name: e.target.value })}
            placeholder="Jean Dupont"
            data-testid="inbox-sender-name"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Téléphone</Label>
        <Input
          value={formData.sender_phone}
          onChange={(e) => setFormData({ ...formData, sender_phone: e.target.value })}
          placeholder="+33 6 12 34 56 78"
          data-testid="inbox-sender-phone"
        />
      </div>

      <div className="space-y-2">
        <Label>Message / Demande *</Label>
        <Textarea
          value={formData.raw_content}
          onChange={(e) => setFormData({ ...formData, raw_content: e.target.value })}
          rows={6}
          required
          placeholder="Bonjour, je recherche un appartement T3 dans le 7ème arrondissement de Lyon, budget 350 000€ maximum. Je souhaite emménager avant fin mars..."
          data-testid="inbox-content"
        />
        <p className="text-xs text-slate-500">
          L'IA extraira automatiquement les informations clés (budget, type de bien, zone, urgence...)
        </p>
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
        <Button type="submit" disabled={processing} data-testid="inbox-submit">
          {processing ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
              Analyse IA en cours...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              Traiter avec IA
            </>
          )}
        </Button>
      </div>
    </form>
  );
};

const ProcessedLeadCard = ({ result }) => {
  const { lead, extracted_data, matching_properties, ai_scoring } = result;

  return (
    <Card className="border-emerald-200 bg-emerald-50/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            Lead créé avec succès
          </CardTitle>
          <Badge className={gradeColors[ai_scoring.grade]}>
            Grade {ai_scoring.grade}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Lead Info */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-slate-500" />
            <span className="font-medium">{lead.first_name} {lead.last_name}</span>
          </div>
          {lead.email && (
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-slate-500" />
              <span className="text-sm">{lead.email}</span>
            </div>
          )}
          {lead.phone && (
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-slate-500" />
              <span className="text-sm">{lead.phone}</span>
            </div>
          )}
          {(lead.budget_min || lead.budget_max) && (
            <div className="flex items-center gap-2">
              <Euro className="w-4 h-4 text-slate-500" />
              <span className="text-sm">
                {lead.budget_min?.toLocaleString() || '?'} - {lead.budget_max?.toLocaleString() || '?'} €
              </span>
            </div>
          )}
        </div>

        {/* AI Scoring */}
        <div className="bg-white rounded-lg p-4 border border-emerald-200">
          <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            Analyse IA
          </h4>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-mono font-bold">{ai_scoring.score}</p>
              <p className="text-xs text-slate-500">Score</p>
            </div>
            <div>
              <p className="text-2xl font-mono font-bold">{Math.round(ai_scoring.probability * 100)}%</p>
              <p className="text-xs text-slate-500">Probabilité</p>
            </div>
            <div>
              <Badge variant="outline" className="text-base">
                {ai_scoring.action === 'call' && '📞 Appeler'}
                {ai_scoring.action === 'email' && '✉️ Email'}
                {ai_scoring.action === 'sms' && '💬 SMS'}
                {ai_scoring.action === 'visit' && '🏠 Visite'}
              </Badge>
              <p className="text-xs text-slate-500 mt-1">Action suggérée</p>
            </div>
          </div>
        </div>

        {/* Matching Properties */}
        {matching_properties && matching_properties.length > 0 && (
          <div className="bg-white rounded-lg p-4 border border-emerald-200">
            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-500" />
              Biens correspondants ({matching_properties.length})
            </h4>
            <div className="space-y-2">
              {matching_properties.slice(0, 3).map((match, i) => (
                <div key={i} className="flex items-center justify-between text-sm p-2 bg-slate-50 rounded">
                  <span className="font-medium truncate flex-1">{match.property_data?.title || 'Bien'}</span>
                  <Badge variant="secondary">{match.score}% match</Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const InboxItemCard = ({ item }) => {
  const SourceIcon = sourceIcons[item.source] || Mail;
  
  return (
    <div className={`p-4 border-b border-slate-100 hover:bg-slate-50 transition-colors ${item.processed ? 'opacity-60' : ''}`}>
      <div className="flex items-start gap-4">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${item.processed ? 'bg-emerald-100' : 'bg-blue-100'}`}>
          {item.processed ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          ) : (
            <SourceIcon className="w-5 h-5 text-blue-600" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <p className="font-medium">{item.sender_name || item.sender_email || 'Inconnu'}</p>
            <span className="text-xs text-slate-400">
              {new Date(item.received_at).toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
          <p className="text-sm text-slate-600 line-clamp-2">{item.raw_content}</p>
          {item.ai_extraction && (
            <div className="flex flex-wrap gap-2 mt-2">
              {item.ai_extraction.budget_max && (
                <Badge variant="outline" className="text-xs">
                  Budget: {item.ai_extraction.budget_max.toLocaleString()}€
                </Badge>
              )}
              {item.ai_extraction.property_type && (
                <Badge variant="outline" className="text-xs">
                  {item.ai_extraction.property_type}
                </Badge>
              )}
              {item.ai_extraction.urgency && (
                <Badge variant="outline" className="text-xs">
                  Urgence: {item.ai_extraction.urgency}
                </Badge>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const InboxPage = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [processedResult, setProcessedResult] = useState(null);
  const [activeTab, setActiveTab] = useState('all');

  const fetchItems = useCallback(async () => {
    try {
      const params = {};
      if (activeTab === 'pending') params.processed = false;
      if (activeTab === 'processed') params.processed = true;
      
      const response = await inboxService.getItems(params);
      setItems(response.data);
    } catch (error) {
      toast.error('Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleProcessItem = async (data) => {
    try {
      const response = await inboxService.processItem(data);
      setProcessedResult(response.data);
      toast.success('Lead traité avec succès par l\'IA');
      fetchItems();
    } catch (error) {
      toast.error('Erreur lors du traitement');
      throw error;
    }
  };

  const pendingCount = items.filter(i => !i.processed).length;

  return (
    <div className="space-y-6" data-testid="inbox-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight flex items-center gap-3">
            <Inbox className="w-8 h-8" />
            Inbox Intelligent
          </h1>
          <p className="text-slate-600 mt-1">
            Traitez vos leads entrants avec l'IA
            {pendingCount > 0 && (
              <Badge variant="destructive" className="ml-2">{pendingCount} en attente</Badge>
            )}
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) setProcessedResult(null); }}>
          <DialogTrigger asChild>
            <Button data-testid="new-inbox-item">
              <Send className="w-4 h-4 mr-2" />
              Nouvelle Demande
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                Traiter une nouvelle demande
              </DialogTitle>
            </DialogHeader>
            {processedResult ? (
              <ProcessedLeadCard result={processedResult} />
            ) : (
              <InboxForm
                onSubmit={handleProcessItem}
                onClose={() => setIsDialogOpen(false)}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">Tous</TabsTrigger>
          <TabsTrigger value="pending" className="relative">
            En attente
            {pendingCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                {pendingCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="processed">Traités</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-4">
          <Card>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-8 text-center">
                  <div className="w-8 h-8 border-2 border-slate-300 border-t-slate-900 rounded-full animate-spin mx-auto" />
                  <p className="text-sm text-slate-500 mt-2">Chargement...</p>
                </div>
              ) : items.length > 0 ? (
                <ScrollArea className="max-h-[60vh]">
                  {items.map((item) => (
                    <InboxItemCard key={item.id} item={item} />
                  ))}
                </ScrollArea>
              ) : (
                <div className="p-12 text-center">
                  <Inbox className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500">Aucun élément dans l'inbox</p>
                  <Button className="mt-4" onClick={() => setIsDialogOpen(true)}>
                    <Send className="w-4 h-4 mr-2" />
                    Ajouter une demande
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Info Card */}
      <Card className="bg-gradient-to-br from-slate-900 to-slate-800 text-white">
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-amber-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h3 className="font-semibold text-lg mb-1">Intelligence Invisible</h3>
              <p className="text-slate-300 text-sm">
                L'IA analyse automatiquement chaque demande entrante pour extraire : nom, budget, 
                type de bien, zones préférées, urgence. Elle attribue un score et suggère la meilleure 
                action à entreprendre. Les biens correspondants sont identifiés instantanément.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
