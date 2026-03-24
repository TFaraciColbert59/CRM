#!/usr/bin/env python3
"""
CRM Immobilier Backend API Testing Suite
Tests all endpoints including AI-powered features
"""

import requests
import json
import sys
import time
from datetime import datetime
from typing import Dict, Any, Optional

class CRMAPITester:
    def __init__(self, base_url: str = "https://realestate-crm-147.preview.emergentagent.com"):
        self.base_url = base_url.rstrip('/')
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        
        # Test data storage
        self.created_user_id = None
        self.created_lead_id = None
        self.created_property_id = None
        self.processed_inbox_id = None

    def log_result(self, test_name: str, success: bool, details: str = "", response_data: Any = None):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {test_name}: PASSED")
        else:
            print(f"❌ {test_name}: FAILED - {details}")
        
        self.test_results.append({
            "test": test_name,
            "success": success,
            "details": details,
            "response_data": response_data
        })

    def make_request(self, method: str, endpoint: str, data: Dict = None, expected_status: int = 200) -> tuple[bool, Dict]:
        """Make HTTP request with error handling"""
        url = f"{self.base_url}/api/{endpoint.lstrip('/')}"
        headers = {'Content-Type': 'application/json'}
        
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)
            else:
                return False, {"error": f"Unsupported method: {method}"}

            success = response.status_code == expected_status
            try:
                response_data = response.json()
            except:
                response_data = {"status_code": response.status_code, "text": response.text[:200]}

            return success, response_data

        except requests.exceptions.RequestException as e:
            return False, {"error": str(e)}

    def make_request_with_params(self, method: str, endpoint: str, params: Dict = None, expected_status: int = 200) -> tuple[bool, Dict]:
        """Make HTTP request with query parameters"""
        url = f"{self.base_url}/api/{endpoint.lstrip('/')}"
        headers = {'Content-Type': 'application/json'}
        
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        try:
            if method == 'GET':
                response = requests.get(url, params=params, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, params=params, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, params=params, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, params=params, headers=headers, timeout=30)
            else:
                return False, {"error": f"Unsupported method: {method}"}

            success = response.status_code == expected_status
            try:
                response_data = response.json()
            except:
                response_data = {"status_code": response.status_code, "text": response.text[:200]}

            return success, response_data

        except requests.exceptions.RequestException as e:
            return False, {"error": str(e)}

    def test_auth_register(self):
        """Test user registration"""
        test_email = f"test_{int(time.time())}@example.com"
        data = {
            "email": test_email,
            "password": "TestPass123!",
            "first_name": "Test",
            "last_name": "User"
        }
        
        success, response = self.make_request('POST', '/auth/register', data, 200)
        
        if success and 'token' in response and 'user' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            self.created_user_id = self.user_id
            self.log_result("Auth Registration", True, f"User created: {test_email}")
        else:
            self.log_result("Auth Registration", False, f"Registration failed: {response}")
        
        return success

    def test_auth_login(self):
        """Test user login with existing user"""
        if not self.created_user_id:
            self.log_result("Auth Login", False, "No user created to test login")
            return False
            
        # We'll use the same credentials from registration
        test_email = f"test_{int(time.time())}@example.com"
        data = {
            "email": test_email,
            "password": "TestPass123!"
        }
        
        success, response = self.make_request('POST', '/auth/login', data, 200)
        
        if success and 'token' in response:
            self.token = response['token']
            self.log_result("Auth Login", True, "Login successful")
        else:
            self.log_result("Auth Login", False, f"Login failed: {response}")
        
        return success

    def test_auth_me(self):
        """Test get current user"""
        if not self.token:
            self.log_result("Auth Me", False, "No token available")
            return False
            
        success, response = self.make_request('GET', '/auth/me', expected_status=200)
        
        if success and 'email' in response:
            self.log_result("Auth Me", True, f"User info retrieved: {response.get('email')}")
        else:
            self.log_result("Auth Me", False, f"Failed to get user info: {response}")
        
        return success

    def test_inbox_process(self):
        """Test AI inbox processing"""
        if not self.token:
            self.log_result("Inbox Process", False, "No authentication token")
            return False
            
        # Parameters need to be sent as query parameters, not in request body
        params = {
            "raw_content": "Bonjour, je recherche un appartement T3 dans le 7ème arrondissement de Lyon, budget 350 000€ maximum. Je souhaite emménager avant fin mars. Merci. Jean Dupont, jean.dupont@email.com, 06 12 34 56 78",
            "source": "email",
            "sender_email": "jean.dupont@email.com",
            "sender_name": "Jean Dupont",
            "sender_phone": "06 12 34 56 78"
        }
        
        success, response = self.make_request_with_params('POST', '/inbox/process', params, 200)
        
        if success and 'lead' in response and 'extracted_data' in response:
            self.created_lead_id = response['lead']['id']
            extracted = response['extracted_data']
            ai_scoring = response.get('ai_scoring', {})
            
            self.log_result("Inbox Process", True, 
                f"Lead created with AI extraction. Score: {ai_scoring.get('score', 'N/A')}, Grade: {ai_scoring.get('grade', 'N/A')}")
        else:
            self.log_result("Inbox Process", False, f"Inbox processing failed: {response}")
        
        return success

    def test_inbox_get_items(self):
        """Test get inbox items"""
        if not self.token:
            self.log_result("Inbox Get Items", False, "No authentication token")
            return False
            
        success, response = self.make_request('GET', '/inbox/items', expected_status=200)
        
        if success and isinstance(response, list):
            self.log_result("Inbox Get Items", True, f"Retrieved {len(response)} inbox items")
        else:
            self.log_result("Inbox Get Items", False, f"Failed to get inbox items: {response}")
        
        return success

    def test_leads_create(self):
        """Test manual lead creation"""
        if not self.token:
            self.log_result("Leads Create", False, "No authentication token")
            return False
            
        data = {
            "first_name": "Marie",
            "last_name": "Martin",
            "email": "marie.martin@example.com",
            "phone": "06 98 76 54 32",
            "source": "website",
            "budget_min": 200000,
            "budget_max": 300000,
            "property_type": "apartment",
            "preferred_zones": ["Lyon 6ème", "Villeurbanne"],
            "urgency": "high",
            "desired_surface_min": 60,
            "desired_surface_max": 80,
            "desired_rooms": 3,
            "notes": "Recherche appartement avec balcon"
        }
        
        success, response = self.make_request('POST', '/leads', data, 200)
        
        if success and 'id' in response:
            if not self.created_lead_id:  # Only set if not already set by inbox processing
                self.created_lead_id = response['id']
            self.log_result("Leads Create", True, f"Lead created: {response['first_name']} {response['last_name']}")
        else:
            self.log_result("Leads Create", False, f"Lead creation failed: {response}")
        
        return success

    def test_leads_get_all(self):
        """Test get all leads"""
        if not self.token:
            self.log_result("Leads Get All", False, "No authentication token")
            return False
            
        success, response = self.make_request('GET', '/leads', expected_status=200)
        
        if success and isinstance(response, list):
            self.log_result("Leads Get All", True, f"Retrieved {len(response)} leads")
        else:
            self.log_result("Leads Get All", False, f"Failed to get leads: {response}")
        
        return success

    def test_leads_score_ai(self):
        """Test AI lead scoring"""
        if not self.token or not self.created_lead_id:
            self.log_result("Leads Score AI", False, "No token or lead ID")
            return False
            
        success, response = self.make_request('POST', f'/leads/{self.created_lead_id}/score', expected_status=200)
        
        if success and 'score' in response and 'grade' in response:
            self.log_result("Leads Score AI", True, 
                f"Lead scored: {response['score']}/100, Grade: {response['grade']}")
        else:
            self.log_result("Leads Score AI", False, f"AI scoring failed: {response}")
        
        return success

    def test_leads_match_properties(self):
        """Test property matching for lead"""
        if not self.token or not self.created_lead_id:
            self.log_result("Leads Match Properties", False, "No token or lead ID")
            return False
            
        success, response = self.make_request('POST', f'/leads/{self.created_lead_id}/match-properties', expected_status=200)
        
        if success and 'matches' in response:
            matches = response['matches']
            self.log_result("Leads Match Properties", True, f"Found {len(matches)} matching properties")
        else:
            self.log_result("Leads Match Properties", False, f"Property matching failed: {response}")
        
        return success

    def test_leads_hot_alerts(self):
        """Test hot lead alerts"""
        if not self.token:
            self.log_result("Leads Hot Alerts", False, "No authentication token")
            return False
            
        success, response = self.make_request('GET', '/leads/alerts/hot?hours_threshold=0.1', expected_status=200)
        
        if success and isinstance(response, list):
            self.log_result("Leads Hot Alerts", True, f"Retrieved {len(response)} hot alerts")
        else:
            self.log_result("Leads Hot Alerts", False, f"Hot alerts failed: {response}")
        
        return success

    def test_leads_generate_followup(self):
        """Test AI followup message generation"""
        if not self.token or not self.created_lead_id:
            self.log_result("Leads Generate Followup", False, "No token or lead ID")
            return False
            
        data = {
            "action_type": "email",
            "context": "Premier contact suite à demande sur site web"
        }
        
        success, response = self.make_request('POST', f'/leads/{self.created_lead_id}/generate-followup', data, 200)
        
        if success and 'generated_message' in response:
            message = response['generated_message']
            self.log_result("Leads Generate Followup", True, f"Generated message: {message[:50]}...")
        else:
            self.log_result("Leads Generate Followup", False, f"Message generation failed: {response}")
        
        return success

    def test_leads_log_contact(self):
        """Test logging contact with lead"""
        if not self.token or not self.created_lead_id:
            self.log_result("Leads Log Contact", False, "No token or lead ID")
            return False
            
        # Parameters need to be sent as query parameters
        params = {
            "contact_type": "call",
            "notes": "Premier appel - client intéressé"
        }
        
        success, response = self.make_request_with_params('POST', f'/leads/{self.created_lead_id}/contact', params, 200)
        
        if success and 'message' in response:
            self.log_result("Leads Log Contact", True, "Contact logged successfully")
        else:
            self.log_result("Leads Log Contact", False, f"Contact logging failed: {response}")
        
        return success

    def test_properties_create(self):
        """Test property creation"""
        if not self.token:
            self.log_result("Properties Create", False, "No authentication token")
            return False
            
        data = {
            "title": "Appartement T3 Lyon 7ème",
            "description": "Bel appartement rénové avec balcon",
            "property_type": "apartment",
            "price": 320000,
            "surface_area": 75,
            "rooms": 3,
            "bedrooms": 2,
            "bathrooms": 1,
            "address": "123 Rue de la République",
            "city": "Lyon",
            "postal_code": "69007",
            "zones": ["Lyon 7ème", "République"],
            "features": ["balcon", "rénové", "lumineux"]
        }
        
        success, response = self.make_request('POST', '/properties', data, 200)
        
        if success and 'id' in response:
            self.created_property_id = response['id']
            self.log_result("Properties Create", True, f"Property created: {response['title']}")
        else:
            self.log_result("Properties Create", False, f"Property creation failed: {response}")
        
        return success

    def test_properties_get_all(self):
        """Test get all properties"""
        if not self.token:
            self.log_result("Properties Get All", False, "No authentication token")
            return False
            
        success, response = self.make_request('GET', '/properties', expected_status=200)
        
        if success and isinstance(response, list):
            self.log_result("Properties Get All", True, f"Retrieved {len(response)} properties")
        else:
            self.log_result("Properties Get All", False, f"Failed to get properties: {response}")
        
        return success

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        if not self.token:
            self.log_result("Dashboard Stats", False, "No authentication token")
            return False
            
        success, response = self.make_request('GET', '/dashboard/stats', expected_status=200)
        
        if success and 'total_leads' in response:
            stats = response
            self.log_result("Dashboard Stats", True, 
                f"Stats: {stats['total_leads']} leads, {stats['total_properties']} properties")
        else:
            self.log_result("Dashboard Stats", False, f"Dashboard stats failed: {response}")
        
        return success

    def test_dashboard_lead_distribution(self):
        """Test lead distribution endpoint"""
        if not self.token:
            self.log_result("Dashboard Lead Distribution", False, "No authentication token")
            return False
            
        success, response = self.make_request('GET', '/dashboard/lead-distribution', expected_status=200)
        
        if success and isinstance(response, dict):
            total_graded = sum(response.values())
            self.log_result("Dashboard Lead Distribution", True, f"Distribution: {total_graded} total graded leads")
        else:
            self.log_result("Dashboard Lead Distribution", False, f"Lead distribution failed: {response}")
        
        return success

    def test_dashboard_recent_activity(self):
        """Test recent activity endpoint"""
        if not self.token:
            self.log_result("Dashboard Recent Activity", False, "No authentication token")
            return False
            
        success, response = self.make_request('GET', '/dashboard/recent-activity', expected_status=200)
        
        if success and isinstance(response, list):
            self.log_result("Dashboard Recent Activity", True, f"Retrieved {len(response)} activities")
        else:
            self.log_result("Dashboard Recent Activity", False, f"Recent activity failed: {response}")
        
        return success

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting CRM Immobilier API Tests")
        print(f"📍 Base URL: {self.base_url}")
        print("=" * 60)
        
        # Authentication Tests
        print("\n🔐 Authentication Tests")
        self.test_auth_register()
        time.sleep(1)  # Small delay between tests
        self.test_auth_me()
        
        # Inbox Tests (AI Processing)
        print("\n📥 Inbox AI Processing Tests")
        self.test_inbox_process()
        time.sleep(2)  # Allow AI processing time
        self.test_inbox_get_items()
        
        # Leads Tests
        print("\n👥 Leads Management Tests")
        self.test_leads_create()
        time.sleep(1)
        self.test_leads_get_all()
        self.test_leads_score_ai()
        time.sleep(2)  # Allow AI scoring time
        self.test_leads_hot_alerts()
        self.test_leads_generate_followup()
        time.sleep(2)  # Allow AI message generation time
        self.test_leads_log_contact()
        
        # Properties Tests
        print("\n🏠 Properties Tests")
        self.test_properties_create()
        time.sleep(1)
        self.test_properties_get_all()
        self.test_leads_match_properties()  # Test matching after property creation
        
        # Dashboard Tests
        print("\n📊 Dashboard Tests")
        self.test_dashboard_stats()
        self.test_dashboard_lead_distribution()
        self.test_dashboard_recent_activity()
        
        # Final Results
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            failed_tests = [r for r in self.test_results if not r['success']]
            print(f"❌ {len(failed_tests)} tests failed:")
            for test in failed_tests:
                print(f"   - {test['test']}: {test['details']}")
            return 1

def main():
    """Main test runner"""
    tester = CRMAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())