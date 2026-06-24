package rw.gov.rra.taxdashboard.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class LoginOtpVerifyRequest {
    @NotBlank
    private String email;

    @NotBlank
    private String otp;

    @NotBlank
    private String otpSessionToken;
}
