package rw.gov.rra.taxdashboard.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import rw.gov.rra.taxdashboard.dto.ApiResponse;
import rw.gov.rra.taxdashboard.dto.PasswordResetConfirmDto;
import rw.gov.rra.taxdashboard.dto.PasswordResetHandleDto;
import rw.gov.rra.taxdashboard.dto.PasswordResetRequestCreateDto;
import rw.gov.rra.taxdashboard.dto.PasswordResetRequestDto;
import rw.gov.rra.taxdashboard.service.PasswordResetService;

import jakarta.validation.Valid;
import java.util.List;

@RestController
@RequestMapping("/api/password-reset")
public class PasswordResetController {

    @Autowired
    private PasswordResetService passwordResetService;

    @PostMapping("/request")
    public ResponseEntity<ApiResponse<PasswordResetRequestDto>> createPasswordResetRequest(
            @Valid @RequestBody PasswordResetRequestCreateDto requestDto) {
        try {
            PasswordResetRequestDto result = passwordResetService.createPasswordResetRequest(requestDto);
            String message = result.getEmailSentAt() != null
                    ? "A password reset link was sent to your email. Check your inbox and spam folder."
                    : "Password reset request saved, but the email could not be sent. Contact an administrator.";
            return ResponseEntity.ok(ApiResponse.<PasswordResetRequestDto>builder()
                    .success(true)
                    .message(message)
                    .data(result)
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<PasswordResetRequestDto>builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @PreAuthorize("hasRole('ADMINISTRATOR')")
    @GetMapping("/requests")
    public ResponseEntity<ApiResponse<List<PasswordResetRequestDto>>> getAllRequests() {
        List<PasswordResetRequestDto> requests = passwordResetService.getAllPasswordResetRequests();
        return ResponseEntity.ok(ApiResponse.<List<PasswordResetRequestDto>>builder()
                .success(true)
                .data(requests)
                .build());
    }

    @PreAuthorize("hasRole('ADMINISTRATOR')")
    @GetMapping("/requests/pending")
    public ResponseEntity<ApiResponse<List<PasswordResetRequestDto>>> getPendingRequests() {
        List<PasswordResetRequestDto> requests = passwordResetService.getPendingRequests();
        return ResponseEntity.ok(ApiResponse.<List<PasswordResetRequestDto>>builder()
                .success(true)
                .data(requests)
                .build());
    }

    @PreAuthorize("hasRole('ADMINISTRATOR')")
    @GetMapping("/requests/pending/count")
    public ResponseEntity<ApiResponse<Long>> getPendingRequestsCount() {
        long count = passwordResetService.getPendingRequestsCount();
        return ResponseEntity.ok(ApiResponse.<Long>builder()
                .success(true)
                .data(count)
                .build());
    }

    @PreAuthorize("hasRole('ADMINISTRATOR')")
    @PostMapping("/handle")
    public ResponseEntity<ApiResponse<PasswordResetRequestDto>> handlePasswordResetRequest(
            @Valid @RequestBody PasswordResetHandleDto handleDto) {
        try {
            PasswordResetRequestDto result = passwordResetService.handlePasswordResetRequest(handleDto);
            String message = handleDto.getAction().name().equals("APPROVED") ?
                "Password reset request approved and reset link sent to user." :
                "Password reset request rejected.";
            return ResponseEntity.ok(ApiResponse.<PasswordResetRequestDto>builder()
                    .success(true)
                    .message(message)
                    .data(result)
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<PasswordResetRequestDto>builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @PreAuthorize("hasRole('ADMINISTRATOR')")
    @PostMapping("/admin/send-link/{userId}")
    public ResponseEntity<ApiResponse<PasswordResetRequestDto>> sendResetLinkByAdmin(
            @PathVariable Long userId,
            @RequestParam(required = false) String note) {
        try {
            PasswordResetRequestDto result = passwordResetService.sendAdminResetLink(userId, note);
            return ResponseEntity.ok(ApiResponse.<PasswordResetRequestDto>builder()
                    .success(true)
                    .message("Reset link sent to user email successfully")
                    .data(result)
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<PasswordResetRequestDto>builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }

    @PostMapping("/confirm")
    public ResponseEntity<ApiResponse<Void>> confirmPasswordReset(@Valid @RequestBody PasswordResetConfirmDto confirmDto) {
        try {
            passwordResetService.confirmPasswordReset(confirmDto);
            return ResponseEntity.ok(ApiResponse.<Void>builder()
                    .success(true)
                    .message("Password reset completed successfully")
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<Void>builder()
                    .success(false)
                    .message(e.getMessage())
                    .build());
        }
    }
}






