import { useState, useEffect } from 'react';
import { transactionsService, leadsService, propertiesService } from '../services/api';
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
import { Plus, GripVertical, Euro, Calendar } from 'lucide-react';

const pipelineStages = [
  { value: 'prospect', label: 'Prospect', color: 'bg-slate-100' },
  { value: 'visit_scheduled', label: 'Visite planifiée', color: 'bg-amber-50' },
  { value: 'offer_made', label: 'Offre faite', color: 'bg-blue-50' },
  { value: 'negotiation', label: 'Négociation', color: 'bg-purple-50' },
  { value: 'contract_signed', label: 'Compromis signé', color: 'bg-emerald-50' },
  { value: 'completed', label: 'Finalisé', color: 'bg-green-100' },
];

const transactionTypes = [
  { value: 'sale', label: 'Vente' },
  { value: 'rental', label: 'Location' },
];

const TransactionForm = ({ onSubmit, onClose, leads, properties, initialData }) => {
  const [formData, setFormData] = useState(initialData || {
    property_id: '',
    client_id: '',
    transaction_type: 'sale',
    status: 'prospect',
    amount: '',
    commission: '',
    notes: '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      ...formData,
      amount: formData.amount ? parseFloat(formData.amount) : null,
      commission: formData.commission ? parseFloat(formData.commission) : null,
    };
    onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="client_id">Client *</Label>
        <Select value={formData.client_id} onValueChange={(v) => setFormData({ ...formData, client_id: v })}>
          <SelectTrigger data-testid="transaction-client">
            <SelectValue placeholder="Sélectionner un client..." />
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

      <div className="space-y-2">
        <Label htmlFor="property_id">Bien *</Label>
        <Select value={formData.property_id} onValueChange={(v) => setFormData({ ...formData, property_id: v })}>
          <SelectTrigger data-testid="transaction-property">
            <SelectValue placeholder="Sélectionner un bien..." />
          </SelectTrigger>
          <SelectContent>
            {properties.map((prop) => (
              <SelectItem key={prop.id} value={prop.id}>
                {prop.title} - {prop.city}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="transaction_type">Type</Label>
          <Select value={formData.transaction_type} onValueChange={(v) => setFormData({ ...formData, transaction_type: v })}>
            <SelectTrigger data-testid="transaction-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {transactionTypes.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Étape</Label>
          <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
            <SelectTrigger data-testid="transaction-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pipelineStages.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="amount">Montant (€)</Label>
          <Input
            id="amount"
            type="number"
            value={formData.amount}
            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
            data-testid="transaction-amount"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="commission">Commission (€)</Label>
          <Input
            id="commission"
            type="number"
            value={formData.commission}
            onChange={(e) => setFormData({ ...formData, commission: e.target.value })}
            data-testid="transaction-commission"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          rows={3}
          data-testid="transaction-notes"
        />
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
        <Button type="submit" data-testid="transaction-submit">
          {initialData ? 'Mettre à jour' : 'Créer la transaction'}
        </Button>
      </div>
    </form>
  );
};

const TransactionCard = ({ transaction, leads, properties, onUpdate }) => {
  const lead = leads.find(l => l.id === transaction.client_id);
  const property = properties.find(p => p.id === transaction.property_id);

  const handleStageChange = async (newStatus) => {
    try {
      await transactionsService.update(transaction.id, { ...transaction, status: newStatus });
      onUpdate();
      toast.success('Transaction mise à jour');
    } catch (error) {
      toast.error('Erreur lors de la mise à jour');
    }
  };

  return (
    <div 
      className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 mb-3 cursor-pointer hover:border-slate-400 transition-colors"
      data-testid={`transaction-card-${transaction.id}`}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <GripVertical className="w-4 h-4 text-slate-300" />
          <Badge variant="outline" className="text-xs">
            {transaction.transaction_type === 'sale' ? 'Vente' : 'Location'}
          </Badge>
        </div>
      </div>
      
      <h4 className="font-medium text-sm">
        {lead ? `${lead.first_name} ${lead.last_name}` : 'Client inconnu'}
      </h4>
      <p className="text-xs text-slate-500 mt-1 truncate">
        {property ? property.title : 'Bien inconnu'}
      </p>
      
      {transaction.amount && (
        <div className="flex items-center gap-1 mt-3 text-sm font-mono font-medium">
          <Euro className="w-3 h-3" />
          {transaction.amount.toLocaleString('fr-FR')}
        </div>
      )}
      
      <div className="flex items-center gap-1 mt-2 text-xs text-slate-400">
        <Calendar className="w-3 h-3" />
        {new Date(transaction.created_at).toLocaleDateString('fr-FR')}
      </div>
    </div>
  );
};

const PipelineColumn = ({ stage, transactions, leads, properties, onUpdate }) => {
  const stageTransactions = transactions.filter(t => t.status === stage.value);
  
  return (
    <div className={`rounded-lg p-4 min-w-[280px] ${stage.color}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-sm">{stage.label}</h3>
        <Badge variant="secondary" className="bg-white">
          {stageTransactions.length}
        </Badge>
      </div>
      <ScrollArea className="pipeline-column">
        {stageTransactions.map((transaction) => (
          <TransactionCard
            key={transaction.id}
            transaction={transaction}
            leads={leads}
            properties={properties}
            onUpdate={onUpdate}
          />
        ))}
        {stageTransactions.length === 0 && (
          <p className="text-sm text-slate-400 text-center py-8">
            Aucune transaction
          </p>
        )}
      </ScrollArea>
    </div>
  );
};

export const TransactionsPage = () => {
  const [transactions, setTransactions] = useState([]);
  const [leads, setLeads] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);

  const fetchData = async () => {
    try {
      const [transRes, leadsRes, propsRes] = await Promise.all([
        transactionsService.getAll(),
        leadsService.getAll(),
        propertiesService.getAll(),
      ]);
      setTransactions(transRes.data);
      setLeads(leadsRes.data);
      setProperties(propsRes.data);
    } catch (error) {
      toast.error('Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateOrUpdate = async (data) => {
    try {
      if (editingTransaction) {
        await transactionsService.update(editingTransaction.id, data);
        toast.success('Transaction mise à jour');
      } else {
        await transactionsService.create(data);
        toast.success('Transaction créée');
      }
      setIsDialogOpen(false);
      setEditingTransaction(null);
      fetchData();
    } catch (error) {
      toast.error('Erreur lors de la sauvegarde');
    }
  };

  // Calculate total pipeline value
  const totalValue = transactions
    .filter(t => !['completed', 'cancelled'].includes(t.status))
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  return (
    <div className="space-y-6" data-testid="transactions-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Pipeline Transactions</h1>
          <p className="text-slate-600 mt-1">
            {transactions.length} transactions • {totalValue.toLocaleString('fr-FR')} € en cours
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) setEditingTransaction(null); }}>
          <DialogTrigger asChild>
            <Button data-testid="create-transaction-button">
              <Plus className="w-4 h-4 mr-2" />
              Nouvelle Transaction
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingTransaction ? 'Modifier la transaction' : 'Nouvelle transaction'}</DialogTitle>
            </DialogHeader>
            <TransactionForm
              onSubmit={handleCreateOrUpdate}
              onClose={() => { setIsDialogOpen(false); setEditingTransaction(null); }}
              leads={leads}
              properties={properties}
              initialData={editingTransaction}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Kanban Board */}
      {loading ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {pipelineStages.slice(0, 4).map((stage, i) => (
            <div key={i} className="rounded-lg p-4 min-w-[280px] bg-slate-100">
              <div className="h-6 w-24 bg-slate-200 rounded animate-pulse mb-4" />
              <div className="space-y-3">
                {[1, 2].map((j) => (
                  <div key={j} className="bg-white p-4 rounded-lg">
                    <div className="h-4 w-full bg-slate-200 rounded animate-pulse" />
                    <div className="h-3 w-2/3 bg-slate-200 rounded animate-pulse mt-2" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4" data-testid="pipeline-board">
          {pipelineStages.map((stage) => (
            <PipelineColumn
              key={stage.value}
              stage={stage}
              transactions={transactions}
              leads={leads}
              properties={properties}
              onUpdate={fetchData}
            />
          ))}
        </div>
      )}
    </div>
  );
};
