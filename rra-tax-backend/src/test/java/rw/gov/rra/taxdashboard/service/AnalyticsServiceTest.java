package rw.gov.rra.taxdashboard.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import rw.gov.rra.taxdashboard.dto.AnalyticsOverviewDto;
import rw.gov.rra.taxdashboard.entity.TaxCollection;
import rw.gov.rra.taxdashboard.entity.TaxDeclaration;
import rw.gov.rra.taxdashboard.repository.TaxCollectionRepository;
import rw.gov.rra.taxdashboard.repository.TaxDeclarationRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AnalyticsServiceTest {

    @Mock
    private TaxCollectionRepository taxCollectionRepository;

    @Mock
    private TaxDeclarationRepository taxDeclarationRepository;

    @InjectMocks
    private AnalyticsService analyticsService;

    @Test
    void getOverviewHandlesNullCountsAndNullableLateFlags() {
        int currentYear = LocalDate.now().getYear();

        TaxDeclaration declarationWithNullLate = new TaxDeclaration();
        declarationWithNullLate.setFiscalYear(currentYear);
        declarationWithNullLate.setIsLate(null);

        when(taxCollectionRepository.sumAmountBetweenDates(any(), any())).thenReturn(null);
        when(taxCollectionRepository.findAll()).thenReturn(List.of());
        when(taxDeclarationRepository.countByDeclarationDateBetween(any(), any())).thenReturn(null);
        when(taxDeclarationRepository.countTimelyDeclarations(any(), any())).thenReturn(null);
        when(taxDeclarationRepository.findAll()).thenReturn(List.of(declarationWithNullLate));

        AnalyticsOverviewDto overview = analyticsService.getOverview();

        assertNotNull(overview);
        assertEquals(BigDecimal.ZERO, overview.getTotalRevenueCurrentYear());
        assertEquals(0L, overview.getTotalDeclarationsCurrentYear());
        assertEquals(0.0, overview.getComplianceRateCurrentYear());
        assertEquals(0L, overview.getLateDeclarationsCurrentYear());
    }

    @Test
    void getOverviewAggregatesRevenueWithMissingOptionalFields() {
        int currentYear = LocalDate.now().getYear();

        TaxCollection collection = new TaxCollection();
        collection.setCollectionDate(LocalDate.of(currentYear, 1, 15));
        collection.setAmount(new BigDecimal("2500.00"));
        collection.setProvince(null);
        collection.setTaxType(null);

        when(taxCollectionRepository.sumAmountBetweenDates(any(), any())).thenReturn(new BigDecimal("2500.00"));
        when(taxCollectionRepository.findAll()).thenReturn(List.of(collection));
        when(taxDeclarationRepository.countByDeclarationDateBetween(any(), any())).thenReturn(0L);
        when(taxDeclarationRepository.countTimelyDeclarations(any(), any())).thenReturn(0L);
        when(taxDeclarationRepository.findAll()).thenReturn(List.of());

        AnalyticsOverviewDto overview = analyticsService.getOverview();

        assertNotNull(overview);
        assertEquals("UNKNOWN", overview.getRevenueByProvince().get(0).get("province"));
        assertEquals("UNKNOWN", overview.getRevenueByTaxType().get(0).get("taxType"));
    }
}
