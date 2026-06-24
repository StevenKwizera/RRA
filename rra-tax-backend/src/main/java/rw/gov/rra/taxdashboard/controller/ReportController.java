package rw.gov.rra.taxdashboard.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import rw.gov.rra.taxdashboard.security.CustomUserDetails;
import rw.gov.rra.taxdashboard.service.OperationalReportService;
import rw.gov.rra.taxdashboard.service.ReportService;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
@PreAuthorize("hasAnyRole('ADMINISTRATOR', 'MANAGER', 'ANALYST')")
public class ReportController {

    @Autowired
    private ReportService reportService;

    @Autowired
    private OperationalReportService operationalReportService;

    @GetMapping("/catalog")
    public ResponseEntity<?> getCatalog() {
        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("data", operationalReportService.listReportTypes());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/generate")
    public ResponseEntity<?> generateReport(
            @RequestParam String type,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            Authentication authentication) {

        try {
            CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
            Map<String, Object> report = operationalReportService.generate(
                    type,
                    startDate,
                    endDate,
                    userDetails.getUser()
            );

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", report);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error generating report: " + e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    @GetMapping("/tax-summary")
    public ResponseEntity<?> getTaxSummaryReport(
            @RequestParam(defaultValue = "month") String period,
            @RequestParam(defaultValue = "json") String format) {

        try {
            Map<String, Object> report = reportService.generateTaxSummaryReport(period, format);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", report);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error generating tax summary report: " + e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    @GetMapping("/compliance-report")
    public ResponseEntity<?> getComplianceReport(
            @RequestParam(defaultValue = "month") String period,
            @RequestParam(defaultValue = "json") String format) {

        try {
            Map<String, Object> report = reportService.generateComplianceReport(period, format);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", report);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error generating compliance report: " + e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }
}
