package rw.gov.rra.taxdashboard.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import rw.gov.rra.taxdashboard.dto.DashboardStatsDto;
import rw.gov.rra.taxdashboard.entity.AuditCase;
import rw.gov.rra.taxdashboard.entity.DashboardTotal;
import rw.gov.rra.taxdashboard.repository.AuditCaseRepository;
import rw.gov.rra.taxdashboard.repository.DashboardTotalRepository;
import rw.gov.rra.taxdashboard.repository.TaxCollectionRepository;
import rw.gov.rra.taxdashboard.repository.TaxDeclarationRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.DecimalFormat;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {

    @Autowired
    private TaxCollectionRepository taxCollectionRepository;

    @Autowired
    private TaxDeclarationRepository taxDeclarationRepository;

    @Autowired
    private AuditCaseRepository auditCaseRepository;

    @Autowired
    private DashboardTotalRepository dashboardTotalRepository;

    public DashboardStatsDto getStats(String period) {
        DashboardTotal total = calculateTotals(period);

        return DashboardStatsDto.builder()
                .collected("RWF " + formatCurrency(total.getTotalCollected()))
                .declarations(formatCount(total.getTotalDeclarations()))
                .lateDeclarations(formatCount(total.getLateDeclarations()))
                .complianceRate(String.format("%.1f%%", total.getComplianceRate()))
                .build();
    }

    public Map<String, Object> getComplianceMetrics(String period) {
        DashboardTotal total = calculateTotals(period);

        Map<String, Object> metrics = new HashMap<>();
        metrics.put("inAudit", total.getInAudit());
        metrics.put("inImmiscible", total.getInImmiscible());
        metrics.put("paymentDelay", total.getPaymentDelay());
        return metrics;
    }

    public Map<String, Object> getAuditSummary(String period) {
        DateRange dateRange = resolveDateRange(period);
        LocalDate startDate = dateRange.startDate();
        LocalDate endDate = dateRange.endDate();

        List<AuditCase> filteredCases = auditCaseRepository.findAll().stream()
                .filter(c -> isInRange(getAuditCaseDate(c), startDate, endDate))
                .toList();

        long inProgress = filteredCases.stream().filter(c -> c.getStatus() == AuditCase.AuditStatus.IN_PROGRESS).count();
        long pendingInfo = filteredCases.stream().filter(c -> c.getStatus() == AuditCase.AuditStatus.PENDING_INFO).count();
        long review = filteredCases.stream().filter(c -> c.getStatus() == AuditCase.AuditStatus.REVIEW).count();
        long scheduled = filteredCases.stream().filter(c -> c.getStatus() == AuditCase.AuditStatus.SCHEDULED).count();
        long closed = filteredCases.stream().filter(c -> c.getStatus() == AuditCase.AuditStatus.CLOSED).count();
        long appeal = filteredCases.stream().filter(c -> c.getStatus() == AuditCase.AuditStatus.APPEAL).count();

        long avgDurationDays = (long) filteredCases.stream()
                .mapToLong(this::calculateAuditDuration)
                .average()
                .orElse(0);

        Map<String, Object> summary = new HashMap<>();
        summary.put("totalCases", filteredCases.size());
        summary.put("inProgress", inProgress);
        summary.put("pendingInfo", pendingInfo);
        summary.put("review", review);
        summary.put("scheduled", scheduled);
        summary.put("closed", closed);
        summary.put("appeal", appeal);
        summary.put("averageDurationDays", avgDurationDays);
        summary.put("startDate", startDate.toString());
        summary.put("endDate", endDate.toString());
        return summary;
    }

    public DateRange resolveDateRange(String period) {
        LocalDate now = LocalDate.now();
        LocalDate startDate;
        LocalDate endDate;

        switch (period == null ? "month" : period.toLowerCase()) {
            case "today" -> {
                startDate = now;
                endDate = now;
            }
            case "week" -> {
                startDate = now.minusDays(6);
                endDate = now;
            }
            case "quarter" -> {
                int quarterStartMonth = ((now.getMonthValue() - 1) / 3) * 3 + 1;
                startDate = LocalDate.of(now.getYear(), quarterStartMonth, 1);
                endDate = startDate.plusMonths(3).minusDays(1);
            }
            case "year" -> {
                startDate = LocalDate.of(now.getYear(), 1, 1);
                endDate = now;
            }
            case "month" -> {
                startDate = now.withDayOfMonth(1);
                endDate = now;
            }
            case "overall" -> {
                startDate = LocalDate.of(2000, 1, 1);
                endDate = now;
            }
            default -> {
                startDate = now.withDayOfMonth(1);
                endDate = now;
            }
        }
        return new DateRange(startDate, endDate);
    }

    public Map<String, Object> recalculateAndStoreAllTotals() {
        Map<String, Object> response = new HashMap<>();
        for (String period : List.of("today", "week", "month", "quarter", "year")) {
            DashboardTotal saved = recalculateAndStoreTotals(period);
            response.put(period, toTotalsResponse(saved));
        }

        DashboardTotal overall = calculateTotals("overall");
        response.put("overall", toTotalsResponse(overall));
        return response;
    }

    private String formatCurrency(BigDecimal amount) {
        if (amount.compareTo(new BigDecimal("1000000000")) >= 0) {
            return String.format("%.1fB", amount.divide(new BigDecimal("1000000000"), 1, RoundingMode.HALF_UP));
        } else if (amount.compareTo(new BigDecimal("1000000")) >= 0) {
            return String.format("%.1fM", amount.divide(new BigDecimal("1000000"), 1, RoundingMode.HALF_UP));
        } else {
            return new DecimalFormat("#,###").format(amount);
        }
    }

    private String formatCount(Long count) {
        if (count >= 1000000) {
            return String.format("%.1fM", count / 1000000.0);
        } else if (count >= 1000) {
            return String.format("%.1fK", count / 1000.0);
        } else {
            return String.valueOf(count);
        }
    }

    public BigDecimal getRevenueForPeriod(LocalDate startDate, LocalDate endDate) {
        BigDecimal revenue = taxCollectionRepository.sumAmountBetweenDates(startDate, endDate);
        return revenue != null ? revenue : BigDecimal.ZERO;
    }

    public List<Map<String, Object>> getComplianceTrends(int months) {
        List<Map<String, Object>> trends = new java.util.ArrayList<>();
        LocalDate endDate = LocalDate.now();
        int window = Math.max(1, Math.min(months, 24));

        for (int i = window - 1; i >= 0; i--) {
            LocalDate monthStart = endDate.minusMonths(i).withDayOfMonth(1);
            LocalDate monthEnd = monthStart.withDayOfMonth(monthStart.lengthOfMonth());

            Long totalDeclarations = taxDeclarationRepository.countByDeclarationDateBetween(monthStart, monthEnd);
            if (totalDeclarations == null) {
                totalDeclarations = 0L;
            }
            Long lateDeclarations = taxDeclarationRepository.countByIsLateTrueAndDeclarationDateBetween(monthStart, monthEnd);
            if (lateDeclarations == null) {
                lateDeclarations = 0L;
            }
            Long timelyDeclarations = taxDeclarationRepository.countTimelyDeclarations(monthStart, monthEnd);
            if (timelyDeclarations == null) {
                timelyDeclarations = 0L;
            }
            double complianceRate = totalDeclarations > 0
                    ? (double) timelyDeclarations / totalDeclarations * 100
                    : 0.0;

            Map<String, Object> point = new HashMap<>();
            point.put("month", monthStart.getMonth().name().substring(0, 3) + " " + monthStart.getYear());
            point.put("complianceRate", Math.round(complianceRate * 10.0) / 10.0);
            point.put("timelyDeclarations", timelyDeclarations);
            point.put("lateDeclarations", lateDeclarations);
            point.put("totalDeclarations", totalDeclarations);
            trends.add(point);
        }
        return trends;
    }

    public List<Map<String, Object>> getProvinceCollectionRanking(String period) {
        DateRange dateRange = resolveDateRange(period);
        List<Object[]> grouped = taxCollectionRepository.sumAmountByProvinceBetweenDates(
                dateRange.startDate(), dateRange.endDate());

        List<Map<String, Object>> ranking = new java.util.ArrayList<>();
        for (Object[] row : grouped) {
            String province = row[0] != null ? row[0].toString() : "Unknown";
            BigDecimal amount = row[1] != null ? (BigDecimal) row[1] : BigDecimal.ZERO;
            Map<String, Object> item = new HashMap<>();
            item.put("province", province);
            item.put("amount", amount);
            item.put("amountDisplay", formatCurrency(amount));
            ranking.add(item);
        }
        return ranking;
    }

    private LocalDate getAuditCaseDate(AuditCase auditCase) {
        if (auditCase.getStartDate() != null) {
            return auditCase.getStartDate();
        }
        if (auditCase.getCreatedAt() != null) {
            return auditCase.getCreatedAt().toLocalDate();
        }
        return null;
    }

    private boolean isInRange(LocalDate target, LocalDate start, LocalDate end) {
        return target != null && (target.isEqual(start) || target.isAfter(start)) && (target.isEqual(end) || target.isBefore(end));
    }

    private long calculateAuditDuration(AuditCase auditCase) {
        LocalDate start = auditCase.getStartDate();
        if (start == null) return 0L;
        LocalDate end = auditCase.getActualEndDate() != null ? auditCase.getActualEndDate() : LocalDate.now();
        return Math.max(0L, end.toEpochDay() - start.toEpochDay());
    }

    private DashboardTotal getOrCreateTotals(String period) {
        if (isOverallPeriod(period)) {
            return calculateOverallTotals(period);
        }
        DashboardTotal.PeriodType periodType = mapPeriodType(period);
        DateRange dateRange = resolveDateRange(period);
        return dashboardTotalRepository.findTopByPeriodOrderByUpdatedAtDesc(periodType)
                .filter(t -> t.getStartDate().equals(dateRange.startDate()) && t.getEndDate().equals(dateRange.endDate()))
                .orElseGet(() -> recalculateAndStoreTotals(period));
    }

    private DashboardTotal calculateTotals(String period) {
        if (isOverallPeriod(period)) {
            return calculateOverallTotals(period);
        }

        DateRange dateRange = resolveDateRange(period);
        LocalDate startDate = dateRange.startDate();
        LocalDate endDate = dateRange.endDate();

        BigDecimal totalCollected = taxCollectionRepository.sumAmountBetweenDates(startDate, endDate);
        if (totalCollected == null) totalCollected = BigDecimal.ZERO;

        Long totalDeclarations = taxDeclarationRepository.countByDeclarationDateBetween(startDate, endDate);
        if (totalDeclarations == null) totalDeclarations = 0L;
        Long lateDeclarations = taxDeclarationRepository.countByIsLateTrueAndDeclarationDateBetween(startDate, endDate);
        if (lateDeclarations == null) lateDeclarations = 0L;
        Long timelyDeclarations = taxDeclarationRepository.countTimelyDeclarations(startDate, endDate);
        if (timelyDeclarations == null) timelyDeclarations = 0L;
        double complianceRateVal = totalDeclarations > 0 ? (double) timelyDeclarations / totalDeclarations * 100 : 0;

        List<AuditCase> allCases = auditCaseRepository.findAll();
        long inAudit = allCases.stream()
                .filter(c -> isInRange(getAuditCaseDate(c), startDate, endDate))
                .filter(c -> c.getStatus() == AuditCase.AuditStatus.SCHEDULED
                        || c.getStatus() == AuditCase.AuditStatus.IN_PROGRESS
                        || c.getStatus() == AuditCase.AuditStatus.PENDING_INFO
                        || c.getStatus() == AuditCase.AuditStatus.REVIEW)
                .count();
        long inImmiscible = allCases.stream()
                .filter(c -> isInRange(getAuditCaseDate(c), startDate, endDate))
                .filter(c -> c.getStatus() == AuditCase.AuditStatus.APPEAL)
                .count();
        long paymentDelay = lateDeclarations;

        DashboardTotal total = new DashboardTotal();
        total.setPeriod(mapPeriodType(period));
        total.setStartDate(startDate);
        total.setEndDate(endDate);
        total.setTotalCollected(totalCollected);
        total.setTotalDeclarations(totalDeclarations);
        total.setLateDeclarations(lateDeclarations);
        total.setComplianceRate(complianceRateVal);
        total.setInAudit(inAudit);
        total.setInImmiscible(inImmiscible);
        total.setPaymentDelay(paymentDelay);
        return total;
    }

    private DashboardTotal calculateOverallTotals(String period) {
        BigDecimal totalCollected = taxCollectionRepository.sumTotalAmount();
        if (totalCollected == null) totalCollected = BigDecimal.ZERO;

        long totalDeclarations = taxDeclarationRepository.count();
        long lateDeclarations = taxDeclarationRepository.countByIsLateTrue();
        long timelyDeclarations = Math.max(0L, totalDeclarations - lateDeclarations);
        double complianceRateVal = totalDeclarations > 0 ? (double) timelyDeclarations / totalDeclarations * 100 : 0;

        List<AuditCase> allCases = auditCaseRepository.findAll();
        long inAudit = allCases.stream()
                .filter(c -> c.getStatus() == AuditCase.AuditStatus.SCHEDULED
                        || c.getStatus() == AuditCase.AuditStatus.IN_PROGRESS
                        || c.getStatus() == AuditCase.AuditStatus.PENDING_INFO
                        || c.getStatus() == AuditCase.AuditStatus.REVIEW)
                .count();
        long inImmiscible = allCases.stream()
                .filter(c -> c.getStatus() == AuditCase.AuditStatus.APPEAL)
                .count();
        long paymentDelay = lateDeclarations;

        DashboardTotal total = new DashboardTotal();
        total.setPeriod(mapPeriodType(period));
        total.setStartDate(LocalDate.of(1970, 1, 1));
        total.setEndDate(LocalDate.now());
        total.setTotalCollected(totalCollected);
        total.setTotalDeclarations(totalDeclarations);
        total.setLateDeclarations(lateDeclarations);
        total.setComplianceRate(complianceRateVal);
        total.setInAudit(inAudit);
        total.setInImmiscible(inImmiscible);
        total.setPaymentDelay(paymentDelay);
        return total;
    }

    private DashboardTotal recalculateAndStoreTotals(String period) {
        DashboardTotal total = calculateTotals(period);
    
        return dashboardTotalRepository.save(total);
    }

    private Map<String, Object> toTotalsResponse(DashboardTotal total) {
        return Map.of(
                "startDate", total.getStartDate().toString(),
                "endDate", total.getEndDate().toString(),
                "totalCollected", total.getTotalCollected(),
                "totalDeclarations", total.getTotalDeclarations(),
                "lateDeclarations", total.getLateDeclarations(),
                "complianceRate", total.getComplianceRate(),
                "inAudit", total.getInAudit(),
                "inImmiscible", total.getInImmiscible(),
                "paymentDelay", total.getPaymentDelay()
        );
    }

    private DashboardTotal.PeriodType mapPeriodType(String period) {
        return switch (period == null ? "month" : period.toLowerCase()) {
            case "today" -> DashboardTotal.PeriodType.TODAY;
            case "week" -> DashboardTotal.PeriodType.WEEK;
            case "quarter" -> DashboardTotal.PeriodType.QUARTER;
            case "year" -> DashboardTotal.PeriodType.YEAR;
            case "overall" -> DashboardTotal.PeriodType.OVERALL;
            case "month" -> DashboardTotal.PeriodType.MONTH;
            default -> DashboardTotal.PeriodType.MONTH;
        };
    }

    private boolean isOverallPeriod(String period) {
        return period != null && "overall".equalsIgnoreCase(period);
    }

    public record DateRange(LocalDate startDate, LocalDate endDate) {}
}
