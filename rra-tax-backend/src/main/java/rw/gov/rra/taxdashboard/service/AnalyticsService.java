package rw.gov.rra.taxdashboard.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import rw.gov.rra.taxdashboard.dto.AnalyticsOverviewDto;
import rw.gov.rra.taxdashboard.entity.TaxCollection;
import rw.gov.rra.taxdashboard.entity.TaxDeclaration;
import rw.gov.rra.taxdashboard.repository.TaxCollectionRepository;
import rw.gov.rra.taxdashboard.repository.TaxDeclarationRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class AnalyticsService {

    @Autowired
    private TaxCollectionRepository taxCollectionRepository;

    @Autowired
    private TaxDeclarationRepository taxDeclarationRepository;

    public AnalyticsOverviewDto getOverview() {
        int currentYear = LocalDate.now().getYear();
        int previousYear = currentYear - 1;

        // Calculate date ranges
        LocalDate currentYearStart = LocalDate.of(currentYear, 1, 1);
        LocalDate currentYearEnd = LocalDate.of(currentYear, 12, 31);
        LocalDate previousYearStart = LocalDate.of(previousYear, 1, 1);
        LocalDate previousYearEnd = LocalDate.of(previousYear, 12, 31);

        // Revenue Analytics
        BigDecimal totalRevenueCurrentYear = taxCollectionRepository.sumAmountBetweenDates(currentYearStart, currentYearEnd);
        BigDecimal totalRevenuePreviousYear = taxCollectionRepository.sumAmountBetweenDates(previousYearStart, previousYearEnd);

        if (totalRevenueCurrentYear == null) totalRevenueCurrentYear = BigDecimal.ZERO;
        if (totalRevenuePreviousYear == null) totalRevenuePreviousYear = BigDecimal.ZERO;

        Double revenueGrowthRate = calculateGrowthRate(totalRevenueCurrentYear, totalRevenuePreviousYear);

        // Declaration Analytics
        Long totalDeclarationsCurrentYear = taxDeclarationRepository.countByDeclarationDateBetween(currentYearStart, currentYearEnd);
        Long totalDeclarationsPreviousYear = taxDeclarationRepository.countByDeclarationDateBetween(previousYearStart, previousYearEnd);
        totalDeclarationsCurrentYear = defaultLong(totalDeclarationsCurrentYear);
        totalDeclarationsPreviousYear = defaultLong(totalDeclarationsPreviousYear);

        Double declarationGrowthRate = calculateGrowthRate(totalDeclarationsCurrentYear, totalDeclarationsPreviousYear);

        // Compliance Analytics
        Double complianceRateCurrentYear = calculateComplianceRate(currentYearStart, currentYearEnd);
        Double complianceRatePreviousYear = calculateComplianceRate(previousYearStart, previousYearEnd);
        Double complianceChangeRate = complianceRateCurrentYear - complianceRatePreviousYear;

        // Late Declaration Analytics
        Long lateDeclarationsCurrentYear = taxDeclarationRepository.findAll().stream()
                .filter(d -> d.getFiscalYear() != null && d.getFiscalYear() == currentYear && Boolean.TRUE.equals(d.getIsLate()))
                .count();
        Long lateDeclarationsPreviousYear = taxDeclarationRepository.findAll().stream()
                .filter(d -> d.getFiscalYear() != null && d.getFiscalYear() == previousYear && Boolean.TRUE.equals(d.getIsLate()))
                .count();

        Double lateDeclarationChangeRate = calculateGrowthRate(lateDeclarationsCurrentYear, lateDeclarationsPreviousYear);

        // Tax Type Breakdown
        List<Map<String, Object>> revenueByTaxType = getRevenueByTaxType(currentYear);
        List<Map<String, Object>> declarationsByTaxType = getDeclarationsByTaxType(currentYear);

        // Geographic Breakdown
        List<Map<String, Object>> revenueByProvince = getRevenueByProvince(currentYear);
        List<Map<String, Object>> declarationsByProvince = getDeclarationsByProvince(currentYear);

        // Monthly Trends
        List<Map<String, Object>> monthlyRevenueTrend = getMonthlyRevenueTrend(currentYear);
        List<Map<String, Object>> monthlyDeclarationTrend = getMonthlyDeclarationTrend(currentYear);

        // Top Performers
        List<Map<String, Object>> topRevenueTaxpayers = getTopRevenueTaxpayers(currentYear, 10);
        List<Map<String, Object>> topLateTaxpayers = getTopLateTaxpayers(currentYear, 10);

        AnalyticsOverviewDto result = AnalyticsOverviewDto.builder()
                .totalRevenueCurrentYear(totalRevenueCurrentYear)
                .totalRevenuePreviousYear(totalRevenuePreviousYear)
                .revenueGrowthRate(revenueGrowthRate)
                .totalDeclarationsCurrentYear(totalDeclarationsCurrentYear)
                .totalDeclarationsPreviousYear(totalDeclarationsPreviousYear)
                .declarationGrowthRate(declarationGrowthRate)
                .complianceRateCurrentYear(complianceRateCurrentYear)
                .complianceRatePreviousYear(complianceRatePreviousYear)
                .complianceChangeRate(complianceChangeRate)
                .lateDeclarationsCurrentYear(lateDeclarationsCurrentYear)
                .lateDeclarationsPreviousYear(lateDeclarationsPreviousYear)
                .lateDeclarationChangeRate(lateDeclarationChangeRate)
                .revenueByTaxType(revenueByTaxType)
                .declarationsByTaxType(declarationsByTaxType)
                .revenueByProvince(revenueByProvince)
                .declarationsByProvince(declarationsByProvince)
                .monthlyRevenueTrend(monthlyRevenueTrend)
                .monthlyDeclarationTrend(monthlyDeclarationTrend)
                .topRevenueTaxpayers(topRevenueTaxpayers)
                .topLateTaxpayers(topLateTaxpayers)
                .build();

        return result;
    }

    private Double calculateGrowthRate(BigDecimal current, BigDecimal previous) {
        if (previous.compareTo(BigDecimal.ZERO) == 0) {
            return current.compareTo(BigDecimal.ZERO) > 0 ? 100.0 : 0.0;
        }
        return current.subtract(previous).divide(previous, 4, RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(100)).doubleValue();
    }

    private Double calculateGrowthRate(Long current, Long previous) {
        current = defaultLong(current);
        previous = defaultLong(previous);
        if (previous == 0) {
            return current > 0 ? 100.0 : 0.0;
        }
        return ((double) (current - previous) / previous) * 100;
    }

    private Double calculateComplianceRate(LocalDate startDate, LocalDate endDate) {
        Long totalDeclarations = taxDeclarationRepository.countByDeclarationDateBetween(startDate, endDate);
        Long timelyDeclarations = taxDeclarationRepository.countTimelyDeclarations(startDate, endDate);
        totalDeclarations = defaultLong(totalDeclarations);
        timelyDeclarations = defaultLong(timelyDeclarations);

        if (totalDeclarations == 0) {
            return 0.0;
        }

        return (double) timelyDeclarations / totalDeclarations * 100;
    }

    private List<Map<String, Object>> getRevenueByTaxType(int year) {
        List<TaxCollection> collections = taxCollectionRepository.findAll().stream()
                .filter(c -> {
                    LocalDate collectionDate = c.getCollectionDate();
                    return collectionDate != null && collectionDate.getYear() == year;
                })
                .collect(Collectors.toList());

        return collections.stream()
                .collect(Collectors.groupingBy(
                        c -> c.getTaxType() != null ? c.getTaxType().name() : "UNKNOWN",
                        Collectors.reducing(BigDecimal.ZERO, TaxCollection::getAmount, BigDecimal::add)
                ))
                .entrySet().stream()
                .map(entry -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("taxType", entry.getKey());
                    map.put("amount", entry.getValue());
                    return map;
                })
                .sorted((a, b) -> ((BigDecimal) b.get("amount")).compareTo((BigDecimal) a.get("amount")))
                .collect(Collectors.toList());
    }

    private List<Map<String, Object>> getDeclarationsByTaxType(int year) {
        List<TaxDeclaration> declarations = taxDeclarationRepository.findAll().stream()
                .filter(d -> d.getFiscalYear() != null && d.getFiscalYear() == year)
                .collect(Collectors.toList());

        return declarations.stream()
                .collect(Collectors.groupingBy(
                        d -> d.getTaxType() != null ? d.getTaxType().name() : "UNKNOWN",
                        Collectors.counting()
                ))
                .entrySet().stream()
                .map(entry -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("taxType", entry.getKey());
                    map.put("count", entry.getValue());
                    return map;
                })
                .sorted((a, b) -> ((Long) b.get("count")).compareTo((Long) a.get("count")))
                .collect(Collectors.toList());
    }

    private List<Map<String, Object>> getRevenueByProvince(int year) {
        List<TaxCollection> collections = taxCollectionRepository.findAll().stream()
                .filter(c -> {
                    LocalDate collectionDate = c.getCollectionDate();
                    return collectionDate != null && collectionDate.getYear() == year;
                })
                .collect(Collectors.toList());

        return collections.stream()
                .collect(Collectors.groupingBy(
                        c -> c.getProvince() != null ? c.getProvince() : "UNKNOWN",
                        Collectors.reducing(BigDecimal.ZERO, TaxCollection::getAmount, BigDecimal::add)
                ))
                .entrySet().stream()
                .map(entry -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("province", entry.getKey());
                    map.put("amount", entry.getValue());
                    return map;
                })
                .sorted((a, b) -> ((BigDecimal) b.get("amount")).compareTo((BigDecimal) a.get("amount")))
                .collect(Collectors.toList());
    }

    private List<Map<String, Object>> getDeclarationsByProvince(int year) {
        List<TaxDeclaration> declarations = taxDeclarationRepository.findAll().stream()
                .filter(d -> d.getFiscalYear() != null && d.getFiscalYear() == year)
                .collect(Collectors.toList());

        return declarations.stream()
                .collect(Collectors.groupingBy(
                        d -> d.getProvince() != null ? d.getProvince() : "UNKNOWN",
                        Collectors.counting()
                ))
                .entrySet().stream()
                .map(entry -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("province", entry.getKey());
                    map.put("count", entry.getValue());
                    return map;
                })
                .sorted((a, b) -> ((Long) b.get("count")).compareTo((Long) a.get("count")))
                .collect(Collectors.toList());
    }

    private List<Map<String, Object>> getMonthlyRevenueTrend(int year) {
        List<Map<String, Object>> monthlyTrend = new ArrayList<>();

        for (int month = 1; month <= 12; month++) {
            LocalDate startDate = LocalDate.of(year, month, 1);
            LocalDate endDate = startDate.withDayOfMonth(startDate.lengthOfMonth());

            BigDecimal monthlyRevenue = taxCollectionRepository.sumAmountBetweenDates(startDate, endDate);
            if (monthlyRevenue == null) monthlyRevenue = BigDecimal.ZERO;

            Map<String, Object> monthData = new HashMap<>();
            monthData.put("month", month);
            monthData.put("monthName", startDate.getMonth().name());
            monthData.put("revenue", monthlyRevenue);
            monthlyTrend.add(monthData);
        }

        return monthlyTrend;
    }

    private List<Map<String, Object>> getMonthlyDeclarationTrend(int year) {
        List<Map<String, Object>> monthlyTrend = new ArrayList<>();

        for (int month = 1; month <= 12; month++) {
            LocalDate startDate = LocalDate.of(year, month, 1);
            LocalDate endDate = startDate.withDayOfMonth(startDate.lengthOfMonth());

            Long monthlyDeclarations = taxDeclarationRepository.countByDeclarationDateBetween(startDate, endDate);

            Map<String, Object> monthData = new HashMap<>();
            monthData.put("month", month);
            monthData.put("monthName", startDate.getMonth().name());
            monthData.put("declarations", monthlyDeclarations);
            monthlyTrend.add(monthData);
        }

        return monthlyTrend;
    }

    private List<Map<String, Object>> getTopRevenueTaxpayers(int year, int limit) {
        return taxCollectionRepository.findAll().stream()
                .filter(c -> {
                    LocalDate collectionDate = c.getCollectionDate();
                    return collectionDate != null && collectionDate.getYear() == year;
                })
                .collect(Collectors.groupingBy(
                        c -> Optional.ofNullable(c.getTaxpayerId()).filter(id -> !id.isBlank()).orElse("UNKNOWN"),
                        Collectors.reducing(BigDecimal.ZERO, TaxCollection::getAmount, BigDecimal::add)
                ))
                .entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .limit(limit)
                .map(entry -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("taxpayerId", entry.getKey());
                    map.put("totalRevenue", entry.getValue());
                    return map;
                })
                .collect(Collectors.toList());
    }

    private List<Map<String, Object>> getTopLateTaxpayers(int year, int limit) {
        return taxDeclarationRepository.findAll().stream()
                .filter(d -> d.getFiscalYear() != null && d.getFiscalYear() == year && Boolean.TRUE.equals(d.getIsLate()))
                .collect(Collectors.groupingBy(
                        d -> Optional.ofNullable(d.getTaxpayerId()).filter(id -> !id.isBlank()).orElse("UNKNOWN"),
                        Collectors.counting()
                ))
                .entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .limit(limit)
                .map(entry -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("taxpayerId", entry.getKey());
                    map.put("lateDeclarations", entry.getValue());
                    return map;
                })
                .collect(Collectors.toList());
    }

    public Map<String, Object> getRevenueForecast(int horizonMonths) {
        int year = LocalDate.now().getYear();
        List<Map<String, Object>> history = getMonthlyRevenueTrend(year);
        List<BigDecimal> values = history.stream()
                .map(m -> (BigDecimal) m.get("revenue"))
                .collect(Collectors.toList());

        double avgGrowth = 0.0;
        int transitions = 0;
        for (int i = 1; i < values.size(); i++) {
            BigDecimal prev = values.get(i - 1);
            BigDecimal curr = values.get(i);
            if (prev.compareTo(BigDecimal.ZERO) > 0) {
                avgGrowth += curr.subtract(prev).divide(prev, 6, RoundingMode.HALF_UP).doubleValue();
                transitions++;
            }
        }
        avgGrowth = transitions > 0 ? avgGrowth / transitions : 0.03;

        BigDecimal last = values.isEmpty() ? BigDecimal.ZERO : values.get(values.size() - 1);
        List<Map<String, Object>> forecast = new ArrayList<>();
        LocalDate base = LocalDate.now().withDayOfMonth(1);

        for (int i = 1; i <= horizonMonths; i++) {
            BigDecimal predicted = last.multiply(BigDecimal.valueOf(Math.pow(1 + avgGrowth, i)));
            double uncertainty = Math.max(0.05, Math.abs(avgGrowth) * 1.2);
            BigDecimal lower = predicted.multiply(BigDecimal.valueOf(1 - uncertainty));
            BigDecimal upper = predicted.multiply(BigDecimal.valueOf(1 + uncertainty));

            Map<String, Object> point = new HashMap<>();
            point.put("month", base.plusMonths(i).getMonth().name());
            point.put("predictedRevenue", predicted.max(BigDecimal.ZERO));
            point.put("lowerBound", lower.max(BigDecimal.ZERO));
            point.put("upperBound", upper.max(BigDecimal.ZERO));
            point.put("confidence", String.format("%.0f%%", (1 - uncertainty) * 100));
            forecast.add(point);
        }

        Map<String, Object> response = new HashMap<>();
        response.put("model", "Growth-rate forecast");
        response.put("averageGrowthRate", avgGrowth * 100);
        response.put("history", history);
        response.put("forecast", forecast);
        return response;
    }

    public List<Map<String, Object>> getRiskAlerts() {
        List<Map<String, Object>> alerts = new ArrayList<>();

        LocalDate now = LocalDate.now();
        LocalDate currentMonthStart = now.withDayOfMonth(1);
        LocalDate previousMonthStart = currentMonthStart.minusMonths(1);
        LocalDate previousMonthEnd = currentMonthStart.minusDays(1);

        BigDecimal currentRevenue = Optional.ofNullable(taxCollectionRepository.sumAmountBetweenDates(currentMonthStart, now)).orElse(BigDecimal.ZERO);
        BigDecimal previousRevenue = Optional.ofNullable(taxCollectionRepository.sumAmountBetweenDates(previousMonthStart, previousMonthEnd)).orElse(BigDecimal.ZERO);
        double revenueDelta = calculateGrowthRate(currentRevenue, previousRevenue);
        if (revenueDelta <= -15) {
            alerts.add(alert("HIGH", "Revenue Drop", String.format("Revenue dropped by %.1f%% vs previous month.", Math.abs(revenueDelta))));
        }

        Double compliance = calculateComplianceRate(currentMonthStart, now);
        if (compliance < 75) {
            alerts.add(alert("MODERATE", "Compliance Warning", String.format("Compliance rate is %.1f%%, below threshold.", compliance)));
        }

        long lateNow = taxDeclarationRepository.countByIsLateTrueAndDeclarationDateBetween(currentMonthStart, now);
        long latePrev = Optional.ofNullable(taxDeclarationRepository.countByIsLateTrueAndDeclarationDateBetween(previousMonthStart, previousMonthEnd)).orElse(0L);
        double lateDelta = calculateGrowthRate(lateNow, latePrev);
        if (lateDelta > 20) {
            alerts.add(alert("HIGH", "Delayed Submissions Spike", String.format("Late declarations increased by %.1f%%.", lateDelta)));
        }

        if (alerts.isEmpty()) {
            alerts.add(alert("STABLE", "System Stable", "No high-risk anomalies detected in current period."));
        }
        return alerts;
    }

    public List<Map<String, Object>> getRecommendations() {
        List<Map<String, Object>> alerts = getRiskAlerts();
        List<Map<String, Object>> recs = new ArrayList<>();

        for (Map<String, Object> alert : alerts) {
            String title = String.valueOf(alert.get("title"));
            if (title.contains("Revenue Drop")) {
                recs.add(recommendation("Increase compliance monitoring in low-performing provinces and review collection bottlenecks."));
            } else if (title.contains("Compliance Warning")) {
                recs.add(recommendation("Launch targeted taxpayer outreach and compliance campaigns this month."));
            } else if (title.contains("Delayed Submissions")) {
                recs.add(recommendation("Escalate reminder notifications and prioritize high-late taxpayer segments."));
            }
        }
        if (recs.isEmpty()) {
            recs.add(recommendation("Maintain current strategy and continue weekly governance review."));
        }
        return recs;
    }

    public List<Map<String, Object>> getDrillDown(String level, String parent, Integer year) {
        int targetYear = year != null ? year : LocalDate.now().getYear();
        List<TaxCollection> collections = taxCollectionRepository.findAll().stream()
                .filter(c -> c.getCollectionDate() != null && c.getCollectionDate().getYear() == targetYear)
                .collect(Collectors.toList());

        if (parent != null && !parent.isBlank()) {
            collections = collections.stream()
                    .filter(c -> parent.equalsIgnoreCase(Optional.ofNullable(c.getProvince()).orElse("")))
                    .collect(Collectors.toList());
        }

        Function<TaxCollection, String> keySelector = switch ((level == null ? "province" : level).toLowerCase()) {
            case "district" -> c -> Optional.ofNullable(c.getDistrict()).orElse("UNKNOWN");
            case "sector" -> c -> Optional.ofNullable(c.getSector()).orElse("UNKNOWN");
            case "taxtype" -> c -> c.getTaxType() != null ? c.getTaxType().name() : "UNKNOWN";
            default -> c -> Optional.ofNullable(c.getProvince()).orElse("UNKNOWN");
        };

        return collections.stream()
                .collect(Collectors.groupingBy(
                        keySelector,
                        Collectors.reducing(BigDecimal.ZERO, TaxCollection::getAmount, BigDecimal::add)
                ))
                .entrySet().stream()
                .map(e -> {
                    Map<String, Object> row = new HashMap<>();
                    row.put("label", e.getKey());
                    row.put("amount", e.getValue());
                    return row;
                })
                .sorted((a, b) -> ((BigDecimal) b.get("amount")).compareTo((BigDecimal) a.get("amount")))
                .collect(Collectors.toList());
    }

    private Map<String, Object> alert(String severity, String title, String message) {
        Map<String, Object> map = new HashMap<>();
        map.put("severity", severity);
        map.put("title", title);
        map.put("message", message);
        map.put("createdAt", LocalDate.now().toString());
        return map;
    }

    private Map<String, Object> recommendation(String text) {
        Map<String, Object> map = new HashMap<>();
        map.put("recommendation", text);
        map.put("source", "AI-Assisted Decision Support Module");
        return map;
    }

    private Long defaultLong(Long value) {
        return value != null ? value : 0L;
    }
}
