import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PhysiqueContext = createContext();

const PHYSIQUE_STORAGE_KEY = '@physique_logs';

export const PhysiqueProvider = ({ children }) => {
    // Array of objects: { id, date, base64Image, estimatedBodyFatPct, muscleDefinitionScore, visualInsights, focusRecommendation }
    const [physiqueLogs, setPhysiqueLogs] = useState([]);
    const [loading, setLoading] = useState(true);

    // Initial load from storage
    useEffect(() => {
        const loadLogs = async () => {
            try {
                const stored = await AsyncStorage.getItem(PHYSIQUE_STORAGE_KEY);
                if (stored) {
                    setPhysiqueLogs(JSON.parse(stored));
                }
            } catch (e) {
                console.error('Failed to load physique logs', e);
            } finally {
                setLoading(false);
            }
        };
        loadLogs();
    }, []);

    // Save logs to storage whenever they change
    useEffect(() => {
        if (!loading) {
            AsyncStorage.setItem(PHYSIQUE_STORAGE_KEY, JSON.stringify(physiqueLogs)).catch(e =>
                console.error('Failed to save physique logs', e)
            );
        }
    }, [physiqueLogs, loading]);

    /**
     * Log a new physique scan result
     * @param {object} scanData - The AI analysis result + the base64 image
     */
    const logPhysiqueScan = useCallback((scanData) => {
        const newLog = {
            id: Date.now().toString(),
            date: new Date().toISOString(),
            ...scanData
        };

        setPhysiqueLogs(prev => {
            const updated = [newLog, ...prev];
            // Sort by date descending (newest first)
            return updated.sort((a, b) => new Date(b.date) - new Date(a.date));
        });
    }, []);

    /**
     * Get the entire history of physique scans
     */
    const getPhysiqueHistory = useCallback(() => {
        return physiqueLogs;
    }, [physiqueLogs]);

    /**
     * Delete a specific scan log by ID
     */
    const deletePhysiqueLog = useCallback((id) => {
        setPhysiqueLogs(prev => prev.filter(log => log.id !== id));
    }, []);

    return (
        <PhysiqueContext.Provider
            value={{
                physiqueLogs,
                loading,
                logPhysiqueScan,
                getPhysiqueHistory,
                deletePhysiqueLog
            }}
        >
            {children}
        </PhysiqueContext.Provider>
    );
};

export const usePhysiqueLog = () => useContext(PhysiqueContext);
