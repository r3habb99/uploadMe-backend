#!/bin/bash

echo "Testing UploadMe REST API..."
echo "================================"

BASE_URL="http://localhost:3000/api/v1"

# Test health endpoint
echo "1. Testing health endpoint..."
curl -s -X GET "$BASE_URL/health" | jq '.' || echo "Health endpoint test failed"
echo ""

# Test user registration
echo "2. Testing user registration..."
curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "TestPassword123!",
    "firstName": "Test",
    "lastName": "User"
  }' | jq '.' || echo "Registration test failed"
echo ""

# Test invalid registration (should fail)
echo "3. Testing invalid registration (weak password)..."
curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser2@example.com",
    "password": "weak"
  }' | jq '.' || echo "Invalid registration test failed"
echo ""

# Test public media feed
echo "4. Testing public media feed..."
curl -s -X GET "$BASE_URL/media/feed" | jq '.' || echo "Media feed test failed"
echo ""

# Test media stats
echo "5. Testing media statistics..."
curl -s -X GET "$BASE_URL/media/stats" | jq '.' || echo "Media stats test failed"
echo ""

echo "API testing completed!"
