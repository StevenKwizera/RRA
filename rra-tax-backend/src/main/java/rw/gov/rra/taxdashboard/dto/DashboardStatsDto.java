package rw.gov.rra.taxdashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.Map;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class DashboardStatsDto {
    private String collected;
    private String declarations;
    private String lateDeclarations;
    private String complianceRate;

    // For detailed charts
    private Map<String, BigDecimal> revenueByTaxType;
    private BigDecimal targetAchievement;
}
