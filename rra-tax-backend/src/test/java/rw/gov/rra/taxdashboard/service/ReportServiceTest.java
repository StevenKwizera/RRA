package rw.gov.rra.taxdashboard.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import rw.gov.rra.taxdashboard.dto.AnalyticsOverviewDto;
import rw.gov.rra.taxdashboard.dto.DashboardStatsDto;
import rw.gov.rra.taxdashboard.repository.TaxCollectionRepository;
import rw.gov.rra.taxdashboard.repository.TaxDeclarationRepository;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReportServiceTest {

    @Mock
    private DashboardService dashboardService;

    @Mock
    private AnalyticsService analyticsService;

    @Mock
    private TaxCollectionRepository taxCollectionRepository;

    @Mock
    private TaxDeclarationRepository taxDeclarationRepository;

    @InjectMocks
    private ReportService reportService;

    @Test
    void generateTaxSummaryReportReturnsExpectedPayload() {
        DashboardStatsDto stats = DashboardStatsDto.builder()
                .collected("RWF 12,000")
                .declarations("42")
                .lateDeclarations("3")
                .complianceRate("92.9%")
                .build();

        AnalyticsOverviewDto overview = AnalyticsOverviewDto.builder()
                .revenueGrowthRate(12.5)
                .declarationGrowthRate(4.0)
                .revenueByTaxType(List.of(Map.of("taxType", "VAT", "amount", 12000)))
                .revenueByProvince(List.of(Map.of("province", "Kigali", "amount", 12000)))
                .build();

        when(dashboardService.getStats("month")).thenReturn(stats);
        when(analyticsService.getOverview()).thenReturn(overview);

        Map<String, Object> report = reportService.generateTaxSummaryReport("month", "json");

        assertNotNull(report);
        assertEquals("RWF 12,000", report.get("totalCollected"));
        assertEquals("42", report.get("totalDeclarations"));
        assertEquals(12.5, report.get("revenueGrowth"));
    }
}
