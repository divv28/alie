# ALIE (API Lifecycle Intelligence Engine) - Backend Integration Guide

This document outlines all the REST APIs required by the ALIE frontend, their exact payloads, and integration strategies. The platform is designed strictly for a B2B cybersecurity context.

## 1. Core Architecture
All frontend API calls pass through the centralized `apiFetch` wrapper located in `services/api.ts`.
* **Base URL:** Defined via `process.env.NEXT_PUBLIC_API_URL` (default: `http://localhost:8080`).
* **Authentication:** A Bearer token is appended if stored in `localStorage` (`alie_auth_token`).
* **Error Handling:** If the backend is unreachable, `apiFetch` triggers a custom CLI-style Global Toast (`[SYSTEM EVENT] NetworkError`).

## 2. Global Endpoints

### 2.1 Notifications
* **Method:** `GET`
* **Endpoint:** `/api/v1/notifications`
* **Response Payload:** Array of system events to populate the Live Alerts panel.
  ```json
  [
    {
      "id": "notif-001",
      "type": "critical",
      "title": "Anomaly Detected",
      "body": "Sudden spike in rate limits on /v2/auth.",
      "time": "10s ago"
    }
  ]
  ```

## 3. Command Center (Dashboard)

### 3.1 Traffic Metrics
* **Method:** `GET`
* **Endpoint:** `/api/v1/metrics/traffic`
* **Description:** Provides the time-series data for the "Traffic RPM vs Threats" dual-axis chart.
* **Response Payload:** Array of data points.
  ```json
  [
    { "time": "14:00", "traffic": 1204, "threats": 2 }
  ]
  ```

## 4. TrapNet & Deception Engine

### 4.1 TrapNet Stats
* **Method:** `GET`
* **Endpoint:** `/api/v1/trapnet/stats`
* **Description:** Top-level metrics for the TrapNet dashboard.

### 4.2 Active Traps Inventory
* **Method:** `GET`
* **Endpoint:** `/api/v1/trapnet/traps`
* **Description:** List of deployed deception endpoints.

### 4.3 Attacker IP Origins
* **Method:** `GET`
* **Endpoint:** `/api/v1/trapnet/attackers`
* **Description:** List of malicious IPs caught by the honeypots.

### 4.4 Deploy Deception Endpoint
* **Method:** `POST`
* **Endpoint:** `/api/v1/trapnet/deploy`
* **Request Payload:**
  ```json
  { "trap_path": "/api/v1/users", "decoy_type": "HIGH_INTERACTION" }
  ```

## 5. Threat Mitigation

### 5.1 Mitigation Rules & Configuration
* **Method:** `POST`
* **Endpoint:** `/api/v1/rules`
* **Request Payload:**
  ```json
  {
    "target_path": "/api/v1/users",
    "condition": "RATE_LIMIT_EXCEEDED",
    "action": "DROP_CONNECTION"
  }
  ```

### 5.2 IP Blocking
* **Method:** `POST`
* **Endpoint:** `/api/v1/firewall/block`
* **Request Payload:**
  ```json
  {
    "ip_address": "45.12.90.11",
    "reason": "Credential Stuffing"
  }
  ```

## 6. Reports & Compliance

### 6.1 Vulnerability Scan Results
* **Method:** `GET`
* **Endpoint:** `/api/v1/compliance/scans`

### 6.2 ITSM Ticketing
* **Method:** `POST`
* **Endpoint:** `/api/v1/tickets`
* **Description:** Raises a JIRA/ServiceNow ticket for a vulnerable endpoint.
* **Request Payload:**
  ```json
  {
    "endpoint": "/api/v1/payments",
    "issue": "Missing Rate Limit",
    "severity": "CRITICAL",
    "notes": "Fix immediately."
  }
  ```
