package rw.gov.rra.taxdashboard.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import rw.gov.rra.taxdashboard.dto.AnalyticsOverviewDto;
import rw.gov.rra.taxdashboard.service.AnalyticsService;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    @Autowired
    private AnalyticsService analyticsService;

    @GetMapping("/overview")
    public ResponseEntity<?> getOverview() {
        try {
            System.out.println("AnalyticsController: Starting getOverview request");
            AnalyticsOverviewDto overview = analyticsService.getOverview();
            System.out.println("AnalyticsController: Retrieved overview data: " + overview);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", overview);

            System.out.println("AnalyticsController: Sending response with success=true");
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            System.err.println("AnalyticsController: Error in getOverview: " + e.getMessage());
            e.printStackTrace();
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("message", "Error retrieving analytics overview: " + e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }
}
