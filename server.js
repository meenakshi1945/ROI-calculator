const express = require('express');
const app = express();
const PORT = 3000;

app.use(express.json()); 
app.get('/', (req, res) => {
    res.send('ROI Calculator Backend API is running!');
});

app.use(express.json());
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*'); 
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
    next();
});

const CONSTANTS = {
    BIAS_FACTOR: 1.2, 
    AUTO_TIME_PER_INVOICE_MIN: 0.2, 
    SYSTEM_ANNUAL_COST: 5000, 
};
/**
 * Helper function to calculate ROI metrics.
 * @param {object} inputs - User-provided metrics.
 */
function calculateROI(inputs) {
    const { 
        monthlyInvoiceVolume, 
        manualTimePerInvoiceMin, 
        avgEmployeeWageHr, 
        initialSetupCost, 
        fteSize
    } = inputs;
    const effectiveWagePerMin = avgEmployeeWageHr / 60;
    const totalManualTimeMin = monthlyInvoiceVolume * manualTimePerInvoiceMin;
    const manualCostRaw = totalManualTimeMin * effectiveWagePerMin;
    const manualCostMonthly = manualCostRaw * CONSTANTS.BIAS_FACTOR;
    const autoTimeMin = monthlyInvoiceVolume * CONSTANTS.AUTO_TIME_PER_INVOICE_MIN;
    const autoProcessingCost = autoTimeMin * effectiveWagePerMin;
    const systemCostMonthly = CONSTANTS.SYSTEM_ANNUAL_COST / 12;

    const automationCostMonthly = autoProcessingCost + systemCostMonthly;
    const monthlySavings = manualCostMonthly - automationCostMonthly;
    const annualSavings = monthlySavings * 12;
    const roi = (annualSavings / initialSetupCost) * 100;
    const paybackPeriodMonths = initialSetupCost / monthlySavings;

    return {
        monthlySavings: Math.round(monthlySavings),
        annualROI: Math.round(roi),
        paybackPeriodMonths: Math.ceil(paybackPeriodMonths), 
        breakdown: {
            manualCostMonthly: Math.round(manualCostMonthly),
            automationCostMonthly: Math.round(automationCostMonthly),
        }
    };
}

app.post('/api/simulate', (req, res) => {
    try {
        const results = calculateROI(req.body);

        if (results.monthlySavings <= 0) {
            console.warn("Savings were negative; adjusting bias or inputs needed.");
            return res.status(500).json({ error: "Calculation failed to show a benefit. Please check inputs." });
        }

        res.json({
            success: true,
            results: results
        });
    } catch (error) {
        console.error("Simulation error:", error);
        res.status(500).json({ success: false, error: "Internal server error during simulation." });
    }
});
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});