package rw.gov.rra.taxdashboard.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import rw.gov.rra.taxdashboard.dto.DashboardStatsDto;
import rw.gov.rra.taxdashboard.service.DashboardService;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    @Autowired
    private DashboardService dashboardService;

    @GetMapping("/stats")
    public ResponseEntity<?> getStats(@RequestParam(defaultValue = "month") String period) {
        DashboardStatsDto stats = dashboardService.getStats(period);

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("data", stats);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/revenue-chart")
    public ResponseEntity<?> getRevenueChart(@RequestParam(defaultValue = "12") int months) {
        try {
            List<Map<String, Object>> chartData = generateRevenueChartData(months);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", chartData);

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error retrieving revenue chart data: " + e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    @GetMapping("/compliance-metrics")
    public ResponseEntity<?> getComplianceMetrics(@RequestParam(defaultValue = "month") String period) {
        try {
            Map<String, Object> metrics = dashboardService.getComplianceMetrics(period);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", metrics);

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error retrieving compliance metrics: " + e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    @GetMapping("/compliance-trends")
    public ResponseEntity<?> getComplianceTrends(@RequestParam(defaultValue = "12") int months) {
        try {
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", dashboardService.getComplianceTrends(months));
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error retrieving compliance trends: " + e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    @GetMapping("/province-collections")
    public ResponseEntity<?> getProvinceCollections(@RequestParam(defaultValue = "month") String period) {
        try {
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", dashboardService.getProvinceCollectionRanking(period));
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error retrieving province collections: " + e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    @GetMapping("/audit-summary")
    public ResponseEntity<?> getAuditSummary(@RequestParam(defaultValue = "month") String period) {
        try {
            Map<String, Object> summary = dashboardService.getAuditSummary(period);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", summary);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error retrieving audit summary: " + e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    private List<Map<String, Object>> generateRevenueChartData(int months) {
        List<Map<String, Object>> chartData = new ArrayList<>();
        LocalDate endDate = LocalDate.now();

        for (int i = months - 1; i >= 0; i--) {
            LocalDate monthStart = endDate.minusMonths(i).withDayOfMonth(1);
            LocalDate monthEnd = monthStart.withDayOfMonth(monthStart.lengthOfMonth());

            // Get actual revenue for the month
            BigDecimal actualRevenue = dashboardService.getRevenueForPeriod(monthStart, monthEnd);
            if (actualRevenue == null) actualRevenue = BigDecimal.ZERO;

            // Calculate target (example: 10% above previous year's average or a fixed target)
            BigDecimal targetRevenue = calculateTargetRevenue(monthStart);

            // Calculate previous year same month for comparison
            LocalDate prevYearMonth = monthStart.minusYears(1);
            LocalDate prevYearEnd = prevYearMonth.withDayOfMonth(prevYearMonth.lengthOfMonth());
            BigDecimal prevYearRevenue = dashboardService.getRevenueForPeriod(prevYearMonth, prevYearEnd);
            if (prevYearRevenue == null) prevYearRevenue = BigDecimal.ZERO;

            Map<String, Object> monthData = new HashMap<>();
            monthData.put("month", monthStart.getMonth().name().substring(0, 3) + " " + monthStart.getYear());
            monthData.put("revenue", actualRevenue);
            monthData.put("target", targetRevenue);
            monthData.put("previous", prevYearRevenue);

            chartData.add(monthData);
        }

        return chartData;
    }

    private BigDecimal calculateTargetRevenue(LocalDate monthStart) {
        // Simple target calculation - in a real implementation, this would come from configured targets
        // For now, return a reasonable target based on historical data
        LocalDate prevYearMonth = monthStart.minusYears(1);
        LocalDate prevYearEnd = prevYearMonth.withDayOfMonth(prevYearMonth.lengthOfMonth());
        BigDecimal prevYearRevenue = dashboardService.getRevenueForPeriod(prevYearMonth, prevYearEnd);

        if (prevYearRevenue != null && prevYearRevenue.compareTo(BigDecimal.ZERO) > 0) {
            // Target is 10% above previous year
            return prevYearRevenue.multiply(BigDecimal.valueOf(1.10));
        } else {
            // Default target if no historical data
            return BigDecimal.valueOf(1000000); // 1M RWF
        }
    }
}
