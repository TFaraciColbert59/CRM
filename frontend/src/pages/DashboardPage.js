import { useState, useEffect } from 'react';
import { dashboardService, leadsService } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/skeleton';
import { Progress } from '../components/ui/progress';
import {
  Users,
  Building2,
  FileText,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Sparkles,
  Target,
  AlertTriangle,
  CheckCircle2,
  Phone,
  Mail,
  Inbox,
} from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

const gradeColors = {
  A: 'bg-emerald-500',
  B: 'bg-blue-500',
  C: 'bg-amber-500',
  D: 'bg-slate-400',
};

const KPICard = ({ title, value, icon: Icon, trend, trendUp, subtitle, onClick }) => (
  <Card className={`card-hover ${onClick ? 'cursor-pointer' : ''}`} onClick={onClick}>
    <CardContent className="p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 uppercase tracking-wide">{title}</p>
          <p className="kpi-value mt-2">{value}</p>
          {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
        </div>
        <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
          <Icon className="w-6 h-6 text-slate-700" strokeWidth={1.5} />
        </div>
      </div>
      {trend !== undefined && (
        <div className="flex items-center gap-1 mt-4">
          {trendUp ? (
            <ArrowUpRight className="w-4 h-4 text-emerald-600" />
          ) : (
            <ArrowDownRight className="w-4 h-4 text-red-500" />
          )}
          <span className={`text-sm font-medium ${trendUp ? 'text-emerald-600' : 'text-red-500'}`}>
            {trend}%
          </span>
          <span className="text-sm text-slate-500">vs mois dernier</span>
        </div>
      )}
    </CardContent>
  </Card>
);

const ActivityItem = ({ activity }) => {
  const typeColors = {
    lead: 'bg-blue-100 text-blue-700',
    transaction: 'bg-emerald-100 text-emerald-700',
    property: 'bg-purple-100 text-purple-700',
  };

  return (
    <div className="flex items-start gap-4 py-3">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${typeColors[activity.type] || 'bg-slate-100'}`}>
        {activity.type === 'lead' && <Users className="w-4 h-4" />}
        {activity.type === 'transaction' && <FileText className="w-4 h-4" />}
        {activity.type === 'property' && <Building2 className="w-4 h-4" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-900 truncate">{activity.title}</p>
        {activity.subtitle && (
          <p className="text-xs text-slate-500">{activity.subtitle}</p>
        )}
        <p className="text-xs text-slate-400 mt-0.5">
          {new Date(activity.timestamp).toLocaleDateString('fr-FR', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </p>
      </div>
    </div>
  );
};

const HotLeadCard = ({ lead, onScore, onContact }) => {
  const [scoring, setScoring] = useState(false);

  const handleScore = async () => {
    setScoring(true);
    try {
      const result = await onScore(lead.id);
      toast.success(`Lead scoré: ${result.ai_score}/100`);
    } catch (error) {
      toast.error('Erreur lors du scoring');
    } finally {
      setScoring(false);
    }
  };

  const getScoreClass = (score) => {
    if (score >= 70) return 'bg-emerald-500 text-white';
    if (score >= 40) return 'bg-amber-500 text-white';
    return 'bg-slate-300 text-slate-700';
  };

  const getGradeClass = (grade) => gradeColors[grade] || 'bg-slate-300';

  return (
    <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-slate-200 hover:border-slate-300 transition-colors">
      <div className="flex items-center gap-4">
        {lead.ai_score !== null && lead.ai_score !== undefined ? (
          <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold ${getScoreClass(lead.ai_score)}`}>
            {lead.ai_score}
          </div>
        ) : (
          <Button
            variant="outline"
            size="sm"
            onClick={handleScore}
            disabled={scoring}
            className="h-12 w-12 p-0 rounded-full"
            data-testid={`score-lead-${lead.id}`}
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
            <p className="font-medium">{lead.first_name} {lead.last_name}</p>
            {lead.ai_grade && (
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white ${getGradeClass(lead.ai_grade)}`}>
                {lead.ai_grade}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500">{lead.email || lead.phone || 'Pas de contact'}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {lead.ai_suggested_action && (
          <Badge variant="outline" className="capitalize">
            {lead.ai_suggested_action === 'call' && <Phone className="w-3 h-3 mr-1" />}
            {lead.ai_suggested_action === 'email' && <Mail className="w-3 h-3 mr-1" />}
            {lead.ai_suggested_action}
          </Badge>
        )}
        <Badge className={`status-${lead.status}`}>{lead.status}</Badge>
      </div>
    </div>
  );
};

const LeadDistributionChart = ({ distribution }) => {
  const grades = ['A', 'B', 'C', 'D'];
  const total = Object.values(distribution).reduce((a, b) => a + b, 0) || 1;

  return (
    <div className="space-y-3">
      {grades.map((grade) => {
        const count = distribution[grade] || 0;
        const percentage = Math.round((count / total) * 100);
        return (
          <div key={grade} className="flex items-center gap-3">
            <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white ${gradeColors[grade]}`}>
              {grade}
            </span>
            <div className="flex-1">
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="text-slate-600">Grade {grade}</span>
                <span className="font-mono font-medium">{count}</span>
              </div>
              <Progress value={percentage} className="h-2" />
            </div>
            <span className="text-sm text-slate-500 w-12 text-right">{percentage}%</span>
          </div>
        );
      })}
    </div>
  );
};

export const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [hotLeads, setHotLeads] = useState([]);
  const [distribution, setDistribution] = useState({});
  const [hotAlerts, setHotAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [statsRes, activitiesRes, leadsRes, distRes, alertsRes] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getRecentActivity(),
        leadsService.getAll({ limit: 5, sort_by: 'ai_score', sort_order: 'desc' }),
        dashboardService.getLeadDistribution(),
        leadsService.getHotAlerts(2),
      ]);
      setStats(statsRes.data);
      setActivities(activitiesRes.data);
      setHotLeads(leadsRes.data);
      setDistribution(distRes.data);
      setHotAlerts(alertsRes.data);
    } catch (error) {
      toast.error('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleScoreLead = async (leadId) => {
    const result = await leadsService.scoreWithAI(leadId);
    fetchData();
    return result.data;
  };

  if (loading) {
    return (
      <div className="space-y-8" data-testid="dashboard-loading">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-4 w-20 mb-4" />
                <Skeleton className="h-10 w-24 mb-2" />
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="dashboard">
      {/* Header */}
      <div className="animate-fade-in">
        <h1 className="text-3xl font-semibold tracking-tight">
          Bonjour, {user?.first_name}
        </h1>
        <p className="text-slate-600 mt-1">
          Voici votre activité pour aujourd'hui.
        </p>
      </div>

      {/* Hot Alerts Banner */}
      {hotAlerts.length > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              <div>
                <p className="font-medium text-red-800">
                  {hotAlerts.length} lead(s) chaud(s) non contacté(s) depuis +2h
                </p>
                <p className="text-sm text-red-600">Action urgente recommandée</p>
              </div>
            </div>
            <Button variant="destructive" size="sm" onClick={() => navigate('/leads')}>
              Voir les leads
            </Button>
          </CardContent>
        </Card>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard
          title="Total Leads"
          value={stats?.total_leads || 0}
          icon={Users}
          subtitle={`${stats?.new_leads_this_month || 0} ce mois`}
          trend={12}
          trendUp={true}
          onClick={() => navigate('/leads')}
        />
        <KPICard
          title="Biens"
          value={stats?.total_properties || 0}
          icon={Building2}
          subtitle={`${stats?.available_properties || 0} disponibles`}
          onClick={() => navigate('/properties')}
        />
        <KPICard
          title="Transactions"
          value={stats?.active_transactions || 0}
          icon={FileText}
          subtitle="en cours"
          onClick={() => navigate('/transactions')}
        />
        <KPICard
          title="Taux Conversion"
          value={`${stats?.conversion_rate || 0}%`}
          icon={TrendingUp}
          trend={stats?.conversion_rate > 10 ? 5 : -2}
          trendUp={stats?.conversion_rate > 10}
        />
      </div>

      {/* Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Hot Leads */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-lg font-semibold">Leads Prioritaires</CardTitle>
              <CardDescription>Triés par score IA</CardDescription>
            </div>
            <Badge variant="secondary" className="flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              IA Scoring
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3" data-testid="hot-leads">
            {hotLeads.length > 0 ? (
              hotLeads.map((lead) => (
                <HotLeadCard key={lead.id} lead={lead} onScore={handleScoreLead} />
              ))
            ) : (
              <div className="text-center py-8">
                <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-sm text-slate-500">
                  Aucun lead pour le moment.
                </p>
                <Button className="mt-3" size="sm" onClick={() => navigate('/inbox')}>
                  <Inbox className="w-4 h-4 mr-2" />
                  Traiter l'inbox
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Column */}
        <div className="lg:col-span-5 space-y-6">
          {/* Lead Distribution */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <Target className="w-4 h-4" />
                Distribution Leads
              </CardTitle>
            </CardHeader>
            <CardContent>
              <LeadDistributionChart distribution={distribution} />
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Activité Récente
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100" data-testid="recent-activity">
              {activities.length > 0 ? (
                activities.slice(0, 5).map((activity, index) => (
                  <ActivityItem key={index} activity={activity} />
                ))
              ) : (
                <p className="text-sm text-slate-500 py-8 text-center">
                  Aucune activité récente.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Quick Actions */}
      <Card className="bg-gradient-to-br from-slate-900 to-slate-800 text-white">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-amber-500/20 rounded-lg flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-amber-400" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Intelligence Invisible</h3>
                <p className="text-slate-300 text-sm">
                  L'IA analyse vos leads, suggère les meilleures actions et identifie les biens correspondants automatiquement.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => navigate('/inbox')}>
                <Inbox className="w-4 h-4 mr-2" />
                Inbox
              </Button>
              <Button variant="secondary" onClick={() => navigate('/leads')}>
                <Users className="w-4 h-4 mr-2" />
                Leads
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
