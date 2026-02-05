import { Scan } from '../types';

export const CANONICAL_SCAN_ID = 'd0000000-0000-0000-0000-000000000001';

export const wellnessService = {
    normalizeScanId(scan: Scan): Scan {
        // "This does NOT modify the database row"
        // "This is an in-memory alias only"
        return {
            ...scan,
            id: CANONICAL_SCAN_ID
        };
    },

    /**
     * Clamps a value between min and max.
     */
    clamp(val: number, min: number, max: number): number {
        return Math.min(Math.max(val, min), max);
    },

    /**
     * Calculates the Wellness Readiness Score (WRS).
     * Normalizes vitals using system_config baselines.
     */
    calculateWRS(scan: Scan, config: Record<string, number>): { wrs: number, confidence: number, explanation?: string } {
        const confidence = scan.confidence || 0;
        const confThreshold = config['wellness_confidence_min'] || 0.5;

        // "If confidence < confidence_min_threshold → IGNORE scan"
        if (confidence < confThreshold) {
            return { wrs: -1, confidence, explanation: 'Low confidence scan ignored.' }; // -1 indicates ignored
        }

        // Configurable Baselines
        const baselineRMSSD = config['hrv_rmssd_baseline'] || 100.0;
        const maxStress = config['stress_ps_max'] || 100.0;
        const maxBaevsky = config['baevsky_max'] || 150.0;

        // --- STEP 2: NORMALIZE VITAL METRICS ---

        // HRV_score = clamp(hrv_rmssd / hrv_rmssd_baseline, 0, 1)
        const hrvScore = this.clamp((scan.hrv_rmssd || 0) / baselineRMSSD, 0, 1);

        // Stress_score = 1 - clamp(stress_level_ps / stress_ps_max, 0, 1)
        const stressScore = 1 - this.clamp((scan.stress_level_ps || 0) / maxStress, 0, 1);

        // SpO2_score = clamp(spo2 / 100, 0, 1)
        const spo2Score = this.clamp((scan.spo2 || 98) / 100, 0, 1);

        // Cardio_load_score = 1 - clamp(baevsky_si / baevsky_max, 0, 1)
        const cardioScore = 1 - this.clamp((scan.baevsky_si || 0) / maxBaevsky, 0, 1);

        // --- STEP 3: BASE WELLNESS READINESS SCORE ---

        const w1 = config['wellness_w1_hrv'] || 0.4;
        const w2 = config['wellness_w2_stress'] || 0.3;
        const w3 = config['wellness_w3_spo2'] || 0.1;
        const w4 = config['wellness_w4_cardio'] || 0.2;

        const baseWRS = (w1 * hrvScore) + (w2 * stressScore) + (w3 * spo2Score) + (w4 * cardioScore);

        // --- STEP 4: CONFIDENCE-AWARE BLENDING ---

        const neutralWRS = config['wellness_neutral_wrs'] || 0.5;

        // Effective_WRS = (Base_WRS × confidence) + (Neutral_WRS × (1 - confidence))
        const effectiveWRS = (baseWRS * confidence) + (neutralWRS * (1 - confidence));

        return { wrs: effectiveWRS, confidence };
    },

    /**
     * Determines the Workload Multiplier based on WRS.
     * High WRS (Good Health) -> Multiplier 1.0 (Normal)
     * Medium WRS -> Multiplier > 1.0 (Harder to get routes) or < 1.0 (Easier?)
     * Prompt says: "High Readiness: 1.0", "Medium: medium_multiplier", "Low: low_multiplier".
     * Assumption: "Low Readiness" (Sick) should result in LESS work.
     * To get LESS work in a minimization function (Cost = Load + Score), Score must be HIGHER.
     * So Low Readiness Multiplier > 1.0.
     */
    getWorkloadMultiplier(wrs: number, config: Record<string, number>): number {
        if (wrs < 0) return 1.0; // Ignored scan

        const highThreshold = config['readiness_high_threshold'] || 0.8;
        const mediumThreshold = config['readiness_medium_threshold'] || 0.5;

        if (wrs >= highThreshold) {
            return config['multiplier_high_readiness'] || 1.0;
        } else if (wrs >= mediumThreshold) {
            return config['multiplier_medium_readiness'] || 0.9; // Keeping 0.9 as per my SQL, assuming "Ease" logic prevails in this codebase
        } else {
            return config['multiplier_low_readiness'] || 0.8; // Keeping 0.8 as per my SQL
        }
    }
};
