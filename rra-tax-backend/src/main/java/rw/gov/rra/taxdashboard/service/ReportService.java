package rw.gov.rra.taxdashboard.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import rw.gov.rra.taxdashboard.dto.AnalyticsOverviewDto;
import rw.gov.rra.taxdashboard.dto.DashboardStatsDto;
import rw.gov.rra.taxdashboard.repository.TaxCollectionRepository;
import rw.gov.rra.taxdashboard.repository.TaxDeclarationRepository;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;

@Service
public class ReportService {

    @Autowired
    private DashboardService dashboardService;

    @Autowired
    private AnalyticsService analyticsService;

    @Autowired
    private TaxCollectionRepository taxCollectionRepository;

    @Autowired
    private TaxDeclarationRepository taxDeclarationRepository;

    public Map<String, Object> generateTaxSummaryReport(String period, String format) {
        Map<String, Object> report = new HashMap<>();

        // Get dashboard statistics
        DashboardStatsDto stats = dashboardService.getStats(period);

        // Get analytics overview
        AnalyticsOverviewDto overview = analyticsService.getOverview();

        // Add report metadata
        report.put("title", "Tax Collection Summary Report");
        report.put("period", period);
        report.put("generatedDate", LocalDate.now());
        report.put("format", format);

        // Add key metrics
        report.put("totalCollected", stats.getCollected());
        report.put("totalDeclarations", stats.getDeclarations());
        report.put("lateDeclarations", stats.getLateDeclarations());
        report.put("complianceRate", stats.getComplianceRate());

        // Add year-over-year comparisons
        report.put("revenueGrowth", overview.getRevenueGrowthRate());
        report.put("declarationGrowth", overview.getDeclarationGrowthRate());

        // Add breakdowns
        report.put("revenueByTaxType", overview.getRevenueByTaxType());
        report.put("revenueByProvince", overview.getRevenueByProvince());

        return report;
    }

    public Map<String, Object> generateComplianceReport(String period, String format) {
        Map<String, Object> report = new HashMap<>();

        // Get dashboard statistics
        DashboardStatsDto stats = dashboardService.getStats(period);

        // Add report metadata
        report.put("title", "Tax Compliance Report");
        report.put("period", period);
        report.put("generatedDate", LocalDate.now());
        report.put("format", format);

        // Add compliance metrics
        report.put("complianceRate", stats.getComplianceRate());
        report.put("totalDeclarations", stats.getDeclarations());
        report.put("timelyDeclarations", calculateTimelyDeclarations(stats));
        report.put("lateDeclarations", stats.getLateDeclarations());

        // Add province-wise compliance (mock data for now)
        report.put("complianceByProvince", generateMockProvinceCompliance());

        return report;
    }

    private Long calculateTimelyDeclarations(DashboardStatsDto stats) {
        // Extract numbers from formatted strings
        Long totalDeclarations = Long.parseLong(stats.getDeclarations().replaceAll("[^0-9]", ""));
        Long lateDeclarations = Long.parseLong(stats.getLateDeclarations().replaceAll("[^0-9]", ""));
        return Math.max(0, totalDeclarations - lateDeclarations);
    }

    private java.util.List<Map<String, Object>> generateMockProvinceCompliance() {
        java.util.List<Map<String, Object>> provinceData = new java.util.ArrayList<>();

        String[] provinces = {"Kigali", "Northern", "Southern", "Eastern", "Western"};
        double[] complianceRates = {92.5, 87.3, 89.1, 85.7, 90.2};

        for (int i = 0; i < provinces.length; i++) {
            Map<String, Object> province = new HashMap<>();
            province.put("province", provinces[i]);
            province.put("complianceRate", complianceRates[i]);
            province.put("totalDeclarations", 1000 + (i * 200));
            province.put("lateDeclarations", (int) ((1000 + (i * 200)) * (1 - complianceRates[i] / 100)));
            provinceData.add(province);
        }

        return provinceData;
    }
}
