import { useState, useEffect } from 'react';
import { propertiesService } from '../services/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Card, CardContent } from '../components/ui/card';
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
import { toast } from 'sonner';
import { Plus, Search, MapPin, Bed, Bath, Maximize2, Filter, Eye } from 'lucide-react';

const statusOptions = [
  { value: 'available', label: 'Disponible' },
  { value: 'under_contract', label: 'Sous compromis' },
  { value: 'sold', label: 'Vendu' },
  { value: 'rented', label: 'Loué' },
];

const propertyTypes = [
  { value: 'apartment', label: 'Appartement' },
  { value: 'house', label: 'Maison' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'land', label: 'Terrain' },
];

const defaultImages = [
  'https://images.unsplash.com/photo-1766603636700-e9d80473f40f?crop=entropy&cs=srgb&fm=jpg&w=800&q=80',
  'https://images.unsplash.com/photo-1766603636584-38baba9fcfd4?crop=entropy&cs=srgb&fm=jpg&w=800&q=80',
  'https://images.unsplash.com/photo-1758448756207-54505680d130?crop=entropy&cs=srgb&fm=jpg&w=800&q=80',
  'https://images.pexels.com/photos/323780/pexels-photo-323780.jpeg?auto=compress&cs=tinysrgb&w=800',
];

const PropertyForm = ({ onSubmit, onClose, initialData }) => {
  const [formData, setFormData] = useState(initialData || {
    title: '',
    description: '',
    property_type: 'apartment',
    status: 'available',
    price: '',
    surface_area: '',
    rooms: '',
    bedrooms: '',
    bathrooms: '',
    address: '',
    city: '',
    postal_code: '',
    country: 'France',
    features: [],
    images: [],
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      ...formData,
      price: parseFloat(formData.price),
      surface_area: parseFloat(formData.surface_area),
      rooms: formData.rooms ? parseInt(formData.rooms) : null,
      bedrooms: formData.bedrooms ? parseInt(formData.bedrooms) : null,
      bathrooms: formData.bathrooms ? parseInt(formData.bathrooms) : null,
      images: formData.images.length > 0 ? formData.images : [defaultImages[Math.floor(Math.random() * defaultImages.length)]],
    };
    onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
      <div className="space-y-2">
        <Label htmlFor="title">Titre *</Label>
        <Input
          id="title"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="Appartement T3 avec vue mer"
          required
          data-testid="property-title"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="property_type">Type *</Label>
          <Select value={formData.property_type} onValueChange={(v) => setFormData({ ...formData, property_type: v })}>
            <SelectTrigger data-testid="property-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {propertyTypes.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Statut</Label>
          <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
            <SelectTrigger data-testid="property-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="price">Prix (€) *</Label>
          <Input
            id="price"
            type="number"
            value={formData.price}
            onChange={(e) => setFormData({ ...formData, price: e.target.value })}
            required
            data-testid="property-price"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="surface_area">Surface (m²) *</Label>
          <Input
            id="surface_area"
            type="number"
            value={formData.surface_area}
            onChange={(e) => setFormData({ ...formData, surface_area: e.target.value })}
            required
            data-testid="property-surface"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="rooms">Pièces</Label>
          <Input
            id="rooms"
            type="number"
            value={formData.rooms}
            onChange={(e) => setFormData({ ...formData, rooms: e.target.value })}
            data-testid="property-rooms"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bedrooms">Chambres</Label>
          <Input
            id="bedrooms"
            type="number"
            value={formData.bedrooms}
            onChange={(e) => setFormData({ ...formData, bedrooms: e.target.value })}
            data-testid="property-bedrooms"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bathrooms">SdB</Label>
          <Input
            id="bathrooms"
            type="number"
            value={formData.bathrooms}
            onChange={(e) => setFormData({ ...formData, bathrooms: e.target.value })}
            data-testid="property-bathrooms"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="address">Adresse *</Label>
        <Input
          id="address"
          value={formData.address}
          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          placeholder="123 Rue de la Paix"
          required
          data-testid="property-address"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="city">Ville *</Label>
          <Input
            id="city"
            value={formData.city}
            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
            required
            data-testid="property-city"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="postal_code">Code Postal *</Label>
          <Input
            id="postal_code"
            value={formData.postal_code}
            onChange={(e) => setFormData({ ...formData, postal_code: e.target.value })}
            required
            data-testid="property-postal"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={3}
          data-testid="property-description"
        />
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
        <Button type="submit" data-testid="property-submit">
          {initialData ? 'Mettre à jour' : 'Créer le bien'}
        </Button>
      </div>
    </form>
  );
};

const PropertyCard = ({ property, onClick }) => {
  const imageUrl = property.images?.[0] || defaultImages[0];
  
  return (
    <Card className="card-hover cursor-pointer overflow-hidden" onClick={onClick}>
      <div className="relative">
        <img
          src={imageUrl}
          alt={property.title}
          className="property-image w-full"
        />
        <Badge className={`absolute top-3 right-3 property-${property.status}`}>
          {statusOptions.find(s => s.value === property.status)?.label || property.status}
        </Badge>
        <div className="absolute bottom-3 left-3 flex items-center gap-1 bg-black/60 backdrop-blur-sm text-white text-xs px-2 py-1 rounded">
          <Eye className="w-3 h-3" />
          {property.views_count || 0}
        </div>
      </div>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-semibold text-lg">{property.title}</h3>
            <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
              <MapPin className="w-3 h-3" />
              {property.city}, {property.postal_code}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-4 mt-4 text-sm text-slate-600">
          <span className="flex items-center gap-1">
            <Maximize2 className="w-4 h-4" />
            {property.surface_area} m²
          </span>
          {property.bedrooms && (
            <span className="flex items-center gap-1">
              <Bed className="w-4 h-4" />
              {property.bedrooms}
            </span>
          )}
          {property.bathrooms && (
            <span className="flex items-center gap-1">
              <Bath className="w-4 h-4" />
              {property.bathrooms}
            </span>
          )}
        </div>
        
        <div className="mt-4 pt-4 border-t border-slate-100">
          <p className="text-2xl font-semibold font-mono">
            {property.price.toLocaleString('fr-FR')} €
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export const PropertiesPage = () => {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState(null);

  const fetchProperties = async () => {
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.property_type = typeFilter;
      const response = await propertiesService.getAll(params);
      setProperties(response.data);
    } catch (error) {
      toast.error('Erreur lors du chargement des biens');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties();
  }, [statusFilter, typeFilter]);

  const handleCreateOrUpdate = async (data) => {
    try {
      if (editingProperty) {
        await propertiesService.update(editingProperty.id, data);
        toast.success('Bien mis à jour');
      } else {
        await propertiesService.create(data);
        toast.success('Bien créé');
      }
      setIsDialogOpen(false);
      setEditingProperty(null);
      fetchProperties();
    } catch (error) {
      toast.error('Erreur lors de la sauvegarde');
    }
  };

  const handleEdit = (property) => {
    setEditingProperty(property);
    setIsDialogOpen(true);
  };

  const filteredProperties = properties.filter((property) => {
    const search = searchTerm.toLowerCase();
    return (
      property.title.toLowerCase().includes(search) ||
      property.city.toLowerCase().includes(search) ||
      property.address.toLowerCase().includes(search)
    );
  });

  return (
    <div className="space-y-6" data-testid="properties-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Biens Immobiliers</h1>
          <p className="text-slate-600 mt-1">{properties.length} biens au total</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) setEditingProperty(null); }}>
          <DialogTrigger asChild>
            <Button data-testid="create-property-button">
              <Plus className="w-4 h-4 mr-2" />
              Nouveau Bien
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingProperty ? 'Modifier le bien' : 'Nouveau bien'}</DialogTitle>
            </DialogHeader>
            <PropertyForm
              onSubmit={handleCreateOrUpdate}
              onClose={() => { setIsDialogOpen(false); setEditingProperty(null); }}
              initialData={editingProperty}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Rechercher un bien..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
            data-testid="search-properties"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px]" data-testid="filter-property-status">
            <Filter className="w-4 h-4 mr-2" />
            <SelectValue placeholder="Statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">Tous les statuts</SelectItem>
            {statusOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[160px]" data-testid="filter-property-type">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">Tous les types</SelectItem>
            {propertyTypes.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Properties Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <div className="aspect-video bg-slate-200 animate-pulse" />
              <CardContent className="p-5">
                <div className="animate-pulse space-y-3">
                  <div className="h-5 bg-slate-200 rounded w-3/4" />
                  <div className="h-4 bg-slate-200 rounded w-1/2" />
                  <div className="h-8 bg-slate-200 rounded w-1/3 mt-4" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredProperties.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="properties-grid">
          {filteredProperties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              onClick={() => handleEdit(property)}
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <p className="text-slate-500">Aucun bien trouvé.</p>
            <Button className="mt-4" onClick={() => setIsDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Ajouter votre premier bien
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
