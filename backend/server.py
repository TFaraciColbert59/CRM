from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, BackgroundTasks, WebSocket, WebSocketDisconnect
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import json
import asyncio
from enum import Enum

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'fallback_secret_key')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Create the main app
app = FastAPI(title="CRM Immobilier - Invisible Intelligence")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# WebSocket Connection Manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}

    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        self.active_connections[user_id] = websocket

    def disconnect(self, user_id: str):
        if user_id in self.active_connections:
            del self.active_connections[user_id]

    async def send_personal_message(self, message: dict, user_id: str):
        if user_id in self.active_connections:
            await self.active_connections[user_id].send_json(message)

    async def broadcast(self, message: dict):
        for connection in self.active_connections.values():
            await connection.send_json(message)

manager = ConnectionManager()

# ============== ENUMS ==============

class LeadScore(str, Enum):
    A = "A"  # Hot - High priority
    B = "B"  # Warm - Medium priority
    C = "C"  # Cold - Low priority
    D = "D"  # Inactive

class LeadSource(str, Enum):
    WEBSITE = "website"
    EMAIL = "email"
    REFERRAL = "referral"
    SOCIAL = "social"
    ADS = "ads"
    API = "api"
    PHONE = "phone"
    WALK_IN = "walk_in"

class ActionType(str, Enum):
    CALL = "call"
    EMAIL = "email"
    SMS = "sms"
    VISIT = "visit"
    WHATSAPP = "whatsapp"
    MEETING = "meeting"

class UrgencyLevel(str, Enum):
    CRITICAL = "critical"  # < 1 week
    HIGH = "high"          # < 1 month
    MEDIUM = "medium"      # 1-3 months
    LOW = "low"            # > 3 months

# ============== MODELS ==============

# User Models
class UserBase(BaseModel):
    email: EmailStr
    first_name: str
    last_name: str
    role: str = "agent"

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(UserBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    is_active: bool = True

class UserResponse(UserBase):
    id: str
    created_at: str
    is_active: bool

# Enhanced Lead Models
class LeadBase(BaseModel):
    first_name: str
    last_name: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    source: str = "website"
    status: str = "new"
    budget_min: Optional[float] = None
    budget_max: Optional[float] = None
    property_type: Optional[str] = None
    notes: Optional[str] = None
    # New fields for intelligent inbox
    preferred_zones: List[str] = []
    urgency: Optional[str] = None  # critical, high, medium, low
    desired_surface_min: Optional[float] = None
    desired_surface_max: Optional[float] = None
    desired_rooms: Optional[int] = None
    raw_message: Optional[str] = None  # Original message/inquiry

class LeadCreate(LeadBase):
    pass

class Lead(LeadBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    assigned_to: Optional[str] = None
    # AI-powered fields
    ai_score: Optional[int] = None  # 0-100
    ai_grade: Optional[str] = None  # A/B/C/D
    ai_suggested_action: Optional[str] = None
    ai_conversion_probability: Optional[float] = None  # 0-1
    ai_extracted_data: Optional[dict] = None
    # Tracking
    last_contact: Optional[str] = None
    contact_count: int = 0
    is_duplicate: bool = False
    duplicate_of: Optional[str] = None
    # Matching
    matched_properties: List[str] = []
    match_scores: Dict[str, float] = {}

# Property Models (Enhanced)
class PropertyBase(BaseModel):
    title: str
    description: Optional[str] = None
    property_type: str
    status: str = "available"
    price: float
    surface_area: float
    rooms: Optional[int] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    address: str
    city: str
    postal_code: str
    country: str = "France"
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    features: List[str] = []
    images: List[str] = []
    # New fields for matching
    zones: List[str] = []  # Neighborhoods/areas

class PropertyCreate(PropertyBase):
    pass

class Property(PropertyBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    created_by: Optional[str] = None
    views_count: int = 0

# Transaction Models
class TransactionBase(BaseModel):
    property_id: str
    client_id: str
    transaction_type: str
    status: str = "prospect"
    amount: Optional[float] = None
    commission: Optional[float] = None
    notes: Optional[str] = None

class TransactionCreate(TransactionBase):
    pass

class Transaction(TransactionBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    assigned_to: Optional[str] = None

# Communication Models
class CommunicationBase(BaseModel):
    contact_id: str
    contact_type: str
    communication_type: str
    subject: Optional[str] = None
    content: str
    direction: str = "outbound"

class CommunicationCreate(CommunicationBase):
    pass

class Communication(CommunicationBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    created_by: Optional[str] = None

# Automated Workflow Models
class WorkflowStep(BaseModel):
    step_number: int
    action_type: str  # email, sms, whatsapp, call_reminder
    delay_hours: int  # Hours after previous step
    message_template: Optional[str] = None
    is_ai_generated: bool = False

class Workflow(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    trigger: str  # new_lead, no_response_24h, etc.
    steps: List[WorkflowStep]
    is_active: bool = True
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class ScheduledAction(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    lead_id: str
    workflow_id: str
    step_number: int
    action_type: str
    scheduled_at: str
    executed: bool = False
    executed_at: Optional[str] = None
    message_content: Optional[str] = None

# Inbox Item Model
class InboxItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    source: str
    raw_content: str
    sender_email: Optional[str] = None
    sender_phone: Optional[str] = None
    sender_name: Optional[str] = None
    received_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    processed: bool = False
    extracted_lead_id: Optional[str] = None
    ai_extraction: Optional[dict] = None

# Dashboard Stats Model
class DashboardStats(BaseModel):
    total_leads: int
    new_leads_this_month: int
    total_properties: int
    available_properties: int
    active_transactions: int
    revenue_this_month: float
    conversion_rate: float

# Match Result Model
class MatchResult(BaseModel):
    property_id: str
    property_title: str
    match_score: float
    match_reasons: List[str]
    property_data: dict

# Hot Lead Alert Model
class HotLeadAlert(BaseModel):
    lead_id: str
    lead_name: str
    hours_since_contact: float
    ai_score: int
    suggested_action: str
    urgency: str

# ============== AUTH HELPERS ==============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ============== AI SERVICES ==============

async def ai_extract_lead_data(raw_message: str) -> dict:
    """Use AI to extract structured data from raw message/inquiry"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            return {}
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"extract-{uuid.uuid4()}",
            system_message="""Tu es un expert en extraction de données immobilières.
            Extrais les informations suivantes du message client:
            - first_name: prénom
            - last_name: nom
            - email: email si présent
            - phone: téléphone si présent
            - budget_min: budget minimum en euros
            - budget_max: budget maximum en euros
            - property_type: type de bien (apartment, house, commercial, land)
            - preferred_zones: liste des zones/quartiers mentionnés
            - desired_surface_min: surface minimum en m²
            - desired_surface_max: surface maximum en m²
            - desired_rooms: nombre de pièces souhaité
            - urgency: urgence (critical si <1 semaine, high si <1 mois, medium si 1-3 mois, low si >3 mois)
            
            Réponds UNIQUEMENT en JSON valide, sans texte autour."""
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")
        
        message = UserMessage(text=f"Extrais les données de ce message client:\n\n{raw_message}")
        response = await chat.send_message(message)
        
        # Parse JSON response
        try:
            return json.loads(response.strip())
        except json.JSONDecodeError:
            # Try to extract JSON from response
            import re
            json_match = re.search(r'\{[\s\S]*\}', response)
            if json_match:
                return json.loads(json_match.group())
            return {}
            
    except Exception as e:
        logger.error(f"AI extraction error: {e}")
        return {}

async def ai_score_lead(lead: dict) -> dict:
    """Score lead with AI and get recommended action"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            return {"score": 50, "grade": "C", "action": "email", "probability": 0.3}
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"score-{lead.get('id', uuid.uuid4())}",
            system_message="""Tu es un expert en qualification de leads immobiliers.
            Analyse le lead et fournis:
            - score: note de 0 à 100
            - grade: A (chaud), B (tiède), C (froid), D (inactif)
            - action: meilleure action (call, email, sms, visit, whatsapp)
            - probability: probabilité de conversion (0.0 à 1.0)
            - reasoning: explication courte
            
            Critères:
            - Budget défini et réaliste = +20 points
            - Contact complet (email + téléphone) = +15 points
            - Urgence haute = +20 points
            - Source referral = +10 points
            - Critères précis (surface, zones) = +15 points
            - Messages/interactions récents = +20 points
            
            Réponds UNIQUEMENT en JSON valide."""
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")
        
        lead_info = f"""
        Nom: {lead.get('first_name', 'N/A')} {lead.get('last_name', 'N/A')}
        Email: {lead.get('email', 'Non fourni')}
        Téléphone: {lead.get('phone', 'Non fourni')}
        Source: {lead.get('source', 'Inconnue')}
        Budget: {lead.get('budget_min', 'N/A')} - {lead.get('budget_max', 'N/A')} €
        Type de bien: {lead.get('property_type', 'Non spécifié')}
        Zones: {', '.join(lead.get('preferred_zones', []))}
        Surface: {lead.get('desired_surface_min', 'N/A')} - {lead.get('desired_surface_max', 'N/A')} m²
        Urgence: {lead.get('urgency', 'Non spécifiée')}
        Dernier contact: {lead.get('last_contact', 'Jamais')}
        Nombre de contacts: {lead.get('contact_count', 0)}
        Notes: {lead.get('notes', 'Aucune')}
        """
        
        message = UserMessage(text=f"Score ce lead immobilier:\n{lead_info}")
        response = await chat.send_message(message)
        
        try:
            result = json.loads(response.strip())
            return {
                "score": max(0, min(100, result.get("score", 50))),
                "grade": result.get("grade", "C"),
                "action": result.get("action", "email"),
                "probability": max(0, min(1, result.get("probability", 0.3))),
                "reasoning": result.get("reasoning", "")
            }
        except json.JSONDecodeError:
            return {"score": 50, "grade": "C", "action": "email", "probability": 0.3}
            
    except Exception as e:
        logger.error(f"AI scoring error: {e}")
        return {"score": 50, "grade": "C", "action": "email", "probability": 0.3}

async def ai_generate_followup_message(lead: dict, action_type: str, context: str = "") -> str:
    """Generate personalized follow-up message using AI"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            return f"Bonjour {lead.get('first_name', '')}, je reviens vers vous concernant votre recherche immobilière."
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"followup-{uuid.uuid4()}",
            system_message="""Tu es un agent immobilier professionnel et chaleureux.
            Rédige un message de relance personnalisé, court et engageant.
            Ton: professionnel mais amical, pas de phrases génériques.
            Inclus une question ou un call-to-action clair.
            Maximum 3 phrases pour SMS/WhatsApp, 5 phrases pour email."""
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")
        
        prompt = f"""
        Rédige un message de relance ({action_type}) pour ce client:
        - Nom: {lead.get('first_name', '')} {lead.get('last_name', '')}
        - Recherche: {lead.get('property_type', 'bien immobilier')}
        - Budget: {lead.get('budget_min', '')} - {lead.get('budget_max', '')} €
        - Zone: {', '.join(lead.get('preferred_zones', ['la région']))}
        - Contexte additionnel: {context}
        """
        
        message = UserMessage(text=prompt)
        response = await chat.send_message(message)
        return response.strip()
        
    except Exception as e:
        logger.error(f"AI message generation error: {e}")
        return f"Bonjour {lead.get('first_name', '')}, je reviens vers vous concernant votre recherche immobilière. Avez-vous des questions ?"

async def detect_duplicate_lead(lead_data: dict) -> Optional[str]:
    """Detect if lead is a duplicate based on email/phone"""
    query = {"$or": []}
    
    if lead_data.get("email"):
        query["$or"].append({"email": lead_data["email"]})
    if lead_data.get("phone"):
        # Normalize phone number for comparison
        phone = lead_data["phone"].replace(" ", "").replace("-", "").replace(".", "")
        query["$or"].append({"phone": {"$regex": phone[-9:]}})
    
    if not query["$or"]:
        return None
    
    existing = await db.leads.find_one(query, {"_id": 0, "id": 1})
    return existing["id"] if existing else None

def calculate_property_match_score(lead: dict, property: dict) -> tuple[float, list]:
    """Calculate match score between lead and property"""
    score = 0
    max_score = 0
    reasons = []
    
    # Budget match (40 points max)
    max_score += 40
    if lead.get("budget_min") and lead.get("budget_max"):
        price = property.get("price", 0)
        if lead["budget_min"] <= price <= lead["budget_max"]:
            score += 40
            reasons.append("Budget parfait")
        elif lead["budget_min"] * 0.9 <= price <= lead["budget_max"] * 1.1:
            score += 25
            reasons.append("Budget proche (±10%)")
        elif lead["budget_min"] * 0.8 <= price <= lead["budget_max"] * 1.2:
            score += 10
            reasons.append("Budget acceptable (±20%)")
    
    # Property type match (20 points)
    max_score += 20
    if lead.get("property_type") and property.get("property_type"):
        if lead["property_type"] == property["property_type"]:
            score += 20
            reasons.append(f"Type de bien: {property['property_type']}")
    
    # Surface match (20 points)
    max_score += 20
    surface = property.get("surface_area", 0)
    if lead.get("desired_surface_min") or lead.get("desired_surface_max"):
        min_s = lead.get("desired_surface_min", 0)
        max_s = lead.get("desired_surface_max", float('inf'))
        if min_s <= surface <= max_s:
            score += 20
            reasons.append(f"Surface: {surface}m²")
        elif min_s * 0.8 <= surface <= max_s * 1.2:
            score += 10
            reasons.append(f"Surface proche: {surface}m²")
    
    # Zone match (15 points)
    max_score += 15
    if lead.get("preferred_zones") and property.get("city"):
        lead_zones = [z.lower() for z in lead["preferred_zones"]]
        prop_city = property["city"].lower()
        prop_zones = [z.lower() for z in property.get("zones", [])]
        
        if prop_city in lead_zones or any(z in lead_zones for z in prop_zones):
            score += 15
            reasons.append(f"Zone: {property['city']}")
    
    # Rooms match (5 points)
    max_score += 5
    if lead.get("desired_rooms") and property.get("rooms"):
        if abs(lead["desired_rooms"] - property["rooms"]) <= 1:
            score += 5
            reasons.append(f"Pièces: {property['rooms']}")
    
    final_score = (score / max_score * 100) if max_score > 0 else 0
    return round(final_score, 1), reasons

# ============== AUTH ROUTES ==============

@api_router.post("/auth/register", response_model=dict)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(**user_data.model_dump(exclude={"password"}))
    user_dict = user.model_dump()
    user_dict["password_hash"] = hash_password(user_data.password)
    
    await db.users.insert_one(user_dict)
    
    token = create_token(user.id, user.email)
    return {"token": token, "user": UserResponse(**user_dict).model_dump()}

@api_router.post("/auth/login", response_model=dict)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["email"])
    return {"token": token, "user": UserResponse(**user).model_dump()}

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(**current_user)

# ============== INTELLIGENT INBOX ROUTES ==============

@api_router.post("/inbox/process", response_model=dict)
async def process_inbox_item(
    raw_content: str,
    source: str = "email",
    sender_email: Optional[str] = None,
    sender_phone: Optional[str] = None,
    sender_name: Optional[str] = None,
    background_tasks: BackgroundTasks = None,
    current_user: dict = Depends(get_current_user)
):
    """Process incoming lead from any source with AI extraction"""
    
    # Create inbox item
    inbox_item = InboxItem(
        source=source,
        raw_content=raw_content,
        sender_email=sender_email,
        sender_phone=sender_phone,
        sender_name=sender_name
    )
    
    # AI extraction
    extracted_data = await ai_extract_lead_data(raw_content)
    inbox_item.ai_extraction = extracted_data
    
    # Merge extracted data with provided data
    lead_data = {
        "first_name": extracted_data.get("first_name") or (sender_name.split()[0] if sender_name else "Inconnu"),
        "last_name": extracted_data.get("last_name") or (sender_name.split()[-1] if sender_name and len(sender_name.split()) > 1 else ""),
        "email": extracted_data.get("email") or sender_email,
        "phone": extracted_data.get("phone") or sender_phone,
        "source": source,
        "status": "new",
        "budget_min": extracted_data.get("budget_min"),
        "budget_max": extracted_data.get("budget_max"),
        "property_type": extracted_data.get("property_type"),
        "preferred_zones": extracted_data.get("preferred_zones", []),
        "urgency": extracted_data.get("urgency"),
        "desired_surface_min": extracted_data.get("desired_surface_min"),
        "desired_surface_max": extracted_data.get("desired_surface_max"),
        "desired_rooms": extracted_data.get("desired_rooms"),
        "raw_message": raw_content,
        "ai_extracted_data": extracted_data
    }
    
    # Check for duplicates
    duplicate_id = await detect_duplicate_lead(lead_data)
    if duplicate_id:
        lead_data["is_duplicate"] = True
        lead_data["duplicate_of"] = duplicate_id
    
    # Create lead
    lead = Lead(**lead_data)
    lead_dict = lead.model_dump()
    lead_dict["assigned_to"] = current_user["id"]
    
    # AI scoring
    scoring = await ai_score_lead(lead_dict)
    lead_dict["ai_score"] = scoring["score"]
    lead_dict["ai_grade"] = scoring["grade"]
    lead_dict["ai_suggested_action"] = scoring["action"]
    lead_dict["ai_conversion_probability"] = scoring["probability"]
    
    # Find matching properties
    properties = await db.properties.find({"status": "available"}, {"_id": 0}).to_list(100)
    matches = []
    for prop in properties:
        score, reasons = calculate_property_match_score(lead_dict, prop)
        if score >= 50:  # Only include matches above 50%
            matches.append({
                "property_id": prop["id"],
                "score": score,
                "reasons": reasons
            })
    
    matches.sort(key=lambda x: x["score"], reverse=True)
    lead_dict["matched_properties"] = [m["property_id"] for m in matches[:5]]
    lead_dict["match_scores"] = {m["property_id"]: m["score"] for m in matches[:5]}
    
    # Save lead (copy to avoid _id mutation)
    lead_to_save = lead_dict.copy()
    await db.leads.insert_one(lead_to_save)
    
    # Update inbox item
    inbox_item.processed = True
    inbox_item.extracted_lead_id = lead.id
    inbox_to_save = inbox_item.model_dump()
    await db.inbox.insert_one(inbox_to_save)
    
    # Clean response (remove any _id that MongoDB might have added)
    response_lead = {k: v for k, v in lead_dict.items() if k != "_id"}
    
    # Broadcast to connected users
    try:
        await manager.broadcast({
            "type": "new_lead",
            "lead": response_lead,
            "matches": matches[:3]
        })
    except Exception as e:
        logger.warning(f"WebSocket broadcast failed: {e}")
    
    return {
        "lead": response_lead,
        "extracted_data": extracted_data,
        "is_duplicate": lead_data.get("is_duplicate", False),
        "duplicate_of": lead_data.get("duplicate_of"),
        "matching_properties": matches[:5],
        "ai_scoring": scoring
    }

@api_router.get("/inbox/items", response_model=List[dict])
async def get_inbox_items(
    processed: Optional[bool] = None,
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    """Get inbox items"""
    query = {}
    if processed is not None:
        query["processed"] = processed
    
    items = await db.inbox.find(query, {"_id": 0}).sort("received_at", -1).limit(limit).to_list(limit)
    return items

# ============== ENHANCED LEADS ROUTES ==============

@api_router.get("/leads", response_model=List[Lead])
async def get_leads(
    status: Optional[str] = None,
    source: Optional[str] = None,
    grade: Optional[str] = None,
    sort_by: str = "ai_score",
    sort_order: str = "desc",
    limit: int = 100,
    skip: int = 0,
    search: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Get leads with advanced filtering and sorting"""
    query = {}
    if status:
        query["status"] = status
    if source:
        query["source"] = source
    if grade:
        query["ai_grade"] = grade
    if search:
        query["$or"] = [
            {"first_name": {"$regex": search, "$options": "i"}},
            {"last_name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}},
            {"phone": {"$regex": search, "$options": "i"}}
        ]
    
    sort_direction = -1 if sort_order == "desc" else 1
    
    leads = await db.leads.find(query, {"_id": 0}).sort(sort_by, sort_direction).skip(skip).limit(limit).to_list(limit)
    return leads

@api_router.post("/leads", response_model=Lead)
async def create_lead(lead_data: LeadCreate, current_user: dict = Depends(get_current_user)):
    # Check for duplicates
    duplicate_id = await detect_duplicate_lead(lead_data.model_dump())
    
    lead = Lead(**lead_data.model_dump())
    lead_dict = lead.model_dump()
    lead_dict["assigned_to"] = current_user["id"]
    
    if duplicate_id:
        lead_dict["is_duplicate"] = True
        lead_dict["duplicate_of"] = duplicate_id
    
    # AI scoring
    scoring = await ai_score_lead(lead_dict)
    lead_dict["ai_score"] = scoring["score"]
    lead_dict["ai_grade"] = scoring["grade"]
    lead_dict["ai_suggested_action"] = scoring["action"]
    lead_dict["ai_conversion_probability"] = scoring["probability"]
    
    # Save to DB (copy to avoid _id mutation)
    lead_to_save = lead_dict.copy()
    await db.leads.insert_one(lead_to_save)
    
    # Broadcast new lead (with try/except to not break on WS errors)
    try:
        await manager.broadcast({"type": "new_lead", "lead": lead_dict})
    except Exception as e:
        logger.warning(f"WebSocket broadcast failed: {e}")
    
    return Lead(**lead_dict)

@api_router.get("/leads/{lead_id}", response_model=Lead)
async def get_lead(lead_id: str, current_user: dict = Depends(get_current_user)):
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return Lead(**lead)

@api_router.put("/leads/{lead_id}", response_model=Lead)
async def update_lead(lead_id: str, lead_data: LeadCreate, current_user: dict = Depends(get_current_user)):
    update_data = lead_data.model_dump()
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.leads.update_one({"id": lead_id}, {"$set": update_data})
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    return Lead(**lead)

@api_router.delete("/leads/{lead_id}")
async def delete_lead(lead_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.leads.delete_one({"id": lead_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Lead not found")
    return {"message": "Lead deleted"}

@api_router.post("/leads/{lead_id}/score")
async def score_lead_with_ai(lead_id: str, current_user: dict = Depends(get_current_user)):
    """Score a lead with AI"""
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    scoring = await ai_score_lead(lead)
    
    await db.leads.update_one(
        {"id": lead_id},
        {"$set": {
            "ai_score": scoring["score"],
            "ai_grade": scoring["grade"],
            "ai_suggested_action": scoring["action"],
            "ai_conversion_probability": scoring["probability"],
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"lead_id": lead_id, **scoring}

@api_router.post("/leads/{lead_id}/match-properties")
async def match_lead_properties(lead_id: str, current_user: dict = Depends(get_current_user)):
    """Find matching properties for a lead"""
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    properties = await db.properties.find({"status": "available"}, {"_id": 0}).to_list(100)
    
    matches = []
    for prop in properties:
        score, reasons = calculate_property_match_score(lead, prop)
        if score >= 30:
            matches.append(MatchResult(
                property_id=prop["id"],
                property_title=prop["title"],
                match_score=score,
                match_reasons=reasons,
                property_data=prop
            ))
    
    matches.sort(key=lambda x: x.match_score, reverse=True)
    
    # Update lead with matches
    await db.leads.update_one(
        {"id": lead_id},
        {"$set": {
            "matched_properties": [m.property_id for m in matches[:10]],
            "match_scores": {m.property_id: m.match_score for m in matches[:10]},
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"lead_id": lead_id, "matches": [m.model_dump() for m in matches[:10]]}

@api_router.post("/leads/{lead_id}/contact")
async def log_contact(
    lead_id: str,
    contact_type: str,
    notes: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Log a contact with a lead"""
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    now = datetime.now(timezone.utc).isoformat()
    
    await db.leads.update_one(
        {"id": lead_id},
        {"$set": {
            "last_contact": now,
            "updated_at": now
        },
        "$inc": {"contact_count": 1}}
    )
    
    # Create communication record
    comm = Communication(
        contact_id=lead_id,
        contact_type="lead",
        communication_type=contact_type,
        content=notes or f"Contact logged: {contact_type}",
        direction="outbound"
    )
    comm_dict = comm.model_dump()
    comm_dict["created_by"] = current_user["id"]
    await db.communications.insert_one(comm_dict)
    
    return {"message": "Contact logged", "contact_count": lead.get("contact_count", 0) + 1}

# ============== HOT LEADS ALERTS ==============

@api_router.get("/leads/alerts/hot", response_model=List[HotLeadAlert])
async def get_hot_lead_alerts(
    hours_threshold: float = 2.0,
    current_user: dict = Depends(get_current_user)
):
    """Get alerts for hot leads not contacted in X hours"""
    now = datetime.now(timezone.utc)
    
    # Find hot leads (grade A or B, score >= 70) not contacted recently
    leads = await db.leads.find({
        "ai_grade": {"$in": ["A", "B"]},
        "ai_score": {"$gte": 70},
        "status": {"$nin": ["won", "lost"]}
    }, {"_id": 0}).to_list(100)
    
    alerts = []
    for lead in leads:
        last_contact = lead.get("last_contact")
        if last_contact:
            last_dt = datetime.fromisoformat(last_contact.replace('Z', '+00:00'))
            hours_since = (now - last_dt).total_seconds() / 3600
        else:
            # Never contacted - use creation time
            created_dt = datetime.fromisoformat(lead["created_at"].replace('Z', '+00:00'))
            hours_since = (now - created_dt).total_seconds() / 3600
        
        if hours_since >= hours_threshold:
            alerts.append(HotLeadAlert(
                lead_id=lead["id"],
                lead_name=f"{lead['first_name']} {lead['last_name']}",
                hours_since_contact=round(hours_since, 1),
                ai_score=lead.get("ai_score", 0),
                suggested_action=lead.get("ai_suggested_action", "call"),
                urgency=lead.get("urgency", "medium")
            ))
    
    # Sort by hours since contact (most urgent first)
    alerts.sort(key=lambda x: x.hours_since_contact, reverse=True)
    
    return alerts

# ============== AUTOMATED WORKFLOWS ==============

@api_router.post("/workflows", response_model=dict)
async def create_workflow(
    name: str,
    trigger: str,
    steps: List[dict],
    current_user: dict = Depends(get_current_user)
):
    """Create automated follow-up workflow"""
    workflow_steps = [WorkflowStep(**s) for s in steps]
    workflow = Workflow(name=name, trigger=trigger, steps=workflow_steps)
    
    await db.workflows.insert_one(workflow.model_dump())
    
    return workflow.model_dump()

@api_router.get("/workflows", response_model=List[dict])
async def get_workflows(current_user: dict = Depends(get_current_user)):
    """Get all workflows"""
    workflows = await db.workflows.find({}, {"_id": 0}).to_list(100)
    return workflows

@api_router.post("/workflows/{workflow_id}/trigger/{lead_id}")
async def trigger_workflow(
    workflow_id: str,
    lead_id: str,
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(get_current_user)
):
    """Manually trigger a workflow for a lead"""
    workflow = await db.workflows.find_one({"id": workflow_id}, {"_id": 0})
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    # Schedule workflow steps
    now = datetime.now(timezone.utc)
    scheduled_actions = []
    
    for step in workflow["steps"]:
        scheduled_time = now + timedelta(hours=step["delay_hours"])
        
        # Generate AI message if needed
        message_content = step.get("message_template", "")
        if step.get("is_ai_generated", False):
            message_content = await ai_generate_followup_message(
                lead, 
                step["action_type"],
                f"Step {step['step_number']} of workflow {workflow['name']}"
            )
        
        action = ScheduledAction(
            lead_id=lead_id,
            workflow_id=workflow_id,
            step_number=step["step_number"],
            action_type=step["action_type"],
            scheduled_at=scheduled_time.isoformat(),
            message_content=message_content
        )
        
        await db.scheduled_actions.insert_one(action.model_dump())
        scheduled_actions.append(action.model_dump())
    
    return {
        "message": f"Workflow '{workflow['name']}' triggered for lead",
        "scheduled_actions": scheduled_actions
    }

@api_router.post("/leads/{lead_id}/generate-followup")
async def generate_followup_message(
    lead_id: str,
    action_type: str = "email",
    context: str = "",
    current_user: dict = Depends(get_current_user)
):
    """Generate AI-powered follow-up message for a lead"""
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    message = await ai_generate_followup_message(lead, action_type, context)
    
    return {
        "lead_id": lead_id,
        "action_type": action_type,
        "generated_message": message
    }

# ============== PROPERTIES ROUTES ==============

@api_router.get("/properties", response_model=List[Property])
async def get_properties(
    status: Optional[str] = None,
    property_type: Optional[str] = None,
    city: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    limit: int = 100,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if status:
        query["status"] = status
    if property_type:
        query["property_type"] = property_type
    if city:
        query["city"] = {"$regex": city, "$options": "i"}
    if min_price:
        query["price"] = {"$gte": min_price}
    if max_price:
        query.setdefault("price", {})["$lte"] = max_price
    
    properties = await db.properties.find(query, {"_id": 0}).limit(limit).to_list(limit)
    return properties

@api_router.post("/properties", response_model=Property)
async def create_property(property_data: PropertyCreate, current_user: dict = Depends(get_current_user)):
    prop = Property(**property_data.model_dump())
    prop_dict = prop.model_dump()
    prop_dict["created_by"] = current_user["id"]
    
    # Add city to zones if not present
    if prop_dict["city"] and prop_dict["city"] not in prop_dict.get("zones", []):
        prop_dict.setdefault("zones", []).append(prop_dict["city"])
    
    # Save to DB (copy to avoid _id mutation)
    prop_to_save = prop_dict.copy()
    await db.properties.insert_one(prop_to_save)
    
    # Find matching leads and notify
    leads = await db.leads.find({"status": {"$nin": ["won", "lost"]}}, {"_id": 0}).to_list(100)
    for lead in leads:
        score, reasons = calculate_property_match_score(lead, prop_dict)
        if score >= 70:
            # High match - notify via WebSocket
            try:
                await manager.broadcast({
                    "type": "property_match",
                    "lead_id": lead["id"],
                    "lead_name": f"{lead['first_name']} {lead['last_name']}",
                    "property": prop_dict,
                    "match_score": score,
                    "reasons": reasons
                })
            except Exception as e:
                logger.warning(f"WebSocket broadcast failed: {e}")
    
    return Property(**prop_dict)

@api_router.get("/properties/{property_id}", response_model=Property)
async def get_property(property_id: str, current_user: dict = Depends(get_current_user)):
    prop = await db.properties.find_one({"id": property_id}, {"_id": 0})
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    
    await db.properties.update_one({"id": property_id}, {"$inc": {"views_count": 1}})
    
    return Property(**prop)

@api_router.put("/properties/{property_id}", response_model=Property)
async def update_property(property_id: str, property_data: PropertyCreate, current_user: dict = Depends(get_current_user)):
    update_data = property_data.model_dump()
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.properties.update_one({"id": property_id}, {"$set": update_data})
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Property not found")
    
    prop = await db.properties.find_one({"id": property_id}, {"_id": 0})
    return Property(**prop)

@api_router.delete("/properties/{property_id}")
async def delete_property(property_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.properties.delete_one({"id": property_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Property not found")
    return {"message": "Property deleted"}

# ============== TRANSACTIONS ROUTES ==============

@api_router.get("/transactions", response_model=List[Transaction])
async def get_transactions(
    status: Optional[str] = None,
    transaction_type: Optional[str] = None,
    limit: int = 100,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if status:
        query["status"] = status
    if transaction_type:
        query["transaction_type"] = transaction_type
    
    transactions = await db.transactions.find(query, {"_id": 0}).limit(limit).to_list(limit)
    return transactions

@api_router.post("/transactions", response_model=Transaction)
async def create_transaction(transaction_data: TransactionCreate, current_user: dict = Depends(get_current_user)):
    transaction = Transaction(**transaction_data.model_dump())
    transaction_dict = transaction.model_dump()
    transaction_dict["assigned_to"] = current_user["id"]
    
    await db.transactions.insert_one(transaction_dict)
    return Transaction(**transaction_dict)

@api_router.get("/transactions/{transaction_id}", response_model=Transaction)
async def get_transaction(transaction_id: str, current_user: dict = Depends(get_current_user)):
    transaction = await db.transactions.find_one({"id": transaction_id}, {"_id": 0})
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return Transaction(**transaction)

@api_router.put("/transactions/{transaction_id}", response_model=Transaction)
async def update_transaction(transaction_id: str, transaction_data: TransactionCreate, current_user: dict = Depends(get_current_user)):
    update_data = transaction_data.model_dump()
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.transactions.update_one({"id": transaction_id}, {"$set": update_data})
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    transaction = await db.transactions.find_one({"id": transaction_id}, {"_id": 0})
    return Transaction(**transaction)

# ============== COMMUNICATIONS ROUTES ==============

@api_router.get("/communications", response_model=List[Communication])
async def get_communications(
    contact_id: Optional[str] = None,
    contact_type: Optional[str] = None,
    limit: int = 100,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if contact_id:
        query["contact_id"] = contact_id
    if contact_type:
        query["contact_type"] = contact_type
    
    communications = await db.communications.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return communications

@api_router.post("/communications", response_model=Communication)
async def create_communication(comm_data: CommunicationCreate, current_user: dict = Depends(get_current_user)):
    communication = Communication(**comm_data.model_dump())
    comm_dict = communication.model_dump()
    comm_dict["created_by"] = current_user["id"]
    
    await db.communications.insert_one(comm_dict)
    
    # Update lead's last contact
    if comm_data.contact_type == "lead":
        await db.leads.update_one(
            {"id": comm_data.contact_id},
            {"$set": {"last_contact": datetime.now(timezone.utc).isoformat()},
             "$inc": {"contact_count": 1}}
        )
    
    return Communication(**comm_dict)

# ============== DASHBOARD ROUTES ==============

@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()
    
    total_leads = await db.leads.count_documents({})
    new_leads_this_month = await db.leads.count_documents({"created_at": {"$gte": month_start}})
    total_properties = await db.properties.count_documents({})
    available_properties = await db.properties.count_documents({"status": "available"})
    active_transactions = await db.transactions.count_documents({
        "status": {"$nin": ["completed", "cancelled"]}
    })
    
    pipeline = [
        {"$match": {"status": "completed", "updated_at": {"$gte": month_start}}},
        {"$group": {"_id": None, "total": {"$sum": "$commission"}}}
    ]
    revenue_result = await db.transactions.aggregate(pipeline).to_list(1)
    revenue_this_month = revenue_result[0]["total"] if revenue_result else 0
    
    won_leads = await db.leads.count_documents({"status": "won"})
    conversion_rate = (won_leads / total_leads * 100) if total_leads > 0 else 0
    
    return DashboardStats(
        total_leads=total_leads,
        new_leads_this_month=new_leads_this_month,
        total_properties=total_properties,
        available_properties=available_properties,
        active_transactions=active_transactions,
        revenue_this_month=revenue_this_month,
        conversion_rate=round(conversion_rate, 1)
    )

@api_router.get("/dashboard/recent-activity")
async def get_recent_activity(limit: int = 10, current_user: dict = Depends(get_current_user)):
    recent_leads = await db.leads.find({}, {"_id": 0}).sort("created_at", -1).limit(5).to_list(5)
    recent_transactions = await db.transactions.find({}, {"_id": 0}).sort("created_at", -1).limit(5).to_list(5)
    
    activities = []
    for lead in recent_leads:
        activities.append({
            "type": "lead",
            "title": f"Nouveau lead: {lead['first_name']} {lead['last_name']}",
            "subtitle": f"Score: {lead.get('ai_grade', 'N/A')} ({lead.get('ai_score', 0)})",
            "timestamp": lead["created_at"],
            "id": lead["id"]
        })
    
    for transaction in recent_transactions:
        activities.append({
            "type": "transaction",
            "title": f"Transaction: {transaction['status']}",
            "timestamp": transaction.get("updated_at", transaction["created_at"]),
            "id": transaction["id"]
        })
    
    activities.sort(key=lambda x: x["timestamp"], reverse=True)
    return activities[:limit]

@api_router.get("/dashboard/lead-distribution")
async def get_lead_distribution(current_user: dict = Depends(get_current_user)):
    """Get lead distribution by grade"""
    pipeline = [
        {"$group": {"_id": "$ai_grade", "count": {"$sum": 1}}}
    ]
    result = await db.leads.aggregate(pipeline).to_list(10)
    
    distribution = {"A": 0, "B": 0, "C": 0, "D": 0, "unscored": 0}
    for item in result:
        grade = item["_id"] or "unscored"
        distribution[grade] = item["count"]
    
    return distribution

# ============== AI SCORING ROUTE (Legacy support) ==============

@api_router.post("/ai/score-lead/{lead_id}")
async def ai_score_lead_route(lead_id: str, current_user: dict = Depends(get_current_user)):
    """Legacy route for AI lead scoring"""
    return await score_lead_with_ai(lead_id, current_user)

# ============== WEBSOCKET ENDPOINT ==============

@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    await manager.connect(websocket, user_id)
    try:
        while True:
            data = await websocket.receive_text()
            # Handle incoming WebSocket messages if needed
            await websocket.send_json({"type": "ack", "message": "received"})
    except WebSocketDisconnect:
        manager.disconnect(user_id)

# ============== ROOT ROUTE ==============

@api_router.get("/")
async def root():
    return {"message": "CRM Immobilier API - Invisible Intelligence", "version": "2.0.0"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
