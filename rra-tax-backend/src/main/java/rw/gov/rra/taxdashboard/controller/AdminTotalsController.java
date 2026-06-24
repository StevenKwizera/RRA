package rw.gov.rra.taxdashboard.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import rw.gov.rra.taxdashboard.config.DataInitializer;
import rw.gov.rra.taxdashboard.dto.ApiResponse;
import rw.gov.rra.taxdashboard.service.DashboardService;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/totals")
@PreAuthorize("hasRole('ADMINISTRATOR')")
public class AdminTotalsController {

    @Autowired
    private DataInitializer dataInitializer;

    @Autowired
    private DashboardService dashboardService;

    @PostMapping("/recalculate")
    public ResponseEntity<ApiResponse<Map<String, Object>>> recalculateTotalsAndSeedData() {
        try {
            dataInitializer.ensureDataAndTotals();
            Map<String, Object> totals = dashboardService.recalculateAndStoreAllTotals();
            return ResponseEntity.ok(ApiResponse.<Map<String, Object>>builder()
                    .success(true)
                    .message("Data seeded and totals recalculated successfully")
                    .data(totals)
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<Map<String, Object>>builder()
                    .success(false)
                    .message("Failed to recalculate totals: " + e.getMessage())
                    .build());
        }
    }
}
