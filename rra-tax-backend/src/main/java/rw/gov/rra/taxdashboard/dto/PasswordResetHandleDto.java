package rw.gov.rra.taxdashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import rw.gov.rra.taxdashboard.entity.PasswordResetRequest;

import jakarta.validation.constraints.NotNull;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PasswordResetHandleDto {

    @NotNull(message = "Request ID is required")
    private Long requestId;

    @NotNull(message = "Action is required")
    private PasswordResetRequest.RequestStatus action; // APPROVED, REJECTED

    private String adminNotes;

    private String newPassword; // Only required when approving
}






