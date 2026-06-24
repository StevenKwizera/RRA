package rw.gov.rra.taxdashboard.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import rw.gov.rra.taxdashboard.entity.TaxCollection;
import rw.gov.rra.taxdashboard.repository.TaxCollectionRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/taxes")
public class TaxesController {

    @Autowired
    private TaxCollectionRepository taxCollectionRepository;

    @GetMapping("/total")
    public ResponseEntity<?> getTotal(@RequestParam(required = false) Integer year,
                                     @RequestParam(required = false) String period) {
        try {
            int currentYear = year != null ? year : LocalDate.now().getYear();
            LocalDate now = LocalDate.now();

            // Calculate date range based on period or default to current year
            LocalDate startDate, endDate;
            if ("today".equals(period)) {
                startDate = now;
                endDate = now;
            } else if ("week".equals(period)) {
                startDate = now.minusDays(6);
                endDate = now;
            } else if ("month".equals(period)) {
                startDate = now.withDayOfMonth(1);
                endDate = now;
            } else if ("quarter".equals(period)) {
                int quarter = (now.getMonthValue() - 1) / 3 + 1;
                startDate = LocalDate.of(currentYear, (quarter - 1) * 3 + 1, 1);
                endDate = now.getYear() == currentYear ? now : startDate.plusMonths(3).minusDays(1);
            } else if ("year".equals(period)) {
                startDate = LocalDate.of(currentYear, 1, 1);
                endDate = now.getYear() == currentYear ? now : LocalDate.of(currentYear, 12, 31);
            } else {
                // Default to current year
                startDate = LocalDate.of(currentYear, 1, 1);
                endDate = now.getYear() == currentYear ? now : LocalDate.of(currentYear, 12, 31);
            }

            // Get total collected for the period
            BigDecimal totalCollected = taxCollectionRepository.sumAmountBetweenDates(startDate, endDate);
            if (totalCollected == null) totalCollected = BigDecimal.ZERO;

            Map<TaxCollection.TaxType, BigDecimal> taxTypeTotals = getTaxTypeTotals(startDate, endDate);
            BigDecimal vatCollection = taxTypeTotals.getOrDefault(TaxCollection.TaxType.VAT, BigDecimal.ZERO);
            BigDecimal incomeTax = taxTypeTotals.getOrDefault(TaxCollection.TaxType.INCOME_TAX, BigDecimal.ZERO);
            BigDecimal corporateTax = taxTypeTotals.getOrDefault(TaxCollection.TaxType.CORPORATE_TAX, BigDecimal.ZERO);
            BigDecimal customsDuty = taxTypeTotals.getOrDefault(TaxCollection.TaxType.CUSTOMS_DUTY, BigDecimal.ZERO);
            BigDecimal exciseDuty = taxTypeTotals.getOrDefault(TaxCollection.TaxType.EXCISE_DUTY, BigDecimal.ZERO);
            BigDecimal otherTaxes = totalCollected.subtract(vatCollection)
                                                  .subtract(incomeTax)
                                                  .subtract(corporateTax)
                                                  .subtract(customsDuty)
                                                  .subtract(exciseDuty);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", Map.of(
                "totalCollected", "RWF " + formatCurrency(totalCollected),
                "vatCollection", "RWF " + formatCurrency(vatCollection),
                "incomeTax", "RWF " + formatCurrency(incomeTax),
                "corporateTax", "RWF " + formatCurrency(corporateTax),
                "customsDuty", "RWF " + formatCurrency(customsDuty),
                "otherTaxes", "RWF " + formatCurrency(otherTaxes.max(BigDecimal.ZERO)),
                "startDate", startDate.toString(),
                "endDate", endDate.toString(),
                "period", period != null ? period : "year"
            ));

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error retrieving tax totals: " + e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    private Map<TaxCollection.TaxType, BigDecimal> getTaxTypeTotals(LocalDate startDate, LocalDate endDate) {
        Map<TaxCollection.TaxType, BigDecimal> totals = new HashMap<>();
        for (Object[] row : taxCollectionRepository.sumAmountByTaxTypeBetweenDates(startDate, endDate)) {
            TaxCollection.TaxType taxType = (TaxCollection.TaxType) row[0];
            BigDecimal amount = (BigDecimal) row[1];
            totals.put(taxType, amount != null ? amount : BigDecimal.ZERO);
        }
        return totals;
    }

    private String formatCurrency(BigDecimal amount) {
        if (amount == null) return "0";

        if (amount.compareTo(BigDecimal.valueOf(1000000000)) >= 0) {
            return String.format("%.1fB", amount.divide(BigDecimal.valueOf(1000000000)).doubleValue());
        } else if (amount.compareTo(BigDecimal.valueOf(1000000)) >= 0) {
            return String.format("%.1fM", amount.divide(BigDecimal.valueOf(1000000)).doubleValue());
        } else if (amount.compareTo(BigDecimal.valueOf(1000)) >= 0) {
            return String.format("%.1fK", amount.divide(BigDecimal.valueOf(1000)).doubleValue());
        } else {
            return amount.toString();
        }
    }
}
