package rw.gov.rra.taxdashboard.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class LoginOtpResendRequest {
    @NotBlank
    private String email;

    @NotBlank
    private String otpSessionToken;
}
