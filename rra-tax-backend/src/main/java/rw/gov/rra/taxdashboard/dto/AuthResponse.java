package rw.gov.rra.taxdashboard.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class AuthResponse {
    private String token;
    private boolean success;
    private UserDto user;
    private String message;

    @JsonProperty("otpRequired")
    private boolean otpRequired;

    private String otpSessionToken;

    /** True when OTP was required but the email could not be delivered. */
    @JsonProperty("emailDeliveryFailed")
    private boolean emailDeliveryFailed;
}
