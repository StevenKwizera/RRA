package rw.gov.rra.taxdashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AnalyticsOverviewDto {

    // Revenue Analytics
    private BigDecimal totalRevenueCurrentYear;
    private BigDecimal totalRevenuePreviousYear;
    private Double revenueGrowthRate;

    // Declaration Analytics
    private Long totalDeclarationsCurrentYear;
    private Long totalDeclarationsPreviousYear;
    private Double declarationGrowthRate;

    // Compliance Analytics
    private Double complianceRateCurrentYear;
    private Double complianceRatePreviousYear;
    private Double complianceChangeRate;

    // Late Declaration Analytics
    private Long lateDeclarationsCurrentYear;
    private Long lateDeclarationsPreviousYear;
    private Double lateDeclarationChangeRate;

    // Tax Type Breakdown
    private List<Map<String, Object>> revenueByTaxType;
    private List<Map<String, Object>> declarationsByTaxType;

    // Geographic Breakdown
    private List<Map<String, Object>> revenueByProvince;
    private List<Map<String, Object>> declarationsByProvince;

    // Monthly Trends (Current Year)
    private List<Map<String, Object>> monthlyRevenueTrend;
    private List<Map<String, Object>> monthlyDeclarationTrend;

    // Top Performers
    private List<Map<String, Object>> topRevenueTaxpayers;
    private List<Map<String, Object>> topLateTaxpayers;
}
