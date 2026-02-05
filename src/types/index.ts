export interface Driver {
    id: string;
    name: string;
    city: string;
    status: 'active' | 'inactive';
    age?: number;
    gender?: 'male' | 'female' | 'other';
    home_lat?: number;
    home_lng?: number;
    home_address?: string;
    created_at: string;
    workload_score?: number; // Optional, added at runtime
    current_rolling_workload?: number; // Added at runtime
}

export interface Scan {
    id: string;
    created_at: string;
    user_name: string;
    heart_rate?: number;
    bp_systolic?: number;
    bp_diastolic?: number;
    spo2?: number;
    respiration_rate?: number;
    stress_level_ps?: number;
    confidence?: number;
    baevsky_si?: number;
    hrv_sdnn?: number;
    hrv_rmssd?: number;
    metrics?: any;
}

export interface Route {
    id: string;
    total_packages: number;
    estimated_time_min: number;
    distance_km: number;
    traffic_index: number;
    weather_severity: number;
    status: string;
    pickup_lat?: number;
    pickup_lng?: number;
    drop_lat?: number;
    drop_lng?: number;
    pickup_address?: string;
    drop_address?: string;
    created_at: string;
}

export interface WorkloadHistory {
    id: string;
    driver_id: string;
    workload_score: number;
    route_date: string;
    created_at: string;
}

export interface RouteAssignment {
    id: string;
    route_id: string;
    driver_id: string;
    assignment_reason: string;
    fairness_cost_at_time: number;
    navigation_url?: string;
    waypoint_lat?: number;
    waypoint_lng?: number;
    waypoint_reason?: string;
    assigned_at: string;
    adjusted_workload_score?: number;
}

export interface SystemConfig {
    key: string;
    value_num?: number;
    value_str?: string;
    description?: string;
}
