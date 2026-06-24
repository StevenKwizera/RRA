package rw.gov.rra.taxdashboard.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import rw.gov.rra.taxdashboard.dto.ApiResponse;
import rw.gov.rra.taxdashboard.dto.EmailConfigStatusDto;
import rw.gov.rra.taxdashboard.service.EmailService;

@RestController
@RequestMapping("/api/admin/email")
@PreAuthorize("hasRole('ADMINISTRATOR')")
public class EmailDiagnosticsController {

    @Autowired
    private EmailService emailService;

    @GetMapping("/status")
    public ResponseEntity<ApiResponse<EmailConfigStatusDto>> status() {
        return ResponseEntity.ok(ApiResponse.<EmailConfigStatusDto>builder()
                .success(true)
                .data(emailService.getConfigurationStatus())
                .build());
    }

    @PostMapping("/test")
    public ResponseEntity<ApiResponse<Void>> sendTest(@RequestParam String to) {
        try {
            emailService.sendTestEmail(to);
            return ResponseEntity.ok(ApiResponse.<Void>builder()
                    .success(true)
                    .message("Test email sent to " + to + ". Check inbox and spam.")
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<Void>builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }
}
