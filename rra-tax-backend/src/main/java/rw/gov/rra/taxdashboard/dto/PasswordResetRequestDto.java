package rw.gov.rra.taxdashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import rw.gov.rra.taxdashboard.entity.PasswordResetRequest;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PasswordResetRequestDto {
    private Long id;
    private Long userId;
    private String userEmail;
    private String userName;
    private PasswordResetRequest.RequestStatus status;
    private String adminNotes;
    private Long handledByAdminId;
    private String handledByAdminName;
    private LocalDateTime handledAt;
    private LocalDateTime requestedAt;
    private LocalDateTime emailSentAt;
}






