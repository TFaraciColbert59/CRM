import { useState, useEffect } from 'react';
import { communicationsService, leadsService } from '../services/api';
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
import { toast } from 'sonner';
import { Plus, Mail, Phone, Calendar, MessageSquare, ArrowUpRight, ArrowDownLeft } from 'lucide-react';

const communicationTypes = [
  { value: 'email', label: 'Email', icon: Mail },
  { value: 'phone', label: 'Téléphone', icon: Phone },
  { value: 'meeting', label: 'Rendez-vous', icon: Calendar },
  { value: 'sms', label: 'SMS', icon: MessageSquare },
];

const CommunicationForm = ({ onSubmit, onClose, leads }) => {
  const [formData, setFormData] = useState({
    contact_id: '',
    contact_type: 'lead',
    communication_type: 'email',
    subject: '',
    content: '',
    direction: 'outbound',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="contact_id">Contact *</Label>
        <Select value={formData.contact_id} onValueChange={(v) => setFormData({ ...formData, contact_id: v })}>
          <SelectTrigger data-testid="comm-contact">
            <SelectValue placeholder="Sélectionner un contact..." />
          </SelectTrigger>
          <SelectContent>
            {leads.map((lead) => (
              <SelectItem key={lead.id} value={lead.id}>
                {lead.first_name} {lead.last_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="communication_type">Type</Label>
          <Select value={formData.communication_type} onValueChange={(v) => setFormData({ ...formData, communication_type: v })}>
            <SelectTrigger data-testid="comm-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {communicationTypes.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="direction">Direction</Label>
          <Select value={formData.direction} onValueChange={(v) => setFormData({ ...formData, direction: v })}>
            <SelectTrigger data-testid="comm-direction">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="outbound">Sortant</SelectItem>
              <SelectItem value="inbound">Entrant</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="subject">Sujet</Label>
        <Input
          id="subject"
          value={formData.subject}
          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
          placeholder="Objet de la communication"
          data-testid="comm-subject"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="content">Contenu *</Label>
        <Textarea
          id="content"
          value={formData.content}
          onChange={(e) => setFormData({ ...formData, content: e.target.value })}
          rows={5}
          required
          data-testid="comm-content"
        />
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
        <Button type="submit" data-testid="comm-submit">
          Enregistrer
        </Button>
      </div>
    </form>
  );
};

const CommunicationCard = ({ communication, leads }) => {
  const lead = leads.find(l => l.id === communication.contact_id);
  const TypeIcon = communicationTypes.find(t => t.value === communication.communication_type)?.icon || MessageSquare;
  
  return (
    <div className="flex gap-4 p-4 border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors">
      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
        communication.direction === 'outbound' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'
      }`}>
        <TypeIcon className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-medium">
                {lead ? `${lead.first_name} ${lead.last_name}` : 'Contact inconnu'}
              </h4>
              {communication.direction === 'outbound' ? (
                <ArrowUpRight className="w-3 h-3 text-blue-600" />
              ) : (
                <ArrowDownLeft className="w-3 h-3 text-emerald-600" />
              )}
            </div>
            {communication.subject && (
              <p className="text-sm font-medium text-slate-700 mt-1">{communication.subject}</p>
            )}
          </div>
          <span className="text-xs text-slate-400">
            {new Date(communication.created_at).toLocaleDateString('fr-FR', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        </div>
        <p className="text-sm text-slate-600 mt-2 line-clamp-2">{communication.content}</p>
        <Badge variant="outline" className="mt-2 text-xs">
          {communicationTypes.find(t => t.value === communication.communication_type)?.label || communication.communication_type}
        </Badge>
      </div>
    </div>
  );
};

export const CommunicationsPage = () => {
  const [communications, setCommunications] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState('');

  const fetchData = async () => {
    try {
      const [commsRes, leadsRes] = await Promise.all([
        communicationsService.getAll(),
        leadsService.getAll(),
      ]);
      setCommunications(commsRes.data);
      setLeads(leadsRes.data);
    } catch (error) {
      toast.error('Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreate = async (data) => {
    try {
      await communicationsService.create(data);
      toast.success('Communication enregistrée');
      setIsDialogOpen(false);
      fetchData();
    } catch (error) {
      toast.error('Erreur lors de l\'enregistrement');
    }
  };

  const filteredCommunications = typeFilter
    ? communications.filter(c => c.communication_type === typeFilter)
    : communications;

  // Group by date
  const groupedByDate = filteredCommunications.reduce((acc, comm) => {
    const date = new Date(comm.created_at).toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    if (!acc[date]) acc[date] = [];
    acc[date].push(comm);
    return acc;
  }, {});

  return (
    <div className="space-y-6" data-testid="communications-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Communications</h1>
          <p className="text-slate-600 mt-1">{communications.length} interactions enregistrées</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="create-comm-button">
              <Plus className="w-4 h-4 mr-2" />
              Nouvelle Communication
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Nouvelle communication</DialogTitle>
            </DialogHeader>
            <CommunicationForm
              onSubmit={handleCreate}
              onClose={() => setIsDialogOpen(false)}
              leads={leads}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="flex gap-2">
          <Button
            variant={typeFilter === '' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTypeFilter('')}
            data-testid="filter-all"
          >
            Tous
          </Button>
          {communicationTypes.map((type) => (
            <Button
              key={type.value}
              variant={typeFilter === type.value ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTypeFilter(type.value)}
              data-testid={`filter-${type.value}`}
            >
              <type.icon className="w-4 h-4 mr-1" />
              {type.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Communications List */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex gap-4 animate-pulse">
                  <div className="w-10 h-10 bg-slate-200 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-200 rounded w-1/4" />
                    <div className="h-3 bg-slate-200 rounded w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : Object.keys(groupedByDate).length > 0 ? (
            <ScrollArea className="max-h-[70vh]">
              {Object.entries(groupedByDate).map(([date, comms]) => (
                <div key={date}>
                  <div className="px-4 py-2 bg-slate-50 border-b border-slate-100">
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{date}</p>
                  </div>
                  {comms.map((comm) => (
                    <CommunicationCard key={comm.id} communication={comm} leads={leads} />
                  ))}
                </div>
              ))}
            </ScrollArea>
          ) : (
            <div className="p-12 text-center">
              <p className="text-slate-500">Aucune communication enregistrée.</p>
              <Button className="mt-4" onClick={() => setIsDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Enregistrer une communication
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
