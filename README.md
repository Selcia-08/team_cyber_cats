
# Human-Centric Fair Dispatch System

## Project Overview

The Human-Centric Fair Dispatch System is a next-generation logistics platform designed to prioritize driver well-being and fairness alongside operational efficiency. Unlike traditional dispatch algorithms that focus solely on speed and cost, this system integrates real-time physiological data, safety constraints, and historic workload patterns to assign routes that are equitable and sustainable.

## Key Features

### 1. Wellness-Aware Dispatch
The core innovation of this system is the integration of driver health data into the routing logic.
*   **Wellness Readiness Score (WRS)**: A calculated metric (0-100%) derived from vital signs including Heart Rate Variability (HRV), Stress Levels, SpO2, and Cardio Load.
*   **Readiness-Based Workload Adjustment**: Drivers with lower readiness scores are automatically assigned lighter routes or given ease-factors to prevent burnout.
*   **Opt-In Privacy**: Drivers actively choose when to share their wellness data via a specialized "I'm ill" / Wellness Mode toggle.

### 2. Fairness Engine
*   **Workload Balancing**: Tracks rolling workload history over 7 days to ensure no single driver is consistently overburdened.
*   **Seniority & Age Factors**: automatically applies ease factors for senior drivers to ensure age-appropriate workload distribution.
*   **Distant Routing**: Minimizes "deadhead" miles by prioritizing pickups near a driver's home location at the start or end of shifts.

### 3. Safety First
*   **Night Shift Protection**: Automatically prioritizes safer, well-lit, and closer-to-home routes for female drivers during night hours (7 PM - 6 AM).
*   **Route Risk Analysis**: Evaluates routes based on weather severity, traffic congestion, and crime indices (simulated) to avoid high-risk assignments.

### 4. Interactive Driver Dashboard
A clean, responsive web interface for drivers to:
*   View assigned routes with transparent reasoning (e.g., "Assigned for safety proximity").
*   Monitor their own wellness metrics in real-time.
*   Toggle wellness sharing status.

## Technology Stack

*   **Backend**: Node.js, Express, TypeScript
*   **Database**: Supabase (PostgreSQL)
*   **Frontend**: Vanilla HTML5, CSS3, JavaScript (Lightweight, fast)
*   **Tools**: Git, npm

## Installation & Setup

1.  **Clone the Repository**
    ```bash
    git clone https://github.com/Selcia-08/team_cyber_cats.git
    cd team_cyber_cats
    ```

2.  **Backend Setup**
    Navigate to the backend directory and install dependencies:
    ```bash
    cd fair-dispatch-backend
    npm install
    ```
    Create a `.env` file in `fair-dispatch-backend` with your credentials:
    ```env
    PORT=3000
    SUPABASE_URL=your_supabase_url
    SUPABASE_KEY=your_supabase_anon_key
    ```

3.  **Frontend Setup**
    Navigate to the UI directory:
    ```bash
    cd ../fair-dispatch-ui
    ```
    (No npm install required for the vanilla frontend).

## Usage Guide

### Starting the System

1.  **Start the Backend Server**
    ```bash
    cd fair-dispatch-backend
    npm run dev
    ```
    This runs the API at `http://localhost:3000`.

2.  **Start the Frontend**
    You can use any static file server. For example:
    ```bash
    cd fair-dispatch-ui
    npx http-server . -p 8080
    ```
    Access the Driver App at `http://localhost:8080/driver.html`.

### Wellness Formula Logic

The system utilizes a specialized formula to calculate the Wellness Readiness Score (WRS).

**Step 1: Normalization**
Raw vitals (HRV, Stress, SpO2) are normalized to a 0-1 scale using configurable baselines stored in the database.

**Step 2: Weighting**
Normalized scores are combined using admin-defined weights:
*   HRV Score (40%)
*   Stress Score (30%)
*   SpO2 Score (10%)
*   Cardio Load (20%)

**Step 3: Confidence Blending**
The final score is adjusted based on the confidence level of the sensor reading. Low-confidence readings are blended with a neutral baseline to prevent false positives.

**Step 4: Dispatch Decision**
*   **High Readiness**: Full workload capacity.
*   **Medium/Low Readiness**: Workload multiplier reduces the "cost" of easy routes, making them more likely to be assigned to this driver.

## API Endpoints

*   `POST /driver/login`: Authenticates a driver.
*   `POST /driver/wellness/activate`: Toggles wellness data sharing.
*   `GET /driver/wellness/metrics`: Retrieves current health snapshot.
*   `POST /dispatch/assign`: Triggers the fairness engine to batch-assign routes.

## Acknowledgments
Built by Team Cyber Cats for the Fairness in AI Hackathon.
